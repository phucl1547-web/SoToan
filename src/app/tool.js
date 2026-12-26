// The tool in the hand: choosing, lending and giving back, and its pointer
import {feltRing,pointer,ring} from '../cursors.js'
import {dark,base as slate,paint as stick,tone} from '../ground.js'
import {sharpen,soak} from '../pencil.js'
import {stock} from './slide.js'
import {parts} from '../render.js'
import {ready as readySound} from '../sound.js'
import {amp,base,board,book,borrowed,broad,catching,color,covered,dialing,due,fast,figure,flair,foresee,gesture,hand,hauling,holding,inks,lead,
  leadColor,leadSize,leash,lineStyle,list,marker,merging,mode,neat,neatLevel,nibSize,penAfter,penOnly,prefsKey,pressure,put,rubber,scale,scratch,selected,silky,
  since,size,sound,stage,steady,stirred,straight,strength,style,tapping,theirTool,tinted,view,volume,waveBack,wipe,writer,writes,zoomDial} from './state.js'
import {hint,toast} from './panels.js'
import {draw} from './canvas.js'
import {haulTo,upright} from './camera.js'
import {extendAtEnd} from './leaves.js'
import {share} from './pair.js'
import {flight} from './marks.js'
import {controls} from './controls.js'
import {reader} from './reading.js'
import {command} from './commands.js'
export function savePen(){
  try{localStorage.setItem(prefsKey,JSON.stringify({color,marker,size,nibSize,flair,leadColor,leadSize,lead,sound,volume,amp,hand,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,tapping,dialing,zoomDial,waveBack,penAfter,merging,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe,neat,neatLevel}))}
  catch{toast('Không lưu được cài đặt bút cho lần mở sau.')}
  share();prime()
}
// Holding the key of a tool borrows it: letting go brings the last tool back. What is selected stays selected,
// whether it was before or has been chosen meanwhile, until a press beside it.
// A short press changes the tool for good.
export const toolKeys={b:'pen',f:'fountain',e:'erase',v:'select',h:'pan',l:'line',m:'marker',p:'pencil',c:'tape'},brief=250
function haul(e){
  put.stirred=performance.now()
  if(e.pointerType==='touch')return
  put.lately={x:e.clientX,y:e.clientY}
  if(!leash)return
  if(mode!=='pan'||gesture||e.buttons||covered()){leash.x=null;return}
  const h=leash,{clientX:x,clientY:y}=e,pdf=reader.covers(x,y)
  // The hand moves what it is over. From the PDF to the notes, or back, it takes hold anew
  if(h.x!=null&&h.pdf!==undefined&&h.pdf!==pdf){h.x=null;h.at=null}
  h.pdf=pdf
  if(h.x!=null&&pdf){
    reader.push(h.x-x,h.y-y);h.far+=Math.hypot(x-h.x,y-h.y);if(borrowed&&h.far>10)borrowed.used=true
  }else if(h.x!=null){
    put.glide=0;flight.now=null
    // Counted from where the paper should be, as rounding every small step would let it slip under the pointer
    const is=board()?[view.x,view.y]:[stage.scrollLeft,stage.scrollTop],from=hauling||(h.at&&Math.hypot(h.at[0]-is[0],h.at[1]-is[1])*(board()?scale:1)<1.5?h.at:is),k=board()?scale:1
    h.at=[upright()?is[0]:from[0]+(h.x-x)/k,from[1]+(h.y-y)/k];haulTo(...h.at);h.far+=Math.hypot(x-h.x,y-h.y)
    if(h.y>y&&h.far>10)extendAtEnd(h)
    // A short press still picks the hand for good, even if the mouse trembles
    if(borrowed&&h.far>10)borrowed.used=true
  }
  h.x=x;h.y=y
}
export function borrow(id,code,at){
  if(id===mode)return command(id)
  const back=borrowed?.back||{mode,selected,since,writer}
  command(id);if(id==='pan'&&back.selected)setMode(id,back.selected)
  put.borrowed={code,at,back}
}
export function giveBack(){
  if(!borrowed)return
  // What is being drawn or erased is finished first
  if(gesture){borrowed.over=true;return}
  const {back}=borrowed,here=new Set(list()),o=selected||(mode==='select'?null:back.selected);put.borrowed=null
  if(writer!==back.writer){put.writer=back.writer;savePen()}
  const kept=o&&parts(o).every(q=>here.has(q))?o:null
  // The eraser and the laser cannot hold a selection, so then the selection tool stays
  setMode(kept&&!inks(back.mode)?'select':back.mode,kept);put.since=back.since
}
// Keys that were pressed or let go during a gesture count once it is over
export function catchUp(){
  if(gesture)return
  if(borrowed?.over)giveBack()
  if(theirTool){const m=theirTool;put.theirTool='';if(m!==mode)setMode(m)}
  if(due){const d=due;put.due=null;borrow(...d)}
}
// What the selection tool holds once it has chosen something: the pen again if that is wanted. A tool borrowed with
// its key goes back by itself.
export const chooser=()=>mode==='select'&&penAfter&&!borrowed?writer:holding()
// Drop the selection; a tool that writes stays in the hand
export const letGo=()=>setMode(selected&&inks(mode)?mode:writer)
export function setMode(m,o=null){
  if(m!==mode)put.borrowed=null
  // The last 30 seconds are counted back from when the eraser is picked up, not from every touch
  if(m==='erase'&&mode!=='erase')put.since=Date.now()-30000
  // Known before it is stored, as storing also tells the other half which tool is in the hand
  const other=m!==mode;put.mode=m
  if(writes(m)&&m!==writer){put.writer=m;savePen()}
  else if(other)queueMicrotask(share)
  put.selected=o;put.rotate=false;put.construction='';put.picks=[];put.doomed=null;hint('')
  controls();cursor();draw();prime()
}
// What the first stroke with a tool would otherwise wait for is made in quiet moments: the sound of the paper, the
// grains of the pencil and the chalk of this colour
let priming=0
const atLeisure=window.requestIdleCallback?f=>requestIdleCallback(f):f=>setTimeout(f,80)
export function prime(){
  const turn=++priming;let heard=false
  atLeisure(function next(){
    if(turn!==priming||!book)return
    if(gesture||performance.now()-stirred<200)return void setTimeout(()=>atLeisure(next),250)
    let more=false
    if(sound&&!heard){readySound();heard=more=true}
    else if(mode==='pencil')more=sharpen(base.getContext('2d'),lead/100,tone(leadColor),slate())
    else if(dark()&&inks(mode))stick(base.getContext('2d'),tinted())
    // The covers on the shelf need the grain too, and a board that moves its tiles
    if(more||soak()||stock())atLeisure(next)
  })
}
export let gripped=''
const grips={move:'move',turn:'grab',rotate:'grab',point:'pointer',resize:'nwse-resize',strip:'pointer'}
export function cursor(on=''){
  gripped=on
  const v=on?grips[on]:mode==='space'?'ns-resize':mode==='pan'?leash?'grabbing':'grab':mode==='select'?'default':mode==='tape'?'crosshair'
    :mode==='erase'?rubber==='part'?(dark()?feltRing:ring)(wipe):pointer(rubber==='trim'?'scissors':dark()?'felt':'eraser')
    :mode==='marker'?pointer('marker',tone(marker)):mode==='laser'?pointer('laser'):pointer(mode==='fountain'||mode==='pencil'?mode:'pen',tone(tinted()))
  stage.style.setProperty('--cursor',v)
}

// What this module waits for
export function listen(){
  document.addEventListener('pointermove',haul);
  document.documentElement.addEventListener('pointerleave',()=>{put.lately=null;if(leash)leash.x=null})
}
