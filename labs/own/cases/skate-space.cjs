module.exports={models(spec,t,kit,at){
 const a=at(0),E=a.m.energy(a.v)[3];a.run(15)
 t.near('Cơ năng trên đường cong',a.m.energy(a.v)[3],E,1e-6)
 const b=at(0,{g:0,start:1,speed:2,x:8}),y=b.m.y;b.run(1)
 t.near('Bay thẳng',b.m.x,10,1e-10);t.near('Độ cao',b.m.y,y,1e-10)
 b.q.keys(b.m,b.v,'ArrowUp',true);b.run(.5);b.q.keys(b.m,b.v,'ArrowUp',false)
 t.near('Xung lượng',b.m.w,240*.5/60,1e-9)
 for(const e of [.3,.7,1]){
   const c=at(0,{start:1,left:0,right:0,mid:0,h:5,e})
   c.run(Math.sqrt(10/9.81)*(1+e))
   t.near('Độ cao sau va chạm',c.m.y,5*e*e,0,.00002)
   t.near('Cơ năng và nhiệt',c.m.energy(c.v)[3],60*9.81*5,1e-8)
 }
 const d=at(0,{mu:.1});d.run(2)
 t.ok('Sinh nhiệt',d.m.heat>0)
 t.near('Bảo toàn khi có ma sát',d.m.energy(d.v)[3],E,.001)
},looks:[{screen:0,run:2},{screen:0,inputs:{'v.start':1,'v.e':.8,'v.left':0,'v.right':0},run:1.4}]}
