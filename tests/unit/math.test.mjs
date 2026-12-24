import {makeGeo,mesh,movePoint,shapes,pointNames,setPointName,geometry,axisNames,nameAxes} from '../../src/geo.js'
import {parse,curves,viewBox,analyze,graph} from '../../src/math.js'
import {onGround} from '../../src/ground.js'
import assert from 'node:assert/strict'

// 1. All 26 built-in 2D/3D shape templates across rotation angles
for(const t of Object.keys(shapes)){
  let o=makeGeo(t,0,0,400)
  for (const angle of [0,1.5,-1,Math.PI]){
    o.yaw=angle
    const v=mesh(o)
    assert(v.points.every(p=>p.every(Number.isFinite)))
    for(let [a,b] of v.edges)assert(v.points[a]&&v.points[b])
  }
}

// 2. Dynamic 3D midpoints + axis-locked vertex drag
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
const pLock=makeGeo('pyr4',0,0,300),beforeV=pLock.pts[4].slice()
movePoint(pLock,4,2,30,true)
assert.equal(pLock.pts[4][0],beforeV[0],'3D vertical lock keeps x')
assert.equal(pLock.pts[4][2],beforeV[2],'3D vertical lock keeps z')
assert.notEqual(pLock.pts[4][1],beforeV[1],'3D vertical lock changes y')
const beforeH=pLock.pts[4].slice()
movePoint(pLock,4,30,2,true)
assert.equal(pLock.pts[4][1],beforeH[1],'3D horizontal lock keeps height y')

// 3. Point naming helper
assert.deepEqual(pointNames(p).map(x=>x.name),['A','B','C','D','S','M','N'])
setPointName(p,4,'P');setPointName(p,5,'H')
assert.equal(p.names[4],'P');assert.equal(p.aux[0].name,'H')
assert.equal(mesh(p).names[4],'P');assert.equal(mesh(p).names[5],'H')

// 4. Classic + new dynamic 2D constructions (meet, foot, parallel, bisect, circum, ortho, reflect, symLine)
const r=makeGeo('rect',0,0,300)
r.aux.push({mode:'meet',ids:[0,2,1,3],name:'M'},{mode:'foot',ids:[4,0,1],name:'H'},{mode:'parallel',ids:[0,1,2],name:'N'})
let points=mesh(r).points
assert(Math.abs(points[4][0]-150)<1e-6)
assert.equal(points[5][1],points[0][1])
assert(Math.abs(points[6][1]-points[3][1])<1e-6)

// Right triangle with exact coordinates: A=(0,0), B=(300,0), C=(0,400) inside w=300,h=400
const rt={kind:'geo',type:'right',x:0,y:0,w:300,h:400,color:'#183750',solid:false,yaw:0,pitch:0,labels:true,marks:true,faces:[],
  pts:[[0,0],[1,0],[0,1]],names:['A','B','C'],aux:[
    {mode:'circum',ids:[0,1,2],name:'O'},
    {mode:'ortho',ids:[0,1,2],name:'H'},
    {mode:'bisect',ids:[0,1,2],name:'D'},
    {mode:'reflect',ids:[1,0],name:'B1'},
    {mode:'symLine',ids:[0,1,2],name:'A1'}
  ]}
const rtp=mesh(rt).points
// Circumcenter of right triangle is midpoint of hypotenuse (150, 200)
assert(Math.abs(rtp[3][0]-150)<1e-6&&Math.abs(rtp[3][1]-200)<1e-6,'circumcenter')
// Orthocenter of right triangle is right-angle vertex A=(0, 0)
assert(Math.abs(rtp[4][0])<1e-6&&Math.abs(rtp[4][1])<1e-6,'orthocenter')
// Angle bisector of A=(0,0) hits hypotenuse BC at (300*400/(300+400), 400*300/(300+400)) = (1200/7, 1200/7)
assert(Math.abs(rtp[5][0]-1200/7)<1e-6&&Math.abs(rtp[5][1]-1200/7)<1e-6,'bisector')
// Reflect B=(300,0) across A=(0,0) -> (-300,0)
assert(Math.abs(rtp[6][0]+300)<1e-6&&Math.abs(rtp[6][1])<1e-6,'reflect point')
// Reflect A=(0,0) across hypotenuse BC (4x + 3y = 1200): H=(192,144) -> A1=(384,288)
assert(Math.abs(rtp[7][0]-384)<1e-6&&Math.abs(rtp[7][1]-288)<1e-6,'reflect across line')

