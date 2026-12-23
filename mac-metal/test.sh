#!/bin/bash
set -eu
cd "$(dirname "$0")"
repo="$(cd "${1:-..}" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R . "$tmp/testsource"
cd "$tmp/testsource"
python3 - <<'PY'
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
            [self.window sendEvent:ev];reply(@YES,nil);return;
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
s=s.replace('    [command presentDrawable:surface];','''    if(data && memcmp(data.contents,pieces.data(),bytes)!=0)abort();
    static int frame=0; ++frame;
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
p.write_text(s)
PY
SOTOAN_METAL_TEST=qa bash build.sh "$repo" "$PWD/../qa"
cd ../qa
log="$PWD/smoke-$RANDOM.txt"
open -n -W --stderr "$log" 'SoToan Metal.app'
cat "$log"
grep 'GPU .*pixels=[1-9]' "$log" >/dev/null
grep 'END OK' "$log" >/dev/null
