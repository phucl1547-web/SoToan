// A sheet stands upright or lies on its side. Lying, it takes the whole width of the window. It is wider in units
// too, so that ink and ruling look about as large as on an upright sheet and every line simply holds more.
export const upright={w:1000,h:1294},lying={w:1600,h:1236}
export const wide=p=>p.w>1000
// Keep the exact points for an immediate reversal, avoiding a second round of scaling.
const original=new WeakMap()
const near1=v=>Math.abs(v-1)<.004
// The page turned, as a new object. All that could be seen on it still can: what would not fit is made smaller,
// ruling and all, and `shrunk` remembers by how much, so that turning the page back gives the old size again.
// box: the frame of an object with its ink; transform: see render.js
export function turned(p,lie,box,transform){
  const {w,h}=lie?lying:upright,was=p.shrunk||1;let r=0,b=0
  const prior=original.get(p)
  if(prior&&prior.w===w&&prior.h===h&&prior.rule===p.rule&&prior.after.length===p.objs.length&&prior.after.every((o,i)=>o===p.objs[i])){
    const q={...p,w,h,objs:[...prior.objs]}
    for(const k of ['shrunk','rule'])if(prior.before[k]===undefined)delete q[k];else q[k]=prior.before[k]
    return q
  }
  for(const o of p.objs){const q=box(o);r=Math.max(r,Math.min(p.w,q.x+q.w));b=Math.max(b,Math.min(p.h,q.y+q.h))}
  const k=Math.min(1/was,w/Math.max(r,1),h/Math.max(b,1))
  if(near1(k))return {...p,w,h}
  const q={...p,w,h,objs:p.objs.map(o=>{const c=structuredClone(o);transform(c,o,0,0,k,0,0,k);return c})}
  const set=(key,v)=>{if(near1(v))delete q[key];else q[key]=v}
  set('shrunk',was*k);set('rule',Math.max(.2,(p.rule||1)*k))
  original.set(q,{w:p.w,h:p.h,rule:q.rule,after:[...q.objs],objs:[...p.objs],before:{rule:p.rule,shrunk:p.shrunk}})
  return q
}
