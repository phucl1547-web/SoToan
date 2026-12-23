#import "Glide.h"
#import <QuartzCore/QuartzCore.h>
#include <deque>

// While the Mac saves power WebKit shows a new picture of the page only 30 times a
// second. Its layers live in this process, though, and may be moved for every frame of
// the screen. While the paper is in the hand, it is shifted here by the difference
// between where the hand is and where the page last put it. That place is read from the
// layers themselves (the element #ferry, or the scroll position), so it always belongs to
// the picture on screen. WebKit's layers are found by name. If a later system names
// them differently, nothing is found and the page moves on its own, as before.
struct Roll {double at; CGPoint sum;};
static NSTimeInterval clockNow(){return NSProcessInfo.processInfo.systemUptime;}

@implementation Glide {
    __weak WKWebView *web;
    CFRunLoopObserverRef observer;
    NSHashTable<CALayer *> *movers;
    __weak CALayer *place;
    BOOL active, pages, wheel, held, pressed;
    NSPoint pointer;
    CGPoint from, start, end, hand, aim;
    double hem;
    NSTimeInterval last;
    std::deque<Roll> rolls;
    CGPoint rolled;
}
- (instancetype)initWithWeb:(WKWebView *)view {
    if(!(self=[super init]))return nil;
    web=view;
    movers=[NSHashTable weakObjectsHashTable];
    __weak Glide *me=self;
    // After WebKit has put a new picture in place, and before Core Animation shows it
    observer=CFRunLoopObserverCreateWithHandler(NULL,kCFRunLoopBeforeWaiting|kCFRunLoopExit,true,1000000,^(CFRunLoopObserverRef o,CFRunLoopActivity a){[me shift];});
    CFRunLoopAddObserver(CFRunLoopGetMain(),observer,kCFRunLoopCommonModes);
    return self;
}
- (BOOL)gliding {return active&&held&&movers.count>0;}
- (void)dealloc {CFRunLoopObserverInvalidate(observer);CFRelease(observer);}
// The other half of a split window is a frame with a stage and scrollers of its own, often of the same size. It has its
// own layers inside that of the frame, and none of them may move along.
static BOOL otherHalf(CALayer *layer){return [layer.name containsString:@"id='pane'"];}
static CALayer *named(CALayer *layer,NSString *name){
    if(otherHalf(layer))return nil;
    if([layer.name containsString:name])return layer;
    for(CALayer *l in layer.sublayers)if(CALayer *hit=named(l,name))return hit;
    return nil;
}
// The other layers inside the pages each hang in a copy of the scroller
- (void)followers:(CALayer *)layer size:(CGSize)size {
    if(otherHalf(layer))return;
    for(CALayer *l in layer.sublayers){
        if([l.name isEqual:@"scrolling proxy"]&&CGSizeEqualToSize(layer.bounds.size,size)&&CGPointEqualToPoint(l.bounds.origin,place.bounds.origin))[movers addObject:layer];
        else [self followers:l size:size];
    }
}
- (BOOL)find {
    [movers removeAllObjects];place=nil;
    if(pages){
        CALayer *stage=named(web.layer,@"id='stage'");
        place=named(stage,@"scroll container");
        if(!place)return NO;
        [movers addObject:place];
        [self followers:web.layer size:place.bounds.size];
    }else{
        place=named(web.layer,@"id='ferry'");
        CALayer *paper=place.superlayer;
        while(paper&&![paper.name containsString:@"id='paper'"])paper=paper.superlayer;
        if(!paper)return NO;
        [movers addObject:paper];
    }
    return YES;
}
- (void)move:(CGPoint)by {
    CATransform3D t=CATransform3DMakeTranslation(by.x,by.y,0);
    [CATransaction begin];
    [CATransaction setDisableActions:YES];
    for(CALayer *l in movers)if(!CATransform3DEqualToTransform(l.sublayerTransform,t))l.sublayerTransform=t;
    [CATransaction commit];
}
- (void)stop {
    if(!active)return;
    [self move:CGPointZero];
    active=held=NO;
}
- (void)shift {
    if(!active)return;
    CALayer *at=place;
    // WebKit has made its layers anew
    if((!at||!at.superlayer)&&!([self find]&&(at=place))){[self stop];return;}
    if(wheel&&held&&clockNow()-last>.1)held=NO;
    CGPoint by;
    if(pages){
        CGPoint now=at.bounds.origin;
        CGPoint to={MAX(0,MIN(end.x,start.x+from.x-hand.x)),MAX(0,MIN(end.y,start.y+from.y-hand.y))};
        by={now.x-to.x,now.y-to.y};
    }else{
        CATransform3D t=at.transform;
        by={aim.x-t.m41,aim.y-t.m42};
    }
    double k=web.window.backingScaleFactor?:1;
    by={round(by.x*k)/k,round(by.y*k)/k};
    // Let go: the page arrives at the same place a moment later
    if(!held&&((fabs(by.x)<1&&fabs(by.y)<1)||clockNow()-last>.15)){[self stop];return;}
    if(!pages)by={MAX(-hem,MIN(hem,by.x)),MAX(-hem,MIN(hem,by.y))};
    [self move:by];
}
// Nothing else may happen after the last movement, so look once more
- (void)settleSoon {
    last=clockNow();
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,170*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self shift];});
}
- (void)observeInput:(NSEvent *)event {
    if(event.type==NSEventTypeScrollWheel){
        if(!event.hasPreciseScrollingDeltas||event.modifierFlags&(NSEventModifierFlagShift|NSEventModifierFlagControl|NSEventModifierFlagCommand))return;
        CGPoint d={event.scrollingDeltaX,event.scrollingDeltaY};
        rolled={rolled.x+d.x,rolled.y+d.y};
        rolls.push_back({event.timestamp,rolled});
        if(rolls.size()>64)rolls.pop_front();
        if(active&&wheel&&held){aim={aim.x+d.x,aim.y+d.y};[self shift];}
        return;
    }
    switch(event.type){
        case NSEventTypeLeftMouseDown:case NSEventTypeOtherMouseDown:
            pressed=YES;pointer=event.locationInWindow;
            // Whatever is written now belongs to the place that the page knows. The picture may still arrive there
            if(active&&held){held=NO;[self settleSoon];}
            return;
        case NSEventTypeLeftMouseUp:case NSEventTypeOtherMouseUp:
            pressed=NO;
            if(active&&!wheel&&held){held=NO;[self settleSoon];}
            return;
        case NSEventTypeLeftMouseDragged:case NSEventTypeOtherMouseDragged:
            pointer=event.locationInWindow;
            if(active&&!wheel&&held){[self reach];[self shift];}
        default:return;
    }
}
- (void)reach {
    NSPoint at=[web convertPoint:pointer fromView:nil];
    hand={at.x,web.isFlipped?at.y:web.bounds.size.height-at.y};
    aim={start.x+hand.x-from.x,start.y+hand.y-from.y};
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id, NSString *))reply {
    reply(@YES,nil);
    NSDictionary *m=msg.body;
    if(!msg.frameInfo.mainFrame||![m isKindOfClass:NSDictionary.class])return;
    for(id v in m.allValues)if(![v isKindOfClass:NSNumber.class]||!isfinite([v doubleValue]))return;
    auto n=[&](NSString *key){return [m[key] doubleValue];};
    if(m[@"drop"]){
        if(active&&!wheel&&held){held=NO;[self settleSoon];}
        return;
    }
    if(m[@"wheel"]){
        if(pressed||(active&&!wheel&&held))return;
        // Which movement was the last one the page knew of?
        double at=n(@"wheel")/1000-NSDate.date.timeIntervalSince1970+clockNow(),best=.004;
        const Roll *hit=nullptr;
        for(const auto &r:rolls)if(fabs(r.at-at)<best){best=fabs(r.at-at);hit=&r;}
        if(!hit)return;
        if(active&&!wheel)[self stop];
        pages=NO;hem=n(@"hem");
        if(!active&&![self find])return;
        aim={n(@"left")+rolled.x-hit->sum.x,n(@"top")+rolled.y-hit->sum.y};
        active=wheel=held=YES;
        [self settleSoon];[self shift];
        return;
    }
    [self stop];
    if(!pressed)return;
    pages=[m[@"pages"] boolValue];wheel=NO;hem=n(@"hem");
    if(![self find])return;
    from={n(@"x"),n(@"y")};start={n(@"left"),n(@"top")};end={n(@"right"),n(@"bottom")};
    [self reach];
    active=held=YES;
    [self shift];
}
@end
