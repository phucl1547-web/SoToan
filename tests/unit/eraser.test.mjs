// Cutting strokes, trimming lines and recognising scratched-out ink
import assert from 'node:assert/strict'
globalThis.DOMMatrix??=class{};globalThis.indexedDB??={open:()=>({})}
const warn=console.warn;console.warn=()=>{};const E=await import('../../src/eraser.js');console.warn=warn
const {pack,points}=await import('../../src/pack.js'),{handles}=await import('../../src/smooth.js'),{makeFigure}=await import('../../src/figures.js'),{makeGeo}=await import('../../src/geo.js'),{measure}=await import('../../src/render.js')
const {rub,crossings,stretch,struck,scratched,zigzag,toSegment}=E,ink={kind:'stroke',color:'#183750',size:3},line=(a,b,c,d,x)=>({...ink,line:true,pts:[[a,b,1],[c,d,1]],...x})
const near=(a,b,by,m)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<=by,`${m}: ${a} ≠ ${b}`),L=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0)
const trace=o=>{const p=points(o),out=[];for(let i=1;i<p.length;i++){const h=o.smooth?handles(p,i,!!o.crisp):null;for(let k=0;k<=12;k++){const t=k/12,u=1-t;out.push(h?[0,1].map(d=>u*u*u*p[i-1][d]+3*u*u*t*h[d]+3*u*t*t*h[d+2]+t*t*t*p[i][d]):[0,1].map(d=>p[i-1][d]+(p[i][d]-p[i-1][d])*t))}}return out}
const cut=(o,x,y,all,slack=2)=>stretch(crossings(o,all.filter(q=>q!==o),slack),x,y)
// A gap in a line: both ends stay lines, and the ink clears the eraser
{const o=line(0,0,100,0),r=rub(o,[50,0],[50,0],8);assert.equal(r.left.length,2);near(r.left[0].pts[1],[40.5,0],.02,'left end');near(r.left[1].pts[0],[59.5,0],.02,'right end');assert(r.left.every(q=>q.line&&q.pts.length===2));assert.equal(rub(o,[50,30],[60,30],8),null);assert.equal(rub(o,[-20,0],[120,0],8).left.length,0);assert(r.area.x<38&&r.area.x+r.area.w>62)
 // Arrowheads stay with their ends
 const both=rub({...o,tip:'both'},[50,0],[50,0],8).left;assert.deepEqual(both.map(q=>q.tip),['end','end']);near(both[0].pts.at(-1),[0,0],.01,'turned round');const one=rub({...o,tip:'end'},[50,0],[50,0],8).left;assert.deepEqual(one.map(q=>q.tip),[undefined,'end'])
 // Dashes go on as if nothing happened
 const d=rub({...o,dash:'dash'},[50,0],[50,0],8).left;assert.equal(d[0].phase,0);assert(Math.abs(d[1].phase-59.5)<.05);assert(Math.abs(rub(d[1],[80,0],[80,0],4).left[1].phase-85.5)<.05)}
// Curves keep their shape, packed or not, however sparse their points, also after many small steps
for(const n of [7,40])for(const packed of [false,true]){
  const pts=Array.from({length:n},(_,i)=>[200+150*Math.cos(i*5/(n-1)),200+110*Math.sin(i*5/(n-1)),.6+i/n]),plain={...ink,smooth:true,crisp:true,pts},o=packed?pack(plain):plain,whole=trace(plain),mid=whole[Math.floor(whole.length/2)]
  let left=[o];for(let k=0;k<30;k++){const a=whole[Math.floor(whole.length*(.3+k*.01))],b=whole[Math.floor(whole.length*(.31+k*.01))];left=left.flatMap(q=>rub(q,a,b,6)?.left||[q])}
  assert.equal(left.length,2,n+' pieces '+left.length);assert(left.every(q=>!q.q&&q.smooth));let worst=0;for(const q of left)for(const p of trace(q)){let d=9e9;for(let i=1;i<whole.length;i++)d=Math.min(d,toSegment(p,whole[i-1],whole[i]).d);worst=Math.max(worst,d)}
  assert(worst<(n===7?.9:.15),`shape ${n} ${worst}`);assert(left.every(q=>q.pts.length<n+L(q.pts)/4),'points '+left.map(q=>q.pts.length));assert(Math.abs(left[1].pts.at(-1)[2]-pts.at(-1)[2])<.01)
}
// Outlines open where they were rubbed; the parts of a polygon are lines again
{const c=makeFigure('circle',100,100,300,300,ink),r=rub(c,[300,200],[300,200],15);assert.equal(r.left.length,1,'one open ring');const p=r.left[0].pts;assert(Math.hypot(p[0][0]-300,p[0][1]-200)<20&&Math.hypot(p.at(-1)[0]-300,p.at(-1)[1]-200)<20);assert(trace(r.left[0]).every(([x,y])=>Math.abs(Math.hypot(x-200,y-200)-100)<.4),'round')
 const top=rub(c,[200,100],[200,100],15);assert.equal(top.left.length,1);const s=makeFigure('rect',0,0,200,100,ink),q=rub(s,[100,0],[100,0],10);assert.equal(q.left.length,5);assert(q.left.every(v=>v.line))}
