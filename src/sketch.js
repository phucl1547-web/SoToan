// Turns separate lines whose ends meet into one figure with corners that can be moved and turned.
// A drawing has no depth, so it is read the way textbooks draw: the base lies flat and is seen from
// slightly above, what stands on it is upright, and dashed edges are at the back.
import {mesh,view,thickness} from './geo.js'
const len=(a,b=[0,0])=>Math.hypot(a[0]-b[0],a[1]-b[1]),mean=a=>a.reduce((s,v)=>s+v,0)/a.length
const mid=ps=>[0,1].map(k=>mean(ps.map(p=>p[k]))),key=(i,j)=>Math.min(i,j)+'-'+Math.max(i,j)
export function along(p,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)
  return {t,d:Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
}
const reach=(p,s)=>{const t=Math.max(0,Math.min(1,along(p,s.a,s.b).t));return len(p,[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t])}
export const meet=(s,q,tol)=>[s.a,s.b].some(p=>reach(p,q)<=tol)||[q.a,q.b].some(p=>reach(p,s)<=tol)
// ---- From lines to corners and edges
function graph(segs,tol){
  const P=[],n=[],E=new Map()
  const at=p=>{
    let i=P.findIndex(q=>len(p,q)<=tol)
    if(i<0){i=P.length;P.push([p[0],p[1]]);n.push(1)}
    else{n[i]++;P[i]=P[i].map((v,k)=>v+(p[k]-v)/n[i])}
    return i
  }
  for(const s of segs){const i=at(s.a),j=at(s.b);if(i!==j&&!E.has(key(i,j)))E.set(key(i,j),{...s,i,j})}
  return {P,E}
}
const around=(E,v)=>[...E.values()].flatMap(e=>e.i===v?[e.j]:e.j===v?[e.i]:[])
// Points that lie on an edge, such as the middle of SA, follow that edge instead of being corners.
// With `strict` a point where three or more edges meet is always a corner.
function joints(P,E,tol,strict){
  const core=new Map(E),wires=[],on=new Set()
  for(let v=0;v<P.length;v++){
    const nb=around(core,v);if(nb.length<2||strict&&nb.length>2)continue
    const used=new Set()
    for(const a of nb)for(const b of nb)if(a<b&&!used.has(a)&&!used.has(b)){
      const u=[0,1].map(k=>P[a][k]-P[v][k]),w=[0,1].map(k=>P[b][k]-P[v][k])
      if((u[0]*w[0]+u[1]*w[1])/(len(u)*len(w)||1)>-.996||along(P[v],P[a],P[b]).d>tol)continue
      const e=core.get(key(a,v));core.delete(key(a,v));core.delete(key(v,b))
      if(!core.has(key(a,b)))core.set(key(a,b),{...e,i:a,j:b})
      on.add(v);used.add(a).add(b)
    }
  }
  for(let v=0;v<P.length;v++){
    if(on.has(v)||strict&&around(core,v).length>2)continue
    if([...core.values()].some(e=>{const {t,d}=along(P[v],P[e.i],P[e.j]);return e.i!==v&&e.j!==v&&d<=tol&&t>.04&&t<.96}))on.add(v)
  }
  // An edge that ends in such a point is an extra line across the figure
  for(const [k,e] of core)if(on.has(e.i)||on.has(e.j)){core.delete(k);wires.push(e)}
  return {core,wires,on}
}
// ---- Which solid is it?
function cycles(E,vs){
  const nb=new Map(vs.map(v=>[v,around(E,v)])),out=[]
  const walk=path=>{
    if(out.length>3000)return
    for(const w of nb.get(path.at(-1))){
      if(w===path[0]&&path.length>2&&path[1]<path.at(-1))out.push([...path])
      else if(w>path[0]&&!path.includes(w)&&path.length<10)walk([...path,w])
    }
  }
  for(const v of vs)walk([v])
  return out
}
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const cross=(a,b,c,d)=>turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0
const simple=(P,c)=>!c.some((v,i)=>c.some((w,j)=>j>i+1&&!(i===0&&j===c.length-1)&&cross(P[v],P[c[i+1]],P[w],P[c[(j+1)%c.length]])))
function within(P,c,p){let r=false;c.forEach((v,i)=>{const a=P[v],b=P[c[(i+1)%c.length]];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])r=!r});return r}
function recognise(P,E,vs){
  const all=cycles(E,vs).filter(c=>simple(P,c)),nb=new Map(vs.map(v=>[v,new Set(around(E,v))]))
  if(!all.length)return null
  const whole=all.find(c=>c.length===vs.length)
  if(whole&&E.size===vs.length)return {kind:'flat'}
  // A polygon with some of its diagonals, none of them crossing or dashed
  const drawn=[...E.values()]
  if(whole&&drawn.length<2*vs.length-2&&!drawn.some(e=>e.dash)&&!drawn.some((e,i)=>drawn.some((f,j)=>j>i&&new Set([e.i,e.j,f.i,f.j]).size===4&&cross(P[e.i],P[e.j],P[f.i],P[f.j]))))
    if(all.some(c=>c.length===vs.length&&drawn.every(e=>within(P,c,mid([P[e.i],P[e.j]]))||c.some((v,k)=>key(v,c[(k+1)%c.length])===key(e.i,e.j)))))return {kind:'flat'}
  // A parallelogram with both diagonals is a flat figure; any other four joined corners are a pyramid
  if(vs.length===4&&E.size===6&&![...E.values()].some(e=>e.dash)){
    const c=all.find(c=>c.length===4&&cross(P[c[0]],P[c[2]],P[c[1]],P[c[3]]))
    if(c&&len(mid([P[c[0]],P[c[2]]]),mid([P[c[1]],P[c[3]]]))<.06*(len(P[c[0]],P[c[2]])+len(P[c[1]],P[c[3]]))/2)return {kind:'flat'}
  }
  let best=null
  const offer=o=>{if(!best||o.score>best.score)best=o}
  const height=Math.max(...vs.map(v=>P[v][1]))-Math.min(...vs.map(v=>P[v][1]))||1
  // Two rings of equal length joined corner to corner: prism, box, frustum
  for(const c of all)for(const s of nb.get(c[0])){
    if(c.includes(s))continue
    for(const d of all){
      const k=d.indexOf(s),n=c.length;if(d.length!==n||k<0||d.some(v=>c.includes(v)))continue
      for(const dir of [1,-1]){
        const top=c.map((_,i)=>d[(k+dir*i+n*2)%n]);if(!c.every((v,i)=>nb.get(v).has(top[i])))continue
        const up=[0,1].map(k=>mean(c.map((v,i)=>P[top[i]][k]-P[v][k])))
        if(up[1]>0||!up[1]&&up[0]<0)continue
        const lean=mean(c.map((v,i)=>Math.abs(P[top[i]][0]-P[v][0])/(len(P[top[i]],P[v])||1)))
        offer({kind:'prism',base:c,top,up,score:2*n-lean-up[1]/height})
      }
    }
  }
  // One corner joined to a whole ring: pyramid. The highest such corner is the apex.
  for(const s of vs)for(const c of all)if(!c.includes(s)&&c.every(v=>nb.get(s).has(v)))
    offer({kind:'pyramid',base:c,apex:s,score:c.length+1-.9*(P[s][1]-Math.min(...vs.map(v=>P[v][1])))/height})
  if(best)return best
  return {kind:'other',base:all.reduce((a,b)=>mid(b.map(v=>P[v]))[1]>mid(a.map(v=>P[v]))[1]?b:a)}
}
// ---- Small slips of the hand: make parallel edges parallel and upright ones upright
function tidy(P,s){
  const Q=P.map(p=>[...p]),square=ring=>{
    if(ring.length!==4)return
    const e=[0,1].map(k=>(Q[ring[0]][k]+Q[ring[2]][k]-Q[ring[1]][k]-Q[ring[3]][k])/4),size=mean(ring.map((v,i)=>len(Q[v],Q[ring[(i+1)%4]])))
    if(4*len(e)<.16*size)ring.forEach((v,i)=>Q[v]=Q[v].map((x,k)=>x+(i%2?1:-1)*e[k]))
  }
  if(s.kind==='prism'){
    const d=s.base.map((v,i)=>[0,1].map(k=>Q[s.top[i]][k]-Q[v][k])),m=mid(d)
    if(Math.max(...d.map(v=>len(v,m)))<.16*len(m)){
      if(Math.abs(m[0])<.07*Math.abs(m[1]))m[0]=0
      s.base.forEach((v,i)=>{const t=s.top[i];for(const k of [0,1]){const c=(Q[v][k]+Q[t][k]-m[k])/2;Q[v][k]=c;Q[t][k]=c+m[k]}})
      square(s.base);s.base.forEach((v,i)=>Q[s.top[i]]=Q[v].map((x,k)=>x+m[k]))
    }
  }else if(s.kind==='pyramid'){
    square(s.base)
    const foot=s.base.find(v=>Math.abs(Q[v][0]-Q[s.apex][0])<.06*Math.abs(Q[v][1]-Q[s.apex][1]))
    if(foot!==undefined){Q[s.apex][0]=Q[foot][0];s.foot=foot}
  }
  return Q
}
// ---- Depth. z grows towards the viewer; `u` is the direction on paper that runs down along the uprights.
function depth(P,E,vs,s){
  const z=new Map();if(s.kind==='flat'){vs.forEach(v=>z.set(v,0));return {z,pitch:0}}
  let u=[0,1]
  if(s.up){const l=len(s.up);if(Math.abs(s.up[0])>.5*l)u=s.up.map(v=>-v/l)}
  const c=mid(s.base.map(v=>P[v])),run=(p,q)=>(p[0]-q[0])*u[0]+(p[1]-q[1])*u[1]
  // The tilt of the base is free: take the one that makes it most regular
  let tilt=.35,least=Infinity
  for(let a=.21;a<(u[0]?1.2:.72);a+=.03){
    const q=s.base.map(v=>[...P[v],run(P[v],c)/Math.tan(a)]),n=q.length,e=q.map((p,i)=>p.map((v,k)=>q[(i+1)%n][k]-v)),l=e.map(v=>Math.hypot(...v)||1)
    const cos=e.map((v,i)=>v.reduce((t,x,k)=>t+x*e[(i+1)%n][k],0)/l[i]/l[(i+1)%n]),spread=v=>Math.sqrt(mean(v.map(x=>(x-mean(v))**2)))
    const cost=spread(l)/mean(l)*(n===4?.4:1)+(n===4?mean(cos.map(Math.abs)):spread(cos))+.25*Math.abs(a-.35)
    if(cost<least){least=cost;tilt=a}
  }
  const cot=1/Math.tan(tilt),tan=Math.tan(tilt),over=(p,q,zq)=>zq-tan*run(p,q)
  for(const v of s.base)z.set(v,cot*run(P[v],c))
  if(s.kind==='prism'){
    const t=mid(s.top.map(v=>P[v])),h=over(t,c,0)
    for(const v of s.top)z.set(v,h+cot*run(P[v],t))
  }
  if(s.kind==='pyramid')z.set(s.apex,s.foot===undefined?over(P[s.apex],c,0):over(P[s.apex],P[s.foot],z.get(s.foot)))
  // Other corners: in the base if drawn inside it, else above the middle of their neighbours
  for(const v of vs)if(!z.has(v)&&s.kind!=='other'&&within(P,s.base,P[v]))z.set(v,cot*run(P[v],c))
  for(let left=vs.filter(v=>!z.has(v));left.length;){
    const known=v=>around(E,v).filter(w=>z.has(w)),v=left.reduce((a,b)=>known(b).length>known(a).length?b:a),nb=known(v)
    z.set(v,nb.length?over(P[v],mid(nb.map(w=>P[w])),mean(nb.map(w=>z.get(w)))):0);left=left.filter(w=>w!==v)
  }
  return {z,pitch:u[0]?0:-tilt}
}
function facesOf(E,vs,s){
  if(s.kind!=='prism'&&s.kind!=='pyramid')return []
  const ring=(c,a)=>c.map((v,i)=>[v,c[(i+1)%c.length],a]),n=s.base.length
  let ends=s.top?[s.base,s.top]:[s.base],faces=s.top?s.base.map((v,i)=>[v,s.base[(i+1)%n],s.top[(i+1)%n],s.top[i]]):ring(s.base,s.apex)
  // A roof on a box, or a second apex below: the shared face disappears inside
  for(const v of vs)if(v!==s.apex&&!s.base.includes(v)&&!s.top?.includes(v)){
    const nb=around(E,v),c=ends.find(c=>c.every(w=>nb.includes(w)));if(!c)continue
    ends=ends.filter(e=>e!==c);faces.push(...ring(c,v))
  }
  return [...ends,...faces]
}
const letters='ABCDEFGHIKLMNOPQ'
// Enlarge the frame when a corner has left it, without changing the drawing
export function fit(o){
  const all=mesh(o).points.filter(Boolean),out=Math.max(...o.pts.map(p=>Math.hypot(...p)*.32),...all.map(p=>Math.abs(p[0]/o.w-.5)),...all.map(p=>Math.abs(p[1]/o.h-.5)))
  if(out<=.5)return o
  const k=out/.48,w=o.w*k;o.pen=thickness(o);o.x-=(w-o.w)/2;o.y-=(w-o.h)/2;o.w=o.h=w;o.pts=o.pts.map(p=>p.map(v=>v/k))
  return o
}
function assembled(P,z,pitch,vs,core,wires,on,faces,s,E){
  const O=[...mid(vs.map(v=>P[v])),mean(vs.map(v=>z.get(v)))],cam=v=>[P[v][0]-O[0],P[v][1]-O[1],z.get(v)-O[2]]
  const R=Math.max(12,...vs.map(v=>Math.hypot(...cam(v)))),w=R/.48,rot=view({yaw:0,pitch}),at=new Map(vs.map((v,i)=>[v,i]))
  const names=[];let k=0
  if(s.kind==='prism')s.base.forEach((v,i)=>{names[at.get(v)]=letters[i];names[at.get(s.top[i])]=letters[i]+'′'})
  if(s.kind==='pyramid'){names[at.get(s.apex)]='S';s.base.forEach((v,i)=>names[at.get(v)]=letters[i])}
  const next=()=>{while(names.includes(letters[k]))k++;return letters[k++]||''}
  vs.forEach((_,i)=>names[i]??=next()||'A'+i)
  const all=[...core.values()],most=f=>{const n=new Map();for(const e of [...all,...wires])n.set(e[f],(n.get(e[f])||0)+1);return [...n].sort((a,b)=>b[1]-a[1])[0][0]}
  const o={kind:'geo',type:'sketch',x:O[0]-w/2,y:O[1]-w/2,w,h:w,color:most('color'),pen:most('size'),solid:true,yaw:0,pitch,labels:false,marks:true,raw:true,names,
    pts:vs.map(v=>{const q=cam(v).map(x=>x/R*1.5);return [0,1,2].map(k=>rot[0][k]*q[0]+rot[1][k]*q[1]+rot[2][k]*q[2])}),faces:faces.map(f=>f.map(v=>at.get(v))),aux:[],wires:[]}
  // Points on edges, each after the points its edge depends on
  let left=[...on]
  while(left.length){
    let pick=null
    for(const v of left)for(const e of [...core.values(),...wires]){
      if(e.i===v||e.j===v||!at.has(e.i)||!at.has(e.j))continue
      const q=along(P[v],P[e.i],P[e.j]);if(q.t>.02&&q.t<.98&&(!pick||q.d<pick.d))pick={v,e,...q}
    }
    if(!pick)return null
    const {v,e,t}=pick;at.set(v,vs.length+o.aux.length);o.aux.push({mode:'on',ids:[at.get(e.i),at.get(e.j)],t:Math.abs(t-.5)<.02?.5:t,name:''});left=left.filter(x=>x!==v)
  }
  const spare=[...'MNPQHIJKLTUVXYZ'].filter(n=>!names.includes(n));o.aux.forEach((a,i)=>a.name=spare[i]||'M'+i)
  const shell=new Set(o.faces.flatMap(f=>f.map((v,i)=>key(v,f[(i+1)%f.length])))),tint={}
  for(const e of [...all,...wires]){
    const i=at.get(e.i),j=at.get(e.j);if(e.color!==o.color)tint[key(i,j)]=e.color
    if(!shell.has(key(i,j)))o.wires.push([i,j,e.dash||''])
  }
  if(Object.keys(tint).length)o.tint=tint
  return o
}
// How well the edges found to be at the back agree with those drawn dashed
function agreement(o,core,vs){
  const hidden=new Map(mesh(o).edges.map(([i,j,h])=>[key(i,j),!!h]))
  return [...core.values()].filter(e=>hidden.get(key(vs.indexOf(e.i),vs.indexOf(e.j)))===!!e.dash).length
}
// segs: [{a,b,color,size,dash}]. Returns a figure, or null when the lines close no shape.
export function build(segs,tol){
  if(segs.length<3||segs.length>200)return null
  const {P,E}=graph(segs,tol)
  if(P.length<3||P.length>40)return null
  let found=null
  for(const strict of [false,true]){
    const {core,wires,on}=joints(P,E,tol,strict),vs=P.map((_,v)=>v).filter(v=>!on.has(v)&&around(core,v).length),s=vs.length>2&&recognise(P,core,vs)
    if(!s||P.some((_,v)=>!on.has(v)&&!vs.includes(v)&&around(E,v).length&&!wires.some(e=>e.i===v||e.j===v)))continue
    // Ends that hang free
    for(const e of wires)for(const v of [e.i,e.j])if(!on.has(v)&&!vs.includes(v))vs.push(v)
    // Corners in front can hide exactly over edges behind them. A solid whose rings have no straight
    // corner, and which has no corner where lines just cross, wins over a reading with fewer corners.
    const straight=c=>c.some((v,i)=>{const a=P[c.at(i-1)],b=P[c[(i+1)%c.length]],q=along(P[v],a,b);return q.t>0&&q.t<1&&q.d<.03*len(a,b)})
    const crossing=v=>around(E,v).some(a=>around(E,v).some(b=>a<b&&(q=>q.t>0&&q.t<1&&q.d<.03*len(P[a],P[b]))(along(P[v],P[a],P[b]))))
    const solid=s.kind==='prism'?!straight(s.base)&&!straight(s.top):s.kind==='pyramid'&&!straight(s.base)&&!vs.some(crossing)
    if(!found||found.s.kind==='other'&&s.kind!=='other'||solid&&vs.length>found.vs.length&&!(found.s.kind==='prism'&&found.s.base.length>=s.base.length)&&!(found.s.kind==='pyramid'&&s.kind==='pyramid'))found={core,wires,on,vs,s}
  }
  if(!found)return null
  const {core,wires,on,vs,s}=found,Q=tidy(P,s),links=new Map([...core,...wires.map(e=>[key(e.i,e.j),e])])
  const {z,pitch}=depth(Q,links,vs,s),faces=facesOf(core,vs,s),make=k=>assembled(Q,new Map([...z].map(([v,d])=>[v,d*k])),pitch*k,vs,core,wires,on,faces,s)
  const seen=make(1);if(!seen||!faces.length||![...core.values()].some(e=>e.dash))return seen
  // The same drawing can also be seen from below; dashes tell which was meant
  const below=make(-1);return agreement(below,core,vs)>agreement(seen,core,vs)?below:seen
}
// Add lines to a figure that has been turned already: its corners keep their depth
export function attach(o,segs,tol){
  const m=mesh(o),P=m.points.map(p=>p&&[p[0]+o.x,p[1]+o.y]),n0=o.pts.length,rot=view(o),cam=[],free=[],on=[],out=structuredClone(o)
  const spot=p=>{
    let best=null;P.forEach((q,i)=>{if(q&&len(p,q)<=tol&&(!best||len(p,q)<best.d))best={d:len(p,q),i}})
    if(best)return {i:best.i}
    for(const [i,j] of m.edges){if(!P[i]||!P[j])continue;const q=along(p,P[i],P[j]);if(q.d<=tol&&q.t>0&&q.t<1&&(!best||q.d<best.d))best={...q,i,j}}
    if(best){let k=on.findIndex(q=>len(q.p,p)<=tol);if(k<0){k=on.length;on.push({p,ids:[best.i,best.j],t:best.t})}return {on:k}}
    let k=free.findIndex(q=>len(q.p,p)<=tol);if(k<0){k=free.length;free.push({p,near:[]})}return {free:k}
  }
  const lines=segs.map(s=>[spot(s.a),spot(s.b),s])
  // Screen direction and depth of a known corner
  const zOf=i=>{const q=[0,1,2].map(k=>k<2?((P[i][k]-[o.x,o.y][k])/o.w-.5)/.32:0);return i<n0?o.pts[i].reduce((s,v,k)=>s+v*rot[2][k],0):cam[i]??=(()=>{const a=o.aux[i-n0];return a.mode==='on'?zOf(a.ids[0])*(1-a.t)+zOf(a.ids[1])*a.t:q[2]})()}
  for(const [a,b] of lines)for(const [f,g] of [[a,b],[b,a]])if('free' in f&&'i' in g)free[f.free].near.push(zOf(g.i))
  const shift=i=>i>=n0?i+free.length:i
  for(const f of free){const q=[((f.p[0]-o.x)/o.w-.5)/.32,((f.p[1]-o.y)/o.h-.5)/.32,f.near.length?mean(f.near):0];out.pts.push([0,1,2].map(k=>rot[0][k]*q[0]+rot[1][k]*q[1]+rot[2][k]*q[2]))}
  out.aux=out.aux.map(a=>({...a,ids:a.ids.map(shift)}));out.wires=(out.wires||[]).map(([i,j,d])=>[shift(i),shift(j),d])
  if(out.decor)out.decor=out.decor.map(d=>({...d,ids:d.ids.map(shift)}))
  if(out.tint)out.tint=Object.fromEntries(Object.entries(out.tint).map(([k,v])=>[key(...k.split('-').map(i=>shift(+i))),v]))
  // Joined lines make no point, so later points count only the others
  const points=n0+free.length+o.aux.filter(a=>a.mode!=='join').length,used=new Set([...out.names,...out.aux.map(a=>a.name)]),name=()=>{const n=[...'OHKIMNPQTUVXYZ'].find(n=>!used.has(n))||'';used.add(n);return n}
  free.forEach(()=>out.names.push(name()))
  on.forEach(q=>out.aux.push({mode:'on',ids:q.ids.map(shift),t:Math.abs(q.t-.5)<.02?.5:q.t,name:name()}))
  const place=q=>'i' in q?shift(q.i):'on' in q?points+q.on:n0+q.free,have=new Set([...m.edges,...m.helpers].map(([i,j])=>key(shift(i),shift(j))))
  for(const [a,b,s] of lines){
    const i=place(a),j=place(b);if(i===j||have.has(key(i,j)))continue
    have.add(key(i,j));out.wires.push([i,j,s.dash||'']);if(s.color!==o.color)(out.tint??={})[key(i,j)]=s.color
  }
  return fit(out)
}
// The visible edges as separate lines
export function linesOf(o,except){
  const {points:p,edges}=mesh(o),at=i=>[p[i][0]+o.x,p[i][1]+o.y]
  return edges.filter(([i,j])=>p[i]&&p[j]&&key(i,j)!==except).map(([i,j,d])=>({a:at(i),b:at(j),dash:d===true?'dash':d||undefined,color:o.tint?.[key(i,j)]||o.color,size:thickness(o)})).map(s=>o.dash?{...s,dash:o.dash}:s)
}
// A stroke drawn by hand as straight pieces; null when it is a curve
export function straightParts(p){
  const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),size=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),eps=.045*size,keep=[0]
  if(p.length<2||!size)return null
  const split=(i,j)=>{
    let far=0,at=-1
    for(let k=i+1;k<j;k++){const s={a:p[i],b:p[j]},d=len(p[i],p[j])<eps?len(p[k],p[i]):reach(p[k],s);if(d>far){far=d;at=k}}
    if(far>eps){split(i,at);split(at,j)}else keep.push(j)
  }
  split(0,p.length-1)
  const c=keep.map(k=>p[k].slice(0,2))
  // A rounded corner leaves a short piece: put the corner back where the sides on both of its ends meet
  for(let i=1;i<c.length-2;i++){
    const [a,b,d,e]=c.slice(i-1,i+3),l=len(b,d);if(l>.3*Math.min(len(a,b),len(d,e)))continue
    const u=[b[0]-a[0],b[1]-a[1]],v=[e[0]-d[0],e[1]-d[1]],den=u[0]*v[1]-u[1]*v[0],t=((d[0]-a[0])*v[1]-(d[1]-a[1])*v[0])/den,q=[a[0]+t*u[0],a[1]+t*u[1]]
    c.splice(i,2,Math.abs(den)>.2*len(u)*len(v)&&len(q,mid([b,d]))<1.5*l?q:mid([b,d]));i--
  }
  return c.length>7?null:c.slice(1).map((q,i)=>[c[i],q])
}
// The edge under the pointer
export function edgeAt(o,x,y,pad){
  if(x<o.x-pad||y<o.y-pad||x>o.x+o.w+pad||y>o.y+o.h+pad)return null
  let best=null
  const {points:p,edges}=mesh(o),q=[x-o.x,y-o.y]
  for(const [i,j] of edges)if(p[i]&&p[j]){const d=reach(q,{a:p[i],b:p[j]});if(d<=pad+thickness(o)/2&&(!best||d<best.d))best={d,i,j}}
  return best
}
// Take away one line. An edge of a solid cannot go without its faces, so the rest become lines again.
export function without(o,{i,j}){
  const k=(o.wires||[]).findIndex(w=>key(w[0],w[1])===key(i,j)),out=structuredClone(o)
  if(!o.faces.length||k<0)return linesOf(o,key(i,j))
  out.wires.splice(k,1)
  // Points on edges that nothing uses any more go too
  const solo=()=>{let at=out.pts.length;for(const a of out.aux){if(a.mode==='join')continue;if(a.mode==='on'&&!out.wires.some(w=>w[0]===at||w[1]===at)&&!out.aux.some(b=>b.ids.includes(at)))return [a,at];at++}}
  for(let hit;hit=solo();){
    const [a,at]=hit,down=n=>n>at?n-1:n
    out.aux=out.aux.filter(b=>b!==a).map(b=>({...b,ids:b.ids.map(down)}));out.wires=out.wires.map(([a,b,d])=>[down(a),down(b),d])
    if(out.decor)out.decor=out.decor.filter(d=>!d.ids.includes(at)).map(d=>({...d,ids:d.ids.map(down)}))
    if(out.tint)out.tint=Object.fromEntries(Object.entries(out.tint).map(([k,v])=>[key(...k.split('-').map(n=>down(+n))),v]))
  }
  return out
}
// A point on an edge moves along that edge
export const slider=(o,i)=>i<o.pts.length?null:(a=>a?.mode==='on'?a:null)(o.aux.filter(a=>a.mode!=='join')[i-o.pts.length])
export function slide(o,i,x,y){
  const a=slider(o,i),p=mesh(o).points,t=along([x-o.x,y-o.y],p[a.ids[0]],p[a.ids[1]]).t
  a.t=Math.abs(t-.5)<.025?.5:Math.max(.02,Math.min(.98,t))
}
// Is the point on the figure: an edge, or a face that can be seen?
export function covers(o,x,y,pad){
  if(edgeAt(o,x,y,pad))return true
  const {points:p,faces}=mesh(o);return faces.some(f=>within(p,f,[x-o.x,y-o.y]))
}
