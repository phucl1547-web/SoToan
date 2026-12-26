// Plan: molecules in the field of the microwave, and a sign of heat
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{field:false});let s=0,n=0;for(let i=0;i<300;i++){a.run(.2);for(const q of a.m.mol){s+=q[3]**2;n++}}t.near('at rest: mean of ω² = kT/I',s/n,.35,.05);t.ok('without the wave no heating',Math.abs(a.m.T-20)<1e-9)
    const b=at(0,{});b.run(20);t.ok('water warms in the wave',b.m.T>25,b.m.T);const c=at(0,{E:4});c.run(20);t.ok('faster in a stronger one',c.m.T>b.m.T+5,[b.m.T,c.m.T].join());const d=at(0,{kind:1});d.run(20);t.ok('molecules without poles do not',Math.abs(d.m.T-20)<1e-9);const e=at(0,{E:4,speed:4});e.run(60);t.ok('and it stops at 100 °C',e.m.T<=100&&e.m.T>95,e.m.T)
    // All in line with the field when it is strong and steady
    const f=at(0,{E:4,f:.1});f.m.t=0;f.run(1);t.ok('positive ends follow the field',f.m.mol.reduce((s,q)=>s+Math.sin(q[2]),0)/40>.6)
  },
  looks:[{screen:0,inputs:{'v.E':3.5},run:5},{screen:1,inputs:{},run:2}]
}
