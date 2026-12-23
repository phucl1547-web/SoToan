// Only in the Metal app. WebKit may show a new picture of the page as rarely as 30 times a second, as it does while the
// Mac saves power, but the app can move a finished picture at any time. So while the paper is in the hand, mac-metal/
// Glide.mm moves it on from where this page last put it to where the hand is. What this page has to tell it is how far it
// has come, and that has to reach the screen together with the picture: an empty element inside the paper carries it as
// its position. In every browser nothing here does anything.
const mac=window.webkit?.messageHandlers?.glide,bridge=window===window.top&&mac
// The picture of a board reaches `hem` CSS pixels beyond the window on every side, so no gap opens at the edge. The page
// itself moves it by up to `room` before it draws again, and the rest is for the app
export const hem=mac?192:0,room=104
const reach=hem-room
const gone=[0,0],tell=m=>bridge.postMessage(m).catch(()=>{})
let mark=null
// The hand has moved the paper of a board by this much
export function carry(dx,dy){gone[0]+=dx;gone[1]+=dy}
// A new picture of the board is ready
export function tag(paper){
  if(!bridge)return
  if(!mark){mark=document.createElement('i');mark.id='ferry';mark.setAttribute('aria-hidden','true');mark.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;pointer-events:none;will-change:transform';paper.append(mark)}
  mark.style.transform=`translate3d(${gone[0]}px,${gone[1]}px,0)`
}
// Taken in the hand at (x, y): a board, or pages that scroll in `stage`
export function hold(x,y,stage){
  if(bridge)tell(stage?{pages:true,x,y,left:stage.scrollLeft,top:stage.scrollTop,right:stage.scrollWidth-stage.clientWidth,bottom:stage.scrollHeight-stage.clientHeight}:{hem:reach,x,y,left:gone[0],top:gone[1]})
}
export function drop(){if(bridge)tell({drop:true})}
// Two fingers on the trackpad. The time says which movements are already part of `gone`
export function roll(e){if(bridge&&!e.deltaMode)tell({hem:reach,wheel:performance.timeOrigin+e.timeStamp,left:gone[0],top:gone[1]})}
