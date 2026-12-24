// Only for app.test.cjs, loaded into its copy of the app: presses the mouse at a place in the window the way macOS does, so
// that what moves the window and what reaches the page can be told apart. It does not touch the pointer on the screen.
#import <Cocoa/Cocoa.h>
static void press(NSString *dir){
  NSString *file=[dir stringByAppendingPathComponent:@"press"],*text=[NSString stringWithContentsOfFile:file encoding:NSUTF8StringEncoding error:nil];
  if(!text.length)return;
  [[NSFileManager defaultManager] removeItemAtPath:file error:nil];
  NSArray<NSString *> *at=[text componentsSeparatedByString:@" "];NSWindow *win=nil;
  for(NSWindow *w in NSApp.windows)if(w.visible&&w.frame.size.height>200)win=w;
  NSPoint p=NSMakePoint(at[0].doubleValue,win.frame.size.height-at[1].doubleValue);
  NSString *hit=NSStringFromClass([win.contentView.superview hitTest:p].class);BOOL page=[hit hasPrefix:@"RenderWidget"];
  // Pressing a handle would start moving the window and wait for the real mouse
  if(page)for(NSNumber *type in @[@(NSEventTypeLeftMouseDown),@(NSEventTypeLeftMouseUp)])[win sendEvent:[NSEvent mouseEventWithType:type.unsignedIntegerValue location:p modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:win.windowNumber context:nil eventNumber:1 clickCount:1 pressure:1]];
  // Two presses on a handle, with both releases waiting already, so that nothing starts to follow the real mouse
  NSString *twice=[dir stringByAppendingPathComponent:@"twice"];
  if(!page&&[[NSFileManager defaultManager] fileExistsAtPath:twice]){
    [[NSFileManager defaultManager] removeItemAtPath:twice error:nil];
    for(int n=1;n<=2;n++){
      NSEvent *(^make)(NSEventType)=^(NSEventType type){return [NSEvent mouseEventWithType:type location:p modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime windowNumber:win.windowNumber context:nil eventNumber:n clickCount:n pressure:1];};
      [NSApp postEvent:make(NSEventTypeLeftMouseUp) atStart:NO];[win sendEvent:make(NSEventTypeLeftMouseDown)];
    }
  }
  // Where macOS really draws the red button, which is not always where the app asked for it
  NSButton *red=[win standardWindowButton:NSWindowCloseButton];NSRect r=[red convertRect:red.bounds toView:nil];
  [[NSString stringWithFormat:@"%g %g %d",r.origin.x,win.frame.size.height-NSMaxY(r),!red.hiddenOrHasHiddenAncestor] writeToFile:[dir stringByAppendingPathComponent:@"red"] atomically:YES encoding:NSUTF8StringEncoding error:nil];
  [(page?@"page":@"window") writeToFile:[dir stringByAppendingPathComponent:@"pressed"] atomically:YES encoding:NSUTF8StringEncoding error:nil];
}
__attribute__((constructor)) static void begin(void){
  NSString *dir=NSProcessInfo.processInfo.environment[@"SOTOAN_CLICKS"];
  if(!dir||[NSProcessInfo.processInfo.arguments.description containsString:@"--type="])return;
  static dispatch_source_t timer;timer=dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER,0,0,dispatch_get_main_queue());
  dispatch_source_set_timer(timer,dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),20*NSEC_PER_MSEC,NSEC_PER_MSEC);
  dispatch_source_set_event_handler(timer,^{press(dir);});dispatch_resume(timer);
}