// 3D circumcenter & orthocenter on equilateral triangle in space
const eq3={kind:'geo',type:'sketch',x:0,y:0,w:400,h:400,color:'#183750',solid:true,yaw:0,pitch:0,labels:true,marks:true,faces:[],
  pts:[[1,0,0],[0,1,0],[0,0,1]],names:['A','B','C'],aux:[
    {mode:'circum',ids:[0,1,2],name:'O'},
    {mode:'ortho',ids:[0,1,2],name:'H'},
    {mode:'centroid',ids:[0,1,2],name:'G'}
  ]}
const eqp=mesh(eq3).points
assert(Math.hypot(eqp[3][0]-eqp[5][0],eqp[3][1]-eqp[5][1])<1e-6,'3D circumcenter matches centroid on equilateral')
assert(Math.hypot(eqp[4][0]-eqp[5][0],eqp[4][1]-eqp[5][1])<1e-6,'3D orthocenter matches centroid on equilateral')

// 5. Graph expression parser (including new functions & unicode)
for(let [s,v] of [
  ['x²-2x-3',-3],['-x^2',-4],['2sin(pi/2)',2],['2^3^2',512],['2(x+1)',6],
  ['sqrt(x+2)',2],['1/x',.5],['log(10)',1],['2^-2',.25],
  ['cbrt(-8)',-2],['∛(x-10)',-2],['√(x+7)',3],['log2(8)',3],['x⁴',16],['sign(-x)',-1],['round(2.6)',3]
]){
  assert.equal(parse(s)(2),v,s)
}
for(let s of ['','x+','alert(1)','x^','sin','x)'])assert.throws(()=>curves(s))

// 6. Custom viewBox & special point / asymptote analysis
const b1=viewBox({w:600,h:300,range:6})
assert.deepEqual(b1,{xmin:-6,xmax:6,ymin:-3,ymax:3})
const b2=viewBox({w:600,h:300,xmin:-2,xmax:8,ymin:-5,ymax:10})
assert.deepEqual(b2,{xmin:-2,xmax:8,ymin:-5,ymax:10})

// Parabola + line: y = x^2 - 2x - 3 and y = x + 1
// Roots of parabola: -1, 3; min at (1, -4); intersections at (-1, 0) and (4, 5)
const res1=analyze(curves('x^2 - 2x - 3; x + 1'),{xmin:-5,xmax:6,ymin:-6,ymax:8})
const has=(kind,x,y)=>res1.points.some(q=>q.kind===kind&&Math.abs(q.x-x)<.02&&Math.abs(q.y-y)<.02)
assert(has('meet',-1,0),'intersection (-1, 0)')
assert(has('meet',4,5),'intersection (4, 5)')
assert(has('min',1,-4),'minimum (1, -4)')
assert(has('root',3,0),'root (3, 0)')

// Rational function: (2x + 1)/(x - 1) -> vertical asymptote x = 1, horizontal asymptote y = 2, no fake root at x = 1
const res2=analyze(curves('(2x + 1)/(x - 1)'),{xmin:-6,xmax:6,ymin:-6,ymax:6})
assert(res2.vAsym.some(a=>Math.abs(a.v-1)<.03),'vertical asymptote x = 1')
assert(res2.hAsym.some(a=>Math.abs(a.v-2)<.03),'horizontal asymptote y = 2')
assert(!res2.points.some(q=>Math.abs(q.x-1)<.1),'no fake root at vertical asymptote')
assert(res2.points.some(q=>q.kind==='root'&&Math.abs(q.x+0.5)<.02),'true root at x = -0.5')

