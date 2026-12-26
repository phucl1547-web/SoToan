// Plan: the walk and its three graphs against time
module.exports={
  models(spec,t,kit,at){
    const a=at(1,{plan:'faster'});a.run(4);t.near('x = x₀ + at²/2',a.m.x,-8+16/2,1e-6);t.near('v = at',a.m.v,4,1e-6)
    const b=at(1,{plan:'back'});b.run(5/1.4);t.near('turns round when v = 0',b.m.v,0,0,1e-2);t.near('at x₀ + v²/2a',b.m.x,-8+25/2.8,1e-3)
    const s=at(1,{plan:'swing',walls:false});s.run(Math.PI*2);t.near('swinging: back after 2π s',s.m.x,6,.03)
    const l=b.m.log,k=20;t.near('the slope of the graph of x is v',(l[k+1][1]-l[k-1][1])/(l[k+1][0]-l[k-1][0]),l[k][2],1e-3);t.near('the slope of the graph of v is a',(l[k+1][2]-l[k-1][2])/(l[k+1][0]-l[k-1][0]),l[k][3],1e-6)
    const w=at(0,{v:5});w.run(6);t.near('the wall stops the walk',w.m.x,9.7,1e-9);t.near('and the velocity is 0 there',w.m.v,0,0,1e-9)
  },
  looks:[{screen:0,inputs:{'v.v':3},run:1.5},{screen:1,inputs:{'v.plan':'back'},run:4.5}]
}
