// The cases of group A3: electricity and magnetism
// A closed ring of parts: each begins where the one before it ends
const ring=(t,screen,parts)=>t.run((m,s,parts)=>{const c=m.circuit,here=m.voltmeters[0].bodyPositionProperty.value,n=parts.length,v=parts.map((_,i)=>c.createVertex(at(here,160*Math.cos(6.2832*i/n),160*Math.sin(6.2832*i/n))))
  parts.forEach(([group,set],i)=>{const g=c[group],e=g.createNextElement(v[i],v[(i+1)%n],...g.defaultArguments().slice(2));for(const k in set||{})e[k].value=set[k];c.circuitElements.add(e)})},parts)
const amps=t=>t.run(m=>[...m.circuit.circuitElements].map(e=>({I:e.currentProperty.value,U:e.voltageDifferenceProperty?.value})))
module.exports={
  'balloons-and-static-electricity':async t=>{
    // Rubbed over the sweater by hand, then let go beside the wall
    await t.run((m,s)=>{const b=m.yellowBalloon,w=m.sweater;b.userControlledProperty.value=true;s.activeProperty.value=true;for(let i=0;i<240;i++){const u=i%40<20?i%20:20-i%20;b.positionProperty.value=at(b.positionProperty.value,w.center.x-60+u*4,w.center.y-150+i*.8);s.stepSimulation(1/60)}s.activeProperty.value=false})
    const a=await t.read();t.ok(a['Điện tích bóng vàng']<-20,`cọ xong bóng mang ${a['Điện tích bóng vàng']} e, áo ${a['Điện tích áo len']} e`)
    const r=await t.run((m,s)=>{const b=m.yellowBalloon;b.setCenter(at(b.positionProperty.value,m.wall.x-90,200));b.velocityProperty.value=at(b.velocityProperty.value,0,0);const from=b.getCenter().x;b.userControlledProperty.value=false;s.activeProperty.value=true;for(let i=0;i<300;i++)s.stepSimulation(1/60);s.activeProperty.value=false;return {from,to:b.getCenter().x,touch:b.touchingWallProperty.value}});t.ok(r.to>r.from&&r.touch,'thả gần tường thì bóng bị hút và dính vào tường')
  },
  'john-travoltage':async t=>{
    await t.run((m,s)=>{s.activeProperty.value=true;for(let i=0;i<240;i++){m.leg.angleProperty.value=1.3+.35*Math.sin(i/4);s.stepSimulation(1/60)}s.activeProperty.value=false});const a=await t.read();t.ok(a['Số electron trên người']>5,`cọ chân: ${a['Số electron trên người']} electron`)
    const lit=await t.run((m,s)=>{let lit=false;s.activeProperty.value=true;let best=0,d=1e9;for(let a=-1.2;a<1.2;a+=.05){m.arm.angleProperty.value=a;const f=m.arm.getFingerPosition().distance(m.doorknobPosition);if(f<d){d=f;best=a}}m.arm.angleProperty.value=best;for(let i=0;i<360;i++){s.stepSimulation(1/60);lit||=m.sparkVisibleProperty.value}s.activeProperty.value=false;return lit});const b=await t.read()
    t.ok(lit&&b['Số electron trên người']<a['Số electron trên người'],`đưa tay tới nắm cửa: có tia lửa, còn ${b['Số electron trên người']} electron`)
  },
  'charges-and-fields':async t=>{
    const r=await t.run(m=>{const o=m.chargesAndSensorsEnclosureBoundsProperty.value,like=o.center;const put=(p,x,y)=>{p.positionProperty.value=at(like,x,y);p.isActiveProperty.value=true};put(m.addPositiveCharge(at(like,-1,0)),-1,0);put(m.addPositiveCharge(at(like,1,0)),1,0);const e=m.addElectricFieldSensor(at(like,0,0));put(e,0,0);return [m.getElectricField(at(like,0,0)).magnitude,m.getElectricField(at(like,0,1)).magnitude]});const a=await t.read()
    t.ok(r[0]<1e-6&&Math.abs(a['Điện trường tại đầu đo'])<1e-6&&t.near(r[1],2*9/2*Math.SQRT1_2,.02),`giữa hai điện tích dương: ${r[0].toFixed(3)} V/m; cách trục 1 m: ${r[1].toFixed(2)} V/m`)
  },
  'coulombs-law':async t=>{
    await t.screen(1);const at_=x=>t.run((m,s,x)=>{m.object1.positionProperty.value=-x/2;m.object2.positionProperty.value=x/2;return Math.abs(m.forceProperty.value)},x);const a=await at_(2e-11),b=await at_(4e-11);t.ok(t.near(b,a/4,.001),`cách 20 pm: ${a.toExponential(3)} N, cách 40 pm: ${b.toExponential(3)} N, đúng một phần tư`)
  },
  'resistance-in-a-wire':async t=>{
    await t.run(m=>{m.lengthProperty.value=8});const a=await t.read();await t.run(m=>{m.lengthProperty.value=16});const b=await t.read();t.ok(t.near(b['Điện trở'],2*a['Điện trở'],.01),`dài 8 cm: ${a['Điện trở']} Ω, dài 16 cm: ${b['Điện trở']} Ω`)
  },
  'capacitor-lab-basics':async t=>{
    await t.run(m=>{m.circuit.battery.voltageProperty.value=1.5;m.circuit.capacitor.plateSeparationProperty.value=.01});const a=await t.read();await t.run(m=>{m.circuit.capacitor.plateSeparationProperty.value=.005});const b=await t.read()
    t.ok(t.near(b['Điện dung'],2*a['Điện dung'],.02)&&t.near(b['Điện tích bản'],2*a['Điện tích bản'],.02),`cách 10 mm: ${a['Điện dung']} pF, ${a['Điện tích bản']} pC; 5 mm: ${b['Điện dung']} pF, ${b['Điện tích bản']} pC`)
  },
  'circuit-construction-kit-dc':async t=>{
    await ring(t,0,[['batteryGroup'],['switchGroup'],['lightBulbGroup']]);const flip=on=>t.run((m,s,on)=>{m.circuit.switchGroup.getElement(0).isClosedProperty.value=on},on)
    await flip(false);await t.step(.5);const a=(await amps(t)).map(x=>Math.abs(x.I));await flip(true);await t.step(.5);const b=(await amps(t)).map(x=>Math.abs(x.I));t.ok(Math.max(...a)<1e-6&&t.near(b[2],.9,.02),`mở khóa ${a[2].toFixed(2)} A, đóng khóa ${b[2].toFixed(2)} A (9 V, đèn 10 Ω)`)
  },
  'circuit-construction-kit-dc-virtual-lab':async t=>{
    await ring(t,0,[['batteryGroup'],['resistorGroup',{resistanceProperty:10}],['resistorGroup',{resistanceProperty:20}],['wireGroup']]);await t.step(.5);const a=await amps(t),I=Math.abs(a[1].I),[u,v]=[Math.abs(a[1].I)*10,Math.abs(a[2].I)*20];t.ok(t.near(I,.3,.01)&&t.near(u+v,9,.01),`10 Ω và 20 Ω nối tiếp: ${I.toFixed(2)} A, sụt ${u.toFixed(2)} V + ${v.toFixed(2)} V = ${(u+v).toFixed(2)} V`)
  },
  'circuit-construction-kit-ac':async t=>{
    await ring(t,0,[['acVoltageGroup',{frequencyProperty:.5}],['resistorGroup',{resistanceProperty:10}],['wireGroup']]);const I=[];for(let i=0;i<20;i++){await t.step(.1);I.push((await amps(t))[1].I)}t.ok(Math.max(...I)>.8&&Math.min(...I)<-.8,`trong một chu kỳ 2 s dòng đi từ ${Math.min(...I).toFixed(2)} tới ${Math.max(...I).toFixed(2)} A, đổi chiều`)
  },
  'circuit-construction-kit-ac-virtual-lab':async t=>{
    await ring(t,0,[['acVoltageGroup'],['capacitorGroup',{capacitanceProperty:.1}],['resistorGroup',{resistanceProperty:1}],['wireGroup']]);const top=async f=>{await t.run((m,s,f)=>{m.circuit.acVoltageGroup.getElement(0).frequencyProperty.value=f},f);await t.step(4);return t.run((m,s)=>{let top=0;s.activeProperty.value=true;for(let i=0;i<300;i++){s.stepSimulation(1/60);top=Math.max(top,Math.abs(m.circuit.resistorGroup.getElement(0).currentProperty.value))}s.activeProperty.value=false;return top})}
    const a=await top(.2),b=await top(2);t.ok(b>2*a,`tụ 0,1 F và 1 Ω: dòng lớn nhất ${a.toFixed(2)} A ở 0,2 Hz, ${b.toFixed(2)} A ở 2 Hz`)
  },
  'magnet-and-compass':async t=>{
    const go=(dx,dy)=>t.run((m,s,[dx,dy])=>{const b=m.barMagnet.positionProperty.value;return m.barMagnet.getFieldVector(at(b,b.x+dx,b.y+dy)).angle*57.29578},[dx,dy]);const [r,l,u]=[await go(200,0),await go(-200,0),await go(0,-150)]
    await t.run(m=>{const b=m.barMagnet.positionProperty.value;m.compass.positionProperty.value=at(b,b.x,b.y-150)});await t.step(5);const n=await t.read();t.ok(Math.abs(r)<1&&Math.abs(l)<1&&Math.abs(Math.abs(u)-180)<1&&Math.abs(Math.abs(n['Hướng kim la bàn'])-180)<3,`trên trục, hai phía cùng hướng ${r.toFixed(0)}°; phía trên nam châm ngược lại ${Math.abs(u).toFixed(0)}°, kim la bàn ${n['Hướng kim la bàn']}°`)
  },
  'magnets-and-electromagnets':async t=>{
    await t.screen(1);const go=v=>t.run((m,s,v)=>{m.electromagnet.dcPowerSupply.voltageProperty.value=v;const p=m.electromagnet.positionProperty.value;return m.electromagnet.getFieldVector(at(p,p.x+200,p.y)).x},v);const a=await go(10),b=await go(-10);t.ok(a*b<0&&t.near(a,-b,.01),`đảo dòng: từ trường tại cùng một điểm từ ${a.toFixed(2)} thành ${b.toFixed(2)} G`)
  },
  'faradays-law':async t=>{
    const move=(from,to)=>t.run((m,s,[a,b])=>{const c=m.bottomCoil.position,p=m.magnet.positionProperty;let max=0,min=0;s.activeProperty.value=true;p.value=at(p.value,c.x+a,c.y);for(let i=0;i<30;i++)s.stepSimulation(1/60);for(let i=1;i<=20;i++){p.value=at(p.value,c.x+a+(b-a)*i/20,c.y);s.stepSimulation(1/60);max=Math.max(max,m.voltageProperty.value);min=Math.min(min,m.voltageProperty.value)}s.activeProperty.value=false;return Math.abs(max)>Math.abs(min)?max:min},[from,to]);const a=await move(200,20),b=await move(20,200);t.ok(a*b<0,`đưa vào ${a.toFixed(3)}, rút ra ${b.toFixed(3)}: kim đổi chiều`)
  },
  'faradays-electromagnetic-lab':async t=>{
    await t.screen(1);await t.step(1);const still=await t.run(m=>Math.abs(m.pickupCoil.emfProperty.value)),moving=await t.run((m,s)=>{let top=0;s.activeProperty.value=true;const p=m.barMagnet.positionProperty;for(let i=0;i<30;i++){p.value=at(p.value,p.value.x+8,p.value.y);s.stepSimulation(1/25);top=Math.max(top,Math.abs(m.pickupCoil.emfProperty.value))}s.activeProperty.value=false;return top});t.ok(still<1e-6&&moving>100,`nam châm đứng yên: 0; chuyển động: ${Math.round(moving)}`)
  },
  generator:async t=>{
    const go=async p=>{await t.run((m,s,p)=>{m.generator.turbine.waterFaucet.flowRatePercentProperty.value=p},p);await t.step(5);return t.run((m,s)=>{const c=m.generator.pickupCoil;let flips=0,top=0,last=c.emfProperty.value;s.activeProperty.value=true;for(let i=0;i<250;i++){s.stepSimulation(1/25);const v=c.emfProperty.value;if(v*last<0)flips++;last=v||last;top=Math.max(top,Math.abs(v))}s.activeProperty.value=false;return {flips,top,rpm:m.generator.turbine.rpmProperty.value}})};const a=await go(30),b=await go(100);t.ok(b.rpm>a.rpm&&b.flips>a.flips&&a.flips>=3&&b.top>a.top,`${a.rpm.toFixed(0)} vòng/phút đổi chiều ${a.flips} lần trong 10 s; ${b.rpm.toFixed(0)} vòng/phút đổi chiều ${b.flips} lần, biên độ lớn hơn`)
  }
}
