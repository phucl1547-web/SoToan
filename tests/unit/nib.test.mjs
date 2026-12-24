// How wide the fountain pen writes, without a browser
import assert from 'node:assert/strict'
import {widths,lift} from '../../src/nib.js'
const opt={scale:1,size:4,flair:70},line=(dx,dy,{n=40,step=3,ms=6,press=1}={})=>[Array.from({length:n},(_,i)=>[100+i*step*dx,100+i*step*dy,press]),Array.from({length:n},(_,i)=>i*ms)]
const wide=(dx,dy,o={},q={})=>{const l=Math.hypot(dx,dy),[p,t]=line(dx/l,dy/l,q);widths(p,t,0,{...opt,...o});return p.at(-1)[2]}
// Thick down, thin up, thinnest along the nib
const down=wide(0,1),up=wide(1,-1.6),flat=wide(1,0),along=wide(1,-.7),across=wide(.7,1)
assert(down>1.7*up,`down ${down} up ${up}`);assert(across>=down&&down>flat&&flat>up&&up>along,[across,down,flat,up,along].join(' '));assert(wide(0,1)>wide(0,-1))
// The slider: none is an even line, more is more contrast
assert.equal(wide(0,1,{flair:0}),1);assert(Math.abs(wide(1,-1.6,{flair:0})-1)<1e-9);let was=1;for(const flair of [25,50,75,100,150,200]){const r=wide(0,1,{flair})/wide(1,-1.6,{flair});assert(r>was);was=r}
// Past 100, for titles: much more contrast, and a dot is still a dot
assert(wide(0,1,{flair:200})>1.25*wide(0,1,{flair:100}));assert(wide(1,-1.6,{flair:200})<.2);{const d=[[5,5,1]];widths(d,[0],0,{...opt,flair:200});assert(d[0][2]>.5)}
// Slower and harder is thicker
assert(wide(0,1,{},{ms:20})>wide(0,1,{},{ms:1.2}));assert(wide(0,1,{},{press:1.5})>1.5*wide(0,1,{},{press:.6}))
// The same on the screen at any zoom: twice as close, half as large
assert(Math.abs(wide(0,1,{scale:2,size:2},{step:1.5})-down)<1e-6)
// Whatever arrives, also samples in bursts or on one spot, the width stays drawable and changes gently
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
for(let k=0;k<200;k++){
  let x=0,y=0,t=0;const p=[],times=[];for(let i=0;i<60;i++){x+=(rnd()-.5)*20;y+=(rnd()-.5)*20;if(rnd()<.6)t+=rnd()*16;if(i&&rnd()<.1){x=p[i-1][0];y=p[i-1][1]}p.push([x,y,.32+rnd()*1.3]);times.push(t)}
  // Point by point gives the same as all at once: dry ink never changes
  const all=p.map(q=>q.slice()),bit=p.map(q=>q.slice()),o={scale:.5+rnd()*2,size:1+rnd()*12,flair:rnd()*(k<100?100:200)};widths(all,times,0,o)
  for(let i=0;i<60;i++)widths(bit.slice(0,i+1),times,i,o);assert.deepEqual(bit,all)
  lift(all,times,t+rnd()*50,o);for(const q of all)assert(q[2]>=(k<100?.13:.1)&&q[2]<=(k<100?1.9:2.7))
}
// Flicking the pen off the paper thins the end only; resting first does not
const end=(wait,ms=2)=>{const [p,t]=line(0,1,{ms});widths(p,t,0,opt);const b=p.map(q=>q[2]);lift(p,t,t.at(-1)+wait,opt);return [b,p.map(q=>q[2])]}
let [b,a]=end(5);assert(a.at(-1)<b.at(-1)*.6);assert.deepEqual(a.slice(0,30),b.slice(0,30));[b,a]=end(200);assert.deepEqual(a,b);[b,a]=end(5,80);assert(a.at(-1)>b.at(-1)*.9)
// One dot
const dot=[[5,5,1]];widths(dot,[0],0,opt);lift(dot,[0],1,opt);assert(dot[0][2]>.3)
console.log('Passed fountain pen widths')
