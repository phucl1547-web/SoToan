import {predict} from '../../src/predict.js'
import assert from 'node:assert/strict'
const near=(a,b,e)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<e,a+' / '+b)
const sample=(f,end,step=4)=>Array.from({length:16},(_,i)=>{const t=end-(15-i)*step;return [...f(t),t]})
// Too little information, or a resting pen: no tail
assert.deepEqual(predict([]),[]);assert.deepEqual(predict([[1,1,0],[2,2,0]]),[])
assert.deepEqual(predict(sample(()=>[5,5],100)),[])
// Straight line and circle
near(predict(sample(t=>[t,t/2],100)).at(-1),[120,60],1e-6)
const circle=t=>[40*Math.cos(t/60),40*Math.sin(t/60)]
near(predict(sample(circle,100)).at(-1),circle(120),2)
// Length limit, sharp stop, input left untouched
const fast=sample(t=>[t*5,0],100),copy=structuredClone(fast)
assert(predict(fast,45).at(-1)[0]-500<=45);assert.deepEqual(fast,copy)
const stop=t=>[-((100-t)**2)/30,0]
assert(predict(sample(stop,98)).every(p=>p[0]<1))
// Handwriting-like loops with sensor noise: the tail must end closer to the real pen than no tail at all
for(const [step,noise] of [[4,.1],[8,.25],[16,.5]]){
  let seed=7;const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*2*noise
  const pen=t=>[t*.12+14*Math.sin(t/38),22*Math.sin(t/45+1)+6*Math.sin(t/21)]
  const trace=[];let none=0,tail=0,count=0,worst=0
  for(let t=0;t<6000;t+=step){
    const [x,y]=pen(t);trace.push([x+rnd(),y+rnd(),t])
    if(t<100)continue
    const end=predict(trace,40,.02).at(-1)||trace.at(-1),real=pen(t+20)
    const e=Math.hypot(end[0]-real[0],end[1]-real[1])
    none+=Math.hypot(x-real[0],y-real[1]);tail+=e;worst=Math.max(worst,e);count++
  }
  console.log(`${step} ms: lag ${(none/count).toFixed(2)} -> ${(tail/count).toFixed(2)} px, worst ${worst.toFixed(1)}`)
  assert(tail<none*.6)
}
// Bursts of samples with (nearly) one timestamp must not fling the tail off in a straight line
for(const stamp of [t=>Math.floor(t/16)*16,t=>Math.floor(t/16)*16+t%16/40]){
  const pen=t=>[t*.12+14*Math.sin(t/38),22*Math.sin(t/45+1)+6*Math.sin(t/21)]
  const trace=[];let none=0,tail=0
  for(let t=0;t<6000;t+=4){
    trace.push([...pen(t),stamp(t)]);if(t<100||t%16!==12)continue
    const now=trace.at(-1),end=predict(trace,30,.03).at(-1)||now,real=pen(t+20)
    none+=Math.hypot(now[0]-real[0],now[1]-real[1]);tail+=Math.hypot(end[0]-real[0],end[1]-real[1])
  }
  assert(tail<none*.6,`${tail} / ${none}`)
}
// A pen that jumps about unpredictably gets little or no tail
let s=3;const r=()=>(s=s*16807%2147483647)/2147483647,wild=[];let far=0
for(let t=0;t<4000;t+=8){wild.push([r()*20,r()*20,t]);const e=predict(wild,30).at(-1);if(e)far+=Math.hypot(e[0]-wild.at(-1)[0],e[1]-wild.at(-1)[1])}
assert(far/500<5,far/500)
// A pen that swings round and comes to rest: the tail stays by its way and does not shoot past the end
{
  const way=t=>{const k=Math.min(1,Math.max(0,t/260)),e=k*k*(3-2*k),a=-1+3.4*e;return [60*Math.cos(a),45*Math.sin(a)]},path=Array.from({length:270},(_,t)=>way(t)),trace=[]
  let worst=0;for(let t=0;t<=260;t+=8){trace.push([...way(t),t]);for(const q of predict(trace,30,.03))worst=Math.max(worst,Math.min(...path.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1]))))}
  console.log('swing: at most '+worst.toFixed(2)+' px beside the way');assert(worst<2)
}
console.log('Passed stroke prediction tests')
