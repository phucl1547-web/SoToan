// Plan: the energy levels together with the light given off
module.exports={
  models(spec,t,kit,at){
    const a=at(1,{E:1.9,beam:2,life2:8});a.run(3);t.ok('a photon that fits is taken in',a.m.atoms[0][2]===1||a.m.made[1]>0);const b=at(1,{E:2.2,beam:4});b.run(20);t.ok('one that does not fit goes by',b.m.atoms[0][2]===0&&b.m.made[0]===0)
    const c=at(1,{beam:0,life2:1.5});let s=0;for(let i=0;i<4000;i++){c.m.put(c.m.atoms[0],1,c.v);s+=c.m.atoms[0][3]}t.near('mean life in level 2',s/4000,1.5,.05)
    const l=at(0,{levels:3,pump:3,life2:6,back:85});let more=0;for(let i=0;i<40;i++){l.run(1);if(l.m.up(1)>l.m.up(0))more++}t.ok('three levels: more atoms above than below at times',more>3,more);t.ok('light leaves through the right mirror',l.m.out>40,l.m.out);const d=at(0,{levels:3,pump:3,life2:6,mirror:false});d.run(40);t.ok('without mirrors no beam',d.m.out===0);t.ok('mirrors make far more light asked for, for each one given off by itself',l.m.made[1]/l.m.made[0]>1.8*d.m.made[1]/d.m.made[0],[l.m.made,d.m.made].join(' | '));const e=at(0,{levels:3,pump:0});e.run(5);t.ok('without the lamp no light',e.m.ph.length===0)
    let hi=0;const f=at(0,{levels:2,pump:4,life2:4,mirror:false});f.run(10);for(let i=0;i<30;i++){f.run(1);hi+=f.m.up(1)}t.ok('two levels: on average no more than half above',hi/30<=26,hi/30)
  },
  looks:[{screen:0,inputs:{'v.pump':3,'v.life2':6},run:7},{screen:1,inputs:{'v.levels':3,'v.pump':1},run:2.4}]
}
