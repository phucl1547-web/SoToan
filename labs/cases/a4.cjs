// The cases of group A4: waves, light and what we perceive
module.exports={
  'wave-on-a-string':async t=>{
    // One pulse, watched at the middle: the first swing is the pulse itself, the next one its echo
    const go=end=>t.run((m,s,end)=>{m.resetProperty;m.waveModeProperty.value=pick(m.waveModeProperty,/pulse/i);m.stringEndTypeProperty.value=pick(m.stringEndTypeProperty,end==='fixed'?/fixed/i:/loose/i);m.dampingProperty.value=0;m.tensionProperty.value=m.tensionProperty.range?.max??m.tensionProperty.value;m.manualRestart?.();m.isPlayingProperty.value=true;s.activeProperty.value=true;m.pulsePendingProperty.value=true;const y=[];for(let i=0;i<900;i++){s.stepSimulation(1/60);y.push(m.yNow[30])}s.activeProperty.value=false
      const top=Math.max(...y.map(Math.abs)),swings=[];let on=null;for(const v of y){if(Math.abs(v)>.5*top){if(!on)swings.push(on={v:0});if(Math.abs(v)>Math.abs(on.v))on.v=v}else if(Math.abs(v)<.2*top)on=null}return swings.slice(0,2).map(x=>x.v/top)},end)
    const a=await go('fixed'),b=await go('loose');t.ok(a[0]*a[1]<0&&b[0]*b[1]>0,`đầu cố định: xung ${a.map(v=>v>0?'lên':'xuống').join(' rồi ')}; đầu tự do: ${b.map(v=>v>0?'lên':'xuống').join(' rồi ')}`)
  },
  'waves-intro':async t=>{
    // The distance between neighbouring crests, read off the water itself
    const go=f=>t.run((m,s,f)=>{const w=m.waterScene;w.desiredFrequencyProperty.value=f==='low'?w.desiredFrequencyProperty.range.min*1.6:w.desiredFrequencyProperty.range.max;w.button1PressedProperty.value=true;m.isRunningProperty.value=true;s.activeProperty.value=true;for(let i=0;i<900;i++)s.stepSimulation(1/60);const L=w.lattice,j=Math.round(L.height/2),y=[];for(let i=45;i<L.width-L.dampX-2;i++)y.push(L.getCurrentValue(i,j));s.activeProperty.value=false;const c=[];for(let i=1;i<y.length-1;i++)if(y[i]>y[i-1]&&y[i]>=y[i+1]&&y[i]>0)c.push(i);const cell=w.waveAreaWidth/(L.width-2*L.dampX);return {f:w.frequencyProperty.value,gap:c.length>1?(c.at(-1)-c[0])/(c.length-1)*cell:null,v:w.waveSpeed}},f)
    const a=await go('low'),b=await go('high');t.ok(b.f>a.f&&b.gap<a.gap&&t.near(a.gap,a.v/a.f,.12)&&t.near(b.gap,b.v/b.f,.12),`${a.f.toFixed(2)} Hz: hai đỉnh cách ${a.gap?.toFixed(1)} cm; ${b.f.toFixed(2)} Hz: ${b.gap?.toFixed(1)} cm (v/f là ${(a.v/a.f).toFixed(1)} và ${(b.v/b.f).toFixed(1)})`)
  },
  'wave-interference':async t=>{
    await t.screen(1);const go=k=>t.run((m,s,k)=>{const w=m.waterScene;w.desiredFrequencyProperty.value=w.desiredFrequencyProperty.range.max;w.desiredSourceSeparationProperty.value=w.desiredSourceSeparationProperty.range.min+(w.desiredSourceSeparationProperty.range.max-w.desiredSourceSeparationProperty.range.min)*k;w.button1PressedProperty.value=w.button2PressedProperty.value=true;m.isRunningProperty.value=true;s.activeProperty.value=true;for(let i=0;i<900;i++)s.stepSimulation(1/60);const L=w.lattice,i0=110,mid=Math.round(L.height/2),top=new Array(L.height).fill(0);for(let n=0;n<240;n++){s.stepSimulation(1/60);for(let j=L.dampY;j<L.height-L.dampY;j++)top[j]=Math.max(top[j],Math.abs(L.getCurrentValue(i0,j)))}s.activeProperty.value=false;const c=top[mid];let min=null;for(let j=mid+3;j<L.height-L.dampY-3;j++)if(top[j]<.5*c&&[1,2,3].every(k=>top[j]<=top[j-k]&&top[j]<=top[j+k])){min={off:(j-mid)*w.waveAreaWidth/(L.width-2*L.dampX),r:top[j]/c};break}return {d:w.sourceSeparationProperty.value,min}},k)
    const a=await go(.4),b=await go(1);t.ok(a.min&&b.min&&a.min.r<.5&&b.min.r<.5&&b.min.off<a.min.off,`hai nguồn cách ${a.d.toFixed(1)} cm: giữa là cực đại, cực tiểu đầu cách trục ${a.min?.off.toFixed(1)} cm; cách ${b.d.toFixed(1)} cm thì ${b.min?.off.toFixed(1)} cm`)
  },
  'fourier-making-waves':async t=>{
    const go=(a,b)=>t.run((m,s,[a,b])=>{m.waveformProperty.value=pick(m.waveformProperty,/custom/i)||m.waveformProperty.value;m.fourierSeries.harmonics.forEach((h,i)=>{h.amplitudeProperty.value=[a,b][i]||0});return Math.max(...m.sumChart.sumDataSetProperty.value.map(p=>p.y))},[a,b]);const a=await go(1,0),b=await go(1,.5);t.ok(t.near(a,1,.01)&&t.near(b,1.299,.01),`chỉ họa âm 1: đỉnh tổng ${a.toFixed(2)}; thêm họa âm 2 biên độ 0,5: ${b.toFixed(2)} (tính tay 1,30)`)
  },
  'bending-light':async t=>{
    await t.run(m=>{m.laser.onProperty.value=true});await t.step(.3);const r=await t.run(m=>{const r=Object.fromEntries([...m.rays].map(x=>[x.rayType,x.getAngle()])),n=[m.indexOfRefractionOfTopMediumProperty.value,m.indexOfRefractionOfBottomMediumProperty.value],off=a=>Math.abs(Math.abs(a)-Math.PI/2)*57.29578;return {i:off(r.incident),t:off(r.transmitted),r:off(r.reflected),n}});t.ok(r.i>5&&r.t<r.i&&t.near(r.n[0]*Math.sin(r.i/57.29578),r.n[1]*Math.sin(r.t/57.29578),.005)&&t.near(r.i,r.r,.005),`góc tới ${r.i.toFixed(1)}°, khúc xạ ${r.t.toFixed(1)}°, phản xạ ${r.r.toFixed(1)}°, đúng n₁·sin i = n₂·sin r`)
  },
  'geometric-optics-basics':async t=>{
    const go=k=>t.run((m,s,k)=>{const f=m.optic.focalLengthProperty.value,o=m.scenes[0].arrowObject1,p=o.positionProperty;p.value=at(p.value,m.optic.positionProperty.value.x-k*f,p.value.y);const i=m.scenes[0].arrowImage1;return {f,x:i.positionProperty.value.x-m.optic.positionProperty.value.x,k:i.magnificationProperty.value}},k);const a=await go(2),b=await go(.5);t.ok(a.x>0&&t.near(a.x,2*a.f,.01)&&t.near(a.k,-1,.01)&&b.x<0&&t.near(b.k,2,.01),`vật ở 2f: ảnh thật ngược chiều, bằng vật; vật ở f/2: ảnh ảo cùng chiều, lớn gấp ${b.k.toFixed(1)}`)
  },
  'geometric-optics':async t=>{
    const go=(R,d)=>t.run((m,s,[R,d])=>{const o=m.optic,q=o.indirectFocalLengthModel.radiusOfCurvatureMagnitudeProperty,p=m.scenes[0].arrowObject1.positionProperty;q.value=R;o.directFocalLengthModel.focalLengthMagnitudeProperty.value=R;p.value=at(p.value,-d,p.value.y);const i=m.scenes[0].arrowImage1;return {f:m.optic.focalLengthProperty.value,di:i.positionProperty.value.x}},[R,d]);const list=[[60,200,await go(60,200)],[90,170,await go(90,170)]];t.ok(list.every(([,d,r])=>t.near(1/d+1/r.di,1/r.f,.01))&&list[0][2].f!==list[1][2].f,list.map(([,d,r])=>`f = ${r.f.toFixed(0)}: d = ${d}, d′ = ${r.di.toFixed(0)}`).join('; ')+' cm, đúng 1/d + 1/d′ = 1/f')
  },
  'color-vision':async t=>{
    await t.screen(1);const go=(r,g,b)=>t.run((m,s,v)=>{['red','green','blue'].forEach((c,i)=>{m[c+'IntensityProperty'].value=v[i]});m.playingProperty.value=true;s.activeProperty.value=true;for(let i=0;i<360;i++)s.stepSimulation(1/60);s.activeProperty.value=false;const c=m.perceivedColorProperty.value;return [c.r,c.g,c.b]},[r,g,b]);const w=await go(100,100,100),y=await go(100,100,0),c=await go(0,100,100);t.ok(w.every(v=>v>240)&&y[0]>240&&y[1]>240&&y[2]<15&&c[0]<15&&c[2]>240,`ba kênh: (${w}); tắt lam: (${y}) vàng; tắt đỏ: (${c}) xanh lơ`)
  },
  'molecules-and-light':async t=>{
    const go=nm=>t.run((m,s,nm)=>{m.reset();m.photonWavelengthProperty.value=nm;m.photonEmitterOnProperty.value=true;m.runningProperty.value=true;let shaken=false;s.activeProperty.value=true;for(let i=0;i<900;i++){s.stepSimulation(1/60);shaken||=m.targetMolecule.vibratingProperty.value}s.activeProperty.value=false;return {shaken,what:m.photonTargetProperty.value.name}},nm);const ir=await go(8.5e-7),vis=await go(5.8e-7);t.ok(ir.shaken&&!vis.shaken,`phân tử CO: tia hồng ngoại làm dao động, ánh sáng nhìn thấy đi xuyên qua`)
  },
  'blackbody-spectrum':async t=>{
    const go=T=>t.run((m,s,T)=>{m.mainBody.temperatureProperty.value=T;return m.mainBody.getPeakWavelength()},T);const a=await go(3000),b=await go(6000);t.ok(t.near(a,966,.005)&&t.near(b,483,.005),`3000 K: đỉnh phổ ${a.toFixed(0)} nm; 6000 K: ${b.toFixed(0)} nm`)
  }
}
