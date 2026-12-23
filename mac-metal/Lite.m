#import "Ink.h"
#import "Glide.h"
#import "Glass.h"
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

// WebKit keeps hit testing, capture and gesture ownership. Only the active
// handwriting stroke receives native drag samples. All events still reach WebKit.
@interface PenWindow : NSWindow
@property(nonatomic,weak) Ink *inkLayer;
@property(nonatomic,weak) Glide *glide;
@property(nonatomic,weak) WKWebView *web;
@end
@implementation PenWindow {double pinched;NSPoint pinchedAt;BOOL telling,rolling,resting;NSTimeInterval rolled;}
// Paper that still rolls when the pen comes down would slide away below it, so a press ends the scrolling, like a finger
// on the trackpad does. WebKit is told that it is over, and hears nothing more of it until the next one begins.
- (BOOL)rests:(NSEvent *)event {
    const NSEventPhase begun=NSEventPhaseBegan|NSEventPhaseMayBegin,over=NSEventPhaseEnded|NSEventPhaseCancelled;
    if(event.type==NSEventTypeLeftMouseDown){resting=rolling&&event.timestamp-rolled<.15;return NO;}
    if(event.type!=NSEventTypeScrollWheel)return NO;
    if(event.phase&begun||(!event.phase&&!event.momentumPhase))resting=NO;
    if(!resting){rolling=(event.phase||event.momentumPhase)&&!(event.momentumPhase&over);rolled=event.timestamp;return NO;}
    return YES;
}
- (NSEvent *)lastRoll:(NSEvent *)event {
    CGEventRef e=CGEventCreateCopy(event.CGEvent);if(!e)return nil;
    for(CGEventField f:{kCGScrollWheelEventDeltaAxis1,kCGScrollWheelEventDeltaAxis2,kCGScrollWheelEventPointDeltaAxis1,kCGScrollWheelEventPointDeltaAxis2,kCGScrollWheelEventFixedPtDeltaAxis1,kCGScrollWheelEventFixedPtDeltaAxis2})CGEventSetIntegerValueField(e,f,0);
    if(event.momentumPhase)CGEventSetIntegerValueField(e,kCGScrollWheelEventMomentumPhase,kCGMomentumScrollPhaseEnd);else CGEventSetIntegerValueField(e,kCGScrollWheelEventScrollPhase,kCGScrollPhaseEnded);
    NSEvent *end=[NSEvent eventWithCGEvent:e];CFRelease(e);return end;
}
- (void)sendEvent:(NSEvent *)event {
    if([self rests:event]){
        if(rolling){rolling=NO;if(NSEvent *end=[self lastRoll:event])[super sendEvent:end];}
        return;
    }
    [self.inkLayer observeInput:event];
    [self.glide observeInput:event];
    if(event.type==NSEventTypeMagnify&&self.web){[self pinch:event];return;}
    [super sendEvent:event];
}
// Two notebooks side by side are a page and a frame in it. After a pinch in the frame WebKit reports the next one in the
// page with a scale of 0 and no zoom at all, so pinches are read here and the page finds out which half they are over.
- (void)pinch:(NSEvent *)event {
    if(event.phase==NSEventPhaseBegan||!pinched)pinched=1;
    pinched*=fmax(.5,1+event.magnification);
    NSPoint at=[self.web convertPoint:event.locationInWindow fromView:nil];
    pinchedAt=NSMakePoint(at.x,self.web.isFlipped?at.y:self.web.bounds.size.height-at.y);
    [self tellPinch];
}
// One step at a time. What comes in the meantime is told together
- (void)tellPinch {
    if(telling||pinched==1)return;
    telling=YES;NSDictionary *m=@{@"x":@(pinchedAt.x),@"y":@(pinchedAt.y),@"k":@(pinched)};pinched=1;
    __weak PenWindow *me=self;
    [self.web callAsyncJavaScript:@"window.pinchAt?.(x,y,k)" arguments:m inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id ok,NSError *err){
        PenWindow *w=me;if(!w)return;
        w->telling=NO;[w tellPinch];
    }];
}
@end

