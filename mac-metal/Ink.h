#import <MetalKit/MetalKit.h>
#import <WebKit/WebKit.h>

@interface Ink : MTKView <WKScriptMessageHandlerWithReply>
@property (nonatomic,weak) WKWebView *web;
- (void)observeInput:(NSEvent *)event;
- (BOOL)setup;
- (void)resetInk;
@end
