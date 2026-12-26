// The cases of group A5: fluids, heat and states of matter
// Puts a block into the water and lets it settle
const float=(t,which)=>t.run((m,s,which)=>{const b=m[which];b.internalVisibleProperty.value=true;b.matrix.setToTranslation(0,-.15);b.writeData();s.activeProperty.value=true;for(let i=0;i<900;i++)s.stepSimulation(1/60);s.activeProperty.value=false;return {under:b.percentSubmergedProperty.value,rho:b.massProperty.value/b.volumeProperty.value,fluid:m.pool.fluidDensityProperty.value,W:b.gravityForceInterpolatedProperty.value.y,A:b.buoyancyForceInterpolatedProperty.value.y,V:b.volumeProperty.value,g:m.gravityProperty.value.gravityValueProperty?.value??m.gravityProperty.value.value??9.8}},which)
const press=(t,n,more)=>t.run((m,s,[n,more])=>{const go=(0,eval)('('+more+')');go(m,n);s.activeProperty.value=true;let sum=0,k=0;for(let i=0;i<1500;i++){s.stepSimulation(1/60);if(i>600){sum+=m.pressureModel.pressureKilopascalsProperty.value;k++}}s.activeProperty.value=false;return {P:sum/k,T:m.temperatureModel.temperatureKelvinProperty.value}},[n,more.toString()])
module.exports={
  density:async t=>{
    await t.run(m=>{m.modeProperty.value=pick(m.modeProperty,/two/i)});const a=await t.read();t.ok(a['Thể tích A']===a['Thể tích B']&&t.near(a['Khối lượng B']/a['Khối lượng A'],2700/400,.02),`cùng ${a['Thể tích A']} L: gỗ ${a['Khối lượng A']} kg (${a['Khối lượng riêng A']} kg/L), nhôm ${a['Khối lượng B']} kg (${a['Khối lượng riêng B']} kg/L)`)
  },
  'buoyancy-basics':async t=>{
    await t.screen(1);const a=await float(t,'blockA'),b=await float(t,'blockB');t.ok(t.near(a.under,100*a.rho/a.fluid,.08)&&b.under>99,`khối ${a.rho.toFixed(0)} kg/m³ chìm ${a.under.toFixed(0)}%, khối ${b.rho.toFixed(0)} kg/m³ chìm ${b.under.toFixed(0)}%`)
  },
  buoyancy:async t=>{
    await t.screen(1);const a=await float(t,'blockA'),b=await float(t,'blockB');t.ok(t.near(-a.W,a.A,.03)&&b.A<-b.W&&t.near(b.A,b.fluid*b.V*b.g,.03),`vật nổi: trọng lực ${(-a.W).toFixed(1)} N, lực đẩy ${a.A.toFixed(1)} N; vật chìm: ${(-b.W).toFixed(1)} N và ${b.A.toFixed(1)} N`)
  },
  'under-pressure':async t=>{
    const r=await t.run(m=>{const p=m.sceneModels.square.poolDimensions,x=k=>p.x1+(p.x2-p.x1)*k,pts=[[x(.2),-2],[x(.8),-2],[x(.5),-2.8]];return {x:pts.map(([x,y])=>m.getPressureAtCoords(x,y)),rho:m.fluidDensityProperty.value,g:m.gravityProperty.value,h:[pts[0],pts[2]].map(([x,y])=>m.currentSceneModelProperty.value.getWaterHeightAboveY(x,y))}});t.ok(r.x[0]===r.x[1]&&t.near(r.x[2]-r.x[0],r.rho*r.g*(r.h[1]-r.h[0]),.001)&&r.h[1]>r.h[0],`cùng độ sâu ${r.h[0].toFixed(1)} m: ${(r.x[0]/1000).toFixed(1)} và ${(r.x[1]/1000).toFixed(1)} kPa; sâu ${r.h[1].toFixed(1)} m: ${(r.x[2]/1000).toFixed(1)} kPa, đúng ρgh`)
  },
  'gas-properties':async t=>{
    await t.run(m=>{m.isPlayingProperty.value=true;m.holdConstantProperty.value='nothing';m.particleSystem.numberOfHeavyParticlesProperty.value=200});await t.step(3);const go=w=>press(t,w,(m,w)=>m.container.resizeImmediately(w));const a=await go(14000),b=await go(7000);t.ok(t.near(a.T,b.T,.03)&&t.near(b.P,2*a.P,.12),`thể tích giảm một nửa, ${a.T.toFixed(0)} K: ${a.P.toFixed(0)} → ${b.P.toFixed(0)} kPa`)
  },
  'gases-intro':async t=>{
    const go=n=>press(t,n,(m,n)=>{m.isPlayingProperty.value=true;m.particleSystem.numberOfHeavyParticlesProperty.value=n});const a=await go(100),b=await go(200);t.ok(t.near(b.P,2*a.P*b.T/a.T,.12),`100 hạt: ${a.P.toFixed(0)} kPa, 200 hạt: ${b.P.toFixed(0)} kPa`)
  },
  diffusion:async t=>{
    await t.run(m=>{const p=m.particleSystem;p.particle1SettingsProperty;p.particle1Settings.numberOfParticlesProperty.value=100;m.container.isDividedProperty.value=true;m.isPlayingProperty.value=true});await t.step(1);const a=await t.read();await t.run(m=>{m.container.isDividedProperty.value=false});await t.step(60);const b=await t.read();t.ok(a['Hạt A bên trái']===100&&b['Hạt A bên trái']>30&&b['Hạt A bên trái']<70,`có vách: ${a['Hạt A bên trái']} trái, ${a['Hạt A bên phải']} phải; bỏ vách 60 s: ${b['Hạt A bên trái']} và ${b['Hạt A bên phải']}`)
  }
}
// Solid, liquid and gas told apart by how far a particle is from its nearest neighbour and how fast it moves
const states=async t=>{const go=T=>t.run((m,s,T)=>{m.setTemperature(T);m.isPlayingProperty.value=true;s.activeProperty.value=true;for(let i=0;i<900;i++)s.stepSimulation(1/60);const p=()=>m.scaledAtoms.map?.(a=>[a.getX?.()??a.positionProperty.value.x,a.getY?.()??a.positionProperty.value.y])||[...m.scaledAtoms].map(a=>[a.positionProperty.value.x,a.positionProperty.value.y]);const A=p();s.stepSimulation(1/60);const B=p();s.activeProperty.value=false;const near=A.map((a,i)=>Math.min(...A.map((b,j)=>i===j?1e9:Math.hypot(a[0]-b[0],a[1]-b[1])))).sort((x,y)=>x-y);return {gap:near.reduce((x,y)=>x+y)/near.length,v:A.reduce((n,a,i)=>n+Math.hypot(a[0]-B[i][0],a[1]-B[i][1]),0)/A.length,K:m.temperatureInKelvinProperty.value,P:m.pressureProperty?.value}},T);return [await go(.15),await go(.34),await go(1)]}
module.exports['states-of-matter-basics']=async t=>{const [s,l,g]=await states(t);t.ok(g.gap>1.3*s.gap&&g.v>l.v&&l.v>s.v,`rắn ${s.K.toFixed(0)} K, lỏng ${l.K.toFixed(0)} K, khí ${g.K.toFixed(0)} K: khoảng cách gần nhất tăng ${(g.gap/s.gap).toFixed(1)} lần, chuyển động nhanh gấp ${(g.v/s.v).toFixed(1)}`)}
module.exports['states-of-matter']=async t=>{const [s,,g]=await states(t);t.ok(g.K>s.K&&g.P>s.P,`cùng số hạt: ${s.K.toFixed(0)} K áp suất ${s.P?.toFixed(2)} atm; ${g.K.toFixed(0)} K áp suất ${g.P?.toFixed(2)} atm`)}
