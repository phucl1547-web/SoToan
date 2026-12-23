# Used by test.sh and split.sh on a temporary copy of the sources: the test page may send this window input and read the ink layer
from pathlib import Path
p=Path('Lite.m')
s=p.read_text().replace('    if(!msg.frameInfo.mainFrame', '''    if([msg.body isKindOfClass:NSString.class]){
        if([msg.body isEqual:@"hidden"]){reply(@(self.ink.hidden),nil);return;}
        if([msg.body isEqual:@"gliding"]){reply(@(self.glide.gliding),nil);return;}
        if([msg.body hasPrefix:@"event"]){
            int i=[[msg.body substringFromIndex:5] intValue];
            NSPoint pt=NSMakePoint(370+i*10,320+35*sin(i*.3));
            NSEventType type=i==0?NSEventTypeLeftMouseDown:i==19?NSEventTypeLeftMouseUp:NSEventTypeLeftMouseDragged;
            NSEvent *ev=[NSEvent mouseEventWithType:type location:pt modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:self.window.windowNumber context:nil eventNumber:i+1 clickCount:1 pressure:1];
            [self qaSend:ev];reply(@YES,nil);return;
        }
        if([msg.body hasPrefix:@"wait"]){
            int ms=[[msg.body substringFromIndex:4] intValue];
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, ms*NSEC_PER_MSEC),dispatch_get_main_queue(),^{reply(@YES,nil);});
            return;
        }
        NSLog(@"TEST %@",msg.body);reply(@YES,nil);
        if([msg.body hasPrefix:@"END"]) [NSApp terminate:nil];
        return;
    }
    if(!msg.frameInfo.mainFrame''')
s=s.replace('    NSRect rect=', '''    [cfg.userContentController addUserScript:[[WKUserScript alloc] initWithSource:@"window.addEventListener('error',e=>webkit.messageHandlers.saveFile.postMessage('ERROR '+e.message));window.addEventListener('unhandledrejection',e=>webkit.messageHandlers.saveFile.postMessage('ERROR '+e.reason));" injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    NSRect rect=''')
p.write_text(s)
p=Path('Ink.mm')
s=p.read_text().replace('self.paused=YES;', 'self.paused=YES; self.framebufferOnly=NO;')
s=s.replace('    [command presentDrawable:surface];','''    static int frame=0; ++frame;
    if(frame==1||frame%8==0){
      id<MTLTexture> image=surface.texture;
      size_t stride=((image.width*4+255)/256)*256;
      id<MTLBuffer> bytes=[self.device newBufferWithLength:stride*image.height options:MTLResourceStorageModeShared];
      id<MTLBlitCommandEncoder> copy=[command blitCommandEncoder];
      [copy copyFromTexture:image sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0,0,0) sourceSize:MTLSizeMake(image.width,image.height,1) toBuffer:bytes destinationOffset:0 destinationBytesPerRow:stride destinationBytesPerImage:stride*image.height];
      [copy endEncoding];
      int frameNumber=frame;
      [command addCompletedHandler:^(id<MTLCommandBuffer> cmd){
        int x0=99999,y0=99999,x1=0,y1=0,n=0;
        unsigned char *pixels=(unsigned char *)bytes.contents;
        for(int y=0;y<image.height;y++)for(int x=0;x<image.width;x++){
          if(pixels[stride*y+4*x+3]>40){x0=MIN(x0,x);y0=MIN(y0,y);x1=MAX(x1,x);y1=MAX(y1,y);n++;}
        }
        NSLog(@"GPU %d pixels=%d bounds=%d,%d-%d,%d status=%ld",frameNumber,n,x0,y0,x1,y1,(long)cmd.status);
      }];
    }
    [command presentDrawable:surface];''',1)
