// The erasers
import {stretch as between,crossings,rub,struck} from '../eraser.js'
import {pack} from '../pack.js'
import {bounds,footprint,hit,inFrame} from '../render.js'
import {cluster} from '../repaint.js'
import {within} from '../runs.js'
import {edgeAt,without} from '../sketch.js'
import * as tape from '../tape.js'
import {aimed,board,doomed,gesture,hovering,keys,list,mode,only,onlyColor,pg,put,rev,rubber,scale,since,stage,wipe} from './state.js'
import {toast} from './panels.js'
import {changed,record} from './history.js'
import {overlay,strips} from './canvas.js'
import {mend,visible} from './camera.js'
import {xy} from './writing.js'
import {strokeOf} from './selecting.js'
export function erase(g,x,y){
  // What is covered cannot be seen, so it is not erased either
  if(strips.some(o=>!tape.lifted(o)&&inFrame(o,x,y)))return
  if(rubber==='part')return wipeOut(g,[g.x,g.y],[x,y])
  if(rubber==='trim'){
    if(!g.begun){g.begun=true;const s=excess(x,y);if(s)snip(g,s,x,y)}
    else trimAlong(g,[g.x,g.y],[x,y])
    return
  }
  const o=(g.near||list()).findLast(o=>allowed(o)&&under(o,x,y));if(!o)return
  leave(g,o,o.type==='sketch'?whole3d(o,edgeAt(o,x,y,12/scale)):[]);tear(g,footprint(o))
}
// When things were written, only for as long as the app is open
export const born=new WeakMap()
export const erasable=o=>o.kind==='stroke'||o.kind==='geo'&&(!!o.size||o.type==='sketch')
// The limits belong to the eraser tool. The eraser end of a pen, used while writing, takes anything.
export const allowed=o=>erasable(o)&&(mode!=='erase'||(only==='color'?o.color===onlyColor:only==='marker'?!!o.marker:only==='recent'?born.get(o)>=since:true))
export const under=(o,x,y)=>o.type==='sketch'?edgeAt(o,x,y,12/scale):hit(o,x,y,12/scale)
// Put what is left of an object in its place
function leave(g,o,left){
  if(!g.mutated){record();g.mutated=true}
  const t=born.get(o),now=left.map(q=>q.kind==='stroke'&&!q.q&&board()?pack(q):q)
  if(t)for(const q of now)born.set(q,t)
  list().splice(list().indexOf(o),1,...now);g.near=null
}
const whole3d=(o,e)=>{const left=without(o,e);return Array.isArray(left)?left.map(s=>strokeOf(s)):[left]}
// What an eraser moving from a to b can reach at all, still from the lowest to the highest
export function along([a,b],[u,v],m){
  const l=Math.min(a,u)-m,r=Math.max(a,u)+m,t=Math.min(b,v)-m,d=Math.max(b,v)+m
  return within(pg(),{x:l,y:t,w:r-l,h:d-t}).filter(o=>{const q=bounds(o),k=o.size||4;return q.x-k<=r&&q.x+q.w+k>=l&&q.y-k<=d&&q.y+q.h+k>=t})
}
// Holes in the ink are drawn over once all samples of a movement are done, close ones together
function tear(g,a){g.tearing=true;(g.torn??=[]).push(a)}
export function repair(g){
  const all=g.torn;if(!all)return
  g.torn=null;const whole=board()?visible():{x:0,y:0,w:pg().w,h:pg().h}
  for(const a of cluster(all,whole)||[whole])mend(a)
}
// The part of every stroke under the eraser as it moved from a to b
function wipeOut(g,a,b){
  for(const o of along(a,b,wipe/scale+1)){
    if(!allowed(o)||o.fill)continue
    const r=rub(o,a,b,wipe/scale);if(!r)continue
    leave(g,o,r.left);if(r.area)tear(g,r.area)
  }
}
// The stretch of line under the pointer up to the nearest crossings
function excess(x,y,o=list().findLast(o=>allowed(o)&&!o.fill&&under(o,x,y))){
  if(!o)return null
  if(aimed?.o!==o||aimed.rev!==rev||aimed.scale!==scale)put.aimed={o,rev,scale,cuts:crossings(o,list().filter(q=>q!==o),2/scale)}
  const s=between(aimed.cuts,x,y);return s&&{...s,o}
}
function snip(g,s,x,y){
  const e=s.o.type==='sketch'&&s.whole&&edgeAt(s.o,x,y,12/scale)
  leave(g,s.o,e?whole3d(s.o,e):s.left);put.aimed=null;tear(g,footprint(s.o))
}
function trimAlong(g,a,b){
  for(let k=0;k<30;k++){
    let at=null;const o=along(a,b,3).findLast(o=>allowed(o)&&!o.fill&&(at=struck(o,a,b)));if(!o)return
    const s=excess(...at,o);if(!s)return
    snip(g,s,...at)
  }
}
// Show beforehand what a tap would trim
export function hover(e){
  const at=xy(e);cancelAnimationFrame(hovering)
  put.hovering=requestAnimationFrame(()=>{
    if(gesture||mode!=='erase'||rubber!=='trim')return
    const was=doomed;put.doomed=excess(...at);if(was||doomed)overlay()
  })
}
let struckOut=0
export function strike(gone){
  const s=new Set(gone);record();pg().objs=list().filter(o=>!s.has(o));changed()
  if(struckOut++<3)toast(keys('Đã xóa phần gạch bỏ. Ctrl + Z để lấy lại, hoặc tắt trong Cài đặt bút.'),4200)
}

// What this module waits for
export function listen(){
  stage.onpointerleave=()=>{cancelAnimationFrame(hovering);if(doomed){put.doomed=null;if(!gesture)overlay()}}
}
