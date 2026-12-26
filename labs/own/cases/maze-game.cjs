// Plan: lead it through a maze, knock against a wall, put a level back
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{level:1,drive:'v'});a.m.px=1;a.m.py=0;a.run(3);t.ok('it stops at the wall and one knock is counted',a.m.hits===1&&Math.abs(a.m.x-(6-.38))<.02,`${a.m.hits}, ${a.m.x}`)
    // The way through each level by velocity, from corner to corner
    const ways=[[[17.8,6]],[[2,2],[9.4,2],[9.4,10],[18,10],[18,2]],[[1.6,1.6],[18.4,1.6],[18.4,10.8],[4.9,10.8],[4.9,4.6],[10,4.7],[10,6]],[[1.4,10.2],[4.6,10.2],[4.6,1.6],[7.6,1.6],[7.6,10.2],[10.6,10.2],[10.6,1.6],[13.6,1.6],[13.6,10.2],[18.2,10.4]]]
    ways.forEach((w,level)=>{const q=at(0,{level,drive:'v'});for(const [x,y] of w){let n=0;while(!q.m.state&&Math.hypot(q.m.x-x,q.m.y-y)>.12&&n++<3000){const d=Math.hypot(x-q.m.x,y-q.m.y);q.m.px=(x-q.m.x)/Math.max(d,.8)*.9;q.m.py=(y-q.m.y)/Math.max(d,.8)*.9;q.m.step(1/120,q.v)}}t.ok(`level ${level} can be done without a knock`,q.m.state===1&&!q.m.hits,`${q.m.state}, ${q.m.hits} knocks at ${q.m.x.toFixed(1)}; ${q.m.y.toFixed(1)}`)})
    const c=at(0,{level:0,drive:'a'});c.m.px=1;c.run(1);t.near('by acceleration v = at',c.m.u,7,1e-6);const p=at(0,{level:0,drive:'x'});p.m.px=-.5;p.m.py=.5;p.run(3);t.near('by place it goes there',p.m.x,5,1e-3)
  },
  async pages(d,t){
    await d.setup(0,{'v.level':1});await d.f.locator('.grip').focus();for(let i=0;i<9;i++)await d.p.keyboard.press('ArrowRight');await d.press('run');await d.rest(1300);const r=Object.fromEntries((await d.ask('read')).map(q=>[q.name,q.value]));t.ok('driven by keys it meets the wall',r['Số lần chạm tường']===1,r['Số lần chạm tường'])
    await d.press('Đặt lại mức này');const s=Object.fromEntries((await d.ask('read')).map(q=>[q.name,q.value]));t.ok('putting the level back clears knocks and time',s['Số lần chạm tường']===0&&s['Thời gian']===0)
  },
  looks:[{screen:0,inputs:{'v.level':2,'m.px.0':'0','m.py.0':'-0.7'},run:1},{screen:0,inputs:{'v.level':3,'v.drive':'x'},run:.2}]
}
