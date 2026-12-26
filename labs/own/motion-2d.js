// uses: lib-plane
// A point moved about the plane, with its way, velocity and acceleration, and graphs of both against time
;(()=>{
const {C}=kit,P=kit.plane,ball=(g,k)=>g.circle(0,0,Math.max(9,k*.45),{fill:C.blue,color:'#123c86',width:2})
own({slug:'motion-2d',version:'1.0.0',screens:[{name:'Chuyển động trong mặt phẳng',time:true,auto:true,dt:1/120,model:P.model,keep:P.keep,changed:P.changed,part:68,
  controls:[...P.controls(['hand','shm','line','circle','free'],'hand'),{k:'graphs',name:'Đồ thị tốc độ và gia tốc',at:true},P.about],
  draw(g,m,v){const h=v.graphs?Math.max(g.h*.62,g.h-190):g.h;P.field(g,m,v,[4,4,g.w-8,h-8],ball);if(v.graphs)P.speeds(g,m,[8,h,g.w-8,g.h-h-2])}}]})
})()
