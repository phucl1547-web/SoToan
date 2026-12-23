#import "Ink.h"
#import <QuartzCore/CAMetalLayer.h>
#include <vector>
#include <simd/simd.h>
using P = simd_float2;
using Box = simd_float4;
struct Segment {P a,b; float radius,padding;};
// Only the main thread touches slot state. The GPU owns busy buffers.
struct Upload {
    id<MTLBuffer> data=nil;
    size_t valid=0;
    bool busy=false;
};
struct Scene {Box transform,clip,dock,zoom,color; P screen;};
static_assert(sizeof(Segment)==24 && sizeof(Scene)==96);

static void flatten(std::vector<Segment>& out,P a,P c,P d,P b,float radius,float tolerance,int depth=0){
    if(depth<6 && (simd_length(c-(2.f*a+b)/3.f)>tolerance || simd_length(d-(a+2.f*b)/3.f)>tolerance)){
        P ac=(a+c)/2, cd=(c+d)/2, db=(d+b)/2, l=(ac+cd)/2,r=(cd+db)/2,m=(l+r)/2;
        flatten(out,a,ac,l,m,radius,tolerance,depth+1);
        flatten(out,m,r,db,b,radius,tolerance,depth+1);
    } else out.push_back({a,b,radius,0});
}
static Box readBox(NSArray *v,NSUInteger i){
    return { [v[i] floatValue],[v[i+1] floatValue],[v[i+2] floatValue],[v[i+3] floatValue] };
}
@implementation Ink {
    id<MTLCommandQueue> queue;
    id<MTLRenderPipelineState> pipeline;
    std::vector<Segment> pieces;
    std::vector<size_t> offsets;
    Upload uploads[3];
    Scene scene;
    NSInteger stroke, inputStroke;
    NSTimeInterval contact;
    BOOL directPen;
    BOOL failed, blank;
}
- (NSView *)hitTest:(NSPoint)p {return nil;}
- (BOOL)isOpaque {return NO;}
- (BOOL)setup {
    self.hidden=YES;
    self.paused=YES;
    self.enableSetNeedsDisplay=YES;
    self.clearColor=MTLClearColorMake(0,0,0,0);
    self.layer.opaque=NO;
    self.colorPixelFormat=MTLPixelFormatBGRA8Unorm;
    self.layer.backgroundColor=NSColor.clearColor.CGColor;
    CGColorSpaceRef space=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    ((CAMetalLayer *)self.layer).colorspace=space;
    CGColorSpaceRelease(space);
    self.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;
    queue=[self.device newCommandQueue];
    NSError *error=nil;
    NSString *source=[NSString stringWithContentsOfURL:[NSBundle.mainBundle URLForResource:@"Ink" withExtension:@"metal"] encoding:NSUTF8StringEncoding error:&error];
    id<MTLLibrary> lib=source?[self.device newLibraryWithSource:source options:nil error:&error]:nil;
    if(!lib||!queue){NSLog(@"Metal unavailable %@",error);return NO;}
    MTLRenderPipelineDescriptor *desc=[MTLRenderPipelineDescriptor new];
    desc.vertexFunction=[lib newFunctionWithName:@"vertexInk"];
    desc.fragmentFunction=[lib newFunctionWithName:@"fragmentInk"];
    MTLRenderPipelineColorAttachmentDescriptor *color=desc.colorAttachments[0];
    color.pixelFormat=self.colorPixelFormat;
    color.blendingEnabled=YES;
    // Max coverage keeps pressure joins from darkening when many short pieces overlap.
    color.rgbBlendOperation=MTLBlendOperationMax;
    color.alphaBlendOperation=MTLBlendOperationMax;
    pipeline=[self.device newRenderPipelineStateWithDescriptor:desc error:&error];
    if(!pipeline) NSLog(@"Metal pipeline %@",error);
    return pipeline!=nil;
}
// A hidden layer keeps its last picture and shows it for a frame or two when it
// comes back. If the paper has been moved since, the last stroke would appear
// beside the pen. So the layer is wiped first, and hidden once that is on screen.
- (void)resetInk {
    blank=!failed&&!self.hidden;
    if(!blank)self.hidden=YES;
    stroke=inputStroke=0; pieces.clear(); offsets.clear();
    if(blank)[self setNeedsDisplay:YES];
}
- (void)observeInput:(NSEvent *)event {
    switch(event.type){
        case NSEventTypeLeftMouseDown:
            contact=event.timestamp; inputStroke=0; return;
        case NSEventTypeLeftMouseUp:
            contact=0; inputStroke=0; return;
        case NSEventTypeLeftMouseDragged: break;
        default:return;
    }
    if(!inputStroke||inputStroke!=stroke||!contact||failed)return;
    BOOL tablet=event.subtype==NSEventSubtypeTabletPoint;
    if(directPen&&!tablet)return; // WebKit has pressure data the driver didn't expose here.
    NSPoint at=[self.web convertPoint:event.locationInWindow fromView:nil];
    CGFloat y=self.web.isFlipped?at.y:self.web.bounds.size.height-at.y;
    NSDictionary *sample=@{@"id":@(inputStroke),@"x":@(at.x),@"y":@(y),
        @"ms":@((event.timestamp-contact)*1000),@"pressure":@(tablet?event.pressure:-1)};
    [self.web callAsyncJavaScript:@"window.penDrag(sample)" arguments:@{@"sample":sample}
        inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:nil];
}
- (void)fallback {
    if(failed)return;
    failed=YES;[self resetInk];
    [self.web evaluateJavaScript:@"window.inkUnavailable?.()" completionHandler:nil];
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id, NSString *))reply {
    if(failed||!msg.frameInfo.mainFrame||![msg.body isKindOfClass:NSDictionary.class]){reply(@NO,nil);return;}
    NSDictionary *m=msg.body;
    NSInteger key=[m[@"id"] integerValue];
    if(m[@"clear"]){
        if(stroke==key)[self resetInk];
        reply(@YES,nil);return;
    }
    NSArray *v=m[@"v"],*parts=m[@"parts"];
    NSUInteger start=[m[@"start"] unsignedIntegerValue];
    if(!key||![v isKindOfClass:NSArray.class]||v.count!=16||![parts isKindOfClass:NSArray.class]||
       parts.count%9||parts.count>90000||start>100000|| (start && (stroke!=key||start>offsets.size()))){
        [self resetInk];reply(@NO,nil);return;
    }
    for(NSArray *items in @[v,parts]) for(id f in items){
        if(![f isKindOfClass:NSNumber.class]||!isfinite([f floatValue])){[self resetInk];reply(@NO,nil);return;}
    }
    if(start==0){pieces.clear();offsets.clear();}
    else if(start<offsets.size()){pieces.resize(offsets[start]);offsets.resize(start);}
    // A prediction or a spline near the tip can change before the next draw.
    for(auto &u:uploads)u.valid=std::min(u.valid,pieces.size());
    if(stroke!=key){
        inputStroke=contact && [m[@"native"] boolValue]?key:0;
        directPen=[m[@"pen"] boolValue];
    }
    stroke=key;blank=NO;
    scene.transform=readBox(v,0);
    scene.clip=readBox(v,4);scene.dock=readBox(v,8);scene.zoom=readBox(v,12);
    unsigned rgb=[m[@"color"] unsignedIntValue];
    scene.color=Box{float(rgb>>16&255),float(rgb>>8&255),float(rgb&255),255}/255.f;
    float tolerance=.25f/fmaxf(.01f,scene.transform.x);
    for(NSUInteger i=0;i<parts.count;i+=9){
        if(pieces.size()>160000){[self resetInk];reply(@NO,nil);return;}
        Box ac=readBox(parts,i),db=readBox(parts,i+4);
        offsets.push_back(pieces.size());
        flatten(pieces,ac.xy,ac.zw,db.xy,db.zw,[parts[i+8] floatValue],tolerance);
    }
    self.hidden=NO;
    [self setNeedsDisplay:YES];
    reply(@YES,nil);
}
- (void)drawRect:(NSRect)rect {
    if(blank&&!stroke&&!failed){[self wipe];return;}
    if(!stroke||pieces.empty()||failed)return;
    MTLRenderPassDescriptor *pass=self.currentRenderPassDescriptor;
    id<CAMetalDrawable> surface=self.currentDrawable;
    id<MTLCommandBuffer> command=[queue commandBuffer];
    if(!pass||!surface||!command){[self fallback];return;}
    scene.screen=P{float(surface.texture.width),float(surface.texture.height)};
    const size_t bytes=pieces.size()*sizeof(Segment);
    int slot=-1;
    id<MTLBuffer> data=nil;
    if(bytes>4096){
        // Bound persistent storage to 3 x 512 KiB. Oversize strokes and a
        // full queue use a temporary buffer without waiting for the GPU.
        if(bytes<=512*1024)for(int i=0;i<3;i++){
            auto &u=uploads[i];
            if(u.busy)continue;
            if(u.data.length<bytes){
                size_t capacity=8192;
                while(capacity<bytes)capacity*=2;
                u.data=[self.device newBufferWithLength:capacity options:MTLResourceStorageModeShared];
                u.valid=0;
            }
            if(!u.data)break;
            data=u.data;
            memcpy(static_cast<Segment *>(data.contents)+u.valid,pieces.data()+u.valid,(pieces.size()-u.valid)*sizeof(Segment));
            u.valid=pieces.size();
            slot=i;
            break;
        }
        if(!data)data=[self.device newBufferWithBytes:pieces.data() length:bytes options:MTLResourceStorageModeShared];
        if(!data){[self fallback];return;}
    }
    id<MTLRenderCommandEncoder> encoder=[command renderCommandEncoderWithDescriptor:pass];
    if(!encoder){[self fallback];return;}
    [encoder setRenderPipelineState:pipeline];
    if(data)[encoder setVertexBuffer:data offset:0 atIndex:0];
    else [encoder setVertexBytes:pieces.data() length:bytes atIndex:0];
    [encoder setVertexBytes:&scene length:sizeof(scene) atIndex:1];
    [encoder setFragmentBytes:&scene length:sizeof(scene) atIndex:1];
    [encoder drawPrimitives:MTLPrimitiveTypeTriangleStrip vertexStart:0 vertexCount:4 instanceCount:pieces.size()];
    [encoder endEncoding];
    [command presentDrawable:surface];
    if(slot>=0)uploads[slot].busy=true;
    [command addCompletedHandler:^(id<MTLCommandBuffer> b){
        const bool error=b.status==MTLCommandBufferStatusError;
        if(slot>=0||error)dispatch_async(dispatch_get_main_queue(),^{
            if(slot>=0)self->uploads[slot].busy=false;
            if(error)[self fallback];
        });
    }];
    [command commit];
}
- (void)wipe {
    blank=NO;
    MTLRenderPassDescriptor *pass=self.currentRenderPassDescriptor;
    id<CAMetalDrawable> surface=self.currentDrawable;
    id<MTLCommandBuffer> command=[queue commandBuffer];
    id<MTLRenderCommandEncoder> encoder=pass&&surface?[command renderCommandEncoderWithDescriptor:pass]:nil;
    if(!encoder){self.hidden=YES;return;}
    [encoder endEncoding];
    [surface addPresentedHandler:^(id<MTLDrawable> d){
        dispatch_async(dispatch_get_main_queue(),^{if(!self->stroke)self.hidden=YES;});
    }];
    [command presentDrawable:surface];
    [command commit];
}
@end
