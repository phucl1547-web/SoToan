// The cases of group A2: mechanics, oscillations and energy
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
module.exports={
  'balancing-act':async t=>{
    await t.run((m,s)=>{const M=m.massList.slice().sort((a,b)=>a.massValue-b.massValue),five=M.find(x=>x.massValue===5),ten=M.find(x=>x.massValue===10);m.plank.addMassToSurfaceAt(five,-1);m.plank.addMassToSurfaceAt(ten,.5);const E=m.columnStateProperty.value.constructor;m.columnStateProperty.value=m.columnStateProperty.validValues?.find(v=>/no/i.test(v.name))||E.NO_COLUMNS||Object.values(E).find(v=>/no/i.test(v?.name||''))||m.columnStateProperty.value})
    await t.step(3);const a=await t.read();t.ok(a['Góc nghiêng']===0,`5 kg ở 1 m và 10 kg ở 0,5 m: nghiêng ${a['Góc nghiêng']}°`)
    await t.run(m=>{const x=m.plank.massesOnSurface.get(1);m.plank.removeMassFromSurface(x);m.plank.addMassToSurfaceAt(x,1.5)});await t.step(4);const b=await t.read();t.ok(Math.abs(b['Góc nghiêng'])>3,`dời 10 kg ra 1,5 m: nghiêng ${b['Góc nghiêng']}°`)
  },
  'forces-and-motion-basics':async t=>{
    const pull=(blue,red)=>t.run((m,s,want)=>{for(const p of m.pullers){p.positionProperty.reset();p.modeProperty.value=p.modeProperty.initialValue}
      want.forEach((size,i)=>{const type=['blue','red'][i],p=m.pullers.find(p=>p.type===type&&p.size===size),k=m.knots.find(k=>k.type===type&&m.getPuller(k)===null);m.movePullerToKnot(p,k);p.modeProperty.value=p.getModeForKnot(k)})},[blue,red])
    await pull('large','large');await t.step(.5);const a=await t.read();t.ok(a['Hợp lực']===0&&a['Lực phải']>0,`hai đội bằng nhau: ${a['Lực trái']} và ${a['Lực phải']} N, hợp lực ${a['Hợp lực']}`)
    await pull('large','small');await t.step(.5);const b=await t.read();t.ok(b['Hợp lực']<0,`trái mạnh hơn: hợp lực ${b['Hợp lực']} N, hướng về bên trái`)
  },
  friction:async t=>{
    const a=await t.read();await t.run(m=>{m.topBookPositionProperty.value=m.topBookPositionProperty.value.plusXY(0,m.distanceBetweenBooksProperty.value+2);for(let i=0;i<60;i++)m.topBookPositionProperty.value=m.topBookPositionProperty.value.plusXY(i%20<10?9:-9,0)});const b=await t.read();await t.step(12);const c=await t.read()
    t.ok(b['Mức dao động (nhiệt)']>1.5*a['Mức dao động (nhiệt)']&&c['Mức dao động (nhiệt)']<b['Mức dao động (nhiệt)'],`mức dao động ${a['Mức dao động (nhiệt)']}, sau khi cọ ${b['Mức dao động (nhiệt)']}, để yên ${c['Mức dao động (nhiệt)']}`)
  },
  'collision-lab':async t=>{
    await t.run(m=>{const [a,b]=[m.ballSystem.balls.get(0),m.ballSystem.balls.get(1)];m.playArea.elasticityPercentProperty.value=100;a.massProperty.value=b.massProperty.value=1;a.setXVelocity(1);b.setXVelocity(0);a.setXPosition(-1);b.setXPosition(0)});const a=await t.read()
    await t.run(m=>{m.isPlayingProperty.value=true});await t.step(1.5);const b=await t.read()
    t.ok(a.v1x===undefined&&Math.abs(b['v₁x'])<.01&&t.near(b['v₂x'],1),`trước ${a['v₁x']}; ${a['v₂x']} m/s, sau ${b['v₁x']}; ${b['v₂x']} m/s`);t.ok(b['Động năng hệ']===a['Động năng hệ'],`động năng giữ ${b['Động năng hệ']} J`)
  },
  'hookes-law':async t=>{
    await t.run(m=>{m.system1.spring.springConstantProperty.value=200;m.system1.spring.appliedForceProperty.value=30});const a=await t.read();await t.run(m=>{m.system1.spring.appliedForceProperty.value=60});const b=await t.read()
    t.ok(a['Độ dãn']===.15&&b['Độ dãn']===.3,`k = 200 N/m: 30 N dãn ${a['Độ dãn']} m, 60 N dãn ${b['Độ dãn']} m`)
  },
  'masses-and-springs-basics':async t=>{
    const hang=async kg=>{await t.run((m,s,kg)=>{m.firstSpring.removeMass?.();const M=m.masses.find(x=>Math.abs(x.massProperty.value-kg)<1e-6);M.onShelfProperty.value=false;m.firstSpring.setMass(M);m.firstSpring.stopSpring()},kg);await t.step(1);return t.read()}
    const a=await hang(.05),b=await hang(.1);t.ok(t.near(a['Độ dãn'],.05*a.g/a.k,.02)&&t.near(b['Độ dãn'],.1*b.g/b.k,.02),`k = ${a.k}: treo 0,05 kg dãn ${a['Độ dãn']} m, treo 0,1 kg dãn ${b['Độ dãn']} m, đúng mg/k`)
  },
  'masses-and-springs':async t=>{
    await t.run(m=>{m.dampingProperty.value=0})
    const go=async kg=>{await t.run((m,s,kg)=>{m.firstSpring.removeMass();const M=m.masses.find(x=>Math.abs(x.massProperty.value-kg)<1e-6);M.onShelfProperty.value=false;m.firstSpring.setMass(M);m.firstSpring.displacementProperty.value=-kg*m.gravityProperty.value/m.firstSpring.springConstantProperty.value-.05;M.verticalVelocityProperty.value=0;m.playingProperty.value=true},kg)
      const T=await t.run((m,s)=>{const sp=m.firstSpring,mid=-sp.massAttachedProperty.value.massProperty.value*m.gravityProperty.value/sp.springConstantProperty.value;let last=sp.displacementProperty.value,first=null,n=0,time=0;s.activeProperty.value=true;for(let i=0;i<2400;i++){s.stepSimulation(1/240);time+=1/240;const d=sp.displacementProperty.value;if(last<mid&&d>=mid){if(first===null)first=time;else{n++;last=d;if(n===3){s.activeProperty.value=false;return (time-first)/3}}}last=d}s.activeProperty.value=false;return null});await t.run(m=>m.firstSpring.stopSpring());return [(await t.read())['Độ dãn'],T]}
    const a=await go(.05),b=await go(.1),k=(await t.read()).k
    t.ok(b[1]>a[1]&&t.near(a[1],2*Math.PI*Math.sqrt(.05/k),.03)&&t.near(b[1],2*Math.PI*Math.sqrt(.1/k),.03),`k = ${k}: 0,05 kg dãn ${a[0]} m, chu kỳ ${a[1]?.toFixed(3)} s; 0,1 kg dãn ${b[0]} m, chu kỳ ${b[1]?.toFixed(3)} s, đúng 2π√(m/k)`)
  },
  'pendulum-lab':async t=>{
    const go=async L=>{await t.run((m,s,L)=>{const p=m.pendula[0];m.frictionProperty.value=0;p.lengthProperty.value=L;p.angularVelocityProperty.value=0;p.angleProperty.value=.08;p.isUserControlledProperty.value=false;m.isPlayingProperty.value=true},L)
      return t.run((m,s)=>{const p=m.pendula[0];let last=p.angleProperty.value,first=null,n=0,time=0;s.activeProperty.value=true;for(let i=0;i<3000;i++){s.stepSimulation(1/240);time+=1/240;const a=p.angleProperty.value;if(last<0&&a>=0){if(first===null)first=time;else if(++n===2){s.activeProperty.value=false;return (time-first)/2}}last=a}s.activeProperty.value=false;return null})}
    const a=await go(.25),b=await go(1);t.ok(t.near(b,2*a,.02)&&t.near(b,2*Math.PI*Math.sqrt(1/9.81),.02),`0,25 m: ${a?.toFixed(3)} s; 1 m: ${b?.toFixed(3)} s`)
  },
  'energy-skate-park-basics':async t=>{
    await t.run(m=>{m.frictionProperty.value=0;const k=m.tracks.get(0),u=k.minPoint+.02;m.skater.placeOnTrackAt?.(k,u);m.skater.released(k,u);m.isPlayingProperty.value=true})
    const a=await t.read(),r=await t.run((m,s)=>{let best=0,low=1e9;s.activeProperty.value=true;for(let i=0;i<360;i++){s.stepSimulation(1/60);const k=m.skater;if(k.kineticEnergyProperty.value>best){best=k.kineticEnergyProperty.value;low=k.potentialEnergyProperty.value}}s.activeProperty.value=false;return {best,low,total:m.skater.totalEnergyProperty.value}})
    t.ok(a['Thế năng']>500&&t.near(r.best+r.low,a['Tổng năng lượng'],.02)&&r.low<.1*r.best,`thế năng ở đỉnh ${a['Thế năng']} J, động năng lớn nhất ở đáy ${Math.round(r.best)} J`)
  },
  'energy-skate-park':async t=>{
    await t.run(m=>{m.frictionProperty.value=.05;const k=m.tracks.get(0),u=k.minPoint+.02;m.skater.placeOnTrackAt?.(k,u);m.skater.released(k,u);m.isPlayingProperty.value=true})
    const a=await t.read();await t.step(6);const b=await t.read();t.ok(b.Nhiệt>200&&t.near(b['Tổng năng lượng'],a['Tổng năng lượng'],.03),`bật ma sát: nhiệt ${a.Nhiệt} → ${b.Nhiệt} J, tổng ${a['Tổng năng lượng']} → ${b['Tổng năng lượng']} J`)
    const other=await t.run(m=>{m.sceneProperty.value='DOUBLE_WELL';return m.tracks.getArrayCopy().filter(x=>x.physicalProperty.value).map(x=>x.controlPoints.length)});t.ok(other.length===1&&other[0]>3,'đổi được hình đường trượt')
  },
  'energy-forms-and-changes':async t=>{
    await t.screen(1);const names=await t.run(m=>[m.energySourcesCarousel,m.energyConvertersCarousel,m.energyUsersCarousel].map(c=>c.managedElements.length))
await t.run(m=>{for(const [c,e] of [[m.energySourcesCarousel,m.faucetAndWater],[m.energyConvertersCarousel,m.generator],[m.energyUsersCarousel,m.incandescentBulb]])c.targetElementNameProperty.value=c.elementNames[c.managedElements.indexOf(e)]});await t.step(1.5);await t.run(m=>{m.faucetAndWater.flowProportionProperty.value=1});await t.step(.5);await t.wait(1100);await t.step(10);const a=await t.read(),on=await t.run(m=>m.incandescentBulb.litProportionProperty.value)
    t.ok(names.every(n=>n>=2)&&Math.abs(a['Tốc độ quay máy phát'])>0&&on>0,`nước chảy → máy phát quay ${a['Tốc độ quay máy phát']} rad/s → đèn sáng ${Math.round(on*100)}%`)
  },
  'vector-addition':async t=>{
    await t.screen(1);await t.run(m=>{const v=m.sceneProperty.value.vectorSet,[a,b]=v.allVectors;for(const [x,q,w] of [[a,3,0],[b,0,4]]){x.xyComponentsProperty.value=x.xyComponentsProperty.value.copy().setXY(q,w);x.isOnGraphProperty.value=true;v.activeVectors.includes(x)||v.activeVectors.push(x)}})
    const a=await t.read();t.ok(a['Độ dài tổng']===5,`(3; 0) + (0; 4) dài ${a['Độ dài tổng']}`)
  },
  'vector-addition-equations':async t=>{
    await t.run(m=>{const v=m.sceneProperty.value.vectorSet,[a,b]=[v.activeVectors.get(0),v.activeVectors.get(1)];for(const x of [a,b])x.baseVector.xyComponentsProperty.value=x.baseVector.xyComponentsProperty.value.copy().setXY(3,2);b.coefficientProperty.value=-1})
    const a=await t.read();t.ok(a['Độ dài tổng']===0&&a['Hệ số b']===-1,`a = b, hệ số 1 và −1: tổng dài ${a['Độ dài tổng']}`)
  },
  'projectile-data-lab':async t=>{
    for(let i=0;i<8;i++){await t.run(m=>m.launchButtonPressed());await t.step(2)}
    await t.step(6);const a=await t.read(),bars=await t.run(m=>{const w=m.histogram.binWidthProperty.value,b={};for(const p of m.fieldProperty.value.landedProjectiles){const k=Math.floor(p.x/w)*w;b[k]=(b[k]||0)+1}return b});t.ok(a['Số lần phóng']===8&&Object.values(bars).reduce((x,y)=>x+y)===8&&Object.keys(bars).length>1,`phóng 8 lần, số lần theo khoảng (m): ${Object.entries(bars).map(b=>b.join(': ')).join('; ')}`)
  }
}
