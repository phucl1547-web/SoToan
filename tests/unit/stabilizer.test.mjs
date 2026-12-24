import {stabilizer,stabilize,spread,restore,recommended,ranges,averaging,preprocessors,active} from '../../src/stabilizer.js'
import assert from 'node:assert/strict'
let seed=7;const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*2
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const off=(p,q)=>{let m=1e9;for(let i=1;i<q.length;i++){const [a,b]=q[i-1],X=q[i][0]-a,Y=q[i][1]-b,t=Math.max(0,Math.min(1,((p[0]-a)*X+(p[1]-b)*Y)/(X*X+Y*Y||1)));m=Math.min(m,Math.hypot(p[0]-a-t*X,p[1]-b-t*Y))}return m}
const combos=[];for(const avg in averaging)for(const pre in preprocessors)for(const corners of [true,false])combos.push({...recommended,avg,pre,corners})
const extremes=[0,1].flatMap(k=>combos.map(o=>({...o,...Object.fromEntries(Object.entries(ranges).map(([n,v])=>[n,v[k]]))})))
const wave=[];for(let t=0;t<1200;t+=5)wave.push([t*.2+rnd()*.3+.6*Math.sin(t/16),30*Math.sin(t/90)+rnd()*.3,1+.3*Math.sin(t/200),t])
for(const o of [...combos,...extremes]){
  const q=stabilize(wave,o),name=JSON.stringify(o)
  // Any setting: finite, starts and ends exactly at the pen, stays near what was written
  assert(q.every(p=>p.every(Number.isFinite)),name);assert.deepEqual(q[0],wave[0]);assert(gap(q.at(-1),wave.at(-1))<1e-9,name)
  assert(q.every(p=>p[0]>-60&&p[0]<310&&Math.abs(p[1])<90&&p[2]>.5&&p[2]<1.5),name)
  // Looking at the provisional end never changes the stroke
  if(!active(o))continue
  const a=stabilizer(o,1,...wave[0]),b=stabilizer(o,1,...wave[0])
  for(const p of wave.slice(1)){const x=a.push(...p);b.tail();assert.deepEqual(b.push(...p),x);assert(gap(b.tail().at(-1)||p,p)<1)}
  assert.deepEqual(a.tail(),b.tail())
}
assert.equal(stabilize(wave,{...recommended,avg:'none',pre:'none'}),wave)
// A trembling slow line becomes calm with every method
const slow=[];for(let t=0;t<3000;t+=5)slow.push([t*.04,.7*Math.sin(t/16)+rnd()*.3,1,t])
const rms=p=>Math.sqrt(p.slice(5,-5).reduce((s,q)=>s+q[1]**2,0)/(p.length-10))
// (the recommended inertia is deliberately light, so on its own it is tried at a medium mass)
for(const c of combos.filter(active)){const o=c.avg==='none'?{...c,mass:25}:c;assert(rms(stabilize(slow,o))<rms(slow)*.6,JSON.stringify([o,rms(stabilize(slow,o)),rms(slow)]))}
// Corners survive when asked to, also one close to the end; a loop is not mistaken for a corner
const vee=[];for(let t=0;t<=360;t+=5)vee.push([t*.1,t<240?t*.25:120-t*.25,1,t])
for(const o of combos.filter(o=>active(o)&&o.corners)){assert(off([24,60],stabilize(vee,o))<.6);assert(off([24,60],stabilize(vee.slice(0,53),o))<.8)}
assert(off([24,60],stabilize(vee,{...recommended,corners:false}))>1.5)
// The same movement gives the same stroke at 60 Hz, 240 Hz and when samples arrive in bursts
const path=t=>[t*.2,30*Math.sin(t/90)],at=step=>{const p=[];for(let t=0;t<=1200;t+=step)p.push([...path(t),1,t]);return p}
const reference=stabilize(at(4),recommended)
for(const p of stabilize(at(16),recommended))assert(off(p,reference)<1)
const burst=[at(4)[0]];let before=0
for(let i=1;i<=300;i+=4){const ts=spread(before,[0,1,2,3].map(()=>(i+3)*4));ts.forEach((t,k)=>burst.push([...path((i+k)*4),1,t]));before=(i+3)*4}
for(const p of stabilize(burst,recommended))assert(off(p,reference)<.6)
assert.deepEqual(spread(0,[4,8]),[4,8]);assert.deepEqual(spread(10,[26,26]),[18,26]);assert(spread(30,[30,30]).every(t=>t>30))
// After a rest the filter has caught up with the pen
const rest=stabilizer({...recommended,corners:false},1,0,0,1,0);for(let t=4;t<=200;t+=4)rest.push(t,0,1,t)
assert(rest.push(200,3,1,1200).some(p=>gap(p,[200,0])<1))
// Lifting or stopping the pen at full speed, with uneven timing, leaves no hook at the end
for(const drag of [0,30,100])for(let n=0;n<20;n++){
  const p=[[0,0,1,0]];while(p.length<60){const l=p.at(-1);p.push([l[0]+3,0,1,l[3]+1+4*(rnd()+1)])}
  if(n%3){const l=p.at(-1);p.push([l[0],0,1,l[3]+(n%3)*30])} // held still before lifting
  assert(Math.max(...stabilize(p,{...recommended,drag}).map(q=>q[0]))<=p.at(-1)[0]+.05)
}
// Damaged settings fall back to the recommended ones
assert.deepEqual(restore(null),recommended);assert.deepEqual(restore({avg:'x',pre:'toString',window:1e9,mass:'5',corners:1}),recommended)
assert.equal(restore({avg:'none',sigma:20}).sigma,20)
console.log('Passed input stabilisation tests')
