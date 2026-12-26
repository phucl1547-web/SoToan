// Plan: move the point about the plane; show its way, velocity and acceleration
module.exports={
  models(spec,t,kit,at){
    const f=at(0,{path:'free'}),m=f.m;const [x,y,u,w,ay]=[m.x,m.y,m.u,m.w,m.ay];f.run(1.5);t.near('x = x₀ + ut',m.x,x+u*1.5,1e-6);t.near('y = y₀ + wt + at²/2',m.y,y+w*1.5+ay*1.5*1.5/2,1e-6)
    const h=at(0,{path:'hand'});h.m.to=[-5,-3];h.run(3);t.near('the point comes to the hand',h.m.x,-5,1e-3);t.near('and rests there',Math.hypot(h.m.u,h.m.w),0,0,1e-3)
    const s=at(0,{path:'shm',pace:1});s.run(Math.PI/2);t.near('oscillation: fastest in the middle, ωA',s.read()['Tốc độ'],7,.001)
  },
  async pages(d,t){
    await d.ask('reset');const g=d.f.locator('.grip').last(),b=await g.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await d.p.mouse.move(x,y);await d.p.mouse.down();for(let i=1;i<=12;i++){await d.p.mouse.move(x-i*14,y+i*6);await d.rest(25)}const r=Object.fromEntries((await d.ask('read')).map(q=>[q.name,q.value]));await d.p.mouse.up();t.ok('dragging gives it a velocity',r['Tốc độ']>1,r['Tốc độ'])
    await d.rest(600);const s=(await d.ask('snapshot')).inputs;t.ok('and leaves a way',s['m.log.0'].length>150)
  },
  looks:[{screen:0,inputs:{'v.path':'circle'},run:3},{screen:0,inputs:{'v.path':'line','v.trail':'dots'},run:2.4}]
}
