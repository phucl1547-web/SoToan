// Plan: change the angle and compare the part of weight along the ramp
const rad=Math.PI/180
module.exports={
  models(spec,t,kit,at){
    for(const q of [10,20,30,45]){const a=at(1,{angle:q,start:3});t.near(`P∥ = mg·sin${q}°`,a.read()['Trọng lực dọc dốc'],980*Math.sin(q*rad),1e-9);t.near(`P⊥ = mg·cos${q}°`,a.read()['Trọng lực ép vào dốc'],980*Math.cos(q*rad),1e-9)}
    const a=at(1,{angle:30,mu:.2,mus:.2,start:6});a.run(1);t.near('slides down by g(sin − μcos)t²/2',6-a.m.s,9.8*(.5-.2*Math.cos(30*rad))/2,.003)
    const g=at(3,{power:1500});let n=0;while(!g.m.state&&n++<9000){const v=g.v,up=9.8*(.3*Math.cos(20*rad)+Math.sin(20*rad)),down=9.8*.3,s=g.m.s,left=s<0?Math.max(0,g.m.u**2/2-down*-s)/up:s+g.m.u**2/2/up;g.m.right=left<5.6;g.m.step(1/120,v)}t.ok('the robot can bring the crate up',g.m.state===1,g.m.why||g.m.state)
  },
  looks:[{screen:0,inputs:{'v.push':900,'v.angle':25},run:.9},{screen:1,inputs:{'v.angle':25,'v.push':700},run:.7},{screen:2,inputs:{'v.push':1000,'v.start':-2},run:2},{screen:3,run:.3,ends:true}]
}
