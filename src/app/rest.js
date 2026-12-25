// A few seconds after the last movement, memory that only served the movement is given back: spare canvases here, and what
// the graphics process of the browser has put by. That is most of what the app takes beyond what is on the screen, and a
// lesson that is shared needs it for the call. Nothing that can be seen is touched, and nothing runs while nobody moves.
import {app,blurry,gesture,pending,selected,mode} from './state.js'
import {freeStills} from './leaves.js'
import {freeTiles,readyRound} from './slide.js'
import {freeWet} from './wet.js'
const after=3500
let last=0,timer=0,round=0,soon=450
export const quiet=()=>performance.now()-last
const still=()=>!gesture&&!selected&&!blurry&&!pending&&!document.hidden&&performance.now()-last>=soon-50
function ready(){
  const left=soon-(performance.now()-last);round=0
  if(left>50)round=setTimeout(ready,left);else readyRound(still)
}
function look(){
  const left=after-(performance.now()-last);timer=0
  if(!document.hidden&&(gesture||left>50))return void(timer=setTimeout(look,Math.max(left,400)))
  freeStills();freeTiles();freeWet()
  globalThis.sotoanMac?.tidy?.()
}
export function listen(){
  const stir=e=>{last=performance.now();soon=!e||e.type==='wheel'||mode==='pan'?450:1500;timer||=setTimeout(look,after);if(app.ahead)round||=setTimeout(ready,soon)},o={capture:true,passive:true}
  for(const e of ['pointermove','pointerdown','wheel','keydown','scroll'])addEventListener(e,stir,o)
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);look()}});stir()
}
