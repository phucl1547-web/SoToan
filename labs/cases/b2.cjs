// Older simulations with an HTML5 version in PhET's public source that is not in its list: Fluid Pressure and Flow (J137),
// Normal Modes (F136) and Sound Waves, for the old Sound (J52)
module.exports={
  'fluid-pressure-and-flow':async t=>{
    const g=9.8,rho=1000
    // A still liquid
    const still=await t.run(m=>{const p=m.sceneModels.square.poolDimensions,x=(p.x1+p.x2)/2;return [-2,-2.5].map(y=>m.getPressureAtCoords(x,y))})
    t.ok(t.near(still[1]-still[0],rho*g*.5,.001),`Áp suất: sâu thêm 0,5 m tăng ${(still[1]-still[0]).toFixed(0)} Pa = ρgh`)
    // The pipe, its right part pulled together to half: the same amount passes everywhere, faster where it is narrow, and there the pressure is lower
    await t.screen(1)
    const flow=await t.run(m=>{
      const p=m.pipe;for(let i=5;i<p.top.length;i++){const a=p.top[i].positionProperty,b=p.bottom[i].positionProperty,mid=(a.value.y+b.value.y)/2,h=Math.abs(a.value.y-b.value.y)/4;a.value=at(a.value,a.value.x,mid+Math.sign(a.value.y-b.value.y)*h);b.value=at(b.value,b.value.x,mid-Math.sign(a.value.y-mid)*h)}
      p.dirty=true;const look=x=>{const c=p.getCrossSection(x),d=c.getHeight(),y=(c.yTop+c.yBottom)/2;return {A:Math.PI*d*d/4,v:p.getSpeed(x),y,P:m.getFluidPressure(x,y)}};return {Q:p.flowRateProperty.value/1000,wide:look(-4.6),thin:look(4.6)}
    })
    const {Q,wide:a,thin:b}=flow
    t.ok(t.near(a.A*a.v,Q)&&t.near(b.A*b.v,Q)&&b.v>3*a.v,`Dòng chảy: đoạn rộng ${a.v.toFixed(2)} m/s, đoạn hẹp ${b.v.toFixed(2)} m/s, hai nơi cùng ${Q} m³/s`)
    t.ok(b.P<a.P&&t.near(a.P-b.P,rho/2*(b.v**2-a.v**2)+rho*g*(b.y-a.y),.01),`đoạn hẹp áp suất thấp hơn ${((a.P-b.P)/1000).toFixed(1)} kPa, đúng định luật Bernoulli`)
    // Coloured grains really move faster in the narrow part
    await t.screen(2)
    const jet=await t.run((m,s)=>{m.isSluiceOpenProperty.value=true;s.activeProperty.value=true;const h=m.waterTower.fluidLevelProperty.value;for(let i=0;i<4;i++)s.stepSimulation(1/60);const d=m.waterTowerDrops.get(0);const v=d.velocityProperty.value.x,V=m.waterTower.fluidVolumeProperty.value;for(let i=0;i<120;i++)s.stepSimulation(1/60);s.activeProperty.value=false;return {h,v,V,later:m.waterTower.fluidVolumeProperty.value}})
    t.ok(t.near(jet.v,Math.sqrt(2*g*jet.h),.02)&&jet.later<jet.V,`Tháp nước: mực nước ${jet.h.toFixed(1)} m, nước phun ra ${jet.v.toFixed(2)} m/s = √(2gh), bể cạn dần`)
    // The instruments wait in their tray, and work once they are taken out of it
    const tray=await t.run((m,s)=>{const s0=m.speedometers.map(x=>[x.positionProperty.value.x,x.positionProperty.value.y]);return {s0,b0:m.barometers.map(x=>m.modelViewTransform.modelToViewX(x.positionProperty.value.x))}})
    t.ok(tray.s0.every(([x,y])=>x>200&&y>5)&&tray.b0.every(x=>x>200),'đồng hồ đo nằm trong khay')
  },
  'normal-modes':async t=>{
    // ω = 2√(k/m) sin(nπ / 2(N+1)), and a chain set going in one way keeps to it with that period
    const k=await t.run(m=>{m.numberOfMassesProperty.value=3;return m.modeFrequencyProperties.slice(0,3).map(p=>p.value)}),w=n=>2*Math.sqrt(.1*4*Math.PI**2/.1)*Math.sin(Math.PI/2*n/4)
    t.ok(k.every((x,i)=>t.near(x,w(i+1),.001)),`3 vật, tần số riêng ω/ω₀: ${k.map(x=>(x/(2*Math.PI)).toFixed(3)).join('; ')} = 2sin(nπ/8)`)
    for(const n of [1,2]){
      const r=await t.run((m,s,n)=>{m.zeroPositions();m.modeAmplitudeProperties.forEach((p,i)=>p.value=i===n-1?.05:0);m.initialPositions();m.playingProperty.value=true;const x=[],t0=m.timeProperty.value;s.activeProperty.value=true;let last=null,cross=[];for(let i=0;i<600;i++){s.stepSimulation(1/60);const d=m.masses[1].displacementProperty.value,y=Math.abs(d.x)>Math.abs(d.y)?d.x:d.y,T=m.timeProperty.value;if(last&&last[1]*y<0)cross.push(last[0]+(T-last[0])*last[1]/(last[1]-y));last=[T,y]}s.activeProperty.value=false;return {T:2*(cross.at(-1)-cross[0])/(cross.length-1),n:cross.length}},n)
      t.ok(r.n>8&&t.near(r.T,2*Math.PI/w(n),.01),`kiểu ${n}: đo chu kì ${r.T.toFixed(3)} s, công thức ${(2*Math.PI/w(n)).toFixed(3)} s`)
    }
  },
  'sound-waves':async t=>{
    // The length of a wave, from where the picture passes through zero to the right of the loudspeaker
    const waves=(f,p)=>t.run((m,s,[f,p])=>{m.reset();m.amplitudeProperty.value=8;m.frequencyProperty.value=f;if(p!==undefined)m.pressureProperty.value=p;s.activeProperty.value=true;for(let i=0;i<500;i++)s.stepSimulation(1/60);s.activeProperty.value=false
      const L=m.lattice,b=L.visibleBounds,j=Math.round((b.minY+b.maxY)/2),v=[];for(let i=Math.round(b.minX)+22;i<b.maxX-2;i++)v.push(L.getCurrentValue(i,j));const c=[];for(let i=1;i<v.length;i++)if(v[i-1]*v[i]<0)c.push(i-1+v[i-1]/(v[i-1]-v[i]))
      return {cell:m.modelToLatticeTransform.viewToModelDeltaX(1),half:c.length>1?(c.at(-1)-c[0])/(c.length-1):NaN,n:c.length,top:Math.max(...v.map(Math.abs))}},[f,p])
    const a=await waves(.2),b=await waves(.4),speed=(r,f)=>2*r.half*r.cell/100*f*1000
    t.ok(t.near(a.half/b.half,2,.06),`200 Hz: bước sóng ${(2*a.half*a.cell/100).toFixed(2)} m; 400 Hz: ${(2*b.half*b.cell/100).toFixed(2)} m, tần số gấp đôi thì bước sóng còn một nửa`)
    t.ok(t.near(speed(a,.2),343,.05)&&t.near(speed(b,.4),343,.05),`tốc độ âm đo trên hình ${speed(a,.2).toFixed(0)} và ${speed(b,.4).toFixed(0)} m/s`)
    // The bell in the jar: how high the waves stand along the line in front of the loudspeaker, over two of their periods
    await t.screen(4);const air=p=>t.run((m,s,p)=>{m.reset();m.pressureProperty.value=p;s.activeProperty.value=true;const L=m.lattice,b=L.visibleBounds,j=Math.round((b.minY+b.maxY)/2);let top=0;for(let q=0;q<700;q++){s.stepSimulation(1/60);if(q<460)continue;let e=0;for(let x=Math.round(b.minX)+22;x<b.maxX-2;x++)e+=L.getCurrentValue(x,j)**2;top=Math.max(top,Math.sqrt(e))}s.activeProperty.value=false;return top},p)
    const full=await air(1),half=await air(.5),none=await air(0);t.ok(t.near(half/full,.5,.04)&&none<full/1e3,`hút nửa số không khí thì biên độ còn ${(100*half/full).toFixed(0)}%, hút hết còn ${(100*none/full).toFixed(0)}%`)
    // Two loudspeakers: the picture adds what each sends. Strong where both are as far, weak where one is half a wave farther
    await t.screen(2);const two=await t.run((m,s)=>{m.reset();m.frequencyProperty.value=.55;s.activeProperty.value=true;const L=m.lattice,b=L.visibleBounds,y=v=>Math.floor(m.modelToLatticeTransform.modelToViewY(v)),a=y(m.speaker1Position.y),gap=y(m.speaker2PositionProperty.value.y)-a,mid=Math.round(a+gap/2),i=Math.round(b.maxX-8),top={};for(let q=0;q<900;q++){s.stepSimulation(1/60);if(q>560)for(let j=mid-16;j<=mid+16;j++)top[j]=Math.max(top[j]||0,Math.abs(L.getCurrentValue(i,j)+L.getCurrentValue(i,2*mid-j)))}s.activeProperty.value=false
      const v=Object.keys(top).map(Number).sort((p,q)=>p-q),low=v.filter(j=>j>mid).reduce((p,j)=>top[j]<top[p]?j:p),x0=40,far=j=>Math.hypot(i-x0,j-a)-Math.hypot(i-x0,j-a-gap),cell=m.modelToLatticeTransform.viewToModelDeltaX(1)/100
      // What the listener is said to hear at these two places
      const hear=j=>{const V=m.listenerPositionProperty.value.constructor;m.listenerPositionProperty.value=new V(m.modelToLatticeTransform.viewToModelX(i),m.modelToLatticeTransform.viewToModelY(j+.5));return m.interferenceAmplitudeFactorProperty.value}
      return {mid:top[mid],low:top[low],path:Math.abs(far(low))*cell,loud:hear(mid),quiet:hear(low)}})
    t.ok(two.mid>2.5*two.low,`hai loa: ở giữa mạnh gấp ${(two.mid/two.low).toFixed(1)} lần chỗ triệt tiêu`)
    t.ok(t.near(two.path,343/550/2,.2),`chỗ triệt tiêu cách hai loa lệch nhau ${two.path.toFixed(2)} m, nửa bước sóng là ${(343/1100).toFixed(2)} m`)
    t.ok(two.loud>4.5&&two.quiet<two.loud*.35,`người nghe: ${two.loud.toFixed(1)} ở giữa, ${two.quiet.toFixed(1)} ở chỗ triệt tiêu`)
  }
}
