// Plan: the change of the field spreading when the charge changes its motion
module.exports={
  models(spec,t,kit,at){
    const c=kit.moving.CV,a=at(0,{how:'line',beta:.8});a.run(1);const [x,y]=a.m.now(a.v);let far=0;for(let i=0;i<12;i++){const q=(i+.5)*Math.PI/6,p=a.m.line(q,a.v).slice(0,60),e=p[50],d=Math.atan2(e[1]-y,e[0]-x);for(const r of p.slice(5))far=Math.max(far,Math.abs((r[0]-x)*Math.sin(d)-(r[1]-y)*Math.cos(d)))}t.ok('steady motion: lines straight, from the place where the charge is now',far<.02,far)
    // Field between directions: tan of the line = γ·tan in the rest frame
    const q=.6,p=a.m.line(q,a.v)[40];t.near('lines crowd sideways by γ = 1/√(1−β²)',Math.tan(Math.atan2(p[1]-y,p[0]-x)),Math.tan(q)/.6,.001)
    const b=at(0,{how:'jump',beta:.5});b.run(1.6);const A=b.m.now(b.v)[0];t.ok('it has jumped and stands',A>.1&&b.m.now(b.v)[2]===0,A);const L=b.m.line(Math.PI/2,b.v);const seen=L.map(r=>[Math.hypot(r[0]-A,r[1]),r[0]]);t.near('near by: lines come from the new place',seen.find(r=>r[0]>1)[1],A,0,.01);t.near('far off: still from the old one',seen.find(r=>r[0]>(1.6-.7)*c+.15)[1],0,0,.03);t.near('the news ran at the speed of light',seen.find(r=>Math.abs(r[1]-A)>.01)[0],(1.6-1.05)*c,.05)
    const h=at(0,{how:'hand'});h.m.tx=3;h.run(3);t.near('by hand: goes where it is pulled',h.m.x,3,0,.02);t.ok('never as fast as light',h.m.past.every(r=>Math.hypot(r[2],r[3])<=.901*c))
  },
  looks:[{screen:0,inputs:{'v.how':'swing','v.beta':.6},run:2.5},{screen:0,inputs:{'v.how':'jump','v.beta':.9,'v.rings':true},run:1.7}]
}
