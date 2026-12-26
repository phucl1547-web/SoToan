// Plan: motion at the sending and the receiving antenna, and the delay
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{f:.8});a.run(2.7);t.ok('before 2,8 s the receiver is still',Math.abs(a.m.r)<1e-6,a.m.r);a.run(.7);t.ok('after it moves',Math.abs(a.m.r)>.01,a.m.r);a.run(3);const w=2*Math.PI*.8,d=2;t.near('field = −a(t − d/c)',a.m.field(d,{...a.v,fall:false}),.12*w*w*.45*Math.sin(w*(a.m.t-d/3)),0,.03)
    const b=at(0,{how:'hand'});b.m.aim=.8;b.run(2);t.near('by hand: electron follows',b.m.y,.8,.01);let when=null;const c=at(0,{how:'hand'});c.m.aim=.8;for(let i=0;i<600;i++){c.run(1/60);if(when===null&&Math.abs(c.m.r)>1e-3)when=c.m.t}t.near('a single pull arrives after 8,4/3 = 2,8 s',when,2.8,.04)
    const e=at(0,{f:.8}),near=at(0,{f:1.4});e.run(8);near.run(8);const size=q=>Math.max(...q.m.log.slice(-60).map(r=>Math.abs(r[2])));t.ok('the answer has the size of a visible motion',size(e)>.05&&size(near)>.05,[size(e),size(near)].join())
  },
  looks:[{screen:0,inputs:{},run:5.5}]
}
