#import "Ink.h"
#import <QuartzCore/CAMetalLayer.h>
#include <memory>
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
struct Hole {Box box,radius;};
struct Scene {Box transform,clip,color; P screen; uint32_t count,padding; Hole holes[16];};
static_assert(sizeof(Segment)==24 && sizeof(Hole)==32 && sizeof(Scene)==64+16*32);
// One stroke that the layer shows. Usually there is one. A stroke that was just finished stays until the page shows it,
// also when the next one has begun by then.
struct Stroke {
    NSInteger key=0;
    std::vector<Segment> pieces;
    std::vector<size_t> offsets;
    Upload uploads[3];
    Scene scene={};
};
using Line = std::shared_ptr<Stroke>;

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
    std::vector<Line> strokes,spare;
    NSInteger inputStroke,newest;
    NSMutableArray *samples;
    BOOL telling;
    int troubles;
    NSTimeInterval contact;
    BOOL directPen,tablet;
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
    for(auto &s:strokes)[self keep:s];
    strokes.clear();inputStroke=0;[samples removeAllObjects];
    [self showOrWipe];
}
// The buffers of a finished stroke serve the next ones
- (void)keep:(Line)s {
    s->key=0;s->pieces.clear();s->offsets.clear();for(auto &u:s->uploads)u.valid=0;
    if(spare.size()<4)spare.push_back(s);
}
- (void)showOrWipe {
    if(!strokes.empty()){self.hidden=NO;[self setNeedsDisplay:YES];return;}
    blank=!failed&&!self.hidden;
    if(blank)[self setNeedsDisplay:YES];else self.hidden=YES;
}
- (Line)find:(NSInteger)key {
    for(auto &s:strokes)if(s->key==key)return s;
    return nullptr;
}
- (void)drop:(NSInteger)key {
    for(size_t i=0;i<strokes.size();i++)if(strokes[i]->key==key){
        [self keep:strokes[i]];strokes.erase(strokes.begin()+i);
        if(inputStroke==key)inputStroke=0;
        [self showOrWipe];return;
    }
}
// Most drivers mark what comes from a tablet. Some only give the force, which for a mouse is all or nothing; a trackpad
// that feels force has a mark of its own.
- (BOOL)feels:(NSEvent *)event {
    return event.subtype==NSEventSubtypeTabletPoint||(event.subtype==NSEventSubtypeMouseEvent&&event.pressure>0&&event.pressure<1);
}
- (void)observeInput:(NSEvent *)event {
    switch(event.type){
        case NSEventTypeLeftMouseDown:
            contact=event.timestamp; inputStroke=0; [samples removeAllObjects];
            // WebKit takes a drawing tablet for a mouse and knows no force, so the page is told before it hears of the press
            {BOOL was=tablet;tablet=[self feels:event];
            if(tablet||was)[self.web evaluateJavaScript:[NSString stringWithFormat:@"window.nativeTip?.(%.4f)",tablet?event.pressure:-1] completionHandler:nil];}
            return;
        case NSEventTypeLeftMouseUp:
            // Whatever still waits goes out before WebKit hears that the pen is up
            telling=NO; [self tellSamples];
            contact=0; inputStroke=0; return;
        case NSEventTypeLeftMouseDragged: break;
        default:return;
    }
    if(!contact)return;
    if([self feels:event])tablet=YES;
    // The places are only for a stroke on this layer, the force is for every pen
    BOOL drawn=inputStroke&&inputStroke==newest&&!failed&&!(directPen&&!tablet);
    if(!drawn&&!tablet)return;
    NSPoint at=[self.web convertPoint:event.locationInWindow fromView:nil];
    CGFloat y=self.web.isFlipped?at.y:self.web.bounds.size.height-at.y;
    if(!samples)samples=[NSMutableArray new];
    [samples addObject:@{@"x":@(at.x),@"y":@(y),@"ms":@((event.timestamp-contact)*1000),@"pressure":@(tablet?event.pressure:-1)}];
    [self tellSamples];
}
// A sample goes out at once. Only while the page is still busy with the last one do further ones wait, and then they go
// together and in order, so a fast mouse cannot pile up calls.
- (void)tellSamples {
    if(telling||!samples.count)return;
    NSArray *now=samples;samples=[NSMutableArray new];telling=YES;
    __weak Ink *me=self;NSInteger key=inputStroke;
    [self.web callAsyncJavaScript:@"window.nativeDrag?.(id,samples)" arguments:@{@"id":@(key),@"samples":now}
        inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id ok,NSError *error){
        Ink *ink=me;if(!ink)return;
        ink->telling=NO;[ink tellSamples];
    }];
}
// A picture could not be drawn: the page goes on with these strokes on its canvas. The next stroke tries again, unless
// it happens time after time.
- (void)fallback {
    if(failed)return;
    failed=++troubles>=4;[self resetInk];
    [self.web evaluateJavaScript:failed?@"window.inkTrouble?.(null,true)":@"window.inkTrouble?.(null,false)" completionHandler:nil];
}
// Replies: true, "lost" when this stroke has to go on without the layer, false when the layer is of no use at all
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id, NSString *))reply {
    if(failed||!msg.frameInfo.mainFrame||![msg.body isKindOfClass:NSDictionary.class]){reply(@NO,nil);return;}
    NSDictionary *m=msg.body;
    NSInteger key=[m[@"id"] integerValue];
    if(m[@"clear"]){[self drop:key];reply(@YES,nil);return;}
    NSArray *v=m[@"v"],*clip=m[@"clip"],*holes=m[@"holes"],*parts=m[@"parts"];
    NSUInteger start=[m[@"start"] unsignedIntegerValue];
    Line s=[self find:key];
    BOOL good=key>0;
    for(NSArray *items in @[v?:@0,clip?:@0,holes?:@0,parts?:@0]) if(![items isKindOfClass:NSArray.class])good=NO;
    good=good&&v.count==4&&clip.count==4&&holes.count%6==0&&holes.count<=96&&parts.count%9==0&&parts.count<=900000&&(!start||(s&&start<=s->offsets.size()));
    if(good)for(NSArray *items in @[v,clip,holes,parts]) for(id f in items)if(![f isKindOfClass:NSNumber.class]||!isfinite([f floatValue])){good=NO;break;}
    if(!good){[self drop:key];reply(@"lost",nil);return;}
    if(!s){
        if(spare.empty())s=std::make_shared<Stroke>();else{s=spare.back();spare.pop_back();}
        s->key=newest=key;strokes.push_back(s);
        inputStroke=contact && [m[@"native"] boolValue]?key:0;
        directPen=[m[@"pen"] boolValue];
        if(strokes.size()>4){[self keep:strokes.front()];strokes.erase(strokes.begin());}
    }
    auto &pieces=s->pieces;auto &offsets=s->offsets;auto &scene=s->scene;
    if(start==0){pieces.clear();offsets.clear();}
    else if(start<offsets.size()){pieces.resize(offsets[start]);offsets.resize(start);}
    // A prediction or a spline near the tip can change before the next draw.
    for(auto &u:s->uploads)u.valid=std::min(u.valid,pieces.size());
    scene.transform=readBox(v,0);scene.clip=readBox(clip,0);
    scene.count=uint32_t(holes.count/6);
    for(uint32_t i=0;i<scene.count;i++)scene.holes[i]={readBox(holes,i*6),Box{[holes[i*6+4] floatValue],[holes[i*6+5] floatValue],0,0}};
    unsigned rgb=[m[@"color"] unsignedIntValue];
    scene.color=Box{float(rgb>>16&255),float(rgb>>8&255),float(rgb&255),255}/255.f;
    float tolerance=.25f/fmaxf(.01f,scene.transform.x);
    for(NSUInteger i=0;i<parts.count;i+=9){
        if(pieces.size()>160000){[self drop:key];reply(@"lost",nil);return;}
        Box ac=readBox(parts,i),db=readBox(parts,i+4);
        offsets.push_back(pieces.size());
        flatten(pieces,ac.xy,ac.zw,db.xy,db.zw,[parts[i+8] floatValue],tolerance);
    }
    blank=NO;
    [self showOrWipe];
    reply(@YES,nil);
}
- (id<MTLBuffer>)upload:(Line)s slot:(int &)slot {
    const size_t bytes=s->pieces.size()*sizeof(Segment);
    // Bound persistent storage to 3 x 512 KiB. Oversize strokes and a
    // full queue use a temporary buffer without waiting for the GPU.
    if(bytes<=512*1024)for(int i=0;i<3;i++){
        auto &u=s->uploads[i];
        if(u.busy)continue;
        if(u.data.length<bytes){
            size_t capacity=8192;
            while(capacity<bytes)capacity*=2;
            u.data=[self.device newBufferWithLength:capacity options:MTLResourceStorageModeShared];
            u.valid=0;
        }
        if(!u.data)break;
        memcpy(static_cast<Segment *>(u.data.contents)+u.valid,s->pieces.data()+u.valid,(s->pieces.size()-u.valid)*sizeof(Segment));
        u.valid=s->pieces.size();
        slot=i;return u.data;
    }
    return [self.device newBufferWithBytes:s->pieces.data() length:bytes options:MTLResourceStorageModeShared];
}
- (void)drawRect:(NSRect)rect {
    if(failed)return;
    if(strokes.empty()){if(blank)[self wipe];return;}
    MTLRenderPassDescriptor *pass=self.currentRenderPassDescriptor;
    id<CAMetalDrawable> surface=self.currentDrawable;
    id<MTLCommandBuffer> command=[queue commandBuffer];
    id<MTLRenderCommandEncoder> encoder=pass&&surface?[command renderCommandEncoderWithDescriptor:pass]:nil;
    if(!encoder){[self fallback];return;}
    [encoder setRenderPipelineState:pipeline];
    std::vector<std::pair<Line,int>> used;
    for(auto &s:strokes){
        if(s->pieces.empty())continue;
        auto &pieces=s->pieces;
        s->scene.screen=P{float(surface.texture.width),float(surface.texture.height)};
        const size_t bytes=pieces.size()*sizeof(Segment);
        if(bytes>4096){
            int slot=-1;
            id<MTLBuffer> data=[self upload:s slot:slot];
            if(!data){[encoder endEncoding];for(auto &[l,i]:used)l->uploads[i].busy=false;[self fallback];return;}
            if(slot>=0){s->uploads[slot].busy=true;used.push_back({s,slot});}
            [encoder setVertexBuffer:data offset:0 atIndex:0];
        } else [encoder setVertexBytes:pieces.data() length:bytes atIndex:0];
        [encoder setVertexBytes:&s->scene length:sizeof(Scene) atIndex:1];
        [encoder setFragmentBytes:&s->scene length:sizeof(Scene) atIndex:1];
        [encoder drawPrimitives:MTLPrimitiveTypeTriangleStrip vertexStart:0 vertexCount:4 instanceCount:pieces.size()];
    }
    [encoder endEncoding];
    [command presentDrawable:surface];
    [command addCompletedHandler:^(id<MTLCommandBuffer> b){
        const bool error=b.status==MTLCommandBufferStatusError;
        dispatch_async(dispatch_get_main_queue(),^{
            for(auto &[l,i]:used)l->uploads[i].busy=false;
            if(error)[self fallback];else self->troubles=0;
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
        dispatch_async(dispatch_get_main_queue(),^{if(self->strokes.empty())self.hidden=YES;});
    }];
    [command presentDrawable:surface];
    [command commit];
}
@end
