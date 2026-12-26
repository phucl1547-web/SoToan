// Plan: the velocity along the circle at two radii, at one angular velocity of the platform
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{w:3});a.m.r=[1.5,3];a.run(2);const r=a.read();t.near('ladybug: v = ωr',r['Bọ rùa: vận tốc dài'],4.5,1e-9);t.near('twice the radius, twice the velocity',r['Bọ xanh: vận tốc dài']/r['Bọ rùa: vận tốc dài'],2,1e-9);t.near('angle = ωt',r['Góc quay'],6*180/Math.PI,1e-6);t.near('a = ω²r',r['Bọ xanh: gia tốc'],27,1e-9)
    const b=at(1,{drive:'a',a:.5});b.m.w=1;b.run(3);t.near('ω = ω₀ + βt',b.m.w,2.5,1e-6);t.near('φ = ω₀t + βt²/2',b.m.th,3+.5*9/2,1e-6);const s=b.read();t.near('a² = (ω²r)² + (βr)²',s['Bọ rùa: gia tốc'],Math.hypot(6.25*2,.5*2),1e-6)
  },
  looks:[{screen:0,inputs:{'v.w':2.5,'v.va':true},run:1.2},{screen:1,run:3}]
}
