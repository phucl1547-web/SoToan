// Only what differs is drawn again: which areas that are
import assert from 'node:assert/strict'
globalThis.DOMMatrix??=class{};globalThis.indexedDB??={open:()=>({})}
const {differences}=await import('../../src/repaint.js'),{footprint}=await import('../../src/render.js')
const whole={x:0,y:0,w:1000,h:1294},stroke=(x,y,more)=>({kind:'stroke',color:'#000000',size:3,smooth:true,crisp:true,pts:[[x,y,1],[x+20,y+30,1.2],[x+40,y,.8]],...more})
const state=(list,pics=[])=>({list,pics:new Map(pics)}),holds=(areas,o)=>{const f=footprint(o);return areas.some(a=>a.x<=Math.max(0,f.x)&&a.y<=Math.max(0,f.y)&&a.x+a.w>=Math.min(1000,f.x+f.w)&&a.y+a.h>=Math.min(1294,f.y+f.h))}
const [a,b,c,d]=[stroke(50,50),stroke(300,200),stroke(700,900),stroke(320,210)]
assert.deepEqual(differences(state([a,b,c]),state([a,b,c]),whole),[])
// Something new, something gone, something replaced: every one of them lies in an area, far ones apart
let r=differences(state([a,b]),state([a,b,c]),whole);assert.equal(r.length,1);assert(holds(r,c)&&!holds(r,a))
r=differences(state([a,b,c]),state([b]),whole);assert.equal(r.length,2);assert(holds(r,a)&&holds(r,c))
r=differences(state([a,b,c]),state([a,d,c]),whole);assert.equal(r.length,1);assert(holds(r,b)&&holds(r,d))
// A changed order means everything
assert.equal(differences(state([a,b,c]),state([c,b,a]),whole),null)
// So does a great deal of change, but not what lies outside
assert.equal(differences(state([]),state([stroke(0,0,{pts:[[10,10,1],[990,1280,1]]})]),whole),null)
assert.deepEqual(differences(state([a]),state([a,stroke(2000,2000)]),whole),[])
// A picture that has been decoded since
const im={kind:'image',img:'q',x:100,y:100,w:200,h:100},one={},two={}
assert.deepEqual(differences(state([im],[[im,one]]),state([im],[[im,one]]),whole),[])
assert(holds(differences(state([im],[[im,null]]),state([im],[[im,two]]),whole),im))
// Curves bulge past their points, and the area must hold them: compare with the curve itself
let s=11;const rnd=()=>(s=s*48271%2147483647)/2147483647
const {handles}=await import('../../src/smooth.js')
for(let k=0;k<400;k++){
  const o=stroke(0,0,{pts:Array.from({length:3+rnd()*6|0},()=>[rnd()*300,rnd()*300,.3+rnd()*1.6]),size:1+rnd()*12,crisp:rnd()<.5}),f=footprint(o)
  for(let i=1;i<o.pts.length;i++){const [p,q]=[o.pts[i-1],o.pts[i]],h=handles(o.pts,i,o.crisp),m=o.size*Math.max(p[2],q[2])/2
    for(let t=0;t<=1;t+=.05){const w=1-t,at=j=>w*w*w*p[j]+3*w*w*t*h[j]+3*w*t*t*h[j+2]+t*t*t*q[j];assert(at(0)-m>f.x&&at(1)-m>f.y&&at(0)+m<f.x+f.w&&at(1)+m<f.y+f.h)}}
}
console.log('Passed repaint tests')
