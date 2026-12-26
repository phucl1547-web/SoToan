// Plan: the forces on one axis and the graphs of position, velocity and acceleration
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{push:800});a.run(1.5);const acc=(800-.3*100*9.8)/100;t.near('a = (F − μmg)/m',a.read()['Gia tốc'],acc);t.near('v = at',a.m.u,acc*1.5,.003);t.near('x = x₀ + at²/2',a.m.s+5,acc*1.5**2/2,.003)
    const l=a.m.log.at(-1);t.near('the graph of v ends at v',l[13],a.m.u);t.near('the graph of x ends at x',l[12],a.m.s);t.near('the slope of x is v',(l[12]-a.m.log.at(-3)[12])/(l[0]-a.m.log.at(-3)[0]),a.m.log.at(-2)[13],.02);t.near('the slope of v is a',(l[13]-a.m.log.at(-3)[13])/(l[0]-a.m.log.at(-3)[0]),acc,.01)
    const b=at(0,{push:480});b.run(2);t.near('480 N does not beat friction at rest (490 N)',b.m.s,-5,0,1e-9);t.near('friction equals the push',b.read()['Lực ma sát'],-480);const c=at(0,{push:500});c.run(.5);t.ok('500 N does',c.m.u>0)
    const d=at(0,{push:300,g:0,walls:false});d.run(10);t.near('no weight, no friction, no walls: x = at²/2',d.m.s+5,3*100/2,.001)
  },
  looks:[{screen:0,inputs:{'v.push':700},run:2.2},{screen:0,inputs:{'v.push':600,'v.walls':false,'v.gf':false,'v.mu':.1,'v.mus':.1},run:2.5}]
}
