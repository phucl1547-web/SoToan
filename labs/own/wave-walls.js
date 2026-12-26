;(()=>{
const {C,num,TAU,clamp}=kit,NX=216,NY=108,{sin,cos,sqrt,abs,max}=Math
// Nguồn sóng phẳng đơn sắc. Phản xạ k′ = k − 2(k·n)n.
// Gương đổi dấu điện trường, tường cứng giữ dấu áp suất và độ cao mặt nước.
// Phía sau khe dùng tổng Huygens gần đúng. Bỏ qua nhiễu xạ về phía nguồn.
// Lưu hai thành phần vuông pha, mỗi khung chỉ cần tổ hợp tuyến tính.
const media=[['Nước',1.2,'m','Hz',1],['Âm',340,'m','Hz',1],['Ánh sáng',300,'µm','THz',-1]]
function geometry(v){
  const [,c,length,unit,sign]=media[v.kind],f=v['f'+v.kind],lambda=c/f,k=TAU/lambda
  const angle=v.angle*TAU/360,nx=Math.cos(angle),ny=Math.sin(angle)
  const rays=[0,...(v.two?[-.28]:[])].map(a=>{
    const x=Math.cos(a),y=Math.sin(a),dot=x*nx+y*ny
    return {x,y,rx:x-2*dot*nx,ry:y-2*dot*ny,dot,along:-ny*x+nx*y}
  })
  const gap=v.gap,points=gap?Math.ceil(gap/lambda*4):0
  // Các nguồn thứ cấp dùng chung khoảng cách tới từng điểm quan sát.
  const aperture=Array.from({length:points},(_,j)=>{
    const z=gap*((j+.5)/points-.5)
    const a=rays.reduce((s,q)=>s+cos(k*z*q.along),0)
    const b=rays.reduce((s,q)=>s+sin(k*z*q.along),0)
    return {z,a,b}
  })
  function phasor(x,y){
    const X=x-v.x,Y=y-v.y,d=X*nx+Y*ny,t=Y*nx-X*ny
    let re=0,im=0
    if(!v.wall||d<=0){
      for(const q of rays){
        const a=k*(X*q.x+Y*q.y)
        re+=cos(a);im+=sin(a)
        if(v.wall&&(!gap||abs(t+d*q.along/q.dot)>=gap/2)){
          const b=k*(X*q.rx+Y*q.ry)
          re+=sign*cos(b);im+=sign*sin(b)
        }
      }
    }else for(const {z,a,b} of aperture){
      const r=max(lambda/14,sqrt(d*d+(t-z)**2)),phase=k*r-TAU/8
      const amp=gap/points/sqrt(lambda*r)*(.5+.5*d/r),u=amp*cos(phase),w=amp*sin(phase)
      re+=a*u-b*w;im+=b*u+a*w
    }
    return [re/rays.length,im/rays.length]
  }
  return {lambda,f,length,unit,nx,ny,rays,phasor,c,sign}
}
function model(v){
  const geom=geometry(v),{nx,ny,phasor}=geom
  const re=new Float32Array(NX*NY),im=re.slice()
  for(let i=0;i<re.length;i++){
    const a=phasor((i%NX+.5)/18,6-(Math.floor(i/NX)+.5)/18)
    re[i]=a[0];im[i]=a[1]
  }
  const reach=Math.min(7,v.x/nx,ny>0?v.y/ny:ny<0?(6-v.y)/(-ny):Infinity)
  const section=Array.from({length:301},(_,i)=>{
    const z=reach*i/300,[a,b]=phasor(v.x-z*nx,v.y-z*ny)
    return [z,a,b,Math.hypot(a,b)]
  })
  return {phase:0,...geom,re,im,reach,section,
    step(dt,v){this.phase=(this.phase+TAU*this.f*dt/[1,240,600][v.kind])%TAU},
    sample(x,y,phase=this.phase){const [a,b]=this.phasor(x,y);return a*Math.cos(phase)+b*Math.sin(phase)},
    read(v){
      const q=this.rays[0],out=Math.acos(clamp(-q.rx*nx-q.ry*ny,-1,1))*360/TAU
      return [['Bước sóng',this.lambda,this.length],['Tốc độ truyền',this.c,v.kind===2?'µm/ps':'m/s'],['Tần số sóng tới',this.f,this.unit],
        ...(v.wall?[['Góc tới',Math.abs(v.angle),'°'],['Góc phản xạ',out,'°'],['Tần số phản xạ',this.f,this.unit]]:[]),
        ...(v.wall&&!v.gap&&!v.two?[['Khoảng nút dọc pháp tuyến',this.lambda/(2*nx),this.length]]:[])]
    }}
}
const controls=[{k:'kind',at:0,name:'Loại sóng',of:media.map((a,i)=>[i,a[0]])},
 {k:'wall',name:'Đặt tường hoặc gương',at:true},
 {k:'two',name:'Thêm nguồn xiên',at:false},
 ...media.map(([name,c,length,unit],i)=>({k:'f'+i,name:'Tần số',unit,min:[.5,140,400][i],max:[2.4,680,750][i],step:[.05,10,5][i],at:[1,340,500][i],show:v=>v.kind===i})),
 {k:'angle',name:'Góc pháp tuyến',min:-45,max:45,step:1,at:0,unit:'°',show:v=>v.wall},
 ...['gap','x','y'].map((k,i)=>({k,name:['Bề rộng khe','Tâm tường x','Tâm tường y'][i],min:[0,4,1.5][i],max:[3,10,4.5][i],step:.1,at:[0,8,3][i],show:v=>v.wall})),
 {text:(m,v)=>'Độ dài tính bằng '+m.length+'. '+(v.wall&&!v.two&&!v.gap?'Hai nút liên tiếp trên pháp tuyến cách nhau '+num(m.lambda/(2*m.nx),3)+' '+m.length+'.':'')},
 {text:'Kéo tâm để dời tường, kéo nút ngoài để xoay. Mũi tên chỉ hướng của nguồn thứ nhất khi gặp mặt phản xạ. Đường đứt là pháp tuyến.'},
 {text:(m,v)=>'Sóng phẳng điều hòa, môi trường đồng nhất. '+(v.kind===2?'Gương đảo dấu điện trường.':'Tường cứng giữ dấu '+(v.kind?'áp suất.':'độ cao mặt nước.'))+' Nhiễu xạ qua khe chỉ gần đúng. '+(v.kind?'Đã làm chậm dao động.':'')}]
function draw(g,m,v){
  const {w,h}=g,H=Math.min(w/2-14,h*.54),k=H/6,l=(w-12*k)/2,T=36,X=x=>l+x*k,Y=y=>T+H-y*k
  const {nx,ny,lambda,unit,length}=m,c=Math.cos(m.phase),s=Math.sin(m.phase)
  g.text('λ = '+num(lambda,3)+' '+length+'     f = '+num(m.f)+' '+unit,12,16,{bold:true})
  if(v.wall)g.text('Tới '+num(Math.abs(v.angle))+'°    ·    Phản xạ '+num(Math.abs(v.angle))+'°',w-12,16,{align:'right'})
  if(typeof document!=='undefined'){
    if(!m.canvas){
      m.canvas=document.createElement('canvas');m.canvas.width=NX;m.canvas.height=NY
      m.ctx=m.canvas.getContext('2d');m.img=m.ctx.createImageData(NX,NY)
    }
    const a=m.img.data
    for(let i=0;i<m.re.length;i++){
      const u=clamp((m.re[i]*c+m.im[i]*s)/2,-1,1),t=abs(u),j=i*4
      a[j]=240-(u<0?208:16)*t;a[j+1]=245-(u<0?149:143)*t;a[j+2]=248-(u<0?41:222)*t;a[j+3]=255
    }
    m.ctx.putImageData(m.img,0,0)
    g.c.drawImage(m.canvas,l,T,12*k,H)
  }
  g.rect(l,T,12*k,H,{color:C.line})
  const x=X(v.x),y=Y(v.y)
  g.within(l,T,12*k,H,()=>{
    g.line(x,y,X(v.x-m.reach*nx),Y(v.y-m.reach*ny),{dash:[6,4],color:C.soft})
    if(v.wall){
      for(const j of [-1,1]){
        const z=j*v.gap/2
        g.line(x-ny*k*z,y-nx*k*z,x-ny*k*j*16,y-nx*k*j*16,{color:C.ink,width:6})
      }
      const q=m.rays[0],offset=v.gap?-(v.y<3?1:-1)*(v.gap/2+.32):0,
        xx=x-offset*k*ny,yy=y-offset*k*nx
      const shift=abs(v.angle)<12?(v.angle<0?-9:9):0
      g.arrow(xx-2.4*k,yy-shift,xx-12,yy-shift,{color:C.ink,width:3})
      g.arrow(xx+12*q.rx,yy-12*q.ry+shift,xx+2*k*q.rx,yy-2*k*q.ry+shift,{color:C.green,width:3,dash:[5,3]})
    }
  })
  if(v.wall){
    const r=(v.y<3?1:-1)*Math.min(k*2.25,Math.max(48,k*2))
    g.circle(x,y,10,{fill:C.paper,color:C.green,width:3})
    g.grip('wall',x,y,{name:'Dời tâm tường',r:20,move:(a,b)=>{
      v.x=clamp(Math.round((a-l)/k*10)/10,4,10);v.y=clamp(Math.round((T+H-b)/k*10)/10,1.5,4.5)
      Object.assign(m,model(v))
    }})
    const a=x-ny*r,b=y-nx*r
    g.circle(a,b,10,{fill:C.green,color:C.paper,width:2})
    g.grip('angle',a,b,{name:'Xoay tường',r:20,value:num(v.angle)+'°',move:(a,b)=>{
      v.angle=clamp(Math.round(Math.atan2((x-a)/r,(y-b)/r)*360/TAU),-45,45);Object.assign(m,model(v))
    },by:d=>{v.angle=clamp(v.angle+d,-45,45);Object.assign(m,model(v))}})
  }
  const rows=m.section.map(([z,a,b,p])=>[z,a*c+b*s,p])
  const y0=T+H+9
  g.graph({box:[12,y0,w-26,h-y0-5],y:[-2.15,2.15],x:[0,m.reach],xname:'Khoảng cách ('+length+')',title:'Dọc pháp tuyến từ tâm   ·   đỉnh (+), đáy (−)',
    lines:[{pts:rows,name:'Giá trị tức thời',color:C.blue},{pts:rows,i:2,name:'Biên độ',color:C.orange,dash:[6,4]}]})
}
own({slug:'wave-walls',version:'1.0.0',screens:[{name:'Phản xạ và giao thoa',time:true,dt:1/60,auto:true,controls,draw,model,part:72,keep:['phase'],
 changed(m,v){Object.assign(m,model(v))}}]})
})()
