// The two canvases of the page being edited: what lies on the paper, and what is being done to it
import {shortest} from '../figures.js'
import * as F from '../files.js'
import {mesh} from '../geo.js'
import {dark} from '../ground.js'
import {bounds,easing,inFrame,ink,object,parts,several,sheet,spin} from '../render.js'
import {differences,pictures} from '../repaint.js'
import * as tape from '../tape.js'
import {base,blurry,board,book,clamp,construction,cost,crisp,doomed,gesture,leaves,live,mode,onPaper,paper,pending,pg,picks,put,ratio,resting,rubber,
  scale,seat,selected,shown,stirred,view,wipe,zoom} from './state.js'
import {fetchView,mend,paint,pictured,settle,slow,visible} from './camera.js'
import {activate,loaded,refresh} from './leaves.js'
import {follow} from './beside.js'
import {land,leave} from './slide.js'
import {dryUp} from './wet.js'
import {xy} from './writing.js'
import {propose,steadyHand} from './selecting.js'
// Low latency must never ask for a desynchronized canvas. The browser may hand such a canvas to the screen as a layer that
// knows no transparency, and as this one lies over the paper the whole page turns black, on Windows as on a Mac. It only
// takes pen samples as soon as they arrive, and lets the system draw the last bit of ink where it can.
export function ctx(el){if(el===live){topEmpty=false;raise()}else if(el===base)land();const c=el.getContext('2d');aim(c);return c}
// Is the upper canvas empty? Then there is nothing to wipe, and nothing of it to be seen through the glass.
let topEmpty=true,lowering=0
// It is as large as the lower one, some 20 MB or more, and empty most of the time. So it only has its size while something
// is on it and for a moment after
function raise(){
  clearTimeout(lowering);if(live.width===base.width&&live.height===base.height)return
  live.width=base.width;live.height=base.height
}
function lower(){clearTimeout(lowering);lowering=setTimeout(()=>{if(topEmpty)live.width=live.height=1},3000)}
export const idle=()=>!selected&&!doomed&&(!gesture||gesture.type==='pan'||gesture.type==='ink'&&!gesture.obj.line)
export const aim=c=>c.setTransform(ratio,0,0,ratio,-view.x*ratio,-view.y*ratio)
export const setting=p=>[p.board?'board':'page',p.paper,p.rule||1,p.w,p.h,p.bg,p.ground,ratio,base.width,base.height,...p.board?[view.x,view.y,scale]:[]].join()
export function showing(){
  const p=pg(),hidden=selected?new Set(parts(selected)):null,list=hidden?p.objs.filter(o=>!hidden.has(o)):[...p.objs]
  return {key:setting(p),bg:p.bg&&F.img(p.bg)||null,list,pics:pictures(list,F.img)}
}
function stale(now){
  const was=onPaper;if(!was||was.key!==now.key||was.bg!==now.bg)return null
  return differences(was,now,board()?visible():{x:0,y:0,w:pg().w,h:pg().h})
}
// A new stroke was drawn on top. From far away a board shows strokes in a simpler way than that
export function laid(o){
  if(!onPaper)return
  if(board()&&(o.size*ratio<2&&!o.marker||Math.max(o.w,o.h)*ratio<2||o.tip))return
  onPaper.list.push(o)
}
// The browser may take the picture away when it runs out of memory
const restored=()=>{put.onPaper=null;for(const l of leaves)l.drawn=null;draw();refresh()}
export function refine(){
  if(gesture||performance.now()-stirred<2500||document.hidden)return void(put.resting=setTimeout(refine,1500))
  put.onPaper=null;draw()
}
export function draw(){
  if(!book)return
  put.slicing++
  if(board()){
    if(blurry||!onPaper||shown?.zoom!==zoom){leave();put.shown=null}
    else settle()
    cancelAnimationFrame(pending);clearTimeout(crisp);put.pending=0;put.blurry=false
  }
  const now=showing(),areas=stale(now)
  if(board()){
    if(areas)for(const a of areas)mend(a)
    else{
      put.shown={...view,zoom};now.key=setting(pg())
      const t=performance.now();paint(0,0,base.width,base.height);put.cost=performance.now()-t;if(pictured())put.cost=Math.max(cost,slow);clearTimeout(resting)
    }
    put.onPaper=now;put.shown||={...view,zoom};stickTapes();overlay();fetchView();return
  }
  if(areas)for(const a of areas)mend(a)
  else{const t=performance.now();sheet(ctx(base),pg(),selected);put.cost=performance.now()-t;clearTimeout(resting)}
  put.onPaper=now;put.whole=!selected&&loaded(pg())?pg():null
  stickTapes();overlay()
}
// ---- Strips that hide answers, see tape.js. These are the ones on the page being edited; one that is selected is
// drawn with its frame instead.
export let strips=[]
export function stickTapes(){
  const off=selected?parts(selected):[]
  if(board()){strips=tape.lay(paper,pg(),off);tape.glue(paper,view.x,view.y,scale)}else strips=seat?tape.lay(seat.el,pg(),off):[]
}
export function openAll(on){
  tape.liftAll(on);stickTapes();for(const l of leaves)if(l!==seat&&l.near&&!l.p.away)tape.lay(l.el,l.p)
}
// The strip at a point. An open one answers only at the tab in its corner, so that writing goes on inside it;
// for tools that do not write, `all` of it will do.
export const stripAt=(x,y,r=12,all=false)=>strips.findLast(o=>{
  if(!tape.lifted(o)||all&&inFrame(o,x,y))return inFrame(o,x,y)
  const [u,v]=o.angle?spin([o.x+o.w,o.y],[o.x+o.w/2,o.y+o.h/2],o.angle):[o.x+o.w,o.y]
  return Math.hypot(x-u,y-v)*scale<r
})
export const peel=o=>{tape.lift(o);stickTapes()}
// With the hand, or a finger that only moves the page, a tap opens and closes too
export function peek({leaf,cx,cy}){
  if(!board()){if(!leaf?.p.objs?.some(o=>o.kind==='tape'))return;activate(leaf.i);if(pg().away)return}
  const o=stripAt(...xy({clientX:cx,clientY:cy}),18,true);if(o)peel(o)
}
// A press on a strip, or one with its tool in the hand, which draws a strip. Held still on one it offers to select it.
export function press(g,on){put.gesture={...g,type:'cover',on,draws:mode==='tape'};if(on)propose(gesture)}
// A swipe along a line covers that line, a wider drag covers a block
export function unroll(g,x,y){
  g.obj=null
  if(g.reach>=steadyHand){
    const line=board()?40/scale:40,h=Math.max(line,Math.abs(y-g.y)),w=Math.max(line/2,Math.abs(x-g.x)),p=pg(),fit=(v,m,all)=>board()?v:clamp(v,0,all-m)
    g.obj={kind:'tape',color:'#c9dfd9',x:fit(Math.min(x,g.x),w,p.w),y:fit((y+g.y-h)/2,h,p.h),w,h};tape.lift(g.obj,false)
  }
  overlay();if(g.obj)object(ctx(live),g.obj)
}
// Corners of a small shape are too close together to grab one by one
export const roomy=o=>construction||!o.size||o.kind!=='geo'||o.pts.length<2||shortest(o)*scale>36
// Where the selection is resized (lower right) and turned (upper right). Near the edge of the paper
// they move inwards, or they could not be reached.
export function handlesOf(b){
  const a=board()?visible():{x:0,y:0,w:pg().w,h:pg().h},r=11/scale,seen=b.x<a.x+a.w&&b.x+b.w>a.x&&b.y<a.y+a.h&&b.y+b.h>a.y
  const keep=([x,y])=>seen?[clamp(x,a.x+r,a.x+a.w-r),clamp(y,a.y+r,a.y+a.h-r)]:[x,y]
  return [keep([b.x+b.w+4,b.y+b.h+4]),keep([b.x+b.w+4+11/scale,b.y-4-11/scale])]
}
// Frames and handles, light on the chalk background
export const mark=()=>dark()?'#8df0db':'#0c8e7e'
export function overlay(){
  dryUp();if(topEmpty&&idle())return
  const c=ctx(live);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,live.width,live.height);aim(c)
  // While a merging highlight is drawn the browser lays this canvas over the page in the same way
  const blend=gesture?.type==='ink'&&gesture.obj.merge?dark()?'lighten':'darken':'';c.loose=!blend;if(live.style.mixBlendMode!==blend)live.style.mixBlendMode=blend
  if(selected&&!gesture?.lent){
    const o=selected,pic=gesture?.pic,turning=gesture?.turn!==undefined,b=bounds(turning?gesture.original:o)
    // While something is turned its frame turns along; so does the picture of a group
    c.save()
    const lean=()=>{const [u,v]=gesture.pivot;c.translate(u,v);c.rotate(gesture.turn);c.translate(-u,-v)}
    if(turning&&pic)lean()
    if(pic){
      // While a group is dragged, move one picture of it instead of drawing every stroke again
      const a=bounds(gesture.original),k=b.w/a.w,m=pic.margin*k
      c.drawImage(pic,b.x-m,b.y-m,pic.width/pic.fine*k,pic.height/pic.fine*k)
    }else if(gesture?.type==='resize'&&o.kind==='group'){for(const q of o.items)if(q.kind==='stroke')ink(c,q,0,Infinity,null,easing(ratio));else object(c,q)}
    else if(o.kind==='group'&&board())several(c,o.items,{...visible(),ratio,scale})
    else object(c,o,!roomy(o)?0:board()?Math.max(1,1/scale):1,picks)
    if(construction==='dec:plane'&&picks.length>=2&&o.kind==='geo'){
      const pts=mesh(o).points
      c.save();c.translate(o.x,o.y);c.beginPath()
      picks.forEach((i,k)=>{const q=pts[i];if(q)k?c.lineTo(...q):c.moveTo(...q)})
      if(picks.length>=3){c.closePath();c.fillStyle=mark()+'26';c.fill()}
      c.strokeStyle=mark();c.lineWidth=2/scale;c.setLineDash([6/scale,4/scale]);c.stroke();c.restore()
    }
    if(turning&&!pic)lean()
    c.save();c.lineWidth=1.4/scale;c.strokeStyle=mark();c.setLineDash([6/scale,4/scale])
    c.strokeRect(b.x-4,b.y-4,b.w+8,b.h+8);c.setLineDash([])
    const [[x,y],[u,v]]=handlesOf(b)
    c.beginPath();c.arc(x,y,7/scale,0,7);c.fillStyle=dark()?'#12332b':'white';c.fill();c.stroke()
    c.translate(u,v);c.scale(1/scale,1/scale);c.beginPath();c.arc(0,0,10,0,7);c.fill();c.stroke()
    c.beginPath();c.arc(0,0,5,-.6,4.1);c.stroke();c.beginPath();c.moveTo(6.9,-5.2);c.lineTo(5.9,.4);c.lineTo(1.4,-3);c.closePath();c.fillStyle=mark();c.fill()
    c.restore();c.restore();follow()
  }
  if(doomed){
    // What a tap would take away
    c.save();c.lineCap=c.lineJoin='round';c.beginPath();for(const p of doomed.path)c.lineTo(...p)
    c.strokeStyle='#ffffffc0';c.lineWidth=doomed.size+5/scale;c.stroke();c.strokeStyle='#e5484d';c.lineWidth=doomed.size+1/scale;c.setLineDash([7/scale,6/scale]);c.stroke();c.restore()
  }
  if(gesture?.type==='erase'&&rubber==='part'&&gesture.pointer!=='mouse'){
    c.save();c.beginPath();c.arc(gesture.x,gesture.y,wipe/scale,0,7);c.fillStyle='#ffffff80';c.fill();c.lineWidth=1.5/scale;c.strokeStyle=mark();c.stroke();c.restore()
  }
  if(gesture?.type==='lasso'&&gesture.loop.length>1){
    c.save();c.beginPath();for(const p of gesture.loop)c.lineTo(...p)
    c.fillStyle=mark()+'1c';c.fill();c.lineWidth=1.8/scale;c.strokeStyle=mark();c.lineJoin=c.lineCap='round';c.setLineDash([6/scale,5/scale]);c.stroke();c.restore()
  }
  topEmpty=idle();if(topEmpty)lower()
}

// What this module waits for
export function listen(){
  live.width=live.height=1;base.addEventListener('contextrestored',restored)
}
