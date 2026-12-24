// Turning and resizing, without a browser: only the pieces of it these modules touch when loaded
import assert from 'node:assert/strict'
globalThis.DOMMatrix??=class{};globalThis.indexedDB??={open:()=>({})}
const warn=console.warn;console.warn=()=>{};const {turn,transform,bounds,spin,hit}=await import('../../src/render.js');console.warn=warn
const {makeGeo,mesh,shapes,thickness}=await import('../../src/geo.js'),{palette,ends,makeFigure,rim}=await import('../../src/figures.js'),{pack,points}=await import('../../src/pack.js'),{outline}=await import('../../src/lasso.js')
const abs=o=>mesh(o).points.map(p=>p&&[p[0]+o.x,p[1]+o.y]),near=(a,b,m,by=1e-6)=>{assert.equal(a.length,b.length,m);a.forEach((p,i)=>assert(Math.hypot(p[0]-b[i][0],p[1]-b[i][1])<by,`${m} ${i}: ${p} ≠ ${b[i]}`))}
const pivot=[333,210],all=[...Object.keys(shapes).map(t=>makeGeo(t,120,80,300)),...Object.keys(palette).filter(k=>k!=='text'&&!(k in ends)&&!k.startsWith('line')).map(k=>makeFigure(k,100,90,330,250,{color:'#183750',size:3}))]
for(const o of all)for(const a of [.4,Math.PI/2,-2.3]){
  const q=structuredClone(o),name=(o.type+' '+o.names.length+' '+a);turn(q,o,a,...pivot)
  assert([q.x,q.y,q.w,q.h,...q.pts.flat()].every(Number.isFinite),name);assert(Math.abs(thickness(q)-thickness(o))<1e-9,name+' width')
  // Every corner lands where turning the paper would put it
  if(o.pts.length>1)near(abs(q),abs(o).map(p=>spin(p,pivot,a)),name)
  if(!['sphere','axes','circle'].includes(o.type)&&o.pts.length===1)near(outline(q),outline(o).map(p=>spin(p,pivot,a)),name)
  if(o.type==='circle')near([[q.x+q.w/2,q.y+q.h/2]],[spin([o.x+o.w/2,o.y+o.h/2],pivot,a)],name)
  // and back again
  const r=structuredClone(q);turn(r,q,-a,...pivot);if(o.pts.length>1)near(abs(r),abs(o),name+' back');else assert(Math.abs(r.x-o.x)+Math.abs(r.w-o.w)<1e-6,name+' back');assert(!r.angle,name)
}
// The foot of a height really is at a right angle, in a frame that is not square, before and after turning
for(const t of ['tri','right','quad']){
  const o=makeGeo(t,50,60,400);o.pts[1][1]-=.2;o.aux.push({mode:'foot',ids:[0,1,2],name:'H'})
  for(const a of [0,.7,2]){const q=structuredClone(o);turn(q,o,a,...pivot);const p=abs(q),H=p.at(-1),u=[H[0]-p[0][0],H[1]-p[0][1]],v=[p[2][0]-p[1][0],p[2][1]-p[1][1]];assert(Math.abs(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v)<1e-9,t)}
}
// Text and pictures keep an angle; taps and frames follow it
{const o={kind:'text',text:'x',x:100,y:100,w:200,h:20,size:26,color:'#183750'},q=structuredClone(o);turn(q,o,Math.PI/2,200,110);assert.equal(q.angle,Math.PI/2);assert.equal(q.size,26);const b=bounds(q);assert(Math.abs(b.w-20)+Math.abs(b.h-200)<1e-9);assert(hit(q,200,20)&&!hit(q,120,110));const r=structuredClone(q);transform(r,q,5,7,2,0,0);assert.equal(r.size,52);const c=bounds(r);assert(Math.abs(c.x-2*b.x-5)+Math.abs(c.w-2*b.w)<1e-9);turn(r,structuredClone(r),-Math.PI/2,0,0);assert(!('angle' in r))}
// Ink: packed or not, the width stays when resized; the highlighter grows
{const s={kind:'stroke',color:'#183750',size:3,pts:[[10,10,1],[60,20,.8],[90,70,1.2]]},p=pack(s),want=s.pts.map(q=>spin(q,pivot,1.1));for(const o of [s,p]){const q=structuredClone(o);turn(q,o,1.1,...pivot);near(points(q),want,'ink',.01);assert(points(q).every((v,i)=>Math.abs(v[2]-s.pts[i][2])<1e-3));const r=structuredClone(o);transform(r,o,0,0,3,0,0);assert.equal(r.size,3);near(points(r),s.pts.map(v=>[v[0]*3,v[1]*3]),'scaled',.01)}
 const m={...s,marker:true},n=structuredClone(m);transform(n,m,0,0,3);assert.equal(n.size,9)
 for(const o of all){let q=structuredClone(o);transform(q,o,0,0,2.5);assert(Math.abs(thickness(q)-thickness(o))<1e-9,o.type);q=structuredClone(o);transform(q,o,9,9);assert(!('pen' in q));transform(q,o,0,0,.4,0,0,.4);assert(!('pen' in q));if(o.size)assert(Math.abs(q.size-o.size*.4)<1e-9)}}
console.log('Passed turning and resizing')
