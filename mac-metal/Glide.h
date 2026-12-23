#import <WebKit/WebKit.h>

// Moves the paper with the hand between two pictures of the page.
@interface Glide : NSObject <WKScriptMessageHandlerWithReply>
@property (nonatomic,readonly) BOOL gliding;
- (instancetype)initWithWeb:(WKWebView *)web;
- (void)observeInput:(NSEvent *)event;
- (void)stop;
@end
