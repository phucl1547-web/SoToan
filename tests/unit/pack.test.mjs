import assert from 'node:assert/strict'
import {pack,points,unpack} from '../../src/pack.js'
const make=(n,s,at)=>({kind:'stroke',color:'#123456',size:3,dash:'dot',smooth:true,pts:Array.from({length:n},(_,i)=>[at+s*Math.cos(i/9)*i/n,-at+s*Math.sin(i/7),.32+1.3*(i%10)/10])})
const off=(a,b)=>Math.max(...a.map((p,i)=>Math.max(Math.hypot(p[0]-b[i][0],p[1]-b[i][1]),Math.abs(p[2]-b[i][2])/10)))
for(const [n,s,at] of [[60,20,0],[300,900,-5e4],[1,0,70],[2,500,1e6],[400,9000,2e5]]){
  const o=make(n,s,at),q=pack(o),back=points(q)
  assert.equal(back.length,n);assert(off(o.pts,back)<.03,'exact enough: '+off(o.pts,back));assert.equal(q.pts,undefined)
  assert.deepEqual(Object.keys(unpack(q)).sort(),Object.keys(o).sort());assert(off(o.pts,unpack(q).pts)<.03)
  // Through a .sotoan file and back, twice, nothing drifts
  const twice=pack(JSON.parse(JSON.stringify(unpack(pack(JSON.parse(JSON.stringify(unpack(q))))))));assert(off(back,points(twice))<.05)
}
const flat=pack({kind:'stroke',size:3,pts:[[5,9,1],[80,9,1]]});assert.deepEqual(points(flat).map(p=>p.slice(0,2).map(v=>+v.toFixed(3))),[[5,9],[80,9]])
assert.equal(pack(make(60,20,0)).q.byteLength,360)
const plain=make(5,5,5);assert.equal(points(plain),plain.pts);assert.equal(unpack(plain),plain)
console.log('Passed packed strokes')
