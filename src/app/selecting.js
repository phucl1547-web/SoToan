// The end of a gesture, colours by holding, and picking things with the loop
import {scratched} from '../eraser.js'
import {makeFigure} from '../figures.js'
import {mesh} from '../geo.js'
import {tone} from '../ground.js'
import {assemble,gather,pieces,plain,solid} from '../join.js'
import {drawnAt,enclosed,nearly} from '../lasso.js'
import {pop as bounce,still as calm} from '../motion.js'
import {lift} from '../nib.js'
import {pack} from '../pack.js'
import {bounds,easing,hit,ink,object,turn} from '../render.js'
import {fit,linesOf} from '../sketch.js'
import {hush,tick} from '../sound.js'
import {colourWheel,splash} from '../wheel.js'
import {$,all,base,board,cold,color,colors,dialing,fast,figure,flair,gesture,hold,holding,inks,lineStyle,list,live,markers,mode,only,paper,pg,put,
  ratio,rotate,scale,scratch,seat,selected,size,sound,tapping,tinted,volume,writes} from './state.js'
import {hint,toast} from './panels.js'
import {changed,dirty,record,thumbSoon} from './history.js'
import {ctx,laid,overlay,peek,peel,stickTapes,stripAt,strips} from './canvas.js'
import {chooser,cursor,setMode} from './tool.js'
import {freeze,melt,simple,tuck} from './simple.js'
import {controls,recolor} from './controls.js'
import {afterglow,retract,seatGlow,steadyGlows,uncover} from './writing.js'
import {finishSpace,spinHint} from './spacing-gesture.js'
import {born,strike} from './erasing.js'
import {drop} from './pointer.js'
import {restFor} from './hand.js'
import {jot,lifted} from './auto-beautify.js'
export function endGesture(cancel=false){
  const g=gesture;put.gesture=null;clearTimeout(hold)
  if(!g)return
  lifted()
  if(g.tuck)tuck(false)
  if(g.near){clearTimeout(cold);put.cold=setTimeout(freeze,1100)}
  if(g.type==='space')return finishSpace(g,cancel)
  const offered=!!g.offer;unoffer(g);noDial(g);if(g.type==='dial')return dialled(g,cancel)
  if(g.heard)hush()
  if(g.type==='ink'){
    // Lying on top of itself a highlight would flash darker
    retract(g);if(fast&&g.obj.marker)overlay()
    if(g.laser){const on=!cancel&&g.ended&&g.reach<steadyHand&&stripAt(g.x,g.y,12,true);if(on)peel(on);else if(!cancel)afterglow(g.obj);uncover(1);steadyGlows(false);return}
    if(!cancel&&tapped(g,offered))return
    if(!cancel&&!(g.obj.tip&&g.obj.pts.length<2)){
      if(scratch&&writes(mode)&&!g.obj.line){const gone=scratched(g.obj.pts,list(),1/scale);if(gone.length)return strike(gone)}
      if(g.obj.nib&&g.times)lift(g.obj.pts,g.times,performance.now(),{scale:g.filter.scale,size:g.obj.size,flair})
      record();list().push(board()?pack(g.obj):g.obj);born.set(list().at(-1),Date.now())
      ink(ctx(base),list().at(-1),0,Infinity,null,board()?easing(ratio):0);laid(list().at(-1));uncover(g.obj.marker?1:2);dirty();thumbSoon();jot(list().at(-1),g.at);if(plain(g.obj))closed()
    }else overlay()
  }else if(g.type==='figure'){
    if(!cancel&&!g.obj&&tapped(g,offered))return
    if(cancel||!g.obj)return overlay()
    record();list().push(g.obj);born.set(g.obj,Date.now());object(ctx(base),g.obj);laid(g.obj);uncover(2);dirty();thumbSoon()
  }else if(g.type==='erase'){if(g.mutated){changed();if(mode==='erase'&&only==='color')controls()}else overlay()}
  else if(g.grab)drop(g)
  else if(g.mutated){if(g.type==='turn'){if(g.pic&&g.turn!==undefined)turn(selected,g.original,g.turn,...g.pivot);hint(rotate?spinHint:'')}if((g.type==='point'||g.type==='rotate')&&solid(selected))fit(selected);changed()}
  else if(g.type==='lasso'){if(cancel)overlay();else choose(g)}
  else if(g.type==='pan'){if(!cancel&&g.ended&&g.tap&&g.reach<steadyHand&&g.ended-g.at<restFor)peek(g)}
  else if(g.type==='cover'){
    if(g.obj&&!cancel){record();list().push(g.obj);stickTapes();overlay();dirty();thumbSoon()}
    else{overlay();if(!cancel&&!tapped(g,offered)&&g.ended&&g.reach<steadyHand&&g.on)peel(g.on)}
  }
  else if(g.type==='move'&&!cancel&&!inks(mode)&&(selected.kind==='group'||!hit(selected,g.x,g.y)))choose(g)
}
export function stretch(g,x,y,even){
  g.obj=Math.hypot(x-g.x,y-g.y)*scale<6?null:makeFigure(figure,g.x,g.y,x,y,{color,size,dash:lineStyle},even)
  overlay();if(g.obj)object(ctx(live),g.obj)
}
// While writing only what is right under the pen counts, and inside an empty figure there is nothing
const tapHits=(o,x,y)=>inks(mode)?drawnAt(o,x,y,6/scale):hit(o,x,y,9/scale)
// A pen held still on something offers to select it: a frame appears, and letting go then selects. Before the
// frame it is a dot, held on until the frame is gone it is a dot again, and moving always writes.
export const offerAt=400,inkAgain=2000,steadyHand=6
// Held longer still, the colours open round the pen, see wheel.js
const dialAt=1200,chargeAt=380
export const wheel=colourWheel($('#wheel'),{calm,tick:i=>sound&&tick(volume/100,i*2)})
export function ponder(g){
  if(dialing){
    const rests=()=>gesture===g&&g.reach<steadyHand
    g.hint=setTimeout(()=>rests()&&wheel.charge(g.cx,g.cy,tone(tinted()),dialAt-chargeAt),chargeAt)
    g.dial=setTimeout(()=>rests()&&dial(g),dialAt)
  }
  propose(g)
}
// What lies on top is found first, and a strip lies above all else
const topmost=(x,y)=>strips.findLast(o=>tapHits(o,x,y))||list().findLast(o=>tapHits(o,x,y))
export function propose(g){
  if(!tapping)return
  g.wait=setTimeout(()=>{
    const o=gesture===g&&g.reach<steadyHand&&topmost(g.x,g.y);if(!o)return
    const b=bounds(o),el=document.createElement('div'),q={el,x:b.x-4,y:b.y-4,w:b.w+8,h:b.h+8,p:pg()}
    el.className='offer';(board()?paper:seat.el).append(el);seatGlow(q);g.offer=el
    if(!dialing)g.wait=setTimeout(()=>unoffer(g),inkAgain-offerAt)
  },offerAt)
}
function unoffer(g){clearTimeout(g.wait);g.offer?.remove();g.offer=null}
// The press is about a colour from now on, and leaves no ink
function dial(g){
  unoffer(g);if(g.type==='ink')retract(g);clearTimeout(hold);g.type='dial';g.late=[];overlay()
  const set=(mode==='marker'?markers:mode==='pencil'?['#3b3f45',...colors.slice(1)]:colors),own=tinted(),all=set.includes(own)?set:[...set,own]
  wheel.open(g.cx,g.cy,all.map(v=>[v,tone(v)]),tone(own))
}
function dialled(g,cancel){
  const got=wheel.close(!cancel&&!!g.ended);if(!got)return
  if(sound)tick(volume/100,0,true)
  const button=()=>[...all(`[data-c="${mode}"]`)].find(b=>b.getClientRects().length&&b.closest('#float,nav'))
  recolor(got.color);if(!calm())splash(got,button(),()=>bounce(button()))
}
const noDial=g=>{clearTimeout(g.hint);clearTimeout(g.dial);if(g.type!=='dial')wheel.drop()}
export function reached(g,e){
  if(!g.tuck&&e.clientY<72&&simple()&&(g.type==='ink'||g.type==='erase')){g.tuck=true;tuck(true)}
  melt(g,e)
  g.reach=Math.max(g.reach,Math.hypot(e.clientX-g.cx,e.clientY-g.cy))
  if(g.reach>=steadyHand){unoffer(g);noDial(g)}
}
// What a press without a stroke does. One that only let go of a selection leaves no dot.
function tapped(g,offered){
  if(!g.ended||!(g.reach<steadyHand))return false
  if(offered){choose({...g,loop:[[g.x,g.y]]});cursor('move');return true}
  if(!g.fresh||g.ended-g.at>=inkAgain)return false
  overlay();return true
}
// A loop selects what it surrounds; a tap selects the object under it
function choose(g){
  const {x,y,loop}=g,tap=loop.every(([a,b])=>Math.hypot(a-x,b-y)*scale<6)
  const on=tap?[topmost(x,y)].filter(Boolean):enclosed(list(),loop,scale)
  if(!tap&&!on.length&&nearly(list(),loop))toast('Khoanh trọn cả nét hoặc hình thì mới chọn được',3500)
  // Lines that meet and close a shape become one figure, with corners to pull and a depth to turn in
  if(on.length&&on.every(o=>plain(o)&&!o.loose||solid(o))){
    const made=joined(on[0]);if(made&&(tap||made.used.length===on.length&&on.every(o=>made.used.includes(o))))return combine(made)
  }
  setMode(on.length?chooser():holding(),on.length>1?{kind:'group',items:on}:on[0]||null)
}
function joined(o,free=false){
  const found=gather(list(),o,1/scale,free),made=found&&assemble(found,1/scale)
  return made&&{made,used:found.used}
}
// Can the selection be made into a figure? Freehand strokes and lines taken apart need asking for.
const offers=new WeakMap()
export function offer(o,again){
  if(again||!offers.has(o))offers.set(o,(()=>{
    if(o.kind==='stroke')return joined(o,true)
    if(o.kind!=='group'||o.items.length>60)return null
    const body=o.items.filter(solid),segs=o.items.filter(q=>!solid(q)).map(pieces)
    if(body.length>1||segs.includes(null))return null
    const made=assemble({segs:segs.flat(),body:body[0]},1/scale)
    return made&&{made,used:o.items}
  })())
  return offers.get(o)
}
export function combine({made,used}){
  record();const gone=new Set(used),at=list().findLastIndex(o=>gone.has(o))
  pg().objs=list().flatMap((o,i)=>i===at?[made]:gone.has(o)?[]:[o])
  told=2;setMode(chooser(),made);changed();toast('Đã ghép thành hình. Kéo đỉnh để chỉnh, chọn Xoay để xoay.',3600)
}
export const strokeOf=(s,loose)=>{const o={kind:'stroke',color:s.color,size:s.size,line:true,pts:[[...s.a,1],[...s.b,1]]};if(s.dash)o.dash=s.dash;if(loose)o.loose=true;return board()?pack(o):o}
export function split(){
  const o=selected,{points:p,helpers}=mesh(o),at=i=>[p[i][0]+o.x,p[i][1]+o.y]
  const items=[...linesOf(o),...helpers.filter(([i,j])=>p[i]&&p[j]).map(([i,j])=>({a:at(i),b:at(j),color:'#de6244',size:o.pen,dash:'dash'}))].map(s=>strokeOf(s,true))
  record();pg().objs=list().flatMap(q=>q===o?items:[q]);setMode(holding(),{kind:'group',items});changed()
}
// Say once or twice what a closed shape can become
let told=0
function closed(){
  if(told<2&&joined(list().at(-1))){told++;toast('Các cạnh đã khép kín. Dùng Chọn nhấn vào hình để kéo đỉnh hoặc xoay.',4500)}
}
