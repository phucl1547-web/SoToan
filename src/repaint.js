// Which parts of a drawing have to be drawn again. A canvas remembers the objects it shows, from the lowest to the
// highest, and is compared with those it should show. Objects on a page are never changed in place, they are
// replaced (the undo steps rely on the same), so comparing them is enough.
import {footprint,joinAreas} from './render.js'
const most=160,rectangles=6
// `was` and `now` are {list, pics}: pics holds the decoded picture each image was drawn with.
// Returns the areas that differ, none if there are none, or null if everything had better be drawn
export function differences(was,now,whole){
  const A=was.list,B=now.list;let a=0,b=A.length,c=B.length
  while(a<b&&a<c&&A[a]===B[a])a++
  while(b>a&&c>a&&A[b-1]===B[c-1]){b--;c--}
  const old=A.slice(a,b),fresh=B.slice(a,c),had=new Set(old),has=new Set(fresh)
  const changed=[...old.filter(o=>!has.has(o)),...fresh.filter(o=>!had.has(o))]
  if(changed.length>most)return null
  // What stays must still lie in the same order
  const stay=old.filter(o=>has.has(o)),still=fresh.filter(o=>had.has(o))
  if(stay.some((o,i)=>o!==still[i]))return null
  for(const [o,im] of now.pics)if(was.pics.has(o)&&was.pics.get(o)!==im)changed.push(o)
  return cluster(changed.map(footprint),whole)
}
const size=a=>a.w*a.h
// Areas that lie close together become one; null when they cover most of the whole
export function cluster(all,whole){
  const out=[]
  for(let q of all){
    const x=Math.max(q.x,whole.x),y=Math.max(q.y,whole.y),w=Math.min(q.x+q.w,whole.x+whole.w)-x,h=Math.min(q.y+q.h,whole.y+whole.h)-y
    if(w<=0||h<=0)continue
    q={x,y,w,h}
    // Neighbours are repaired together
    for(let i=0;i<out.length;i++){const u=joinAreas(q,out[i]);if(size(u)<=1.3*(size(q)+size(out[i]))){q=u;out.splice(i,1);i=-1}}
    out.push(q)
  }
  while(out.length>rectangles){const q=out.pop();out[0]=joinAreas(out[0],q)}
  return out.reduce((s,q)=>s+size(q),0)>.6*size(whole)?null:out
}
export const pictures=(list,get)=>{const m=new Map();for(const o of list)if(o.img)m.set(o,get(o.img)||null);return m}
