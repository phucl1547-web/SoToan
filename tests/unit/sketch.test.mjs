import assert from 'node:assert/strict'
import {makeGeo,mesh} from '../../src/geo.js'
import {build,attach,linesOf,straightParts,meet} from '../../src/sketch.js'
let seed=3;const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*2
const pen={color:'#dc473e',size:3},seg=(a,b,dash)=>({a,b,dash,...pen})
const abs=o=>mesh(o).points.map(p=>p&&[p[0]+o.x,p[1]+o.y]),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Every drawn end must still be where it was drawn, give or take the tidying
const fits=(o,segs,m,name)=>{const P=abs(o);for(const s of segs)for(const p of [s.a,s.b])assert(Math.min(...P.map(q=>far(p,q)))<=m,name+' moved '+Math.min(...P.map(q=>far(p,q))))}
// The built-in solids, drawn as loose lines with a shaky hand, come back as solids
const count={pyr3:4,pyr4:5,pyr6:7,cube:6,box:6,prism3:5,prism5:7,prism6:8,frustum:6},hiddenOf=o=>mesh(o).edges.filter(e=>e[2]).length
for(const [type,n] of Object.entries(count))for(const yaw of [.3,.55,.8])for(const dashed of [true,false]){
  const g=makeGeo(type,100,100,400);g.yaw=yaw;const P=abs(g),j=()=>[rnd()*3,rnd()*3]
  const segs=mesh(g).edges.map(([a,b,h])=>{const [x,y]=[j(),j()];return seg([P[a][0]+x[0],P[a][1]+x[1]],[P[b][0]+y[0],P[b][1]+y[1]],dashed&&h?'dash':undefined)})
  const o=build(segs,14),name=type+' '+yaw+(dashed?' dashed':'')
  assert(o,name);assert.equal(o.faces.length,n,name+' faces '+o.faces.length);assert.equal(o.pts.length,g.pts.length,name);fits(o,segs,16,name)
  if(dashed)assert.equal(hiddenOf(o),hiddenOf(g),name+' hidden');else assert(Math.abs(hiddenOf(o)-hiddenOf(g))<=2,name+' hidden '+hiddenOf(o)+' '+hiddenOf(g))
  // Turned right round it stays a sensible solid: not flat, not stretched
  const size=a=>{const q={...o,yaw:a},p=mesh(q).points,x=p.map(v=>v[0]);return (Math.max(...x)-Math.min(...x))/o.w};const s=[0,.8,1.6,2.4].map(size);assert(Math.min(...s)>.3&&Math.max(...s)<1.01,name+' sizes '+s.map(v=>v.toFixed(2)))
}
// Textbook S.ABCD: diagonals, centre O, height SO, middles M of SA and N of SB
{const S=[300,60],A=[190,290],B=[100,400],C=[390,400],D=[480,290],O=[290,345],M=[245,175],N=[200,230]
 const e=[[S,A,1],[S,B],[S,C],[S,D],[A,B,1],[B,C],[C,D],[D,A,1],[A,C,1],[B,D,1],[S,O,1],[M,N]],segs=e.map(([a,b,h])=>seg(a,b,h?'dash':undefined)),o=build(segs,12)
 assert.equal(o.faces.length,5);assert.equal(o.pts.length,5);assert.equal(o.aux.length,3);assert.equal(o.names[o.pts.findIndex((_,i)=>far(abs(o)[i],S)<9)],'S');fits(o,segs,9,'S.ABCD');assert.deepEqual(o.aux.filter(a=>Math.abs(a.t-.5)<1e-9).length,3)
 // MN lies in face SAB: at the back now, in sight once turned round
 const mn=q=>mesh(q).edges.at(-1)[2],seenAt=[0,.8,1.6,2.4,3.2,4,4.8,5.6].map(yaw=>mn({...o,yaw}));assert(seenAt.includes(true)&&seenAt.includes(false))
 // Moving S takes M and N along
 const moved=structuredClone(o),i=o.names.indexOf('S');moved.pts[i]=moved.pts[i].map(v=>v*1.3);const a=abs(o),b=abs(moved);assert(far(a.at(-1),b.at(-1))>3)
 // Lines added after turning keep what is there
 const t={...o,yaw:.7,raw:undefined},P=abs(t),bc=o.names.map((n,k)=>[n,k]).filter(([n])=>'BC'.includes(n)).map(([,k])=>P[k]),K=[(bc[0][0]+bc[1][0])/2,(bc[0][1]+bc[1][1])/2]
 const u=attach(t,[seg(P[i],K),seg(K,[K[0]+60,K[1]+40],'dot')],10),R=abs(u);P.forEach(p=>assert(Math.min(...R.map(q=>far(p,q)))<1e-6));assert.equal(u.pts.length,6);assert.equal(u.aux.length,4);assert.equal(u.wires.length,o.wires.length+2);assert(R.some(q=>far(q,[K[0]+60,K[1]+40])<1e-6));assert.equal(attach(u,[seg(P[i],K)],10).wires.length,u.wires.length)}