s=s.replace('    [command presentDrawable:surface];','    [self qaCopy:surface.texture with:command];\n    [command presentDrawable:surface];',1)
s=s.replace('@implementation Ink {','''static NSInteger qaDraws=0;
static void (^qaAsk)(NSDictionary *)=nil;
static NSArray *qaPart=nil;
static NSInteger qaTurn=0;
@implementation Ink {''',1).replace('- (NSView *)hitTest:(NSPoint)p','''// What the ink layer really shows: its next picture is read back from the drawable, in points of the window
- (void)qaCopy:(id<MTLTexture>)image with:(id<MTLCommandBuffer>)command {
    qaDraws++;if(!qaAsk)return;
    void (^ask)(NSDictionary *)=qaAsk;qaAsk=nil;NSInteger n=qaDraws;
    size_t w=image.width,h=image.height,stride=((w*4+255)/256)*256;double k=w/self.bounds.size.width;
    id<MTLBuffer> bytes=[self.device newBufferWithLength:stride*h options:MTLResourceStorageModeShared];
    id<MTLBlitCommandEncoder> copy=[command blitCommandEncoder];
    [copy copyFromTexture:image sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0,0,0) sourceSize:MTLSizeMake(w,h,1) toBuffer:bytes destinationOffset:0 destinationBytesPerRow:stride destinationBytesPerImage:stride*h];
    [copy endEncoding];
    double q[4]={0,0,0,0};if(qaPart)for(int i=0;i<4;i++)q[i]=[qaPart[i] doubleValue]*k;double l=q[0],t=q[1],r=q[2],b=q[3];
    [command addCompletedHandler:^(id<MTLCommandBuffer> cmd){
        size_t inside=0;size_t x0=w,y0=h,x1=0,y1=0,count=0;const uint8_t *p=(const uint8_t *)bytes.contents;
        for(size_t y=0;y<h;y++)for(size_t x=0;x<w;x++)if(p[stride*y+4*x+3]>40){x0=MIN(x0,x);y0=MIN(y0,y);x1=MAX(x1,x+1);y1=MAX(y1,y+1);count++;if(x>=l&&x<r&&y>=t&&y<b)inside++;}
        dispatch_async(dispatch_get_main_queue(),^{ask(@{@"draws":@(n),@"pixels":@(count),@"inside":@(inside),@"box":count?@[@(x0/k),@(y0/k),@(x1/k),@(y1/k)]:@[],@"hidden":@(self.hidden)});});
    }];
}
- (void)qaLose {if(!strokes.empty())[self drop:strokes.back()->key];}
- (void)qaInk:(void (^)(NSDictionary *))reply in:(NSArray *)part {
    qaPart=[part isKindOfClass:NSArray.class]?part:nil;
    if(self.hidden){reply(@{@"draws":@(qaDraws),@"pixels":@0,@"box":@[],@"hidden":@YES});return;}
    if(qaAsk){qaAsk(@{@"pixels":@0,@"box":@[],@"late":@YES});}
    qaAsk=[reply copy];NSInteger turn=++qaTurn;[self setNeedsDisplay:YES];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,300*NSEC_PER_MSEC),dispatch_get_main_queue(),^{if(qaAsk&&turn==qaTurn){void (^ask)(NSDictionary *)=qaAsk;qaAsk=nil;ask(@{@"draws":@(qaDraws),@"pixels":@0,@"box":@[],@"hidden":@(self.hidden),@"silent":@YES});}});
}
- (NSView *)hitTest:(NSPoint)p''',1)
s=s.replace('            if(slot>=0){s->uploads[slot].busy=true;','            if(memcmp(data.contents,pieces.data(),bytes)!=0)abort();\n            if(slot>=0){s->uploads[slot].busy=true;',1)
p.write_text(s)
p=Path('Ink.h');p.write_text(p.read_text().replace('- (void)resetInk;','- (void)resetInk;\n- (void)qaInk:(void (^)(NSDictionary *))reply in:(NSArray *)part;\n- (void)qaLose;'))