@interface Lite : NSObject <NSApplicationDelegate, NSWindowDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandlerWithReply>
@property NSWindow *window;
@property WKWebView *view;
@property BOOL saving;
@property Ink *ink;
@property Glide *glide;
@property Glass *glass;
@end
@implementation Lite
- (void)applicationDidFinishLaunching:(NSNotification *)note {
    NSMenu *bar = [NSMenu new];
    NSMenu *app = [NSMenu new];
    [bar addItemWithTitle:@"" action:NULL keyEquivalent:@""].submenu = app;
    [app addItemWithTitle:@"Ẩn Sổ Toán Metal" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItemWithTitle:@"Thoát Sổ Toán Metal" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenu *edit = [[NSMenu alloc] initWithTitle:@"Chỉnh sửa"];
    [bar addItemWithTitle:@"" action:NULL keyEquivalent:@""].submenu = edit;
    [edit addItemWithTitle:@"Cắt" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Sao chép" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Dán" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Chọn tất cả" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSApp.mainMenu = bar;
    WKWebViewConfiguration *cfg = [WKWebViewConfiguration new];
    [cfg.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"saveFile"];
    NSRect rect=NSMakeRect(0,0,1120,740);
    self.window=[[PenWindow alloc] initWithContentRect:rect styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskResizable|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"Sổ Toán Metal";
    self.window.delegate=self;
    self.window.minSize=NSMakeSize(660,460);
    self.view=[[WKWebView alloc] initWithFrame:rect configuration:cfg];
    self.view.UIDelegate=self;
    self.view.navigationDelegate=self;
    ((PenWindow *)self.window).web=self.view;
    NSView *root=[[NSView alloc] initWithFrame:rect];
    self.window.contentView=root;
    self.view.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;
    [root addSubview:self.view];
    id<MTLDevice> gpu=MTLCreateSystemDefaultDevice();
    if(gpu){
        self.ink=[[Ink alloc] initWithFrame:rect device:gpu];
        if([self.ink setup]){
            self.ink.web=self.view;
            ((PenWindow *)self.window).inkLayer=self.ink;
            [root addSubview:self.ink positioned:NSWindowAbove relativeTo:self.view];
            [cfg.userContentController addScriptMessageHandlerWithReply:self.ink contentWorld:WKContentWorld.pageWorld name:@"metalInk"];
        } else self.ink=nil;
    }
    self.glide=[[Glide alloc] initWithWeb:self.view];
    ((PenWindow *)self.window).glide=self.glide;
    [cfg.userContentController addScriptMessageHandlerWithReply:self.glide contentWorld:WKContentWorld.pageWorld name:@"glide"];
    self.glass=[[Glass alloc] initWithWeb:self.view];
    [cfg.userContentController addScriptMessageHandlerWithReply:self.glass contentWorld:WKContentWorld.pageWorld name:@"glass"];
    [self.window center];
    [self.window makeKeyAndOrderFront:nil];
    [self.window makeFirstResponder:self.view];
    NSURL *dir=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"app"];
    [self.view loadFileURL:[dir URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:dir];
}
- (void)webView:(WKWebView *)v decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))done {
    NSURL *page=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"app/index.html"];
    done(a.request.URL.isFileURL && [a.request.URL.path isEqual:page.path] ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)v runOpenPanelWithParameters:(WKOpenPanelParameters *)params initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(NSArray<NSURL *> *))done {
    NSOpenPanel *panel=[NSOpenPanel openPanel];
    panel.allowsMultipleSelection=params.allowsMultipleSelection;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){done(result==NSModalResponseOK?panel.URLs:nil);}];
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)msg replyHandler:(void (^)(id, NSString *))reply {
    if(!msg.frameInfo.mainFrame || ![msg.body isKindOfClass:NSDictionary.class] || self.saving){reply(nil,@"Đang bận");return;}
    NSString *name=msg.body[@"name"], *data=msg.body[@"data"];
    if(![name isKindOfClass:NSString.class] || ![data isKindOfClass:NSString.class] || ![@[@"sotoan",@"png",@"pdf"] containsObject:name.pathExtension]){reply(nil,@"Tệp không hợp lệ");return;}
    NSData *bytes=[[NSData alloc] initWithBase64EncodedString:data options:0];
    if(!bytes.length){reply(nil,@"Tệp rỗng");return;}
    self.saving=YES;
    NSSavePanel *panel=[NSSavePanel savePanel];panel.nameFieldStringValue=name.lastPathComponent;
    [panel beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse result){
        NSError *err=nil;
        if(result==NSModalResponseOK) [bytes writeToURL:panel.URL options:NSDataWritingAtomic error:&err];
        self.saving=NO;
        if(err) [NSApp presentError:err];
        reply(@(result==NSModalResponseOK && !err),err.localizedDescription);
    }];
}
// A page that is opened again counts its strokes from the start
- (void)webView:(WKWebView *)v didCommitNavigation:(WKNavigation *)n {[self.ink resetInk];}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view {
    [self.ink resetInk];
    [self.glide stop];
    [self.glass clear];
    [view reload];
}
- (BOOL)windowShouldClose:(NSWindow *)sender { [NSApp terminate:nil];return NO; }
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)sender {
    if(self.saving)return NSTerminateCancel;
    [self.view callAsyncJavaScript:@"return window.prepareToQuit ? await window.prepareToQuit() : true" arguments:@{} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id ok, NSError *err){
        BOOL exitNow=[ok boolValue] && !err;
        if(!exitNow){
            NSAlert *a=[NSAlert new];a.messageText=@"Sổ có thể chưa lưu xong.";
            a.informativeText=@"Hãy đợi thao tác hoàn tất hoặc xuất bản sao .sotoan trước khi thoát.";
            [a addButtonWithTitle:@"Quay lại"];[a addButtonWithTitle:@"Vẫn thoát"];
            exitNow=[a runModal]==NSAlertSecondButtonReturn;
        }
        [NSApp replyToApplicationShouldTerminate:exitNow];
    }];
    return NSTerminateLater;
}
@end
int main(void){
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
        Lite *delegate=[Lite new];NSApp.delegate=delegate;[NSApp run];
    }
    return 0;
}
