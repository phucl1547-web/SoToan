// Plan: velocity and acceleration of the ladybug on two paths
module.exports={
  models(spec,t,kit,at){
    const c=at(0,{path:'circle',pace:1.5});c.run(1);const r=c.read();t.near('circle: v = ωr',r['Tốc độ'],6);t.near('circle: a = ω²r',r['Gia tốc'],9);t.near('circle: a at right angles to v',r['Góc giữa v và a'],90,1e-6);t.near('circle: a = v²/r',r['Gia tốc'],36/4)
    const l=at(0,{path:'line',pace:1});l.run(.8);const q=l.read();t.near('straight: a along v',q['Góc giữa v và a'],0,0,1e-4);t.near('straight: v = at',q['Tốc độ'],q['Gia tốc']*.8,1e-6)
    // The numbers written for each path are the slopes of the way itself
    for(const p of ['circle','oval','line','shm']){const f=kit.plane.at[p],e=1e-4;for(const s of [.3,1.1,2.6]){const a=f(s-e,.9),b=f(s,.9),d=f(s+e,.9);for(const i of [0,1]){t.near(`${p}: v is the slope of the way`,b[2+i],(d[i]-a[i])/2/e,1e-4,1e-3);t.near(`${p}: a is the slope of v`,b[4+i],(d[2+i]-a[2+i])/2/e,1e-3,1e-2)}}}
    const o=at(0,{path:'oval'});o.run(.6);t.ok('oval: a also has a part along the way',Math.abs(o.read()['Gia tốc dọc đường đi'])>.5)
  },
  looks:[{screen:0,inputs:{'v.path':'circle'},run:3},{screen:0,inputs:{'v.path':'free'},run:1}]
}
