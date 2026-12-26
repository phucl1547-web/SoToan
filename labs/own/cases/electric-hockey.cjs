// Plan: lay charges to lead the puck into the goal, meet an obstacle, try again
module.exports={
  models(spec,t,kit,at){
    const e=at(0,{level:0,mass:2});e.m.charges=[[1,5.5,1]];const [a]=e.m.acc(e.v);t.near('F = kQ/r²',a*2,16/1.44,1e-9);const E=()=>.5*2*(e.m.u**2+e.m.w**2)+16/Math.hypot(e.m.x-1,e.m.y-5.5),E0=E();e.run(1);t.near('energy is kept on the way',E(),E0,.002);e.run(20);t.ok('a push from behind goes straight into the goal',e.m.state===1,e.m.why)
    const b=at(0,{level:1});b.m.charges=[[1,5.5,1]];b.run(20);t.ok('on level 1 the same meets the obstacle',b.m.state===2&&/vật cản/.test(b.m.why),b.m.why);b.m.again();t.ok('trying again keeps the charges and counts',b.m.charges.length===1&&b.m.tries===1&&b.m.t===0)
    // Each level can be won: look for a set of charges
    for(const level of [1]){let won=false;for(let y=6.2;y<9&&!won;y+=.2)for(let q=1;q<9&&!won;q+=.5){const c=at(0,{level});c.m.charges=[[1,4.6+(y-6.2)*.2,1],[10,y+2,-1],[17.6,q,-1]];c.run(25);won=c.m.state===1}t.ok(`level ${level} can be won`,won)}
  },
  looks:[{screen:0,inputs:{'v.field':true,'m.charges.0':'[[1,5,1],[10,9.5,-1],[16,3,-1]]'},run:1.6}]
}
