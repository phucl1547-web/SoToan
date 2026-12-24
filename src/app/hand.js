// The hand held by its key, its wheel of sizes, and gliding
import {zoomWheel} from '../handwheel.js'
import {still as calm} from '../motion.js'
import {tick} from '../sound.js'
import {pane} from '../split.js'
import {spread} from '../stabilizer.js'
import {waving} from '../wave.js'
import {$,board,borrowed,busy,clamp,construction,covered,gesture,glide,ico,lately,leash,leaves,mode,put,seat,sound,stage,update,view,volume,waveBack,
  writer,writes,zoom,zoomDial} from './state.js'
import {close,toast} from './panels.js'
import {unroll} from './canvas.js'
import {allOf,arrive,farthest,leastPage,scrollView,upright} from './camera.js'
import {extendAtEnd,lookSoon,magnify} from './leaves.js'
import {halves,tell} from './pair.js'
import {catchUp,cursor,giveBack,setMode} from './tool.js'
import {flight,fly} from './marks.js'
import {reader} from './reading.js'
import {follow,land,soften,touches,write,xy} from './writing.js'
import {previewSpace} from './spacing-gesture.js'
import {endGesture,reached,stretch,wheel} from './selecting.js'
function flick(g,now){
  const sideways=g.sideways,recent=g.path.filter(q=>now-q[1]<90)
  if(recent.length<2)return
  const [a,b]=[recent[0],recent.at(-1)]
  const speed=k=>(a[k]-b[k])/Math.max(1,b[1]-a[1]),free=board()
  let v=speed(0),u=!upright()&&(free||sideways)?speed(2):0,last=performance.now(),at=stage.scrollTop,left=stage.scrollLeft
  if(Math.hypot(u,v)<.25)return
  const run=put.glide=Symbol()
  requestAnimationFrame(function roll(t){
    if(glide!==run)return
    const dt=clamp(t-last,0,50);last=t;if(free)scrollView(u*dt,v*dt);else stage.scrollTo(left+=u*dt,at+=v*dt)
    if(!free&&v>0)extendAtEnd(g)
    u*=Math.exp(-dt/325);v*=Math.exp(-dt/325)
    if(Math.hypot(u,v)>.03&&(free||Math.abs(stage.scrollTop-at)<2))requestAnimationFrame(roll);else put.glide=0
  })
}
function up(e){
  touches.delete(e.pointerId);if(touches.size<2)put.pinch=null
  const g=gesture
  if(g?.pair?.includes(e.pointerId)){
    if(e.type==='pointerup')g.ended=e.timeStamp
    endGesture(e.type!=='pointerup');return catchUp()
  }
  if(g?.id!==e.pointerId)return catchUp()
  if(g.type==='space'&&e.type==='pointerup')previewSpace(g,xy(e)[1]-g.y)
  if(g.type==='pan'){arrive();lookSoon();if(g.touch&&e.type==='pointerup')flick(g,e.timeStamp)}
  if(g.late?.length)write(g,g.late.at(-1),g.late)
  if(g.type==='figure'&&e.type==='pointerup')stretch(g,...xy(e),e.shiftKey)
  if(g.draws&&e.type==='pointerup')unroll(g,...xy(e))
  if(e.type==='pointerup'){g.ended=e.timeStamp;if(g.type==='dial')wheel.move(e.clientX,e.clientY);else reached(g,e)}
  // Only a real pointerup carries a final pen position. Capture loss and
  // cancellation may contain synthetic (0,0) coordinates. Keep contact pressure.
  if(e.type==='pointerup'&&g.type==='ink'){
    const [x,y]=xy(e),o=g.obj,[u,v,w]=o.pts.at(-1)
    if(Number.isFinite(x)&&Number.isFinite(y)&&(x!==u||y!==v)){
      if(o.line)o.pts[1]=[...land(g,x,y),1]
      else{
        if(g.stab)follow(g,x,y,g.pen[2],spread(g.trace.at(-1)[2],[e.timeStamp])[0])
        else{g.raw.push([x,y,w]);g.filter.times.push(e.timeStamp)}
        soften(g)
      }
    }
  }
  endGesture();catchUp()
}
// ---- The zoom wheel, see handwheel.js. It opens when the hand is held, by the key or by a press, and has not moved since.
// What it is about: the board or the pages of this half, or the PDF beside the notes
// A hand that presses a button on the pen meanwhile trembles, so it may stray this far from where the hold began
export const restFor=350,ringFrom=100,looseHand=20
const sheetLens={get zoom(){return zoom},to:magnify,range:()=>board()?[farthest,8]:[leastPage,4],near:()=>board()?2:1.8}
const pdfLens={get zoom(){return reader.zoom},to:(...a)=>reader.to(...a),range:()=>reader.range,near:()=>2}
export let rest=null,spinning=null,homing=false,handAt=null
export const zoomer=zoomWheel($('#zoomer'),{calm,icon:ico,update,tick:i=>sound&&tick(volume/100,i*2),spin:way=>enlarging(way)})
function lensAt(x,y){
  if(halves.on&&$('#pane').matches(':hover'))return null
  const el=document.elementFromPoint(x,y);return el&&reader.active()&&el.closest('#slides')?pdfLens:el&&stage.contains(el)?sheetLens:null
}
export function restHand(by,x,y){
  handOff();handAt=null;if(!zoomDial)return
  const lens=lensAt(x,y);if(!lens)return
  const q=rest={by,x,y,lens},still=()=>rest===q&&mode==='pan'&&!covered()&&!busy&&(by==='key'?!!leash&&!gesture:by==='pdf'||gesture?.type==='pan')
  q.ring=setTimeout(()=>still()&&zoomer.charge(x,y,restFor-ringFrom),ringFrom)
  q.open=setTimeout(()=>{
    if(!still())return void handOff()
    // The paper may have followed a trembling hand a little. It stays as it is now
    arrive();put.glide=0;flight.now=null;if(borrowed)borrowed.used=true;if(lens===pdfLens)reader.release()
    clearTimeout(q.ring);[q.x,q.y]=handAt||[x,y];zoomer.open(q.x,q.y,lens.zoom)
  },restFor)
}
// Whatever was waiting or open is over
export function handOff(){if(rest){clearTimeout(rest.ring);clearTimeout(rest.open);rest=null}spinning=null;if(zoomer.on)takeAgain();zoomer.close()}
// Let go: over one of the sizes, that is the one
function letHandGo(){const k=zoomer.choice;if(!k)return handOff();zoomer.close(true);preset(k)}
// The hand goes on from where it is now, not from where it was before the paper changed its size
function takeAgain(){
  const g=gesture;if(g?.type==='pan'&&handAt)Object.assign(g,{cx:handAt[0],cy:handAt[1],sx:board()?view.x:stage.scrollLeft,sy:board()?view.y:stage.scrollTop})
  if(leash)[leash.x,leash.y]=handAt||[null],leash.at=null
}
export function holdHand(code){
  if(halves.on&&$('#pane').matches(':hover'))put.lately=null
  put.leash={x:null,...lately,far:0,code};cursor();if(lately&&!gesture)restHand('key',lately.x,lately.y)
}
export function dropHand(){put.leash=null;if(rest?.by==='key')letHandGo();lookSoon();if(mode==='pan')cursor()}
// The key is pressed in one half, but it is about the one under the pointer
export function theirHand(code){if(code)holdHand(code);else if(leash)dropHand()}
// Another tool in the hand, nothing pressed: a quick wave in the air takes the pen again, the one that was used last
const wave=waving()
// Larger or smaller for as long as the pointer is there, gently at first, round the spot where the wheel opened
function enlarging(way){
  spinning=null;if(!way||!rest)return
  const me=spinning={},{lens,x,y}=rest,[least,most]=lens.range();let last=performance.now(),v=0
  requestAnimationFrame(function step(t){
    if(spinning!==me)return
    const dt=clamp((t-last)/1000,0,.04);last=t;v=Math.min(1,v+dt*4)
    const z=clamp(lens.zoom*Math.exp(way*v*dt*1.1),least,most);if(z!==lens.zoom){lens.to(z,x,y);zoomer.show(lens.zoom)}
    requestAnimationFrame(step)
  })
}
function preset(k){
  const {lens,x,y}=rest;rest=null;homing=true
  const done=()=>{if(homing){homing=false;takeAgain()}}
  if(k!=='wide')return settleAt(lens,k==='near'?lens.near():1,x,y,done)
  if(lens===pdfLens)return settleAt(lens,Math.min(1,reader.whole()),x,y,done)
  if(board()){const {x,y,z}=allOf();return fly(x,y,z,done)}
  const {z,pull}=written();settleAt(lens,z,x,y,done,pull)
}
// The pages that are written on, all of them in view if they fit. Otherwise as many as there is room for
function written(){
  const used=leaves.filter(l=>l.p.away||l.p.objs.length),[a,b]=used.length?[used[0],used.at(-1)]:[seat,seat],among=leaves.slice(leaves.indexOf(a),leaves.indexOf(b)+1)
  const sizes=among.map(l=>l.el.getBoundingClientRect()),tall=sizes.reduce((n,r)=>n+r.height,0)/zoom,broad=Math.max(...sizes.map(r=>r.width))/zoom,gaps=sizes.at(-1).bottom-sizes[0].top-tall*zoom
  const z=Math.min(1,(stage.clientHeight-40-gaps)/tall,(stage.clientWidth-40)/broad)
  if(z<leastPage)return {z:leastPage}
  return {z,pull(part){const s=stage.getBoundingClientRect(),t=a.el.getBoundingClientRect().top,u=b.el.getBoundingClientRect().bottom;stage.scrollBy(0,((t+u)/2-s.top-s.height/2)*part)}}
}
// Smoothly to a size, round a spot. `pull` moves the paper by its part of what is left on the way
function settleAt(lens,z,x,y,done,pull){
  const from=lens.zoom,run=flight.now={},t0=performance.now(),ms=calm()?0:clamp(260+220*Math.abs(Math.log(z/from)),260,900);let was=0
  const step=t=>{
    if(flight.now!==run)return done()
    const k=ms?clamp((t-t0)/ms,0,1):1,e=k<.5?4*k**3:1-(2-2*k)**3/2
    lens.to(k<1?from*(z/from)**e:z,x,y);if(was<1)pull?.((e-was)/(1-was));was=e
    if(k<1)requestAnimationFrame(step);else{flight.now=null;done()}
  }
  ms?requestAnimationFrame(step):step(t0)
}

