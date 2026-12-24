// Ink while it is written, and laser
import * as F from '../files.js'
import {dark} from '../ground.js'
import {snap,targets} from '../join.js'
import {widths} from '../nib.js'
import {pack,points} from '../pack.js'
import {predict} from '../predict.js'
import {bounds,ink,measure,rimmed,spill} from '../render.js'
import {smooth} from '../smooth.js'
import {rub as scrape} from '../sound.js'
import {pane} from '../split.js'
import {spread} from '../stabilizer.js'
import {$,amp,board,book,catching,clamp,dialog,fast,flair,foresee,gesture,hand,hold,idx,inks,keys,list,live,mode,paper,pg,pressure,put,ratio,rubber,
  scale,seat,sound,stage,straight,strength,view,volume} from './state.js'
import {modal,toast} from './panels.js'
import {changed,record} from './history.js'
import {ctx,mark,overlay} from './canvas.js'
import {setMode} from './tool.js'
import {dryUp,onWet} from './wet.js'
export const touches=new Map()
export function xy(e,r=(board()?stage:paper).getBoundingClientRect()){return [(e.clientX-r.left)/scale+view.x,(e.clientY-r.top)/scale+view.y]}
// From the force a pen reports to the weight of the line. Amplifying it moves light and heavy further apart
const force=f=>hand?f**(2**(hand/100)):f
export function weigh(f){const w=.28+force(f)*1.35;return amp>100?clamp(1+(w-1)*amp/100,.1,2):clamp(w,.32,1.65)}
export const forceOf=e=>e.pointerType==='pen'?e.pressure:unnamed(e)
// Some tablets never say that a pen came near, and Chromium then calls them a mouse. But a button of a mouse always counts
// as exactly half pressed, so any other force comes from a pen, for as long as that touch lasts
let penlike=false
function unnamed(e){
  if(e.pointerType!=='mouse'||!e.buttons)return null
  const f=e.pressure;if(f>0&&f!==.5)penlike=true;else if(e.type==='pointerdown')penlike=false
  return penlike?f:null
}
export function pressureVal(e){const f=pressure?forceOf(e):null;return f===null?1:weigh(f)}
// Every pen is heard: higher with more speed, louder with more force
// On a chalkboard all ink is chalk
export const voice=()=>dark()&&mode!=='marker'?'chalk':inks(mode)?mode:'pencil'
export const firmness=e=>{const f=forceOf(e);return f===null?.5:clamp(force(f)*(1+(amp-100)/300),0,1)}
function hear(g,e){
  if(!sound||g.laser)return
  g.heard=true
  const t=g.trace,[x,y,at]=t.at(-1);let j=t.length-1;while(j>0&&at-t[j][2]<28)j--
  scrape(Math.hypot(x-t[j][0],y-t[j][1])*scale/Math.max(6,at-t[j][2]),firmness(e),volume/100,voice())
}
// On a chalkboard the eraser is of felt. It is heard on the board, and fuller while it takes chalk away
export const felt=()=>sound&&dark()&&rubber!=='trim'
export function brush(g,e){
  if(!felt())return
  const [x,y,at]=g.felt||[e.clientX,e.clientY,e.timeStamp-8],t=e.timeStamp-at;if(t<4&&g.felt)return
  if(g.mutated&&g.tearing){g.tearing=false;g.dusty=e.timeStamp}
  g.felt=[e.clientX,e.clientY,e.timeStamp];g.heard=true
  scrape(Math.hypot(e.clientX-x,e.clientY-y)/Math.max(6,t),e.timeStamp-(g.dusty??-1e9)<160?.95:.6,volume/100,'felt')
}
// The end of a stroke in progress is wet: the last few points may still be smoothed, and a predicted
// tail may run ahead of them. It is repainted on every sample and never saved.
function area(p,from,to,size){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,long=0
  for(let i=from;i<=to;i++){
    const [x,y]=p[i];l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    if(i>from)long=Math.max(long,Math.hypot(x-p[i-1][0],y-p[i-1][1]))
  }
  const m=size+2+long/3
  return [l-m,t-m,r+m,b+m]
}
// Segments below this index can no longer change
const dry=g=>g.obj.smooth?Math.max(1,g.done-1):g.raw.length
export function retract(g){
  clearTimeout(g.settle)
  const r=g.wet;if(!r)return
  g.wet=null
  const o=g.obj
  // These are cleared as a whole by whatever is drawn next
  if(o.marker||o.line)return
  const run=o.dash&&measure(o,g.run,dry(g)),again=[]
  // Bounds of complete blocks are stable once all their segments are dry.
  // Revisit every intersecting block, including earlier loops of this stroke.
  const blocks=g.blocks??=[],stop=dry(g),step=64
  for(let i=1;i<stop;i++){
    if((i-1)%step===0&&i+step<=stop){
      const box=blocks[(i-1)/step]??=area(o.pts,i-1,i+step-1,o.size+rimmed(o))
      if(box[2]<=r[0]||box[0]>=r[2]||box[3]<=r[1]||box[1]>=r[3]){i+=step-1;continue}
    }
    const b=area(o.pts,i-1,i,o.size+rimmed(o))
    if(b[2]>r[0]&&b[0]<r[2]&&b[3]>r[1]&&b[1]<r[3])again.push(i)
  }
  onWet(r,c=>{if(o.pts.length===1)ink(c,o);for(const i of again)ink(c,o,i,i+1,run)},true)
}
// A part of the stroke that will not change any more, or the tail that still does
export function moisten(o,from=0,to=Infinity,run=null){
  const n=Math.min(to,o.pts.length)
  // A highlight lets the page through, so its pieces may not overlap: all of it is drawn at once
  if(o.marker){dryUp();return onWet(area(o.pts,0,n-1,o.size),c=>ink(c,o),false,o.merge?dark()?'lighten':'darken':'')}
  onWet(area(o.pts,Math.max(0,from-1),n-1,o.size+rimmed(o)),c=>ink(c,o,from,to,run))
}
function extend(g,ahead=true){
  const o=g.obj,end=o.pts.at(-1)
  const next=ahead&&foresee&&!o.line?predict(g.trace,30/scale,.03/scale,1/scale):[]
  const pts=o.pts,from=dry(g),n=pts.length
  // Prediction exists only for this synchronous paint, even if the canvas throws.
  try{
    for(const [x,y] of next)pts.push([x,y,end[2]])
    if(o.line){overlay();ink(ctx(live),o)}
    else if(o.marker)moisten(o)
    else if(from<pts.length)moisten(o,from,Infinity,o.dash&&measure(o,g.run,from))
    else return
    g.wet=area(pts,Math.min(from,pts.length)-1,pts.length-1,o.size+rimmed(o))
  }finally{pts.length=n}
  // No new sample means the pen has stopped: pull the tail back to it
  if(next.length)g.settle=setTimeout(()=>{if(gesture===g){retract(g);extend(g,false)}},45)
}
// Holding still straightens a line drawn by hand, but must leave handwriting and curves alone
function nearlyStraight(p){
  const [a,b]=p[0],[u,v]=p.at(-1),l=Math.hypot(u-a,v-b);let path=0
  for(let i=1;i<p.length;i++)path+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])
  return l*scale>48&&path<l*1.25&&p.every(([x,y])=>Math.abs((x-a)*(v-b)-(y-b)*(u-a))/l<=Math.max(4/scale,l*.05))
}
export function soften(g){
  const o=g.obj,from=g.done
  if(!o.smooth){
    if(!o.nib){o.pts=g.raw;return}
    o.pts.splice(from,Infinity,...g.raw.slice(from).map(p=>p.slice()));g.done=o.pts.length;return shape(g,from,g.filter.times)
  }
  const {pts,done}=smooth(g.raw,g.filter,g.done)
  if(!g.stab){o.pts.splice(g.done,Infinity,...pts);g.done=done;return shape(g,from,g.filter.times)}
  // The stabilised points trail behind: join them to the pen, but settle nothing on that provisional part
  // Keep the provisional tail for hold-to-straighten and nib lift. The next
  // sample replaces only that tail, leaving the settled arrays in place.
  g.settled=g.raw.length
  for(const [x,y,w,t] of g.stab.tail()){g.raw.push([x,y,w]);g.filter.times.push(t)}
  o.pts.splice(g.done,Infinity,...pts.slice(0,done-g.done));g.done=done
  o.pts.push(...smooth(g.raw,g.filter,done).pts);shape(g,from,g.filter.times)
}
// The fountain pen turns pressure into width, from the first point that is not final yet
function shape(g,from,times){
  if(!g.obj.nib)return
  g.times=times;widths(g.obj.pts,times,from,{scale:g.filter.scale,size:g.obj.size,flair})
}
export function follow(g,x,y,w,t){
  if(g.settled!==undefined){
    g.raw.length=g.filter.times.length=g.settled
    g.settled=undefined
  }
  for(const q of g.stab.push(x,y,w,t)){g.raw.push(q.slice(0,3));g.filter.times.push(q[3])}
}
// Take everything off the page or the board, after asking once more. The paper, or the PDF page below, stays.
export const wipeAll=()=>['clearPage','brush-cleaning',board()?'Xóa hết bảng này':'Xóa hết trang này']
export function clearPage(){
  const b=book,i=idx,it=board()?'bảng này':`trang ${i+1}`
  if(!list().length)return toast((board()?'Bảng này':`Trang ${i+1}`)+' đang trống, không có gì để xóa')
  modal(`Xóa hết nội dung ${it}?`,`<p>${board()?'Mọi thứ trên bảng sẽ bị xóa, kể cả phần nằm ngoài màn hình.':`Mọi nét viết, hình, chữ và ảnh trên trang ${i+1} sẽ bị xóa. ${pg().bg?'Trang PDF bên dưới':'Nền giấy'} và các trang khác giữ nguyên.`} ${keys('Lỡ xóa thì nhấn Ctrl + Z để lấy lại.')}</p><button type="button" id="keep">Không xóa</button>`,()=>{
    // The other half of the window may have turned to another book meanwhile
    if(book!==b||idx!==i)throw Error('Trang đang mở đã đổi, hãy đóng bảng này và thử lại')
    record();pg().objs=[];setMode(mode);changed();toast('Đã xóa hết nội dung '+it,6000,true)
  },'Xóa hết')
  // Enter alone must not confirm it
  dialog.className='danger';$('#keep').onclick=()=>dialog.close();$('#keep').focus()
}
export function smoothPage(){
  const rough=o=>o.kind==='stroke'&&!o.line&&!o.smooth&&points(o).length>2
  const n=list().filter(rough).length
  if(!n)return toast('Trang này không còn nét nào cần làm mượt')
  record();pg().objs=list().map(o=>{
    if(!rough(o))return o
    const {q,...rest}=o,next={...rest,smooth:true,crisp:true,pts:smooth(points(o),{scale,level:strength}).pts}
    return q?pack(next):next
  })
  changed();toast(keys(`Đã làm mượt ${n} nét. Ctrl + Z để hoàn tác`))
}
// With low latency the wet stroke stays up for a frame or two, so the ink never blinks
export function uncover(frames){
  if(!fast||!frames){if(gesture?.type!=='ink')overlay();return}
  requestAnimationFrame(()=>uncover(frames-1))
}
let presenter=null
export function lowLatency(){
  // In a frame these events come in the coordinates of the whole window, so the ink would lie beside the pen
  stage.onpointerrawupdate=fast&&!pane?early:null
  presenter=null
  // Where supported, the system itself draws ink between our last point and the pen
  if(fast&&!pane)navigator.ink?.requestPresenter({presentationArea:live}).then(p=>{if(fast)presenter=p}).catch(()=>{})
}
// Paint a 240 Hz pen sample even if the previous one took a couple of ms.
// Batch bursts from high polling rate mice and keep every point.
function early(e){
  const g=gesture
  if(g?.type!=='ink'||e.pointerId!==g.id)return
  const all=e.getCoalescedEvents?.()||[]
  g.early=true;g.late.push(...(all.length?all:[e]))
  if(performance.now()-g.painted>=(e.pointerType==='pen'?2:4))write(g,e,g.late)
}
// Ends of lines catch hold of corners and lines nearby, so that edges really meet
export function land(g,x,y,from=g.obj.pts[0]){
  if(!catching||g.obj.marker||g.laser)return [x,y]
  g.targets??=targets(list())
  g.caught=snap(g.targets,[x,y],from,1/scale);return g.caught||[x,y]
}
export function lay(g){
  overlay();const c=ctx(live);ink(c,g.obj)
  if(!g.caught)return
  c.save();c.beginPath();c.arc(g.caught[0],g.caught[1],7/scale,0,7);c.lineWidth=2/scale;c.strokeStyle=mark();c.fillStyle='#ffffffb0';c.fill();c.stroke();c.restore()
}
export function write(g,e,batch){
  const rect=(board()?stage:paper).getBoundingClientRect()
  const [x,y]=xy(e,rect),dx=x-g.x,dy=y-g.y,o=g.obj,was=dry(g);let moved=false
  g.late=[]
  if(o.line){o.pts[1]=[...land(g,x,y),1];lay(g)}
  else{
    retract(g)
    const times=spread(g.trace.at(-1)[2],batch.map(ev=>ev.timeStamp))
    batch.forEach((ev,i)=>{
      const [a,b]=xy(ev,rect),[u,v,w]=g.pen
      if(Math.hypot(a-u,b-v)>.55/scale){
        moved=true;g.pen=[a,b,w*.45+pressureVal(ev)*.55]
        if(!g.stab){g.raw.push(g.pen);g.filter.times.push(ev.timeStamp)}
      }
      if(g.stab)follow(g,a,b,g.pen[2],times[i])
      g.trace.push([a,b,ev.timeStamp])
    })
    if(g.trace.length>64)g.trace.splice(0,g.trace.length-64)
    if(straight&&!g.laser&&Math.hypot(dx,dy)>48&&moved){
      clearTimeout(hold)
      put.hold=setTimeout(()=>{const p=g.raw;if(gesture===g&&nearlyStraight(p)){
        retract(g);o.line=true;delete o.nib;o.pts=[[...land(g,p[0][0],p[0][1],null),1]];o.pts[1]=[...land(g,p.at(-1)[0],p.at(-1)[1]),1];lay(g)
      }},580)
    }
    hear(g,e);soften(g)
    if(!o.marker&&dry(g)>was)moisten(o,was,dry(g),o.dash&&measure(o,g.run,dry(g)))
    extend(g)
  }
  g.painted=performance.now()
  // The system trail is opaque and unbroken, so it would show through a highlighter and fill in dashes
  if(presenter&&!o.marker&&!o.dash&&o.lead===undefined)try{presenter.updateInkTrailStartPoint(e,{color:o.color,diameter:Math.max(1,o.size*(o.nib?o.pts.at(-1):g.pen)[2]*scale)})}catch{}
}
// A finished laser stroke moves to a small canvas of its own, stays for a moment, then fades away.
// The browser fades it, so writing goes on undisturbed.
export const linger=500,glows=new Set()
export function afterglow(o){
  const b=bounds(o),m=spill({...o,...b}),from=(v,at)=>Math.floor((v-m-at)*ratio)/ratio+at,x=from(b.x,view.x),y=from(b.y,view.y)
  const el=F.canvas((b.w+2*m)*ratio+1,(b.h+2*m)*ratio+1),c=el.getContext('2d'),q={el,x,y,w:el.width/ratio,h:el.height/ratio,p:pg()}
  c.scale(ratio,ratio);c.translate(-x,-y);ink(c,o)
  el.className='glow';(board()?paper:seat.el).append(el);seatGlow(q);glows.add(q)
  q.fade=el.animate([{opacity:1},{opacity:1,offset:linger/1600,easing:'ease-in-out'},{opacity:0}],{duration:1600,fill:'forwards'})
  q.fade.onfinish=()=>douse(q)
}
export function douse(q){glows.delete(q);q.fade.cancel();q.el.remove();q.el.width=0}
// On a page it scales with the paper; on a board it follows the camera
export function seatGlow({el,x,y,w,h,p}){
  const u=p.board?v=>v*scale+'px':(v,all)=>v/all*100+'%'
  Object.assign(el.style,{left:u(x-view.x,p.w),top:u(y-view.y,p.h),width:u(w,p.w),height:u(h,p.h)})
}
// Strokes that have not begun to fade wait while the next one is written, so a word disappears as a whole
export function steadyGlows(on){
  for(const {fade} of glows){
    if(on&&fade.currentTime<linger)fade.pause()
    else if(!on&&fade.playState==='paused'){fade.currentTime=0;fade.play()}
  }
}
