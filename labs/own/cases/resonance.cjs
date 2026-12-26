// Plan: sweep the frequency of the drive and see the peak of the swing
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{f:1.2,b:2,pick:3});a.run(60);const [k,m]=a.m.spec(2,a.v),w=2*Math.PI*1.2,want=.01*k/Math.hypot(k-m*w*w,2*w)*100;t.near('steady swing = Ak/√((k−mω²)² + (bω)²)',a.read()['Vật đang xem: biên độ đo được'],want,.01)
    const s=at(1,{sweep:true,b:2,pick:3});s.run(90);const d=s.m.dots,best=d.reduce((p,q)=>q[1]>p[1]?q:p,[0,0]),f0=s.read()['Vật đang xem: tần số riêng'];t.ok('the sweep went over the range',d.length>25&&!s.v.sweep,d.length);t.near('its peak lies at the own frequency',best[0],f0,.04);t.near('f₀ = √(k/m)/2π',f0,Math.sqrt(k/m)/2/Math.PI,1e-9)
    for(const [f,y] of d.filter((_,i)=>i%6===0)){const w=2*Math.PI*f;t.near(`measured at ${f} Hz`,y,k/Math.hypot(k-m*w*w,2*w),.05)}
    const q=at(0,{on:false,b:1,n:1,set:'one'});q.m.y[0]=.1;q.run(3);t.ok('left alone the swing dies away as e^(−bt/2m)',q.m.top[0]<.1*Math.exp(-.5*(3-1.4)/1.5*1)+.01&&q.m.top[0]>.02,q.m.top[0]);const c=at(0,{set:'f'});t.near('the set of equal own frequency',c.m.spec(0,c.v)[0]/c.m.spec(0,c.v)[1],c.m.spec(6,c.v)[0]/c.m.spec(6,c.v)[1],1e-9)
  },
  looks:[{screen:0,inputs:{'v.f':1.09},run:3},{screen:1,inputs:{'v.sweep':true,'v.b':3},run:4}]
}
