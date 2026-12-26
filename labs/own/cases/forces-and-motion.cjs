// Plan: the graph of forces against time apart from that of the motion, with friction
module.exports={
  models(spec,t,kit,at){
    const a=at(2,{push:900,mu:.2,start:-9});a.run(1);const acc=9-.2*9.8;t.near('a = F/m − μg',a.read()['Gia tốc'],acc);a.v.push=0;const u=a.m.u,x=a.m.s;a.run(.9);t.near('left alone it slows by μg',a.m.u,u-.2*9.8*.9,.002);a.run(9);t.near('and stops or meets the wall after v²/2μg',a.m.s,Math.min(9.4,x+u*u/2/.2/9.8),.005)
    const l=a.m.log;t.ok('the graph shows the push fall to 0',l.some(r=>r[8]===900)&&l.at(-1)[8]===0);t.ok('and friction against the motion',l.some(r=>r[10]<-190))
    const i=at(0,{ice:true,push:300,start:-9});i.run(2);t.near('on ice nothing holds it',i.m.u,3*2,.002)
    // The robot: enough to get going, then let it slide to rest in the house
    const g=at(3,{power:900});let n=0;while(!g.m.state&&n++<6000){const f=g.v,stop=g.m.u**2/2/(f.mu*9.8);g.m.right=g.m.s+stop<6.6;g.m.step(1/120,g.v)}t.ok('the robot can deliver the crate',g.m.state===1,g.m.why||g.m.state);t.ok('with battery left',g.m.battery>0);t.near('battery used = work',g.m.full-g.m.battery,g.m.wa,1e-6)
    const q=at(3,{power:1500});q.m.right=true;q.run(9);t.ok('full power ends in the wall or with no battery',q.m.state===2,q.m.state);t.ok('the next thing is another',g.m.next(g.v,true).level===1&&g.v.thing==='dog')
  },
  async pages(d,t){
    await d.setup(3,{});const b=d.f.getByRole('button',{name:'Đẩy sang phải →'}),x=await b.boundingBox();await d.p.mouse.move(x.x+20,x.y+20);await d.p.mouse.down();await d.rest(700);await d.p.mouse.up();const r=Object.fromEntries((await d.ask('read')).map(q=>[q.name,q.value]));t.ok('holding the button pushes',r['Vận tốc']>1,r['Vận tốc'])
  },
  looks:[{screen:0,inputs:{'v.push':600},run:1.3},{screen:1,inputs:{'v.push':600},run:1.2},{screen:2,inputs:{'v.push':700},run:2},{screen:3,run:.3,ends:true}]
}
