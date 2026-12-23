#import <WebKit/WebKit.h>

// Bends the light at the rim of the glass panes in the window server, as Chromium does with its SVG filter.
@interface Glass : NSObject <WKScriptMessageHandlerWithReply>
- (instancetype)initWithWeb:(WKWebView *)web;
- (void)clear;
@end