// What this module waits for
export function listen(){
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=up
  window.onblur=()=>{if(leash&&(pane||halves.on))tell({hand:null});handOff();put.leash=null;if(halves.on)close();endGesture();put.due=null;giveBack();touches.clear();put.pinch=null}
  document.addEventListener('pointermove',e=>{
    if(!waveBack||writes(mode)||e.pointerType==='touch')return
    if(e.buttons||gesture||borrowed||leash||rest||homing||busy||covered()||construction||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||document.activeElement?.matches('input,textarea,select'))return wave.forget()
    if(wave.seen(e.clientX,e.clientY,e.timeStamp)){wave.forget();setMode(writer);toast('Đã cầm lại bút',1200)}
  },true)
  // Before anything else hears of a movement: while the wheel is open the paper does not follow
  document.addEventListener('pointermove',e=>{
    if(!rest&&!homing||e.pointerType==='touch')return
    handAt=[e.clientX,e.clientY]
    if(zoomer.on)zoomer.move(...handAt)
    else if(homing){if(!gesture&&!leash)return}
    else{if(Math.hypot(e.clientX-rest.x,e.clientY-rest.y)>=looseHand)handOff();return}
    put.lately={x:e.clientX,y:e.clientY};e.stopPropagation()
  },true)
  for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{if(rest&&rest.by!=='key')t==='pointerup'?letHandGo():handOff()},true)
  // Whoever writes or drags before the size is reached has the paper at once
  document.addEventListener('pointerdown',()=>{if(homing){homing=false;flight.now=null}},true)
  $('#slides').addEventListener('pointerdown',e=>{if(mode==='pan'&&!e.button&&e.pointerType!=='touch'&&!reader.cutting)restHand('pdf',e.clientX,e.clientY)})
}
