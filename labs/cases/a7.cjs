// The cases of group A7: biology, environment and astronomy
// Every text the open screen shows, to see what is labelled
const words=t=>t.run((m,s)=>{const out=new Set(),go=n=>{if(!n.visible)return;const v=typeof n.string==='string'?n.string:null;if(v)out.add(v.replace(/<[^>]*>|[\u202a-\u202e]/g,' ').replace(/\s+/g,' ').trim());for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);return [...out]})
module.exports={
  'gene-expression-essentials':async t=>{
    const parts=await words(t),need=['RNA','ribosome|ri bô xôm|ri-bô-xôm','phiên mã|transcri'];t.ok(need.every(x=>parts.some(p=>new RegExp(x,'i').test(p))),`màn 1 có nhãn: ${parts.slice(0,9).join(', ')}`)
    await t.screen(1);const none=(await t.step(20),await t.read())['Số mRNA'];await t.run(m=>{m.positiveTranscriptionFactorCountProperty.value=5;m.negativeTranscriptionFactorCountProperty.value=0});const row=[];for(let i=0;i<8;i++){await t.step(5);row.push((await t.read())['Số mRNA'])}
    t.ok(none===0&&Math.max(...row)>0,`chưa có yếu tố phiên mã: ${none} mRNA; có 5 yếu tố, số mRNA mỗi 5 s: ${row}`)
    await t.screen(2);const level=async k=>{await t.run((m,s,k)=>{m.proteinDegradationRateProperty.value=m.proteinDegradationRateProperty.initialValue*k},k);await t.step(60,1/30);return (await t.read())['Mức protein trung bình']};const a=await level(1),b=await level(3);t.ok(a>10&&b<.7*a,`mức protein trung bình ${a}; phân hủy nhanh gấp 3 thì còn ${b}`)
  },
  'membrane-transport':async t=>{
    const count=k=>t.run((m,s,k)=>[m.outsideSoluteCountProperties[k].value,m.insideSoluteCountProperties[k].value],k)
    await t.run(m=>m.addSolutes('oxygen','outside',60));const a=await count('oxygen');await t.step(40,1/30);const b=await count('oxygen');t.ok(a[1]===0&&b[1]>10&&b[0]+b[1]===60,`O₂ tự khuếch tán, ngoài:trong từ ${a.join(':')} tới ${b.join(':')}`)
    await t.screen(1);await t.run(m=>m.addSolutes('sodiumIon','outside',60));await t.step(20,1/30);const c=await count('sodiumIon');await t.run(m=>{for(const s of m.membraneSlots)s.transportProteinType='sodiumIonLeakageChannel'});await t.step(60,1/30);const d=await count('sodiumIon');t.ok(c[1]===0&&d[1]>5&&d[0]+d[1]===60,`Na⁺ không có kênh ${c.join(':')}, có kênh ${d.join(':')}`)
  },
  neuron:async t=>{
    const r=await t.run((m,s)=>{const n=m.model;s.activeProperty.value=true;n.startRecording?.();for(let i=0;i<30;i++)s.stepSimulation(1/60);const rest=n.getMembranePotential()*1000;n.initiateStimulusPulse();let top=-1e9,when=0;for(let i=0;i<700;i++){s.stepSimulation(1/60);const v=n.getMembranePotential()*1000;if(v>top){top=v;when=n.getTime()}}const after=n.getMembranePotential()*1000,end=n.getTime()
      m.playingProperty.value=false;let back=-1e9,at=0,steps=0;while(n.getTime()>when*.5&&steps++<4000){m.stepClockBackWhilePaused();const v=n.getMembranePotential()*1000;if(v>back){back=v;at=n.getTime()}}s.activeProperty.value=false;return {rest,top,when:when*1000,after,end:end*1000,back,at:at*1000}})
    t.ok(Math.abs(r.rest+65)<3&&r.top>20&&r.top<60&&Math.abs(r.after+65)<8,`nghỉ ${r.rest.toFixed(0)} mV, đỉnh ${r.top.toFixed(0)} mV lúc ${r.when.toFixed(2)} ms, về lại ${r.after.toFixed(0)} mV`);t.ok(Math.abs(r.back-r.top)<2&&Math.abs(r.at-r.when)<.2,`tua lại gặp đỉnh ${r.back.toFixed(0)} mV lúc ${r.at.toFixed(2)} ms`)
  },
  'greenhouse-effect':async t=>{
    await t.screen(2);const layers=async n=>{await t.run((m,s,n)=>{m.numberOfActiveAtmosphereLayersProperty.value=n;m.sunEnergySource.isShiningProperty.value=true},n);for(let i=0;i<7;i++){await t.step(100/15,1/15);await t.wait(30)}return t.read()}
    const a=await layers(0),b=await layers(1),bare=await t.run(m=>{const g=m.groundLayer,I=m.sunEnergySource.getOutputEnergyRate();return [g.albedoProperty.value,I]})
    const T0=((1-bare[0])*bare[1]/5.670374e-8)**.25-273.15,T1=(T0+273.15)*2**.25-273.15;t.ok(Math.abs(a['Nhiệt độ mặt đất']-T0)<1.5&&Math.abs(b['Nhiệt độ mặt đất']-T1)<2.5,`không có lớp khí ${a['Nhiệt độ mặt đất']} °C (công thức ${T0.toFixed(1)}), một lớp hấp thụ hết ${b['Nhiệt độ mặt đất']} °C (công thức ${T1.toFixed(1)})`)
    // In pieces: without a rest between them the drawing piles up until the page gives out
    await t.screen(0);const year=async rx=>{await t.run((m,s,rx)=>{m.concentrationControlModeProperty.value=pick(m.concentrationControlModeProperty,/date/i);m.dateProperty.value=pick(m.dateProperty,new RegExp(rx));m.sunEnergySource.isShiningProperty.value=true},rx);for(let i=0;i<5;i++){await t.step(100/15,1/15);await t.wait(60)}return (await t.read())['Nhiệt độ mặt đất']};const ice=await year('ICE'),now=await year('2020');t.ok(now>ice+2&&now>10&&now<20,`khí quyển kỷ băng hà ${ice} °C, năm 2020 ${now} °C`)
  },
  'gravity-force-lab':async t=>{
    const go=r=>t.run((m,s,r)=>{m.object1.positionProperty.value=-r/2;m.object2.positionProperty.value=r/2;return m.forceProperty.value},r);const a=await go(4),b=await go(8),r=await t.read();t.ok(t.near(b,a/4,.001)&&t.near(a,6.6743e-11*r['m₁']*r['m₂']/16,.001),`${r['m₁']} kg và ${r['m₂']} kg: cách 4 m ${a.toExponential(3)} N, cách 8 m ${b.toExponential(3)} N, đúng một phần tư`)
  },
  'gravity-force-lab-basics':async t=>{
    const go=r=>t.run((m,s,r)=>{m.object1.positionProperty.value=-r/2;m.object2.positionProperty.value=r/2;s.activeProperty.value=true;s.stepSimulation(1/60);s.activeProperty.value=false
      const arrows=[],walk=n=>{if(n.arrowNode?.arrow)arrows.push(n.arrowNode.arrow.tipX-n.arrowNode.arrow.tailX);for(const c of n.children||[])walk(c)};walk(s.selectedScreenProperty.value.view);return {F:m.forceProperty.value,arrows}},r)
    const a=await go(8000),b=await go(4000);t.ok(t.near(b.F,4*a.F,.001),`cách 8 km ${a.F.toFixed(2)} N, cách 4 km ${b.F.toFixed(2)} N`);const v=b.arrows.filter(x=>Math.abs(x)>1);t.ok(v.length===2&&t.near(v[0],-v[1],.001)&&Math.abs(v[0])>Math.abs(a.arrows[0]||0),`hai mũi tên bằng nhau, ngược chiều: ${v.map(x=>x.toFixed(0))}`)
  },
  'keplers-laws':async t=>{
    // The planet starts at its farthest point; one quarter of the period there and one round the nearest point
    const r=await t.run((m,s)=>{const e=m.engine,sun=m.bodies[0],p=m.bodies[1],T=e.periodProperty.value,out=[];const pos=()=>p.positionProperty.value.minus(sun.positionProperty.value);const sweep=n=>{let A=0,L=0,q=pos();for(let i=0;i<n;i++){m.stepOnce(1/600);const w=pos();A+=Math.abs(q.x*w.y-q.y*w.x)/2;L+=q.distance(w);q=w}return {A,L}}
      const n=300,first=sweep(n),r1=pos().magnitude;let k=0;while(k++<40000){const d=pos().magnitude;m.stepOnce(1/600);if(d<e.semiMajorAxisProperty.value*(1-e.eccentricityProperty.value)*1.02)break}const second=sweep(n);return {first,second,r1,a:e.semiMajorAxisProperty.value,T,b:e.semiMinorAxisProperty.value}})
    t.ok(t.near(r.first.A,r.second.A,.01)&&r.second.L>1.2*r.first.L,`cùng thời gian: xa Mặt Trời đi ${r.first.L.toFixed(3)} AU quét ${r.first.A.toFixed(4)} AU², gần Mặt Trời đi ${r.second.L.toFixed(3)} AU quét ${r.second.A.toFixed(4)} AU²`);t.ok(t.near(r.T**2,r.a**3,.01),`T² = ${(r.T**2).toFixed(3)}, a³ = ${(r.a**3).toFixed(3)}`)
  },
  'my-solar-system':async t=>{
    const turn=()=>t.run((m,s)=>{const [a,b]=m.bodies,d=()=>b.positionProperty.value.minus(a.positionProperty.value),r0=d(),v=b.velocityProperty.value.minus(a.velocityProperty.value).magnitude/29.7847,mu=(a.massProperty.value+b.massProperty.value)/200,A=1/(2/r0.magnitude-v*v/mu),want=A>0?A**1.5/Math.sqrt(mu):Infinity;m.isPlayingProperty.value=true;let last=0,sum=0,far=0,prev=d();const t0=m.timeProperty.value;for(let i=0;i<60000;i++){m.step(1/60);const q=d();sum+=Math.atan2(prev.x*q.y-prev.y*q.x,prev.x*q.x+prev.y*q.y);prev=q;far=Math.max(far,q.magnitude);if(Math.abs(sum)>=6.28319)break}m.isPlayingProperty.value=false;return {want,took:(m.timeProperty.value-t0)*(m.modelToViewTime??1),far}})
    const a=await turn();await t.run(m=>m.restart());const v0=await t.run(m=>{const b=m.bodies[1],v=b.velocityProperty.value;b.velocityProperty.value=v.timesScalar(1.1);return v.y});const b=await turn();t.ok(b.far>1.1*a.far&&t.near(b.took/a.took,b.want/a.want,.02),`quay một vòng: ${a.took.toFixed(2)}; vận tốc gấp 1,1: ${b.took.toFixed(2)}, xa nhất ${a.far.toFixed(2)} → ${b.far.toFixed(2)} AU, tỉ số chu kỳ đúng Kepler ${(b.want/a.want).toFixed(3)}`)
    await t.reset();const v1=await t.run(m=>[m.bodies[1].velocityProperty.value.y,m.timeProperty.value]);t.ok(v1[0]===v0&&v1[1]===0,`đặt lại: vận tốc về ${v1[0].toFixed(1)} km/s`)
  }
}
