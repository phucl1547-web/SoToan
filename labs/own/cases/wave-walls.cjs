module.exports={models(spec,t,kit,at){
 for(const angle of [-40,0,15,35]){
   const s=at(0,{angle}),q=s.m.rays[0],a=angle*Math.PI/180
   t.near('Phản xạ',s.read()['Góc phản xạ'],Math.abs(angle),1e-7)
   t.near('Vectơ phản xạ',q.rx,-Math.cos(2*a),1e-9)
   t.near('Thành phần tiếp tuyến',q.ry,-Math.sin(2*a),1e-9)
 }
 for(const kind of [0,1,2]){
   const s=at(0,{kind}),m=s.m,d=m.lambda/2,offset=kind===2?0:d/2
   for(let j=0;j<4;j++){
     const x=8-offset-j*d
     t.near('Nút sóng',Math.hypot(...m.phasor(x,3)),0)
     t.near('Bụng sóng',Math.hypot(...m.phasor(x-d/2,3)),2,1e-9)
   }
   const q=m.sample(6,2,.3),z=m.sample(6,2,.3+2*Math.PI*m.f*(m.lambda/m.c))
   t.near('Chu kì',q,z,1e-9)
   const before=m.phase
   s.run(.1)
   t.near('Tần số theo đồng hồ',m.phase-before,2*Math.PI*.1*m.f/[1,240,600][kind],1e-9)
   t.near('Tường kín',m.sample(9,3),0)
   const b=at(0,{kind,gap:2,two:true})
   t.ok('Qua khe',Math.hypot(...b.m.phasor(9,3))>.05)
 }
},async pages(d,t){
 // The waves are a picture of their own put on the drawing. Without a browser nobody notices when it stays empty
 await d.setup(0,{},.4)
 const shades=await d.f.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].find(c=>c.offsetParent),b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,u=new Map;for(let i=0;i<b.length;i+=4){const k=(b[i]>>3)*1024+(b[i+1]>>3)*32+(b[i+2]>>3);u.set(k,(u.get(k)||0)+1)}return [...u.values()].filter(n=>n>60).length})
 t.ok('The waves are drawn',shades>30,shades+' shades')
},looks:[{screen:0,run:.3},{screen:0,inputs:{'v.angle':28,'v.kind':2},run:.5},{screen:0,inputs:{'v.gap':1.5,'v.two':true},run:1}]}