// Trimming: only the part beyond the nearest crossings goes
{const h=line(0,100,300,100),a=line(80,0,80,200),b=line(200,20,200,180),all=[h,a,b];let r=cut(h,250,100,all);assert.equal(r.left.length,1);near(r.left[0].pts[1],[200,100],.01,'excess');r=cut(h,130,100,all);assert.equal(r.left.length,2);near(r.left[0].pts[1],[80,100],.01,'middle');near(r.left[1].pts[0],[200,100],.01,'middle');near(r.path[0],[80,100],.01,'preview')
 r=cut(h,20,100,all);near(r.left[0].pts[0],[80,100],.01,'start');assert(cut(line(0,300,90,300),40,300,all).whole,'nothing crosses it')
 // Lines that stop a little short count, but touching at the very end does not
 const t=line(150,102.5,150,180);assert.equal(cut(h,120,100,[h,a,t]).left.length,2);near(cut(h,120,100,[h,a,t]).left[1].pts[0],[150,100],.1,'short');const V=[line(0,0,100,0),line(100,0,50,80),line(50,80,0,0)];assert(cut(V[0],50,0,V).whole)
 // A highlighter does not cut
 assert(cut(h,100,100,[h,{...line(150,0,150,200),marker:true,size:20}]).whole)}
// Circles, solids and curves cut too, and a freehand loop loses its tail
{const c=makeFigure('circle',100,100,300,300,ink),h=line(50,200,350,200);let r=cut(h,330,200,[h,c]);near(r.left[0].pts[1],[300,200],.3,'circle');r=cut(h,200,200,[h,c]);assert.equal(r.left.length,2);r=cut(c,200,100,[h,c]);assert.equal(r.left.length,1);assert(trace(r.left[0]).every(p=>p[1]>199.5),'lower half stays');r=cut(c,200,300,[h,c]);assert(trace(r.left[0]).every(p=>p[1]<200.5),'upper half stays')
 const g=makeGeo('cube',100,100,300),z=line(60,250,440,250);assert.equal(cut(z,250,250,[z,g]).left.length,2);const e=makeGeo('ellipse',100,100,300);near(cut(line(60,191.5,440,191.5),430,191.5,[e]).left[0].pts.at(-1),[377.5,191.5],.3,'ready-made ellipse')
 const p=Array.from({length:60},(_,i)=>{const a=i*.115;return [200+(80+i*.35)*Math.cos(a),200+(80+i*.35)*Math.sin(a),1]}),q=Array.from({length:60},(_,i)=>{const a=i*.115-.2;return [200+(98-i*.4)*Math.cos(a),200+(98-i*.4)*Math.sin(a)*(i>50?1.35:1),1]}),loop={...ink,smooth:true,crisp:true,pts:[...p.slice(0,55),[290,190,1],[262,250,1]]}
 r=cut(loop,263,248,[loop]);assert(!r.whole&&L(r.left[0].pts)>L(loop.pts)*.75,'tail only');assert.equal(struck(h,[200,150],[200,260])[1],200);assert.equal(struck(h,[200,150],[200,190]),null)}
// Scratching out
const zig=(x,y,w,h,n,up)=>Array.from({length:n*8+1},(_,i)=>{const k=i/8,f=k%2<1?k%2:2-k%2;return up?[x+w*i/n/8,y+h*f,1]:[x+w*f,y+h*i/n/8,1]}),word=[0,1,2,3].map(i=>({...ink,pts:[[100+i*22,100,1],[108+i*22,122,1],[116+i*22,101,1]]})),big=line(0,111,400,111),glow={...line(98,111,185,111),marker:true,size:20}
assert.equal(scratched(zig(95,94,92,34,7),[...word,big],1).length,4,'to and fro');assert.equal(scratched(zig(93,92,96,38,12,true),[...word,big],1).length,4,'up and down');assert.equal(scratched(zig(95,94,92,34,7),[...word,glow],1).length,5)
assert.equal(scratched(zig(95,94,92,34,3),word,1).length,0,'three passes are not enough');assert.equal(scratched(zig(93,92,96,38,12,true),[glow],1).length,0,'writing over a highlight');assert.equal(scratched(zig(300,300,92,34,7),word,1).length,0,'over nothing')
assert.equal(scratched(zig(100,100,240,180,14),[{...ink,pts:[[200,180,1],[212,190,1]]}],1).length,0,'shading round a small mark')
{const c=makeFigure('circle',100,100,130,130,ink),fill=Array.from({length:81},(_,i)=>{const y=101+28*i/80,half=Math.sqrt(Math.max(0,15*15-(y-115)**2)),f=i/8%2<1?i/8%2:2-i/8%2;return [115-half+2*half*f,y,1]});assert.equal(scratched(fill,[c],1).length,0,'filling a small circle')}
const cursive=Array.from({length:200},(_,i)=>[100+i*1.1+7*Math.sin(i/3.2),100-12*Math.cos(i/3.2),1]);assert.equal(scratched(cursive,[line(90,113,330,113)],1).length,0,'writing on a line');assert.equal(zigzag(Array.from({length:80},(_,i)=>[60*Math.cos(i/8),60*Math.sin(i/8)]).slice(0,48),1),null,'a circle')
console.log('Passed cutting, trimming and scratching out')
