// The cases of group A11: the nucleus, the atom and quantum physics
// The words now on the drawing, without the marks of writing direction
const words=t=>t.run((m,s)=>{const o=[],go=n=>{if(!n.visible)return;if(typeof n.string==='string')o.push(n.string.replace(/[\u202a-\u202e]/g,''));for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);return o})
// One nucleus, watched until it decays
const decay=t=>t.run((m,s)=>{const go=n=>{s.activeProperty.value=true;for(let i=0;i<n;i++)s.stepSimulation(1/30);s.activeProperty.value=false};m.clearAtomLists();m.resetTimes();m.activateAtom();const a=m.activeAtoms[0],see=()=>[m.protonCountProperty.value,m.neutronCountProperty.value],before=see();m.isPlayingProperty.value=true;let k=0;while(!a.hasDecayed&&k++<80)go(30);return {done:a.hasDecayed,before,after:see(),half:m.halfLifeProperty.value}})
module.exports={
  'build-a-nucleus':async t=>{
    const make=async(p,n)=>{await t.run((m,s,[p,n])=>m.populateAtom(p,n),[p,n]);const w=(await words(t)).find(x=>/^\D+ - \d+$/.test(x));return {w,...await t.read()}};const a=await make(6,6),b=await make(6,8)
    t.ok(a['Số khối A']===12&&b['Số khối A']===14&&a['Số proton Z']===6&&b['Số proton Z']===6&&/ - 12$/.test(a.w)&&/ - 14$/.test(b.w)&&a['Độ bền']==='bền'&&b['Độ bền']==='không bền',`6 proton, 6 neutron: ${a.w}, ${a['Độ bền']}; thêm 2 neutron: ${b.w}, ${b['Độ bền']}, vẫn Z = ${b['Số proton Z']}`)
  },
  'alpha-decay':async t=>{
    const r=await decay(t),A=v=>v[0]+v[1],rd=await t.read();t.ok(r.done&&r.before.join()==='84,127'&&A(r.before)-A(r.after)===4&&r.before[0]-r.after[0]===2&&t.near(r.half,.516)&&rd['Số proton']===82,`poloni A = ${A(r.before)}, Z = ${r.before[0]} thành chì A = ${A(r.after)}, Z = ${r.after[0]}: số khối giảm 4, điện tích giảm 2`)
  },
  'beta-decay':async t=>{
    // Many nuclei first: a quarter of a minute covers far more than one half-life on the long time scale
    await t.screen(1);const many=kind=>t.run((m,s,kind)=>{m.selectedIsotopeProperty.value=kind;m.atomsToAddProperty.value=20;m.activateMultipleAtoms();m.isPlayingProperty.value=true;s.activeProperty.value=true;let k=0;while(m.decayedCountProperty.value<20&&k++<900)s.stepSimulation(1/30);s.activeProperty.value=false;const of=c=>[c.protonCount,c.protonCount+c.neutronCount];return {gone:m.activeAtoms.filter(a=>a.hasDecayed).length,all:m.activeAtoms.length,pairs:m.activeAtoms.filter(a=>a.hasDecayed).map(a=>[...of(a.atomConfigBeforeDecay),...of(a.atomConfigAfterDecay)])}},kind)
    const h=await many('hydrogen-3'),r=await t.read(),c=await many('carbon-14'),kept=x=>x.gone>0&&x.pairs.every(([z,a,y,b])=>a===b&&y===z+1);t.ok(kept(h)&&kept(c)&&h.pairs[0][0]===1&&c.pairs[0][1]===14&&r['Hạt nhân đã phân rã']===h.gone&&t.near(r['Chu kì bán rã'],12.3,.01),`${h.gone}/${h.all} hạt nhân triti phân rã, Z ${h.pairs[0][0]} → ${h.pairs[0][2]}, A vẫn ${h.pairs[0][3]}; ${c.gone}/${c.all} hạt nhân carbon-14, Z ${c.pairs[0][0]} → ${c.pairs[0][2]}, A vẫn ${c.pairs[0][3]}`)
    // On the scale the pupil sees, half are left after one half-life, and the graph stands in the middle of the screen
    await t.screen(2);for(const [kind,years] of [['hydrogen-3',12.3],['carbon-14',5700]]){
      const g=await t.run((m,s,kind)=>{m.selectedIsotopeProperty.value=kind;m.atomsToAddProperty.value=1000;m.activateMultipleAtoms();m.isPlayingProperty.value=true;s.activeProperty.value=true;const h=m.halfLifeProperty.value;let k=0;while(m.timeProperty.value<h&&k++<900)s.stepSimulation(1/60);s.activeProperty.value=false
        const v=s.selectedScreenProperty.value.view,b=v.decayRateGraphPanel.checkboxes.globalBounds,w=v.globalBounds;return {left:m.undecayedCountProperty.value,h,years:m.halfLifeYearsProperty.value,x:b.minX}},kind)
      t.ok(Math.abs(g.left-500)<65&&g.h<3&&t.near(g.years,years,.01)&&g.x>0,`${kind}: sau một chu kì bán rã (${g.years.toFixed(1)} năm) còn ${g.left}/1000, đồ thị nằm trong màn hình`)
    }
    // The screen with one nucleus has to live through the decay as well
    await t.screen(0);const one=await t.run((m,s)=>{m.clearAtomLists();m.resetTimes();m.activateAtom();const a=m.activeAtoms[0];m.isPlayingProperty.value=true;s.activeProperty.value=true;let bad='';try{for(let i=0;i<900&&!a.hasDecayed;i++)s.stepSimulation(1/30);s.stepSimulation(1/30)}catch(e){bad=e.message}s.activeProperty.value=false;const Z=a.atomConfigAfterDecay.protonCount,done=a.hasDecayed;m.clearAtomLists();m.updateAtoms();return {bad,done,Z}})
    t.ok(one.done&&!one.bad,one.bad?`màn một hạt nhân dừng lại đúng lúc phân rã: ${one.bad}`:`màn một hạt nhân: phân rã rồi vẫn chạy tiếp, Z = ${one.Z}`)
  },
  'rutherford-scattering':async t=>{
    // The same beam on both atoms; the angle is how far a particle has turned from its first direction
    const fire=()=>t.run((m,s)=>{m.gun.onProperty.value=true;const seen=new Map();s.activeProperty.value=true;for(let i=0;i<1500;i++){s.stepSimulation(1/30);for(const p of m.particles)seen.set(p,p.orientationProperty.value)}s.activeProperty.value=false;m.gun.onProperty.value=false;const v=[...seen.values()].map(x=>Math.abs(x-Math.PI/2)*180/Math.PI);return {n:v.length,still:v.filter(x=>x<1).length,bent:v.filter(x=>x>10).length,max:Math.max(...v)}})
    const atom=await fire();await t.screen(1);const plum=await fire();t.ok(atom.n>200&&plum.n>200&&atom.still>atom.n*.2&&atom.bent>atom.n*.2&&atom.max>45&&plum.max<1,`nguyên tử có hạt nhân: ${atom.n} hạt α, ${atom.still} hạt đi gần như thẳng, ${atom.bent} hạt lệch quá 10°, lệch nhiều nhất ${atom.max.toFixed(0)}°; mô hình bánh pudding: ${plum.n} hạt, lệch nhiều nhất ${plum.max.toFixed(1)}°`)
  },
  'models-of-the-hydrogen-atom':async t=>{
    const lines=async i=>{await t.run((m,s,i)=>{m.modelOrExperimentProperty.value='model';m.lightSource.lightModeProperty.value='white';m.lightSource.isOnProperty.value=true;m.spectrometer.enabledProperty.value=true;m.atomicModelProperty.value=m.atomicModels[i];m.spectrometer.clear()},i);for(let k=0;k<4;k++)await t.step(30,1/30);return t.run(m=>m.spectrometer.dataPointsProperty.value.map(d=>d.wavelength))}
    const ball=await lines(0),bohr=await lines(3),R=1.0973731568e7,own=[];for(let a=1;a<6;a++)for(let b=a+1;b<=6;b++)own.push(1e9/R/(1/a**2-1/b**2))
    t.ok(ball.length===0&&bohr.length>=5&&bohr.every(x=>own.some(y=>Math.abs(x-y)<Math.max(1,y*.002))),`cùng đèn trắng: mô hình bi-a không phát vạch nào; mô hình Bohr phát ${bohr.length} vạch ${bohr.slice(0,8).join(', ')} nm, vạch nào cũng đúng công thức Rydberg`)
  },
  'photoelectric-effect':async t=>{
    // Above the threshold the greatest kinetic energy is hc/λ − A, whatever the brightness
    const go=(w,x)=>t.run((m,s,[w,x])=>{m.voltageProperty.value=0;m.wavelengthProperty.value=w;m.photonSource.normalizedIntensityProperty.value=x;m.isPlayingProperty.value=true;m.photons.length=0;m.electrons.length=0;const seen=new Set();s.activeProperty.value=true;for(let i=0;i<1200;i++){s.stepSimulation(1/60);for(const e of m.electrons)seen.add(e.energy===undefined?0:e)}s.activeProperty.value=false;return {n:seen.size,top:Math.max(0,...[...seen].map(e=>e.energy)),A:m.target.workFunctionProperty.value}},[w,x])
    const a=await go(250,.25),b=await go(250,.75),r=await t.read(),c=await go(600,.75),want=1239.842/250-a.A;t.ok(b.n>2.4*a.n&&b.n<3.6*a.n&&Math.abs(a.top-want)<.03&&Math.abs(b.top-want)<.03&&c.n===0&&r['Dòng quang điện']>0,`250 nm, cường độ 25% rồi 75%: ${a.n} rồi ${b.n} electron, động năng lớn nhất vẫn ${a.top.toFixed(2)} và ${b.top.toFixed(2)} eV (hc/λ − A = ${want.toFixed(2)}); 600 nm dưới ngưỡng: ${c.n} electron`)
  },
  'quantum-wave-interference':async t=>{
    const r=await t.run(m=>{const S=m.sceneProperty.value,gap=S.wavelengthProperty.value*1e-9*S.screenDistanceProperty.value/(S.slitSeparationProperty.value*1e-3),at=c=>{S.slitConfigurationProperty.value=pick(S.slitConfigurationProperty,c);return [0,.5,1,1.5,2].map(k=>S.getIntensityAtPosition(k*gap))};return {gap:gap*1000,two:at(/^bothOpen$/),one:at(/^leftCovered$/)}})
    t.ok(t.near(r.gap,1.56)&&r.two[0]>.95&&r.two[2]>.7&&r.two[4]>.5&&r.two[1]<.02&&r.two[3]<.02&&r.one.every(x=>x>.3&&x<.51),`hai khe, khoảng vân λL/d = ${r.gap.toFixed(2)} mm: cường độ tại 0; ½; 1; 1½; 2 vân là ${r.two.map(x=>x.toFixed(2)).join('; ')}; che một khe: ${r.one.map(x=>x.toFixed(2)).join('; ')}, hết vân`)
  },
  'quantum-coin-toss':async t=>{
    const go=(up,n,times)=>t.run((m,s,[up,n,times])=>{m.experimentModeProperty.value=pick(m.experimentModeProperty,/quantum/i);const S=m.quantumCoinExperimentSceneModel,K=S.coinSet;S.initialCoinStateProperty.value='superposition';S.upProbabilityProperty.value=up;K.numberOfCoinsProperty.value=n;let u=0,all=0;for(let i=0;i<times;i++){K.prepareNow();const r=K.measure(),v=[...r.measuredValues].slice(0,r.length);u+=v.filter(x=>x==='up').length;all+=v.length}return [u,all]},[up,n,times])
    const few=await go(.5,10,1),a=await go(.5,10000,1),b=await go(.8,10000,1),r=await t.read(),sure=await go(1,100,1),f=([u,n])=>u/n
    // Five times the spread of ten thousand tosses
    t.ok(few[1]===10&&a[1]===10000&&Math.abs(f(a)-.5)<.025&&Math.abs(f(b)-.8)<.02&&f(sure)===1&&r['Đồng xu lượng tử: xác suất lên']===.8,`xác suất 0,5: 10 đồng được ${few[0]} lên, 10 000 đồng được ${(f(a)*100).toFixed(1)}%; xác suất 0,8: ${(f(b)*100).toFixed(1)}%; trạng thái đầu là "lên": 100%`)
  },
  'quantum-measurement':async t=>{
    // Atoms with spin along +x, split along z, the lower beam measured again along z or along x
    await t.screen(2);const go=n=>t.run((m,s,n)=>{const p=m.particleSourceModel;p.sourceModeProperty.value=pick(p.sourceModeProperty,/continuous/i);p.particleAmountProperty.value=1;p.spinStateProperty.value=pick(p.spinStateProperty,/x_plus/i);m.experimentProperty.value=m.experimentProperty.validValues?.[n]||m.experimentProperty.value.constructor.enumeration.values[n];s.activeProperty.value=true;for(let i=0;i<900;i++)s.stepSimulation(1/60);s.activeProperty.value=false;return m.sternGerlachs.filter(g=>g.isVisibleProperty.value).map(g=>({z:g.isZOrientedProperty.value,p:g.upProbabilityProperty.value,u:g.upCounterProperty.value,d:g.downCounterProperty.value}))},n)
    const same=await go(3),other=await go(2),part=g=>g.u/(g.u+g.d),A=same[same.length-1],B=other[other.length-1],show=g=>(100*part(g)).toFixed(0)+'%'
    t.ok(A.z&&!B.z&&Math.abs(part(same[0])-.5)<.08&&[0,1].includes(part(A))&&Math.abs(part(B)-.5)<.1,`lần đầu theo z: ${show(same[0])} lên; đo lại chùm đó theo z: ${show(A)} lên, kết quả lặp lại; đổi sang trục x: ${show(B)} lên`)
  },
  'quantum-bound-states':async t=>{
    const r=await t.run(m=>{const E=k=>{m.potentialProperty.value=k;return m.boundStateResultProperty.value.energies.slice(0,4)};const L=m.potentials,sq=L[0],out={inf:E(sq),L:sq.wellWidthProperty.value};sq.wellWidthProperty.value=2;out.wide=E(sq);sq.wellWidthProperty.value=1;const h=L.find(p=>p.angularFrequencyProperty);out.h=E(h);out.w=h.angularFrequencyProperty.value;m.potentialProperty.value=sq;return out}),v=await t.read()
    // h²/8mL² in eV for an electron and L in nm; ħ in eV·fs
    const e1=.376030,hw=.6582119569*r.w;t.ok(r.inf.every((e,i)=>t.near(e,e1*(i+1)**2,.01))&&r.wide.every((e,i)=>t.near(e,e1*(i+1)**2/4,.01))&&r.h.every((e,i)=>t.near(e,hw*(i+.5),.01))&&t.near(v['Mức năng lượng thấp nhất'],.376,.001),`giếng vuông vô hạn 1 nm: ${r.inf.map(x=>x.toFixed(2)).join('; ')} eV, tỉ lệ 1 : 4 : 9 : 16; rộng gấp đôi: ${r.wide.map(x=>x.toFixed(2)).join('; ')}; giếng parabol: ${r.h.map(x=>x.toFixed(2)).join('; ')}, cách đều`)
  }
}
