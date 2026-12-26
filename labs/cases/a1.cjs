// The cases of group A1. What each one must show is the column "Ca kiểm tra riêng" in PLAN-PHET.md
module.exports={
  'ohms-law':async t=>{
    await t.run(m=>{m.voltageProperty.value=4.5;m.resistanceProperty.value=500});const a=await t.read();t.ok(a.I===9,`4,5 V và 500 Ω ra ${a.I} mA`)
    await t.run(m=>{m.resistanceProperty.value=250});const b=await t.read();t.ok(b.I===18,`250 Ω ra ${b.I} mA`)
  },
  'projectile-motion':async t=>{
    await t.screen(1);await t.run(m=>{m.cannonHeightProperty.value=0;m.initialSpeedProperty.value=15;m.airResistanceOnProperty.value=false})
    const go=async a=>{await t.run((m,s,a)=>{m.cannonAngleProperty.value=a;m.fireNumProjectiles(1)},a);await t.step(4);return t.read()}
    const a=await go(30),b=await go(60);t.ok(a['Tầm xa']>15&&t.near(a['Tầm xa'],b['Tầm xa'],.005),`tầm xa 30° ${a['Tầm xa']} m, 60° ${b['Tầm xa']} m`)
    t.ok(t.near(b['Độ cao lớn nhất'],3*a['Độ cao lớn nhất'],.01),`đỉnh ${a['Độ cao lớn nhất']} m và ${b['Độ cao lớn nhất']} m`)
    t.ok(t.near(a['Tầm xa'],15*15*Math.sin(Math.PI/3)/9.81,.005),'tầm xa khớp v²·sin2α/g')
  },
  'graphing-lines':async t=>{
    await t.run(m=>{const L=m.interactiveLineProperty.value.constructor;m.interactiveLineProperty.value=new L(0,1,2,5,m.interactiveLineProperty.value.color)})
    const a=await t.read();t.ok(a['Hệ số góc']===2&&a['Tung độ gốc']===1,`qua (0,1) và (2,5): hệ số góc ${a['Hệ số góc']}, tung độ gốc ${a['Tung độ gốc']}`)
    const k=await t.snapshot();await t.reset();const c=await t.read();await t.restore(k);const b=await t.read();t.ok(c['Hệ số góc']!==2&&b['Hệ số góc']===2&&b['Tung độ gốc']===1,'mở lại đúng đường thẳng')
  },
  'ph-scale':async t=>{
    await t.run(m=>{m.dropper.soluteProperty.value=m.solutes[0]});await t.step(3);const a=await t.read()
    await t.run(m=>{m.solution.soluteVolumeProperty.value=.01;m.solution.waterVolumeProperty.value=1.1});const b=await t.read()
    t.ok(a.pH<2&&b.pH>a.pH&&b.pH<7,`${a['Dung dịch']}: pH ${a.pH}, sau khi pha loãng ${b.pH}`)
  },
  'natural-selection':async t=>{
    await t.screen(1)
    const go=async wolves=>{
      await t.reset();await t.step(.2)
      await t.run((m,s,w)=>{const E=m.environmentProperty.value.constructor.enumeration;m.environmentProperty.value=E.getValue('ARCTIC');m.wolfCollection.enabledProperty.value=w;m.addAMate();m.simulationModeProperty.value=m.simulationModeProperty.value.constructor.enumeration.getValue('ACTIVE');m.generationClock.isRunningProperty.value=true},wolves)
      const rows=[];for(let i=0;i<4;i++){await t.step(10,1/30);const r=await t.read();rows.push([r['Thế hệ'],r['Tổng số thỏ']])}return rows
    }
    const free=await go(false),hunted=await go(true);t.ok(free.at(-1)[0]>=3&&free.at(-1)[1]>hunted.at(-1)[1],`thế hệ, số thỏ: không sói ${free.map(x=>x.join(':')).join(' ')}; có sói ${hunted.map(x=>x.join(':')).join(' ')}`)
  },
  'gravity-and-orbits':async t=>{
    const go=async k=>{await t.reset();await t.run((m,s,k)=>{m.showPathProperty.value=true;const b=m.sceneProperty.value.physicsEngine.bodies[1];b.velocityProperty.value=b.velocityProperty.value.timesScalar(k);m.isPlayingProperty.value=true},k);const at=[];for(let i=0;i<4;i++){await t.step(1.5);at.push(await t.run(m=>{const b=m.sceneProperty.value.physicsEngine.bodies;return b[1].positionProperty.value.distance(b[0].positionProperty.value)/1e9}))}return at}
    const a=await go(1),b=await go(1.25);t.ok(Math.max(...b)>1.15*Math.max(...a),`khoảng cách tới Mặt Trời (triệu km): ${a.map(Math.round)}; vận tốc gấp 1,25: ${b.map(Math.round)}`)
  }
}