# ---- Real input anywhere in the window, for split.sh. It goes to this window only, never to the screen
p=Path('Lite.m')
s=p.read_text()
s=s.replace('@interface Lite :',r'''#import <objc/runtime.h>
// WebKit asks the hardware which buttons are down, and knows nothing of buttons pressed only in here
static NSUInteger qaDown=0;
@interface NSEvent (QA)
@end
@implementation NSEvent (QA)
+ (NSUInteger)qaButtons {return qaDown;}
@end
// A drawing tablet: AppKit has no way to make such events, so a press with a force answers as one from a tablet does.
// 0: with the subtype most drivers set, 1: with the force alone, as some do
static char qaForce,qaBare;
@interface NSEvent (QATablet)
@end
@implementation NSEvent (QATablet)
- (float)qaPressure {NSNumber *f=objc_getAssociatedObject(self,&qaForce);return f?f.floatValue:[self qaPressure];}
- (NSEventSubtype)qaSubtype {return objc_getAssociatedObject(self,&qaForce)&&!objc_getAssociatedObject(self,&qaBare)?NSEventSubtypeTabletPoint:[self qaSubtype];}
@end
@interface QAPinch : NSEvent
@property NSEventPhase qaPhase;
@property CGFloat qaBy;
@property NSPoint qaAt;
@property(weak) NSWindow *qaWindow;
@end
@implementation QAPinch
- (NSEventType)type {return NSEventTypeMagnify;}
- (NSEventPhase)phase {return self.qaPhase;}
- (NSEventPhase)momentumPhase {return NSEventPhaseNone;}
- (CGFloat)magnification {return self.qaBy;}
- (NSPoint)locationInWindow {return self.qaAt;}
- (NSWindow *)window {return self.qaWindow;}
- (NSInteger)windowNumber {return self.qaWindow.windowNumber;}
- (NSEventModifierFlags)modifierFlags {return 0;}
- (NSTimeInterval)timestamp {return NSProcessInfo.processInfo.systemUptime;}
@end
@interface Lite :''',1)
s=s.replace('exitNow=[a runModal]==NSAlertSecondButtonReturn;','NSLog(@"TEST REFUSED");exitNow=NO;')
# The test window takes itself for the one in front, so nobody has to leave the Mac alone and no keyboard is taken away
s=s.replace('- (void)sendEvent:(NSEvent *)event {','- (BOOL)isKeyWindow {return YES;}\n- (BOOL)isMainWindow {return YES;}\n- (NSWindowOcclusionState)occlusionState {return NSWindowOcclusionStateVisible;}\n- (void)sendEvent:(NSEvent *)event {\n    // The real mouse passing over the test window is none of its business\n    switch(event.type){case NSEventTypeMouseMoved:case NSEventTypeLeftMouseDown:case NSEventTypeLeftMouseDragged:case NSEventTypeLeftMouseUp:case NSEventTypeMouseEntered:case NSEventTypeMouseExited:return;default:break;}',1)
s=s.replace('[self.window makeKeyAndOrderFront:nil];','static id awake;awake=[NSProcessInfo.processInfo beginActivityWithOptions:NSActivityUserInitiated|NSActivityLatencyCritical reason:@"QA"];[self.window orderFrontRegardless];if(getenv("QA_TOP"))self.window.level=NSFloatingWindowLevel;[NSNotificationCenter.defaultCenter postNotificationName:NSWindowDidBecomeKeyNotification object:self.window];',1)
s=s.replace('@implementation Lite\n',r'''@implementation Lite
- (void)qaLayers:(CALayer *)l inside:(BOOL)inside into:(NSMutableArray *)out {
    if([l.name containsString:@"id='pane'"])inside=YES;
    if(!CATransform3DIsIdentity(l.sublayerTransform))[out addObject:[NSString stringWithFormat:@"%@ %.2f,%.2f %@",inside?@"frame":@"window",l.sublayerTransform.m41,l.sublayerTransform.m42,l.name?:@"?"]];
    for(CALayer *k in l.sublayers)[self qaLayers:k inside:inside into:out];
}
// An app in the background gets no clicks from AppKit, so the view gets them right after the app's own observers
- (void)qaSend:(NSEvent *)e {
    [self.ink observeInput:e];[self.glide observeInput:e];
    if(e.type==NSEventTypeLeftMouseDown)[self.view mouseDown:e];else if(e.type==NSEventTypeLeftMouseUp)[self.view mouseUp:e];else [self.view mouseDragged:e];
}
- (void)qaKey:(NSEvent *)e {if(e.type==NSEventTypeKeyDown){if(![self.view performKeyEquivalent:e])[self.view keyDown:e];}else [self.view keyUp:e];}
- (void)qa:(NSDictionary *)c reply:(void (^)(id, NSString *))reply {
    NSString *what=c[@"do"];double x=[c[@"x"] doubleValue],y=[c[@"y"] doubleValue],H=self.view.bounds.size.height;
    NSPoint at=NSMakePoint(x,H-y);NSTimeInterval now=NSProcessInfo.processInfo.systemUptime;NSInteger win=self.window.windowNumber;
    static int serial=0;
    if([what isEqual:@"wait"]){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,[c[@"ms"] intValue]*NSEC_PER_MSEC),dispatch_get_main_queue(),^{reply(@YES,nil);});return;}
    if([what isEqual:@"log"]){NSLog(@"TEST %@",c[@"text"]);reply(@YES,nil);if([c[@"text"] hasPrefix:@"END"]){fflush(stderr);_exit(0);}return;}
    if([what isEqual:@"plan"]){static dispatch_once_t once;dispatch_once(&once,^{method_exchangeImplementations(class_getClassMethod(NSEvent.class,@selector(pressedMouseButtons)),class_getClassMethod(NSEvent.class,@selector(qaButtons)));for(NSArray *n in @[@[@"pressure",@"qaPressure"],@[@"subtype",@"qaSubtype"]])method_exchangeImplementations(class_getInstanceMethod(NSEvent.class,NSSelectorFromString(n[0])),class_getInstanceMethod(NSEvent.class,NSSelectorFromString(n[1])));});NSLog(@"TEST GPU device %@, ink layer %@",MTLCreateSystemDefaultDevice().name,self.ink?@"ready":@"missing");reply(NSProcessInfo.processInfo.environment[@"QA_PLAN"]?:@"null",nil);return;}
    if([what isEqual:@"layers"]){NSMutableArray *out=[NSMutableArray new];[self qaLayers:self.view.layer inside:NO into:out];reply(out,nil);return;}
    if([what isEqual:@"mouse"]){
        NSString *t=c[@"t"];NSEventType type=[t isEqual:@"down"]?NSEventTypeLeftMouseDown:[t isEqual:@"up"]?NSEventTypeLeftMouseUp:[t isEqual:@"drag"]?NSEventTypeLeftMouseDragged:NSEventTypeMouseMoved;
        NSEvent *e=[NSEvent mouseEventWithType:type location:at modifierFlags:0 timestamp:now windowNumber:win context:nil eventNumber:++serial clickCount:type==NSEventTypeMouseMoved?0:1 pressure:type==NSEventTypeMouseMoved?0:1];
        if(c[@"force"])objc_setAssociatedObject(e,&qaForce,c[@"force"],OBJC_ASSOCIATION_RETAIN);if(c[@"bare"])objc_setAssociatedObject(e,&qaBare,@YES,OBJC_ASSOCIATION_RETAIN);
        qaDown=type==NSEventTypeLeftMouseDown||type==NSEventTypeLeftMouseDragged;
        if(type==NSEventTypeMouseMoved){[self.view mouseMoved:e];for(NSTrackingArea *a in self.view.trackingAreas)if(a.owner!=self.view&&(a.options&NSTrackingMouseMoved)&&[(id)a.owner respondsToSelector:@selector(mouseMoved:)])[(id)a.owner mouseMoved:e];}else [self qaSend:e];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,6*NSEC_PER_MSEC),dispatch_get_main_queue(),^{reply(@YES,nil);});return;
    }
    if([what isEqual:@"wheel"]){
        // An event made from a CGEvent has no window, so WebKit takes its place on the screen for that in the window
        CGEventRef e=CGEventCreateScrollWheelEvent(NULL,kCGScrollEventUnitPixel,2,[c[@"dy"] intValue],[c[@"dx"] intValue]);
        CGEventSetIntegerValueField(e,kCGScrollWheelEventIsContinuous,1);CGEventSetLocation(e,CGPointMake(at.x,NSScreen.screens[0].frame.size.height-at.y));
        CGEventSetFlags(e,[c[@"mod"] isEqual:@"cmd"]?kCGEventFlagMaskCommand:[c[@"mod"] isEqual:@"ctrl"]?kCGEventFlagMaskControl:(CGEventFlags)0);
        if(c[@"phase"])CGEventSetIntegerValueField(e,kCGScrollWheelEventScrollPhase,[c[@"phase"] intValue]);if(c[@"coast"])CGEventSetIntegerValueField(e,kCGScrollWheelEventMomentumPhase,[c[@"coast"] intValue]);
        CGEventSetTimestamp(e,(CGEventTimestamp)(now*1e9));NSEvent *ev=[NSEvent eventWithCGEvent:e];CFRelease(e);
        BOOL rests=[self.window respondsToSelector:NSSelectorFromString(@"rests:")]&&((BOOL (*)(id,SEL,id))[self.window methodForSelector:NSSelectorFromString(@"rests:")])(self.window,NSSelectorFromString(@"rests:"),ev);if(!rests){[((PenWindow *)self.window).glide observeInput:ev];[self.view scrollWheel:ev];}
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,16*NSEC_PER_MSEC),dispatch_get_main_queue(),^{reply(@YES,nil);});return;
    }
    if([what isEqual:@"pinch"]){
        int n=[c[@"n"] intValue];
        for(int i=0;i<=n+1;i++)dispatch_after(dispatch_time(DISPATCH_TIME_NOW,i*16*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
            QAPinch *e=[QAPinch new];e.qaPhase=i==0?NSEventPhaseBegan:i==n+1?NSEventPhaseEnded:NSEventPhaseChanged;e.qaBy=i==0||i==n+1?0:[c[@"by"] doubleValue];e.qaAt=at;e.qaWindow=self.window;
            [self.window sendEvent:e];if(i==n+1)reply(@YES,nil);
        });
        return;
    }
    if([what isEqual:@"key"]){
        NSEventModifierFlags f=[c[@"mod"] isEqual:@"cmd"]?NSEventModifierFlagCommand:0;NSString *k=c[@"key"];unsigned short code=[k isEqual:@"h"]?4:[k isEqual:@"Escape"]?53:[k isEqual:@"="]?24:[k isEqual:@"-"]?27:29;if(code==53)k=[NSString stringWithFormat:@"%C",(unichar)27];
        for(int up=0;up<2;up++)if(!c[@"only"]||[c[@"only"] intValue]==up)[self qaKey:[NSEvent keyEventWithType:up?NSEventTypeKeyUp:NSEventTypeKeyDown location:at modifierFlags:f timestamp:now windowNumber:win context:nil characters:k charactersIgnoringModifiers:k isARepeat:NO keyCode:code]];
        reply(@YES,nil);return;
    }
    if([what isEqual:@"ink"]){[self.ink qaInk:^(NSDictionary *d){reply(d,nil);} in:c[@"in"]];return;}
    if([what isEqual:@"case"]){reply(NSProcessInfo.processInfo.environment[@"QA_QUIT"]?:@"null",nil);return;}
    // The way out that a user takes, `ms` from now
    if([what isEqual:@"quit"]){double ms=[c[@"ms"] doubleValue];dispatch_after(dispatch_time(DISPATCH_TIME_NOW,ms*NSEC_PER_MSEC),dispatch_get_main_queue(),^{NSLog(@"TEST QUITTING");[NSApp terminate:nil];});reply(@YES,nil);return;}
    if([what isEqual:@"lose"]){[self.ink qaLose];reply(@YES,nil);return;}
    if([what isEqual:@"shot"]){[self.view takeSnapshotWithConfiguration:nil completionHandler:^(NSImage *i,NSError *e){NSBitmapImageRep *b=[NSBitmapImageRep imageRepWithData:i.TIFFRepresentation];[[b representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:c[@"to"] atomically:YES];reply(@YES,nil);}];return;}
    reply(nil,@"unknown");
}
''',1)
s=s.replace('    if([msg.body isKindOfClass:NSString.class]){',"    if([msg.body isKindOfClass:NSDictionary.class]&&msg.body[@\"qa\"]){[self qa:msg.body[@\"qa\"] reply:reply];return;}\n    if([msg.body isKindOfClass:NSString.class]){",1)
p.write_text(s)
