// What an eraser can take away besides a whole stroke: the part under it, or the stretch of a line up to
// the nearest crossings. Also tells when ink has been scratched out with the pen.
import {mesh} from './geo.js'
import {points} from './pack.js'
import {handles} from './smooth.js'
import {rim,inside} from './figures.js'
import {bounds,measure,spin} from './render.js'
import {linesOf} from './sketch.js'
import {outline} from './lasso.js'
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mix=(a,b,t)=>a+(b-a)*t,tau=2*Math.PI
export function toSegment(p,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)))
  return {t,d:Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
}
const box=(p,m=0)=>{let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(const [x,y] of p){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return {x:l-m,y:t-m,w:r-l+2*m,h:b-t+2*m}}
const apartBoxes=(a,b)=>a.x>b.x+b.w||b.x>a.x+a.w||a.y>b.y+b.h||b.y>a.y+a.h
export const union=(a,b)=>!a?b:!b?a:box([[a.x,a.y],[a.x+a.w,a.y+a.h],[b.x,b.y],[b.x+b.w,b.y+b.h]])
// ---- A stroke as a curve: position s runs from 0 to the number of its pieces
function curve(o){
  const p=points(o),n=p.length-1,H=[]
  const bend=i=>o.smooth?H[i]??=handles(p,i,!!o.crisp):null
  return {o,p,n,bend,at(s){
    const i=Math.min(n,Math.floor(s)+1),t=s-i+1,a=p[i-1],b=p[i],h=bend(i)
    if(!n||t<=0)return a||p[0]
    if(t>=1)return b
    const w=mix(a[2],b[2],t);if(!h)return [mix(a[0],b[0],t),mix(a[1],b[1],t),w]
    const u=1-t,c=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];return [c[0]*a[0]+c[1]*h[0]+c[2]*h[2]+c[3]*b[0],c[0]*a[1]+c[1]*h[1]+c[2]*h[3]+c[3]*b[1],w]
  }}
}
// The strokes an object is made of. Outlines are closed: they end where they begin.
export function strokesOf(o){
  if(o.kind==='stroke')return [{o}]
  if(o.type==='sketch'||o.type==='poly')return linesOf(o).map(s=>({o:{kind:'stroke',color:s.color,size:s.size,line:true,...s.dash&&{dash:s.dash},pts:[[...s.a,1],[...s.b,1]]}}))
  let p=rim(o).map(q=>[...o.angle?spin(q,[o.x+o.w/2,o.y+o.h/2],o.angle):q,1]);p.push(p[0])
  return [{closed:true,o:{kind:'stroke',color:o.color,size:o.size,smooth:true,...o.dash&&{dash:o.dash},pts:p}}]
}
// What stays of a stroke when the stretches `gone`, [from,to] in order, are taken out
function remains({o,closed},c,gone){
  const {p,n}=c,{q,x,y,w,h,pts,...rest}=o,keep=[];let s=0
  for(const [a,b] of gone){if(a>s)keep.push([s,a]);s=Math.max(s,b)}
  if(s<n)keep.push([s,n])
  const run=o.dash?measure({...rest,pts:p},[0],n+1):null
  const out=keep.map(([a,b])=>{
    const first=Math.floor(a)+1,last=Math.ceil(b),line=[c.at(a)]
    for(let i=first;i<=last;i++){
      const t0=i===first?a-i+1:0,t1=i===last?b-i+1:1
      // Curves are shaped by neighbouring points, which are missing at a cut: closer points hold the shape
      const l=o.smooth?len(p[i-1],p[i])*(t1-t0):0,m=l>6?Math.min(40,Math.ceil(l/5)):1
      for(let k=1;k<=m;k++)line.push(c.at(i-1+mix(t0,t1,k/m)))
    }
    const r={...rest,pts:line}
    if(run){const i=Math.floor(a);r.phase=(o.phase||0)+run[i]+(a>i?(run[i+1]-run[i])*(a-i):0)}
    if(o.tip){
      // Arrowheads stay with their end
      const start=a===0&&o.tip==='both',end=b===n
      if(!start&&!end)delete r.tip
      else if(!(start&&end)&&o.tip==='both'){r.tip='end';if(start)r.pts=line.reverse()}
    }
    return r
  })
  if(closed&&keep.length>1&&keep[0][0]===0&&keep.at(-1)[1]===n){const last=out.pop();last.pts.push(...out[0].pts.slice(1));out[0]=last}
  // No crumbs
  return out.filter(r=>{let l=0;for(let i=1;i<r.pts.length;i++)l+=len(r.pts[i-1],r.pts[i]);return l>Math.max(.5,o.size*.4)})
}
// ---- The part under a round eraser of radius r that moved from a to b.
// Returns {left, area}: the strokes that stay and what must be painted again; null when nothing was touched.
export function rub(o,a,b,r){
  if(apartBoxes(bounds(o),box([a,b],r+(o.size||4))))return null
  const parts=strokesOf(o).map(part=>{
    const c=curve(part.o),{p,n}=c,reach=r+part.o.size/2,B=box([a,b],reach),covered=q=>toSegment(q,a,b).d<=reach
    if(!n)return covered(p[0])?{part,c,gone:null}:{part,c}
    const gone=[];let open=covered(p[0])?0:null
    for(let i=1;i<=n;i++){
      const h=c.bend(i);if(apartBoxes(B,box(h?[p[i-1],p[i],[h[0],h[1]],[h[2],h[3]]]:[p[i-1],p[i]])))continue
      const steps=Math.min(400,Math.max(2,Math.ceil(len(p[i-1],p[i])*1.3/(reach*.35))))
      for(let k=1;k<=steps;k++){
        const now=covered(c.at(i-1+k/steps));if(now===(open!==null))continue
        let l=i-1+(k-1)/steps,u=i-1+k/steps;for(let j=0;j<14;j++){const m=(l+u)/2;if(covered(c.at(m))===now)u=m;else l=m}
        if(now)open=u;else{gone.push([open,l]);open=null}
      }
    }
    if(open!==null)gone.push([open,n])
    return gone.length?{part,c,gone}:{part,c}
  })
  if(parts.every(q=>q.gone===undefined))return null
  let area=null
  if(o.kind!=='stroke')area=box([[bounds(o).x,bounds(o).y],[bounds(o).x+bounds(o).w,bounds(o).y+bounds(o).h]],8+2*(o.size||4))
  else for(const {c,gone} of parts)for(const [s,e] of gone||[[0,c.n]]){
    const near=c.p.slice(Math.max(0,Math.floor(s)-3),Math.ceil(e)+4),b=box(near);area=union(area,box(near,6+2*o.size+(o.tip?12+4*o.size:0)+.15*Math.min(300,Math.max(b.w,b.h))))
  }
  return {area,left:parts.flatMap(({part,c,gone})=>gone===undefined?[part.o]:gone?remains(part,c,gone):[])}
}
// ---- Up to the nearest crossings
const fine=new WeakMap()
// The curve as short straight pieces, each point with its position
function flat(o){
  if(!fine.has(o)){
    const c=curve(o),out=[[...c.at(0).slice(0,2),0]]
    for(let i=1;i<=c.n;i++){const m=o.smooth?Math.min(24,Math.max(1,Math.ceil(len(c.p[i-1],c.p[i])/5))):1;for(let k=1;k<=m;k++)out.push([...c.at(i-1+k/m).slice(0,2),i-1+k/m])}
    fine.set(o,out)
  }
  return fine.get(o)
}
// Everything visible that can cut a line: {pts, open, size}
function traces(o){
  if(o.kind==='stroke')return o.marker?[]:[{pts:flat(o),open:true,size:o.size}]
  if(o.kind!=='geo')return []
  if(o.size&&o.type!=='poly')return strokesOf(o).map(s=>({pts:flat(s.o),size:o.size}))
  const {type,x,y,w,h}=o,turned=p=>({pts:p.map(q=>o.angle?spin(q,[x+w/2,y+h/2],o.angle):q),size:2})
  if(['circle','ellipse','sphere'].includes(type))return [turned(Array.from({length:97},(_,i)=>[x+w/2+w*.425*Math.cos(i*tau/96),y+h/2+h*.425*Math.sin(i*tau/96)]))]
  if(type==='axes')return [turned([[x+w*.04,y+h/2],[x+w*.96,y+h/2]]),turned([[x+w/2,y+h*.04],[x+w/2,y+h*.96]])]
  const {points:p,edges,helpers}=mesh(o),at=i=>[p[i][0]+x,p[i][1]+y];return [...edges,...helpers].filter(([i,j])=>p[i]&&p[j]).map(([i,j])=>({pts:[at(i),at(j)],open:true,size:o.size||o.pen||2}))
}
// Where segments a-b and c-d cross, as the share of a-b
function crossing(a,b,c,d){
  if(Math.max(a[0],b[0])<Math.min(c[0],d[0])||Math.max(c[0],d[0])<Math.min(a[0],b[0])||Math.max(a[1],b[1])<Math.min(c[1],d[1])||Math.max(c[1],d[1])<Math.min(a[1],b[1]))return null
  const u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-c[0],d[1]-c[1]],den=u[0]*v[1]-u[1]*v[0];if(Math.abs(den)<1e-9)return null
  const t=((c[0]-a[0])*v[1]-(c[1]-a[1])*v[0])/den,s=((c[0]-a[0])*u[1]-(c[1]-a[1])*u[0])/den
  return t>=0&&t<=1&&s>=0&&s<=1?t:null
}
function nearest(f,q){let best={d:Infinity};for(let i=1;i<f.length;i++){const {t,d}=toSegment(q,f[i-1],f[i]);if(d<best.d)best={d,s:mix(f[i-1][2],f[i][2],t)}}return best}
// Cut positions on every stroke of o. `slack` forgives lines that stop just short of each other.
export function crossings(o,others,slack){
  const parts=strokesOf(o).filter(q=>points(q.o).length>1),far=o.kind==='stroke'?bounds(o):null
  const knives=others.filter(q=>!far||!apartBoxes(far,(b=>({x:b.x-20,y:b.y-20,w:b.w+40,h:b.h+40}))(bounds(q)))).flatMap(traces)
  return parts.map(part=>{
    const f=flat(part.o),size=part.o.size,B=box(f,size+slack),cuts=[]
    const own=parts.filter(q=>q!==part).map(q=>({pts:flat(q.o),open:true,size}))
    for(const {pts,open,size:z} of [...own,...knives]){
      if(apartBoxes(B,box(pts,z)))continue
      for(let i=1;i<f.length;i++)for(let j=1;j<pts.length;j++){const t=crossing(f[i-1],f[i],pts[j-1],pts[j]);if(t!==null)cuts.push(mix(f[i-1][2],f[i][2],t))}
      if(open)for(const q of [pts[0],pts.at(-1)]){const {s,d}=nearest(f,q);if(d<=(size+z)/2+slack)cuts.push(s)}
    }
    // A stroke that crosses itself, such as a circle drawn a little too far
    if(!part.closed&&f.length<1500)for(let i=1;i<f.length;i++)for(let j=i+2;j<f.length;j++){const t=crossing(f[i-1],f[i],f[j-1],f[j]);if(t!==null)cuts.push(mix(f[i-1][2],f[i][2],t),mix(f[j-1][2],f[j][2],crossing(f[j-1],f[j],f[i-1],f[i])))}
    // Meeting at the very end is no crossing
    const run=[0];for(let i=1;i<f.length;i++)run.push(run[i-1]+len(f[i-1],f[i]))
    const upTo=s=>{let i=1;while(i<f.length-1&&f[i][2]<s)i++;return mix(run[i-1],run[i],(s-f[i-1][2])/(f[i][2]-f[i-1][2]))},end=size/2+slack
    cuts.sort((a,b)=>a-b);return {part,cuts:part.closed?cuts:cuts.filter(s=>{const l=upTo(s);return l>end&&run.at(-1)-l>end})}
  })
}
// The stretch at (x,y) between two crossings: {left, path, whole}
export function stretch(all,x,y){
  let best=null
  for(const c of all){const q=nearest(flat(c.part.o),[x,y]);if(!best||q.d<best.d)best={...q,...c}}
  if(!best)return null
  const {part,cuts,s}=best,c=curve(part.o),n=c.n;let lo=cuts.findLast(v=>v<=s),hi=cuts.find(v=>v>s),gone
  if(part.closed&&cuts.length>1){lo??=cuts.at(-1);hi??=cuts[0];gone=lo<hi?[[lo,hi]]:[[0,hi],[lo,n]]}
  else gone=part.closed?[[0,n]]:[[lo??0,hi??n]]
  const walk=([a,b])=>[c.at(a),...flat(part.o).filter(q=>q[2]>a&&q[2]<b),c.at(b)].map(q=>q.slice(0,2)),path=gone.length>1?[...walk(gone[1]),...walk(gone[0])]:walk(gone[0])
  return {path,size:part.o.size,whole:gone.length===1&&gone[0][0]===0&&gone[0][1]===n,left:all.flatMap(q=>q.part===part?remains(part,c,gone):[q.part.o])}
}
// Where the pointer, moving from a to b, crosses an object
export function struck(o,a,b){
  if(apartBoxes(bounds(o),box([a,b],2)))return null
  for(const {pts} of o.marker?[{pts:flat(o)}]:traces(o))for(let i=1;i<pts.length;i++){const t=crossing(a,b,pts[i-1],pts[i]);if(t!==null)return [mix(a[0],b[0],t),mix(a[1],b[1],t)]}
  return null
}
// ---- Scratching out: a dense zigzag over ink
function hull(p){
  const s=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=q=>{const h=[];for(const c of q){while(h.length>1&&(h.at(-1)[0]-h.at(-2)[0])*(c[1]-h.at(-2)[1])-(h.at(-1)[1]-h.at(-2)[1])*(c[0]-h.at(-2)[0])<=0)h.pop();h.push(c)}h.pop();return h}
  return [...half(s),...half(s.reverse())]
}
// How often the stroke runs to and fro along direction (u,v)
function legs(p,u,v){
  const d=p.map(q=>q[0]*u+q[1]*v),lo=Math.min(...d),hi=Math.max(...d),need=.4*(hi-lo);let n=0,dir=0,last=d[0]
  for(const x of d){if(dir>=0&&x>last||dir<=0&&x<last&&dir)last=x;else if(Math.abs(x-last)>=need){dir=Math.sign(x-last);last=x;n++}else if(!dir&&x<last-need){dir=-1;last=x}}
  return {n:n+1,span:hi-lo}
}
export function zigzag(p,unit){
  if(p.length<8)return null
  let mx=0,my=0,xx=0,xy=0,yy=0,W=0
  for(let i=1;i<p.length;i++){const w=len(p[i-1],p[i]);W+=w;mx+=w*(p[i][0]+p[i-1][0])/2;my+=w*(p[i][1]+p[i-1][1])/2}
  mx/=W;my/=W;for(let i=1;i<p.length;i++){const w=len(p[i-1],p[i]),x=(p[i][0]+p[i-1][0])/2-mx,y=(p[i][1]+p[i-1][1])/2-my;xx+=w*x*x;xy+=w*x*y;yy+=w*y*y}
  const a=Math.atan2(2*xy,xx-yy)/2,u=Math.cos(a),v=Math.sin(a),long=legs(p,u,v),wide=legs(p,-v,u)
  if(long.span<14*unit||!(long.n>=5||wide.n>=6&&wide.span>8*unit))return null
  const h=hull(p),c=[mx,my];return h.length<3?null:h.map(q=>[c[0]+(q[0]-c[0])*.93,c[1]+(q[1]-c[1])*.93])
}
// The objects a stroke scratches out, or none if it is ordinary writing
export function scratched(p,objs,unit){
  const h=zigzag(p,unit);if(!h)return []
  const B=box(p),on=objs.filter(o=>{
    if(!(o.kind==='stroke'||o.kind==='text'||o.kind==='formula'||o.kind==='geo'&&o.size)||apartBoxes(B,bounds(o)))return false
    const q=outline(o);return q.filter(([x,y])=>inside(h,x,y)).length>=.65*q.length
  })
  // What lies below must fill a good part of the scribble: shading an area with a small mark in it is not erasing
  const ink=on.filter(o=>!o.marker);if(!ink.length)return []
  const U=ink.map(bounds).reduce(union);return Math.max(U.w/B.w,U.h/B.h)>=.35?on:[]
}
