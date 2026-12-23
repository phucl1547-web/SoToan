// Which objects a hand-drawn loop picks up: only those that lie inside it with all that is drawn of them
import {mesh,thickness} from './geo.js'
import {bounds,cover,hit,object,spin,stand} from './render.js'
import {canvas,img} from './files.js'
import {points} from './pack.js'
import {inside,rim} from './figures.js'
// Evenly spaced points along a stroke, however unevenly the pen reported it
function along(p,n=24){
  const run=[0];for(let i=1;i<p.length;i++)run.push(run[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const total=run.at(-1);if(!total)return [p[0]]
  let i=1
  return Array.from({length:n},(_,k)=>{
    const at=total*(k+.5)/n;while(run[i]<at)i++
    const t=(at-run[i-1])/(run[i]-run[i-1])
    return [0,1].map(d=>p[i-1][d]+(p[i][d]-p[i-1][d])*t)
  })
}
// The visible lines of a figure: its frame is much larger than the drawing inside
function drawn(o){
  const {type,w,h}=o,mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  if(['circle','ellipse','sphere'].includes(type))return Array.from({length:16},(_,i)=>[w/2+w*.425*Math.cos(i*Math.PI/8),h/2+h*.425*Math.sin(i*Math.PI/8)])
  const {points:p,edges}=type==='axes'?{points:[[w*.04,h/2],[w*.96,h/2],[w/2,h*.96],[w/2,h*.04]],edges:[[0,1],[2,3]]}:mesh(o)
  return edges.flatMap(([i,j])=>[.1,.3,.5,.7,.9].map(t=>mix(p[i],p[j],t)))
}
const grid=[.1,.3,.5,.7,.9]
export function outline(o){
  if(o.angle){const c=[o.x+o.w/2,o.y+o.h/2];return outline({...o,angle:0}).map(p=>spin(p,c,o.angle))}
  if(o.kind==='stroke')return along(points(o))
  if(o.size&&o.kind==='geo'){const p=rim(o);return along([...p,p[0]])}
  return (o.kind==='geo'?drawn(o):grid.flatMap(x=>grid.map(y=>[x*o.w,y*o.h]))).map(([x,y])=>[x+o.x,y+o.y])
}
// Smallest convex outline round some points
export function hull(p){
  const s=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=q=>{
    const h=[];for(const c of q){while(h.length>1){const a=h[h.length-2],b=h[h.length-1];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)break;h.pop()}h.push(c)}
    h.pop();return h}
  return [...half(s),...half(s.reverse())]
}
// Is there something drawn at this point? Ready-made figures count only by their lines, solids by their body
// too, so that writing goes on inside an empty figure and next to a solid within its frame.
export function drawnAt(o,x,y,pad){
  if(o.kind!=='geo'||o.size||o.type==='sketch')return hit(o,x,y,pad)
  if(o.angle)[x,y]=spin([x,y],[o.x+o.w/2,o.y+o.h/2],-o.angle)
  const {type,w,h}=o,at=[x-o.x,y-o.y];let ends
  if(['circle','ellipse','sphere'].includes(type)){
    const p=Array.from({length:49},(_,i)=>[w/2+w*.425*Math.cos(i*Math.PI/24),h/2+h*.425*Math.sin(i*Math.PI/24)]);ends=p.slice(1).map((q,i)=>[p[i],q])
  }else if(type==='axes')ends=[[[w*.04,h/2],[w*.96,h/2]],[[w/2,h*.96],[w/2,h*.04]]]
  else{const {points:p,edges,helpers}=mesh(o);ends=[...edges,...helpers].map(([i,j])=>[p[i],p[j]]).filter(([a,b])=>a&&b)}
  return ends.some(([[a,b],[u,v]])=>{
    const dx=u-a,dy=v-b,t=Math.max(0,Math.min(1,((at[0]-a)*dx+(at[1]-b)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(at[0]-a-t*dx,at[1]-b-t*dy)<=pad+thickness(o)/2
  })||!!o.solid&&inside(hull(ends.flat()),...at)
}
const box=p=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);return {l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)}}
let paper=null
// Draw the object, take the loop away, and see whether any ink is left. `scale` is screen pixels a unit.
function sticksOut(o,a,loop,scale){
  const k=Math.min(scale,1600/Math.max(a.w,a.h)),w=Math.ceil(a.w*k)+2,h=Math.ceil(a.h*k)+2
  paper??=canvas(1,1);paper.width=w;paper.height=h
  const c=paper.getContext('2d',{willReadFrequently:true})
  c.setTransform(k,0,0,k,1-a.x*k,1-a.y*k)
  if(o.img&&!img(o.img)){c.save();stand(c,o);c.fillRect(0,0,o.w,o.h);c.restore()}else object(c,o)
  // The loop itself is a line on the screen: ink that only touches it is not outside
  c.globalCompositeOperation='destination-out';c.lineWidth=2/k;c.lineJoin='round'
  c.beginPath();for(const p of loop)c.lineTo(...p);c.closePath();c.fill();c.stroke()
  const d=c.getImageData(0,0,w,h).data;for(let i=3;i<d.length;i+=4)if(d[i]>45)return true
  return false
}
export function enclosed(objs,loop,scale=1){
  if(loop.length<3)return []
  const L=box(loop),sides=loop.map((p,i)=>box([p,loop[(i||loop.length)-1]])),slack=1/scale
  const on=objs.filter(o=>{
    // A stroke has ink at its very ends, while frames of figures are wider than what is drawn in them
    const q=bounds(o),m=o.kind==='stroke'?slack:Infinity
    if(q.x>L.r||q.x+q.w<L.l||q.y>L.b||q.y+q.h<L.t||q.x<L.l-m||q.x+q.w>L.r+m||q.y<L.t-m||q.y+q.h>L.b+m)return false
    const a=cover(o),near=sides.some(s=>s.r>=a.x&&s.l<=a.x+a.w&&s.b>=a.y&&s.t<=a.y+a.h)
    return near?!sticksOut(o,a,loop,scale):inside(loop,a.x,a.y)
  })
  if(paper)paper.width=paper.height=1
  return on
}
// Did the loop go round most of something without taking in all of it?
export const nearly=(objs,loop)=>loop.length>2&&objs.some(o=>{const p=outline(o);return p.filter(([x,y])=>inside(loop,x,y)).length>p.length/2})
