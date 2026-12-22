import {makeGeo,mesh,movePoint,shapes} from './src/geo.js'
import {parse,curves} from './src/math.js'
import assert from 'node:assert/strict'
for(const t of Object.keys(shapes)){
  let o=makeGeo(t,0,0,400)
  for (const angle of [0,1.5,-1,Math.PI]){
    o.yaw=angle
    const v=mesh(o)
    assert(v.points.every(p=>p.every(Number.isFinite)))
    for(let [a,b] of v.edges)assert(v.points[a]&&v.points[b])
  }
}
const p=makeGeo('pyr4',0,0,300)
p.aux.push({mode:'mid',ids:[0,4],name:'M'},{mode:'mid',ids:[1,4],name:'N'})
for(let i=0;i<10;i++){
  const {points:v}=mesh(p)
  for(const j of [0,1]){
    assert(Math.abs(v[5+j][0]-(v[4][0]+v[j][0])/2)<1e-6)
    assert(Math.abs(v[5+j][1]-(v[4][1]+v[j][1])/2)<1e-6)
  }
  movePoint(p,4,3,2);p.yaw+=.24
}
const r=makeGeo('rect',0,0,300)
r.aux.push({mode:'meet',ids:[0,2,1,3],name:'M'},{mode:'foot',ids:[4,0,1],name:'H'},{mode:'parallel',ids:[0,1,2],name:'N'})
let points=mesh(r).points
assert(Math.abs(points[4][0]-150)<1e-6)
assert.equal(points[5][1],points[0][1])
assert(Math.abs(points[6][1]-points[3][1])<1e-6)
for(let [s,v] of [['x²-2x-3',-3],['-x^2',-4],['2sin(pi/2)',2],['2^3^2',512],['2(x+1)',6],['sqrt(x+2)',2],['1/x',.5],['log(10)',1],['2^-2',.25]]){
  assert.equal(parse(s)(2),v,s)
}
for(let s of ['','x+','alert(1)','x^','sin','x)'])assert.throws(()=>curves(s))
console.log('Passed 26 shape templates, dynamic constructions and graph parser tests')