// What an exam asks about: walls where the function is not defined are asymptotes only if it runs away there
const screen={xmin:-6,xmax:6,ymin:-4.16,ymax:4.16},walls=e=>analyze(curves(e),screen).vAsym.map(a=>a.v),peaks=(e,b=screen)=>analyze(curves(e),b).points.filter(q=>['max','min'].includes(q.kind))
for(const e of ['sqrt(x)','sqrt(x-1)','sqrt(x^2-4)','sqrt(4-x^2)','asin(x)','x^(1/3)','sin(x)/x','(x^2-1)/(x-1)','(1-cos(x))/x^2','x*ln(x)','e^x','50x^3','floor(x)'])assert.deepEqual(walls(e),[],e)
for(const [e,v] of [['ln(x)',[0]],['log(x-1)',[1]],['log2(x+2)',[-2]],['ln(x)/x',[0]],['1/x',[0]],['1/x^2',[0]],['1/(x-1)^2',[1]],['x/(x-1.01)^2',[1.01]],['1/sqrt(x-1)',[1]],['e^(1/x)',[0]],['1/(x^2-4)',[-2,2]],['(x-1)/(x^2-3x+2)',[2]],['sqrt(x+1)/(x-2)',[2]],['tan(x)',[-4.71,-1.57,1.57,4.71]]])assert.deepEqual(walls(e),v,e)
assert.equal(walls('tan(2x)').length,8,'every wall of tan 2x')
assert.deepEqual(analyze(curves('2; x^2'),screen).hAsym,[],'a constant is not its own asymptote')
// The top of a curve is found wherever the sheet begins, also when it falls between two samples
for(let k=0;k<120;k++){
  const b={xmin:-3-k*.057,xmax:4+k*.031,ymin:-3,ymax:3}
  assert(peaks('x*e^(-x)',b).some(q=>q.kind==='max'&&Math.abs(q.x-1)<1e-3),'x·e^-x from '+b.xmin)
  assert.equal(peaks('sin(x)',b).filter(q=>Math.abs(Math.abs(q.x)-Math.PI/2)<1e-3).length,2,'sin x from '+b.xmin)
}
assert.deepEqual(peaks('floor(x)'),[]);assert.deepEqual(peaks('sin(x)^2+cos(x)^2'),[])

// 7. Render-path smoke tests (light & dark chalkboard) for graph() and geometry() with decor
const mockCtx=()=>{
  const calls=[]
  return {
    calls,fillStyle:'',strokeStyle:'',lineWidth:1,lineCap:'',lineJoin:'',font:'',textAlign:'',textBaseline:'',globalAlpha:1,
    save(){},restore(){},beginPath(){},closePath(){},clip(){},setLineDash(){},
    rect(){},roundRect(){calls.push('roundRect')},fillRect(){},moveTo(){},lineTo(){},arc(){calls.push('arc')},ellipse(){},
    fill(){calls.push('fill')},stroke(){calls.push('stroke')},fillText(t){calls.push('text:'+t)},
    measureText:t=>({width:String(t).length*7})
  }
}
onGround(null,()=>{
  const gc=mockCtx()
  graph(gc,{kind:'graph',expr:'(2x+1)/(x-1); x^2-3',xmin:-6,xmax:6,ymin:-6,ymax:6,range:6,details:true,w:620,h:430,color:'#2965bc'})
  assert(gc.calls.includes('text:x = 1'),'draws vertical asymptote label')
  assert(gc.calls.includes('text:y = 2'),'draws horizontal asymptote label')
  assert(gc.calls.includes('roundRect'),'draws special point coordinate pills')

  const pyr=makeGeo('pyr4',0,0,400)
  pyr.labels=true
  pyr.aux.push({mode:'mid',ids:[4,0],name:'M'},{mode:'mid',ids:[4,1],name:'N'},{mode:'circum',ids:[0,1,2],name:'O'})
  pyr.decor=[{kind:'right',ids:[0,1,3]},{kind:'tick',ids:[0,1],n:2},{kind:'plane',ids:[4,5,6],color:'#087664'}]
  setPointName(pyr,2,'') // blank label still renders without error
  const sc=mockCtx()
  geometry(sc,pyr,1,[4,5])
  assert(sc.calls.includes('text:M')&&sc.calls.includes('text:O'),'draws renamed/constructed labels')
  assert(!sc.calls.includes('text:C'),'hides cleared vertex label')
})

// 8. Axes carry the names of the exercise, and those drawn before that keep x, y and O
onGround(null,()=>{
  const words=o=>{const c=mockCtx();geometry(c,o);return c.calls.filter(t=>t.startsWith('text:')&&t!=='text:').map(t=>t.slice(5))}
  const axes=makeGeo('axes',0,0,400);assert.deepEqual(words(axes),[],'only the arrows');assert.deepEqual(axisNames(axes),['','',''])
  nameAxes(axes,['t','v (m/s)','O']);assert.deepEqual(words(axes).sort(),['O','t','v (m/s)']);assert(words({...axes,labels:false}).length===0)
  const {tags,...old}=axes;old.names=['O'];assert.deepEqual(words(old).sort(),['O','x','y']);assert.deepEqual(axisNames(old),['x','y','O'])
})

console.log('Passed 26 shape templates, dynamic 2D/3D constructions, graph parser, analysis & render tests')