// The figure in the user's picture: SA upright over an inner corner
{const S=[225,232],A=[276,635],B=[161,711],C=[636,638],segs=[[S,A],[S,B],[S,C],[A,B],[B,C],[C,A]].map(([a,b])=>seg(a,b)),o=build(segs,12);assert.equal(o.faces.length,4);fits(o,segs,1e-6,'picture');assert.equal(o.names.filter(n=>n==='S').length,1)}
// Flat figures stay flat
const flat=(e,m)=>{const o=build(e.map(([a,b])=>seg(a,b)),10);assert(o,m);assert.equal(o.faces.length,0,m);assert(o.pts.every(p=>Math.abs(p[2])<1e-9),m);return o}
{const A=[100,50],B=[40,300],C=[380,300],H=[100,300];const o=flat([[A,B],[B,C],[C,A],[A,H]],'triangle with height');assert.equal(o.pts.length,3);assert.equal(o.aux.length,1);assert.equal(o.wires.length,4)}
{const A=[60,60],B=[260,60],C=[300,200],D=[100,200],O=[180,130];flat([[A,B],[B,C],[C,D],[D,A],[A,C],[B,D]],'parallelogram');flat([[A,B],[B,C],[C,D],[D,A],[A,O],[O,C],[B,O],[O,D]],'parallelogram and centre');flat([[A,B],[B,C],[C,D],[D,A],[A,C]],'one diagonal')
 const o=build([[A,B],[B,C],[C,D],[D,A],[A,C],[B,D]].map(([a,b],i)=>seg(a,b,i>3?'dash':undefined)),10);assert(o)}
// A triangle with its three medians meeting in G
{const A=[200,40],B=[40,320],C=[420,300],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],M=m(B,C),N=m(C,A),K=m(A,B),G=[220,220];const o=flat([[A,B],[B,C],[C,A],[A,M],[B,N],[C,K]],'medians');assert.equal(o.pts.length,3);assert.equal(o.aux.length,3)
 const q=flat([[A,B],[B,C],[C,A],[A,G],[G,M],[B,G],[G,N],[C,G],[G,K]],'medians in pieces');assert.equal(q.pts.length,3);assert.equal(q.aux.length,4)}
// A table stays exactly as drawn
{const e=[];for(let i=0;i<4;i++)e.push([[50,50+i*40],[350,50+i*40]],[[50+i*100,50],[50+i*100,170]]);const o=flat(e,'table');fits(o,e.map(([a,b])=>({a,b})),1e-6,'table');assert.equal(linesOf(o).length>=8,true)}
// Lines that close nothing are left alone
assert.equal(build([[0,0,90,0],[90,0,90,90],[90,90,200,90]].map(([a,b,c,d])=>seg([a,b],[c,d])),8),null);assert.equal(build([seg([0,0],[9,9])],5),null)
// Splitting gives the drawing back
{const g=makeGeo('cube',0,0,300),P=abs(g),segs=mesh(g).edges.map(([a,b,h])=>seg(P[a],P[b],h?'dash':undefined)),o=build(segs,8),l=linesOf(o);assert.equal(l.length,12);assert.equal(l.filter(s=>s.dash).length,3);assert(l.every(s=>s.color===pen.color&&s.size===3))}
// Hand strokes: a triangle in one go has three sides, a circle has none
{const tri=[[0,0],[100,10],[40,90],[3,2]],line=tri.slice(1).flatMap((b,i)=>Array.from({length:20},(_,k)=>[tri[i][0]+(b[0]-tri[i][0])*k/19+rnd(),tri[i][1]+(b[1]-tri[i][1])*k/19+rnd(),1]));assert.equal(straightParts(line).length,3)
 assert.equal(straightParts(Array.from({length:60},(_,i)=>[50*Math.cos(i/9.5),50*Math.sin(i/9.5),1])),null)}
assert(meet(seg([0,0],[10,0]),seg([5,1],[5,30]),2));assert(!meet(seg([0,0],[10,0]),seg([5,9],[5,30]),2))
console.log('Passed figures from separate lines')
