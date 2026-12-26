module.exports={models(spec,t,kit,at){
 const a=at(0,{lambda:500,L:2,d:.5}),m=a.m
 t.near('Khoảng vân',m.period,2,1e-10)
 t.near('Vân tối',m.intensity(1),0)
 t.near('Vân sáng',m.intensity(2),2)
 a.run(300)
 const mean=m.bin.reduce((s,n,j)=>s+n*Math.cos(Math.PI*((j+.5)/20-6)),0)/m.n
 t.near('Phân bố từng hạt',mean,.5,.03)
 for(const v of [{a:false},{b:false},{same:false}]){
   const b=at(0,v);t.near('Không vân',b.m.intensity(.9),b.m.intensity(0),1e-10)
 }
 const b=at(1,{slits:false,n:1})
 for(const E of [.18,.3,.5]){
   const a=.6,V=.3,k=Math.sqrt(Math.abs(E-V)/.0380998)
   const f=E===V?a:(E<V?Math.sinh(k*a):Math.sin(k*a))/k
   t.near('Truyền qua',b.m.through(E,V,a),1/(1+V*V*f*f/(4*E*.0380998)),1e-10)
 }
 b.run(5.5)
 t.near('Bó sóng qua rào',b.m.right,b.m.through(.25,.3,.6),0,.055)
 t.near('Bảo toàn xác suất',b.m.total,1,1e-10)
 const moved=at(1,{slits:false,n:1,x0:9,a0:.4,V0:0})
 moved.run(2.6)
 t.ok('Mốc đo đi theo rào',moved.m.right>.6,moved.m.right)
 const pair=at(1,{slits:false,n:2,h0:8,h1:12,V1:.6})
 pair.run(3)
 t.near('Hai rào hữu hạn',pair.m.total,1,1e-10)
 const p=[]
 for(const watch of [false,true]){
   const s=at(1,{watch});s.run(4.75)
   t.near('Chuẩn hai khe',s.m.total,1,1e-10)
   t.ok('Ba khung đo', [0,1,2].every(i=>s.m.detector(s.v,i)>0))
   p.push(s.m.detector(s.v,1))
 }
 t.ok('Mất cực đại giữa khi đo',p[0]>1.35*p[1],p)
},async pages(d,t){
 // The waves are a picture of their own put on the drawing. Without a browser nobody notices when it stays empty
 await d.setup(1,{'m.tick.0':'170'},.4)
 const shades=await d.f.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].find(c=>c.offsetParent),b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,u=new Map;for(let i=0;i<b.length;i+=4){const k=(b[i]>>3)*1024+(b[i+1]>>3)*32+(b[i+2]>>3);u.set(k,(u.get(k)||0)+1)}return [...u.values()].filter(n=>n>60).length})
 t.ok('The waves are drawn',shades>30,shades+' shades')
 // Coloured by phase, the crests along the way are red, green and blue in turn
 await d.setup(1,{'v.hue':1,'m.tick.0':'170'},.4)
 const kinds=await d.f.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].find(c=>c.offsetParent),b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=[0,0,0];for(let i=0;i<b.length;i+=4)for(let q=0;q<3;q++)if(b[i+q]-Math.max(b[i+(q+1)%3],b[i+(q+2)%3])>30)n[q]++;return n})
 t.ok('Phase has its colours',kinds.every(n=>n>200),kinds.join(' '))
},looks:[{screen:0,run:5},{screen:1,inputs:{'m.tick.0':'280'}},{screen:1,inputs:{'v.slits':false,'v.n':1,'m.tick.0':'170'}}]}
