// Plan: move the point where the force acts; follow the torque and the angular acceleration
module.exports={
  models(spec,t,kit,at){
    const I=.5*20*4;let last=0;for(const r of [.5,1,1.5,2]){const a=at(0,{r}),q=a.read();t.near(`r = ${r}: M = rF`,q['Moment của lực'],r*20,1e-9);t.near(`r = ${r}: β = M/I`,q['Gia tốc góc'],r*20/I,1e-9);t.ok('farther out, more',q['Gia tốc góc']>last);last=q['Gia tốc góc']}
    t.near('at 30° half as much',at(0,{ang:30}).read()['Moment của lực'],15,1e-9);t.near('along the radius nothing',at(0,{ang:0}).read()['Moment của lực'],0,0,1e-9)
    const b=at(0,{r:2});b.run(3);t.near('ω = βt',b.m.w,3,1e-6);t.near('φ = βt²/2',b.m.th,4.5,1e-6);b.v.push=false;b.v.brake=10;b.run(1);t.near('the brake: ω falls by RF/I',b.m.w,3-.5,1e-6);b.run(9);t.near('and stops it',b.m.w,0,0,1e-9)
    t.near('ring: I = M(R² + r²)/2',at(1,{hole:1}).read()['Moment quán tính'],50,1e-9)
    const c=at(2,{});c.m.r=[1.8,1.8];c.run(2);c.v.push=false;c.run(.1);const L=c.m.L,w=c.m.w,i=c.m.inertia(c.v);c.m.r=[.3,.3];c.m.w=c.m.L/c.m.inertia(c.v);c.run(1);t.near('drawn in: angular momentum is kept',c.m.L,L,1e-9);t.near('ω₂ = ω₁I₁/I₂',c.m.w,w*i/c.m.inertia(c.v),1e-9)
  },
  looks:[{screen:0,inputs:{'v.ang':60,'v.r':1.2},run:2},{screen:2,run:2}]
}
