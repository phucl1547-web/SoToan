// Which objects a hand-drawn loop picks up: those with more than half of what is drawn inside it
import {mesh} from './geo.js'
import {bounds} from './render.js'
import {points} from './pack.js'
// Winding number, so a loop that overlaps its own start still counts as inside
export function inside(loop,x,y){
  let turns=0
  for(let i=0,j=loop.length-1;i<loop.length;j=i++){
    const [a,b]=loop[j],[u,v]=loop[i]
    if((b<=y)===(v<=y))continue
    const side=(u-a)*(y-b)-(x-a)*(v-b)
    if(v>b&&side>0)turns++
    if(v<b&&side<0)turns--
  }
  return turns!==0
}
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
  if(o.kind==='stroke')return along(points(o))
  return (o.kind==='geo'?drawn(o):grid.flatMap(x=>grid.map(y=>[x*o.w,y*o.h]))).map(([x,y])=>[x+o.x,y+o.y])
}
export function enclosed(objs,loop){
  if(loop.length<3)return []
  const xs=loop.map(p=>p[0]),ys=loop.map(p=>p[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
  return objs.filter(o=>{
    const q=bounds(o)
    if(q.x>r||q.x+q.w<l||q.y>b||q.y+q.h<t)return false
    const pts=outline(o)
    return pts.filter(([x,y])=>inside(loop,x,y)).length>pts.length/2
  })
}
