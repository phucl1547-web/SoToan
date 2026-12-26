;(()=>{
const {C,num,clamp,TAU}=kit,K=8.98755179,R=.25,W=16,H=10
// m (g), q (µC), E (kV/m), F (mN). Trường Coulomb, lõi cầu đều để tránh điểm kì dị.
// Verlet vận tốc. Lực của một cặp tác dụng ngược chiều nhau.
function outer(v){const a=v.angle*TAU/360;return [v.E*Math.cos(a),v.E*Math.sin(a)]}
function field(p,v,x,y,skip){
  let [u,w]=outer(v)
  for(const b of p)if(b!==skip){
    const dx=x-b.x,dy=y-b.y,k=K*b.q/Math.max(R,Math.hypot(dx,dy))**3
    u+=k*dx;w+=k*dy
  }
  return [u,w]
}
function model(v){
  return {p:Array.from({length:v.n},(_,i)=>({x:v['x'+i],y:v['y'+i],u:v['u'+i],w:v['w'+i],q:v['q'+i],m:v['m'+i]})),t:0,
    field(x,y,v){return field(this.p,v,x,y)},
    kick(h,v){
      for(const b of this.p){
        const [ex,ey]=field(this.p,v,b.x,b.y,b),k=h*b.q/b.m
        b.u+=ex*k;b.w+=ey*k
      }
    },
    step(dt,v){
      this.kick(dt/2,v)
      for(const b of this.p){
        b.x+=b.u*dt;b.y+=b.w*dt
        for(const [x,u,L] of [['x','u',W],['y','w',H]])if(b[x]<0||b[x]>L){
          b[x]=b[x]<0?-b[x]:2*L-b[x];b[u]*=-1
        }
      }
      this.kick(dt/2,v);this.t+=dt
    },
    totals(v){
      const [a,d]=outer(v);let px=0,py=0,T=0,U=0
      this.p.forEach((b,i)=>{
        px+=b.m*b.u;py+=b.m*b.w;T+=.5*b.m*(b.u*b.u+b.w*b.w);U-=b.q*(a*b.x+d*b.y)
        for(let j=0;j<i;j++){
          const c=this.p[j],r=Math.hypot(b.x-c.x,b.y-c.y)
          U+=K*b.q*c.q*(r<R?(3-(r/R)**2)/(2*R):1/r)
        }
      })
      return {px,py,T,U,total:T+U}
    },
    read(v){
      const b=this.p[v.pick],s=this.totals(v),[x,y]=field(this.p,v,b.x,b.y,b)
      return [['Thời gian',this.t,'s'],['x',b.x,'m'],['y',b.y,'m'],['vₓ',b.u,'m/s'],['vᵧ',b.w,'m/s'],['Fₓ',x*b.q,'mN'],['Fᵧ',y*b.q,'mN'],['Động lượng x',s.px,'g·m/s'],['Động lượng y',s.py,'g·m/s'],['Động năng',s.T,'mJ'],['Thế năng',s.U,'mJ'],['Cơ năng',s.total,'mJ']]
    }}
}
const controls=[{k:'n',at:2,name:'Số hạt',min:1,max:4,step:1},
 {k:'E',name:'Điện trường ngoài',min:0,max:8,at:0,step:.1,unit:'kV/m'},
 {k:'angle',name:'Góc với Ox',at:90,min:-180,max:180,step:1,unit:'°'},
 {k:'arrows',name:'Vẽ điện trường tổng hợp',at:true},
 {k:'pick',name:'Hạt đang xét',at:0,of:[0,1,2,3].map(i=>[i,'Hạt '+(i+1)])}]
for(let i=0;i<4;i++)for(const [k,name,unit,min,max,at] of [
 ['q','Điện tích','µC',-2,2,[1,-1,1,-1][i]],['m','Khối lượng','g',1,10,2],
 ['u','vₓ ban đầu','m/s',-5,5,0],['w','vᵧ ban đầu','m/s',-5,5,i%2?-.6:.6],
 ['x','x ban đầu','m',0,W,[5,11,5,11][i]],['y','y ban đầu','m',0,H,[5,5,2,8][i]]])
 controls.push({k:k+i,name,unit,min,max,step:.1,at,show:v=>v.pick===i})
controls.push({text:(m,v)=>{const b=m.p[v.pick],s=m.totals(v)
 return 'Hạt '+(v.pick+1)+' ở ('+num(b.x)+' ; '+num(b.y)+') m. Động lượng toàn hệ ('+num(s.px)+' ; '+num(s.py)+') g·m/s.'}},
 {text:'Chạm hạt để chọn. Kéo hạt hoặc đổi điều kiện đầu để phóng lại. Tường phản xạ đàn hồi. Trong bán kính 0,25 m lực tỉ lệ với khoảng cách. Mũi tên được rút ngắn khi trường mạnh.'})
function draw(g,m,v){
  const k=Math.min((g.w-64)/W,(g.h-100)/H),l=(g.w-W*k)/2,b=(g.h+H*k)/2,X=x=>l+x*k,Y=y=>b-y*k
  const a=m.p[v.pick],s=m.totals(v)
  g.text('t = '+num(m.t)+' s    ·    Cơ năng '+num(s.total,3)+' mJ',12,17,{bold:true})
  g.text('E ngoài '+num(v.E)+' kV/m',g.w-12,17,{align:'right'})
  g.rect(l,Y(H),W*k,H*k,{fill:C.wash,color:C.steel,width:2})
  for(let x=0;x<=W;x+=4)g.text(num(x),X(x),b+16,{align:'center'})
  for(let y=2;y<=H;y+=2)g.text(num(y),l-9,Y(y),{align:'right'})
  g.text('y (m)',l-8,Y(H)-17);g.text('x (m)',X(W)-25,b+35)
  if(v.arrows)for(let x=.5;x<W;x++)for(let y=.5;y<H;y++){
    const [u,w]=m.field(x,y,v),f=.46*k/(.25+Math.hypot(u,w))
    g.arrow(X(x)-u*f,Y(y)+w*f,X(x)+u*f,Y(y)-w*f,{color:C.steel,width:1.5})
  }
  // Khi các hạt trùng nhau chỉ hiện nhãn của hạt được chọn hoặc hạt ở trên.
  const order=m.p.map((_,i)=>i).sort((i,j)=>+(i===v.pick)- +(j===v.pick))
  order.forEach((i,j)=>{
    const p=m.p[i]
    const x=X(p.x),y=Y(p.y)
    g.within(l-10,Y(H)-10,W*k+20,H*k+20,()=>g.arrow(x,y,x+p.u*k,y-p.w*k,{color:C.green,width:3}))
    if(p===a)g.circle(x,y,20,{color:C.ink,dash:[4,3]})
    g.circle(x,y,15,{fill:p.q>0?C.red:p.q<0?C.blue:C.soft})
    if(!order.slice(j+1).some(z=>Math.hypot(m.p[z].x-p.x,m.p[z].y-p.y)*k<27))
      g.text((p.q>0?'+':p.q<0?'−':'')+(i+1),x,y,{bold:true,halo:null,color:C.paper,align:'center'})
    g.grip('p'+i,x,y,{name:'Hạt '+(i+1),tap:()=>{v.pick=i},move:(x,y)=>{
      v['x'+i]=Math.round(clamp((x-l)/k,0,W)*10)/10;v['y'+i]=Math.round(clamp((b-y)/k,0,H)*10)/10
      Object.assign(m,model(v))
    }})
  })
  g.text('Hạt '+(v.pick+1)+'    vₓ = '+num(a.u)+' m/s    vᵧ = '+num(a.w)+' m/s',12,g.h-13,{bold:true})
}
own({slug:'efield',version:'1.0.0',screens:[{name:'Điện tích chuyển động',model,draw,controls,time:true,dt:1/480,part:68,hop:.025,keep:['p','t'],
 changed(m,v,k){
   v.pick=Math.min(v.pick,v.n-1)
   if(k==='n'||/^[uwxy]/.test(k))Object.assign(m,model(v))
   if(/^[qm]\d/.test(k)&&m.p[+k[1]])m.p[+k[1]][k[0]]=v[k]
 }}]})
})()
