#import "Glass.h"
#import <QuartzCore/QuartzCore.h>
#import <ImageIO/ImageIO.h>
#import <objc/message.h>

// WebKit draws `backdrop-filter: blur() …` with a backdrop layer of Core Animation in this process, but does nothing for
// a filter with a lens in it. Core Animation has the same lens under the name displacementMap: for each spot it looks
// `inputAmount` × (colour − `inputOffset`) × blue away. So the blur of WebKit is exchanged for the lens and a blur that
// spares the rim. The window server then does all of it for every picture by itself, and the page has nothing to draw.
// None of this is public. If a filter or a layer is not there, the page is told so and cuts the rim itself, see glass.js.
static NSString *const mark=@"sotoan";

@interface Pane : NSObject {
@public
    NSArray *filters;
    NSArray *made;
    __weak CALayer *layer;
    CGFloat width;
}
@end
@implementation Pane
@end

@implementation Glass {
    __weak WKWebView *web;
    CFRunLoopObserverRef observer;
    // By half ("0" the window, "1" the frame in it) and name
    NSMutableDictionary<NSString *,Pane *> *panes;
    NSTimeInterval until;
}
static id filter(NSString *type){
    Class c=NSClassFromString(@"CAFilter");SEL make=NSSelectorFromString(@"filterWithType:");
    if(![c respondsToSelector:make])return nil;
    return ((id(*)(id,SEL,id))objc_msgSend)(c,make,type);
}
static id picture(id url){
    if(![url isKindOfClass:NSString.class]||![url hasPrefix:@"data:image/png;base64,"]||[url length]>4000000)return nil;
    NSData *data=[[NSData alloc] initWithBase64EncodedString:[url substringFromIndex:22] options:0];if(!data)return nil;
    CGImageSourceRef s=CGImageSourceCreateWithData((__bridge CFDataRef)data,NULL);if(!s)return nil;
    CGImageRef im=CGImageSourceCreateImageAtIndex(s,0,NULL);CFRelease(s);return (__bridge_transfer id)im;
}
- (instancetype)initWithWeb:(WKWebView *)view {
    if(!(self=[super init]))return nil;
    web=view;panes=[NSMutableDictionary new];
    __weak Glass *me=self;
    // WebKit sets its own filters again when a pane changes. This comes after that and before anything is shown
    observer=CFRunLoopObserverCreateWithHandler(NULL,kCFRunLoopBeforeWaiting|kCFRunLoopExit,true,1000001,^(CFRunLoopObserverRef o,CFRunLoopActivity a){[me grind];});
    CFRunLoopAddObserver(CFRunLoopGetMain(),observer,kCFRunLoopCommonModes);
    return self;
}
- (void)dealloc {CFRunLoopObserverInvalidate(observer);CFRelease(observer);}
- (void)clear {[panes removeAllObjects];}
static void gather(CALayer *l,BOOL inner,NSMutableArray<CALayer *> *own,NSMutableArray<CALayer *> *other){
    if([l.name containsString:@"id='pane'"])inner=YES;
    if([l.name isEqual:@"backdrop"])[inner?other:own addObject:l];
    for(CALayer *k in l.sublayers)gather(k,inner,own,other);
}
static BOOL fits(NSString *id,NSString *name){
    if([id isEqual:@"lens"])return [name containsString:@"class='strip"];
    if([id isEqual:@"lens2"])return [name containsString:@"id='dock'"];
    if([id hasPrefix:@"lid"])return [name containsString:@"class='lid"];
    if([id isEqual:@"leaves-glass"])return [name containsString:@" ASIDE "];
    return NO;
}
- (void)find {
    NSMutableArray<CALayer *> *halves[2]={[NSMutableArray new],[NSMutableArray new]};
    gather(web.layer,NO,halves[0],halves[1]);
    NSMutableSet *used=[NSMutableSet new];
    for(NSString *key in [panes.allKeys sortedArrayUsingSelector:@selector(compare:)]){
        Pane *p=panes[key];NSString *id=[key substringFromIndex:1];CALayer *best=nil;
        for(CALayer *l in halves[[key hasPrefix:@"1"]])
            if(![used containsObject:l]&&fits(id,l.superlayer.name)&&(!best||fabs(l.bounds.size.width-p->width)<fabs(best.bounds.size.width-p->width)-.5))best=l;
        if(best)[used addObject:best];
        p->layer=best;
    }
}
static BOOL ours(CALayer *l,Pane *p){return l.filters.count&&l.filters.firstObject==p->made.firstObject;}
- (void)grind {
    if(!panes.count)return;
    BOOL lost=NO;for(Pane *p in panes.allValues)if(!p->layer.superlayer)lost=YES;
    if(lost&&NSProcessInfo.processInfo.systemUptime<until)[self find];
    for(Pane *p in panes.allValues){
        CALayer *l=p->layer;if(!l||ours(l,p))continue;
        // What WebKit wants besides the blur, brighter and more colourful, stays
        NSMutableArray *all=[p->filters mutableCopy];
        for(id f in l.filters)if(![[f valueForKey:@"type"] isEqual:@"gaussianBlur"]&&![[f valueForKey:@"name"] isEqual:mark])[all addObject:f];
        [CATransaction begin];[CATransaction setDisableActions:YES];l.filters=all;[CATransaction commit];
        // The layer keeps copies of its own
        p->made=l.filters;
    }
}
- (void)drop:(NSString *)key {
    // Another look: WebKit sets the filters of that one itself, unless it is only the blur that comes back
    Pane *p=panes[key];CALayer *l=p->layer;[panes removeObjectForKey:key];
    if(l&&ours(l,p)){NSMutableArray *rest=[NSMutableArray new];for(id f in l.filters)if(![[f valueForKey:@"name"] isEqual:mark])[rest addObject:f];
        id blur=filter(@"gaussianBlur");[blur setValue:@9 forKey:@"inputRadius"];[blur setValue:@YES forKey:@"inputNormalizeEdges"];if(blur)[rest insertObject:blur atIndex:0];l.filters=rest;}
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id, NSString *))reply {
    NSDictionary *m=msg.body;if(![m isKindOfClass:NSDictionary.class]){reply(nil,@"Invalid glass");return;}
    NSString *half=msg.frameInfo.mainFrame?@"0":@"1",*name=m[@"id"];
    until=NSProcessInfo.processInfo.systemUptime+1;
    if([name isKindOfClass:NSString.class]&&name.length<20){
        NSString *key=[half stringByAppendingString:name];
        if(m[@"off"])[self drop:key];
        else if(m[@"map"]){
            double v[3];int i=0;for(NSString *k in @[@"bend",@"frost",@"w"]){id n=m[k];if(![n isKindOfClass:NSNumber.class]||!isfinite([n doubleValue])){reply(nil,@"Invalid glass");return;}v[i++]=[n doubleValue];}
            id map=picture(m[@"map"]),mask=picture(m[@"mask"]),bend=filter(@"displacementMap"),frost=filter(@"variableBlur");
            if(!map||!mask||!bend||!frost){reply(@NO,nil);return;}
            @try{
                [bend setValue:map forKey:@"inputMaskImage"];[bend setValue:@(v[0]*2) forKey:@"inputAmount"];[bend setValue:[NSValue valueWithPoint:NSMakePoint(.5,.5)] forKey:@"inputOffset"];[bend setValue:mark forKey:@"name"];
                [frost setValue:mask forKey:@"inputMaskImage"];[frost setValue:@(v[1]) forKey:@"inputRadius"];[frost setValue:@YES forKey:@"inputNormalizeEdges"];[frost setValue:mark forKey:@"name"];
            }@catch(NSException *e){reply(@NO,nil);return;}
            Pane *p=panes[key]?:(panes[key]=[Pane new]);p->filters=@[bend,frost];p->made=nil;p->width=v[2];
        }
    }
    // Which of the panes of this half are bent now
    [self find];[self grind];
    NSMutableArray *on=[NSMutableArray new];for(NSString *k in panes){Pane *p=panes[k];if([k hasPrefix:half]&&p->layer&&ours(p->layer,p))[on addObject:[k substringFromIndex:1]];}
    reply(on,nil);
}
@end
