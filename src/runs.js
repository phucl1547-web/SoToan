// What lies on a big board, in short stretches of its list, from the lowest to the highest. What is written one after
// the other mostly lies together too. So a stretch far away can be passed over as a whole when an area is drawn or
// something is looked for, and only the stretches that changed are written to the disk, see save() in files.js.
// Objects are never changed once they are in the list, but replaced. The only ones that do change where they are belong
// to the selection: a stretch that has one is `unsure`. It is looked through every time, and written every time.
import {frame,framed} from './render.js'
const size=192
const owner=new WeakMap()
let moving=new Set()
export const hold=objs=>{moving=new Set(objs)}
function make(objs){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,pics=false,unsure=false
  for(const o of objs){
    const f=frame(framed(o));if(!(f.w>=0&&f.h>=0))unsure=true
    l=Math.min(l,f.x);t=Math.min(t,f.y);r=Math.max(r,f.x+f.w);b=Math.max(b,f.y+f.h);if(o.img)pics=true;if(moving.has(o))unsure=true
  }
  const run={objs,l,t,r,b,pics,unsure,moving};for(const o of objs)owner.set(o,run);return run
}
const fits=(list,i,objs)=>{if(i+objs.length>list.length)return false;for(let k=0;k<objs.length;k++)if(list[i+k]!==objs[k])return false;return true}
// The stretches of a page as it is now. Those in which nothing changed are the same as before
export function runs(p){
  const list=p.objs,out=[];let some=[]
  const close=()=>{
    if(!some.length)return
    // Small ones that follow each other become one
    const before=out.at(-1);if(before&&before.objs.length+some.length<=size)out[out.length-1]=make([...before.objs,...some]);else out.push(make(some))
    some=[]
  }
  for(let i=0;i<list.length;){
    const r=owner.get(list[i])
    if(r&&(!r.unsure||r.moving===moving)&&r.objs[0]===list[i]&&fits(list,i,r.objs)){close();out.push(r);i+=r.objs.length}
    else{some.push(list[i++]);if(some.length>=size)close()}
  }
  close();return out
}
// Take the stretches as they were read from the disk
export function prime(p,parts){p.objs=parts.flat();return parts.map(make)}
// Everything that may reach into an area, from the lowest to the highest. `pics`: only pictures matter
export function each(p,a,fn,pics=false){
  if(p.objs.length<=size){for(const o of p.objs)fn(o);return}
  const m=a.scale?2.5/a.scale:0
  for(const r of runs(p))if((!pics||r.pics)&&(r.unsure||r.l-m<a.x+a.w&&r.r+m>a.x&&r.t-m<a.y+a.h&&r.b+m>a.y))for(const o of r.objs)fn(o)
}
export const within=(p,a,pics)=>{const out=[];each(p,a,o=>out.push(o),pics);return out}
