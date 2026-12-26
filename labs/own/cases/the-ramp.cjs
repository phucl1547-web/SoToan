// Plan: compare the graphs of work and of energy while a thing is brought up a ramp with friction
const rad=Math.PI/180
module.exports={
  models(spec,t,kit,at){
    const F=900,m=100,mu=.3,th=20*rad,g=9.8
    // From rest on the ramp: v² = 2as with a = F/m − g sinθ − μ g cosθ
    const a=at(0,{start:.5,push:F});a.run(2);const acc=F/m-g*Math.sin(th)-mu*g*Math.cos(th),s=a.m.s-.5
    t.near('distance = at²/2',s,acc*2,.002);t.near('speed² = 2as',a.m.u**2,2*acc*s,.002)
    const e=a.m.energy(a.v);t.near('work of the push = F·s',a.m.wa,F*s,1e-9);t.near('gain of height energy = mgs sinθ',e.p-m*g*.5*Math.sin(th),m*g*s*Math.sin(th),1e-9)
    t.near('heat = μmg cosθ·s',e.q,mu*m*g*Math.cos(th)*s,1e-9);t.near('work of the push = gain of all energy',a.m.wa,e.all-a.m.e0,1e-9);t.near('works together = ½mv²',a.m.wa+a.m.wg+a.m.wf,e.k,1e-9)
    // Across the foot, let go on the way, up to a stop, and into the wall: the account still balances
    const b=at(1,{push:1200});b.run(1.5);b.v.push=0;b.run(20);const f=b.m.energy(b.v);t.near('the account balances over the whole way',b.m.wa,f.all-b.m.e0,1e-9);t.near('at rest in the end',b.m.u,0,0,1e-9)
    // Rest: friction holds while tanθ < μ
    const c=at(0,{start:3,mu:.4,angle:21});c.run(3);t.near('holds at 21° with μ = 0,4',c.m.s,3,1e-9);const d=at(0,{start:3,mu:.4,angle:23});d.run(1);t.ok('slides at 23° with μ = 0,4',d.m.s<2.99,d.m.s)
    t.near('slides down as g(sinθ − μ cosθ)t²/2',3-d.m.s,9.8*(Math.sin(23*rad)-.4*Math.cos(23*rad))/2,.02)
  },
  async pages(d,t){
    await d.setup(1,{'v.push':1200,'v.start':-2},1.1);const r=Object.fromEntries((await d.ask('read')).map(x=>[x.name,x.value]))
    t.ok('the thing is on the ramp',r['Vị trí trên đường']>.5,r['Vị trí trên đường']);t.near('read: push work = all energy gained',r['Công lực đẩy'],r['Năng lượng toàn phần'],.01);t.near('read: friction work = −heat',r['Công ma sát'],-r['Nhiệt'],.01)
    // The force can be pulled out by hand and set by keys
    await d.ask('reset');const g=d.f.locator('.grip').first(),b=await g.boundingBox();await d.p.mouse.move(b.x+24,b.y+24);await d.p.mouse.down();await d.p.mouse.move(b.x+90,b.y+24,{steps:4});await d.p.mouse.up();const s=await d.ask('snapshot');t.ok('dragging sets the push',s.inputs['v.push']>100,s.inputs['v.push'])
    await d.p.keyboard.press('ArrowRight');t.near('an arrow key adds 10 N',(await d.ask('snapshot')).inputs['v.push'],s.inputs['v.push']+10,0)
  },
  looks:[{screen:0,inputs:{'v.push':1000,'v.start':-1},run:2.2},{screen:1,inputs:{'v.push':1000,'v.start':-1},run:2.6}]
}
