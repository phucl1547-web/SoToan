// Where a new line catches hold of what is already drawn, and which lines belong to one figure
import {mesh} from './geo.js'
import {bounds} from './render.js'
import {points} from './pack.js'
import {along,meet,build,attach,linesOf,straightParts} from './sketch.js'
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),on=(p,s)=>{const q=along(p,s.a,s.b);return q.t>=0&&q.t<=1?q.d:Math.min(len(p,s.a),len(p,s.b))}
const single=o=>{const p=points(o);return {a:p[0].slice(0,2),b:p.at(-1).slice(0,2),color:o.color,size:o.size,dash:o.dash}}
export const plain=o=>o.kind==='stroke'&&!!o.line&&o.lead===undefined&&!o.marker&&!o.tip&&(o.q?o.q.length:o.pts.length*3)===6
export const solid=o=>o.kind==='geo'&&!!o.solid&&!o.round&&(o.type==='sketch'||o.faces.length>0)
const cornered=o=>o.kind==='geo'&&!o.round&&o.pts.length>1
// ---- Catching: corners first, then crossings, feet of perpendiculars, middles, then any point of a line
export function targets(objs){
  const corners=[],segs=[]
  for(const o of objs){
    if(o.kind==='stroke'&&o.line&&!o.marker){const s=single(o);segs.push(s);corners.push(s.a,s.b)}
    else if(cornered(o)){
      const {points:p,edges,helpers}=mesh(o),at=i=>[p[i][0]+o.x,p[i][1]+o.y]
      p.forEach((q,i)=>q&&corners.push(at(i)))
      for(const [i,j] of [...edges,...helpers])if(p[i]&&p[j])segs.push({a:at(i),b:at(j)})
    }
  }
  return {corners,segs}
}
export function snap({corners,segs},p,from,unit){
  const best=(list,r)=>{let d=r*unit,out=null;for(const q of list){const e=len(p,q);if(e<=d&&(!from||len(q,from)>18*unit)){d=e;out=q}}return out}
  const corner=best(corners,16);if(corner)return corner
  // A line that already passes through the start would only be drawn over
  const near=segs.filter(s=>on(p,s)<=12*unit&&!(from&&on(from,s)<2*unit)).slice(0,24),cross=[],feet=[]
  near.forEach((s,i)=>{
    const u=[s.b[0]-s.a[0],s.b[1]-s.a[1]]
    for(const q of near.slice(i+1)){
      const v=[q.b[0]-q.a[0],q.b[1]-q.a[1]],den=u[0]*v[1]-u[1]*v[0];if(Math.abs(den)<.05*Math.hypot(...u)*Math.hypot(...v))continue
      const t=((q.a[0]-s.a[0])*v[1]-(q.a[1]-s.a[1])*v[0])/den,c=[s.a[0]+t*u[0],s.a[1]+t*u[1]];if(on(c,s)<.01&&on(c,q)<.01)cross.push(c)
    }
    if(from){const {t}=along(from,s.a,s.b);if(t>0&&t<1)feet.push([s.a[0]+t*u[0],s.a[1]+t*u[1]])}
  })
  const at=best(cross,11)||best(near.map(s=>[(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2]),10)||best(feet,9);if(at)return at
  return best(near.map(s=>{const t=Math.max(0,Math.min(1,along(p,s.a,s.b).t));return [s.a[0]+t*(s.b[0]-s.a[0]),s.a[1]+t*(s.b[1]-s.a[1])]}),8)
}
// ---- Belonging together
// The straight pieces of an object, or null when it is not made of straight lines
export function pieces(o){
  if(plain(o))return [single(o)]
  if(o.kind==='stroke'&&!o.marker&&!o.tip&&!o.line){const s=straightParts(points(o));return s&&s.map(([a,b])=>({a,b,color:o.color,size:o.size,dash:o.dash}))}
  if(cornered(o)&&!o.fill&&!o.solid)return linesOf(o)
  return null
}
const shortest=segs=>Math.min(...segs.map(s=>len(s.a,s.b)))
// Everything that touches `start`, directly or through other lines. `free` also takes straight strokes
// written by hand and lines that were taken apart on purpose.
export function gather(objs,start,unit,free=false){
  const known=new Map(),limit=Math.min((free?22:14)*unit,free?32:20),frames=new Map()
  const of=o=>{if(!known.has(o))known.set(o,free||plain(o)&&(!o.loose||o===start)?pieces(o):null);return known.get(o)}
  const frame=o=>{if(!frames.has(o))frames.set(o,bounds(o));return frames.get(o)}
  let body=solid(start)?start:null
  const used=[start],segs=body?[]:of(start)?.slice();if(!segs)return null
  const queue=body?linesOf(body):segs.slice(),rest=new Set(objs.filter(o=>o!==start&&(o.kind==='stroke'&&!o.marker&&!o.tip&&(free||o.line&&!o.loose)||solid(o))))
  while(queue.length){
    const s=queue.pop(),l=Math.min(s.a[0],s.b[0])-limit,r=Math.max(s.a[0],s.b[0])+limit,t=Math.min(s.a[1],s.b[1])-limit,b=Math.max(s.a[1],s.b[1])+limit
    for(const o of rest){
      const f=frame(o);if(f.x>r||f.x+f.w<l||f.y>b||f.y+f.h<t)continue
      const whole=solid(o);if(whole&&body)continue
      const list=whole?linesOf(o):of(o);if(!list){rest.delete(o);continue}
      if(!list.some(q=>meet(s,q,Math.min(limit,.2*Math.min(len(s.a,s.b),len(q.a,q.b))))))continue
      rest.delete(o);used.push(o);queue.push(...list);if(whole)body=o;else segs.push(...list)
      if(used.length>200)return null
    }
  }
  return {used,segs,body}
}
// Corners that only one line reaches: a sign that ends which should meet were not matched
function loose(o){
  const n=Array(o.pts.length).fill(0);for(const [i,j] of mesh(o).edges){n[i]++;n[j]++}
  for(const a of o.aux)for(const i of a.ids)n[i]++
  return n.filter(v=>v===1).length
}
function best(segs,unit){
  const cap=.24*shortest(segs);let out=null
  for(const k of [14,22,32]){const o=build(segs,Math.min(k*unit,1.6*k,cap)),n=o&&loose(o);if(o&&(!out||n<out.n))out={o,n};if(out?.n===0)break}
  return out?.o
}
// One figure from the lines, joined to the solid they touch if there is one
export function assemble({segs,body},unit){
  if(!segs.length)return null
  if(!body)return best(segs,unit)||null
  const tol=Math.min(14*unit,20,.24*shortest(segs))
  // Never turned nor extended: reading the whole drawing again gives the best depth
  if(body.raw&&body.aux.every(a=>a.mode==='on')){
    const o=build([...linesOf(body),...segs],tol);if(o&&(o.faces.length||!body.faces.length))return {...o,labels:body.labels,color:body.color}
  }
  return attach(body,segs,tol)
}
