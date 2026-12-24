import {smooth,handles,radiusAt} from '../../src/smooth.js'
import assert from 'node:assert/strict'
let seed=7;const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*2
const close=(a,b,e)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<=e,a+' / '+b)
const turn=p=>{let s=0;for(let i=2;i<p.length;i++){const a=Math.atan2(p[i-1][1]-p[i-2][1],p[i-1][0]-p[i-2][0]),b=Math.atan2(p[i][1]-p[i-1][1],p[i][0]-p[i-1][0]);s+=Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))}return s}
// Dots and very short strokes stay as written
assert.deepEqual(smooth([[1,2,1]],8).pts,[[1,2,1]]);assert.deepEqual(smooth([[0,0,1],[3,0,1]],8).pts,[[0,0,1],[3,0,1]])
// A small loop keeps its size, noise goes away, both ends stay put, input is untouched
const real=[],raw=[]
for(let a=0;a<12;a+=.15){real.push([6*Math.cos(a),6*Math.sin(a)]);raw.push([real.at(-1)[0]+rnd()*.3,real.at(-1)[1]+rnd()*.3,1])}
const copy=structuredClone(raw),out=smooth(raw,8).pts
assert.deepEqual(raw,copy);assert.equal(out.length,raw.length)
close(out[0],raw[0],0);close(out.at(-1),raw.at(-1),0)
assert(turn(out)<turn(raw)*.6);out.forEach((p,i)=>close(p,real[i],1));out.forEach((p,i)=>close(p,raw[i],1.6001))
const size=out.slice(20,-20).reduce((s,p)=>s+Math.hypot(p[0],p[1]),0)/(out.length-40);assert(Math.abs(size-6)<.35,size)
// Corners stay corners
const v=[];for(let i=-20;i<=20;i++)v.push([i,Math.abs(i),1]);assert(smooth(v,8).pts[20][1]<1)
// Point by point (as while writing) gives the same stroke as all at once, and final points never move
let live=[],done=0
for(let n=1;n<=raw.length;n++){
  const settled=structuredClone(live.slice(0,done)),r=smooth(raw.slice(0,n),8,done)
  live.splice(done,Infinity,...r.pts);assert(r.done>=done);assert.deepEqual(live.slice(0,done),settled);done=r.done
  close(live.at(-1),raw[n-1],0)
}
live.forEach((p,i)=>close(p,out[i],1e-9))
// Fast writing: samples 5 px apart still get smoothed
const fast=[];for(let i=0;i<80;i++)fast.push([i*5+rnd()*.7,28*Math.sin(i/8)+rnd()*.7,1])
assert(turn(smooth(fast,10).pts)<turn(fast)*.75)
// Handles: straight stays straight, repeated points are safe
const h=handles([[0,0],[3,0],[6,0]],1);assert.deepEqual(h.map(x=>+x.toFixed(9)),[1,0,2,0])
assert(handles([[1,1],[1,1],[1,1]],1).every(Number.isFinite))
// Neither the fit nor the Bezier segment may round a mathematical corner.
for(const step of [1,2,3,5,10,15,25,40]){
  const path=Array.from({length:21},(_,i)=>[Math.min(0,i-10)*step,Math.max(0,i-10)*step,1])
  const result=smooth(path,{scale:1,level:100,times:path.map((_,i)=>i*4)}).pts
  close(result[10],path[10],0)
  for(let i=1;i<result.length;i++){
    const [a,b,c,d]=handles(result,i)
    const coords=i<=10?[b,d,result[i][1]]:[a,c,result[i][0]]
    assert(coords.every(v=>Math.abs(v)<1e-8),'control points crossed a right angle')
  }
}
const times=raw.map((_,i)=>i*4+Math.floor(i/4)*15)
const adaptive={scale:1,level:60,times}
assert.deepEqual(smooth(raw,{...adaptive,level:0}).pts,raw)
const line=Array.from({length:50},(_,i)=>[2*i,0,1])
assert(radiusAt(line,25,1,60,line.map((_,i)=>2*i))>radiusAt(line,25,1,60,line.map((_,i)=>20*i)))
for(const level of [1,30,60,100]){
  const settings={...adaptive,level}
  const once=smooth(raw,settings).pts
  let tail=[],prefix=0
  for(let n=1;n<=raw.length;n++){
    const batch=smooth(raw.slice(0,n),settings,prefix)
    const preview=smooth(raw.slice(0,n+12),settings,prefix,n)
    assert.equal(preview.done,batch.done,'temporary points must not settle any part of the stroke')
    assert.deepEqual(preview.pts.slice(0,batch.done-prefix),batch.pts.slice(0,batch.done-prefix))
    tail.splice(prefix,Infinity,...batch.pts);prefix=batch.done
    close(tail.at(-1),raw[n-1],0)
    assert(tail.at(-1).every(Number.isFinite))
  }
  assert.deepEqual(once,tail)
}
console.log('Passed stroke smoothing tests')
