// Plan: place and motion of two molecules
module.exports={
  models(spec,t,kit,at){
    const {kinds:[k,y],rate,mean}=kit.walkers;t.near('kinesin at plenty of ATP: about 760 nm/s',mean(k,{atp:1000,load:0}),761.9,.001);t.near('half speed at 50 µM',rate(k,50),50,1e-9);t.near('myosin V: 36 nm steps, about 460 nm/s',mean(y,{atp:1000,load:0}),461.1,.001);t.near('at 7 pN kinesin stands still on average',mean(k,{atp:1000,load:7}),0,0,1e-9)
    const a=at(0,{slow:.2});a.run(200);t.near('the walk agrees for kinesin',a.m.x(0)/a.m.t,762,.05);t.near('and for myosin V',a.m.x(1)/a.m.t,461,.1);t.ok('one ATP for each step',Math.abs(a.m.used[0]-a.m.n[0])<=1);const b=at(0,{slow:.2,load:4});b.run(200);t.near('against 4 pN',b.m.x(0)/b.m.t,mean(k,b.v),.08);t.ok('myosin V goes backwards there',b.m.x(1)<0)
  },
  looks:[{screen:0,inputs:{},run:5},{screen:0,inputs:{'v.load':2,'v.atp':100},run:5}]
}
