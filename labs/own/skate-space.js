;(()=>{
const {C,num,clamp,rk4,push}=kit
// Đường trượt gồm hai nửa parabol chung tiếp tuyến ở giữa. s là tốc độ có dấu.
// dx/dt = s/√(1+y'²), ds/dt = a·t − μ N sgn(s)/m, N/m = κs² − a·n.
// Bay tự do theo parabol. Tìm thời điểm chạm bằng chia đôi, v'n = −e vn.
function rail(v,x){
  const d=x-8,k=((d<0?v.left:v.right)-v.mid)/64,p=2*d*k,l=Math.hypot(1,p)
  return {y:v.mid+k*d*d,p,c:1/l,s:p/l,curve:2*k/l**3}
}
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}
function model(v){
  const r=rail(v,v.x),on=v.start===0
  const m={t:0,x:v.x,y:r.y+(on?0:v.h),u:on?v.speed*r.c:v.speed,w:on?v.speed*r.s:0,on,heat:0,log:[],
    energy(v){const K=.5*v.mass*(this.u**2+this.w**2),U=v.mass*v.g*this.y;return [K,U,this.heat,K+U+this.heat]},
    step(dt,v){
      const ax=((+!!this.east)-(+!!this.west))*v.F/v.mass,ay=((+!!this.up)-(+!!this.down))*v.F/v.mass-v.g
      let rem=dt
      for(let it=0;it<5&&rem>1e-11;it++){
        const {x,y,u,w}=this,r=rail(v,x),speed=u*r.c+w*r.s
        if(this.on){
          const normal=r.curve*speed**2+ax*r.s-ay*r.c
          if(normal>=0){
            const f=(_, [q,z])=>{
              const b=rail(v,q),a=ax*b.c+ay*b.s,drag=v.mu*Math.max(0,b.curve*z*z+ax*b.s-ay*b.c)
              return [b.c*z,a-(Math.abs(z)>1e-9?Math.sign(z)*drag:clamp(a,-drag,drag))]
            }
            let [xx,z]=rk4(f,0,[x,speed],rem)
            if(v.mu&&z*speed<=0&&Math.abs(ax*r.c+ay*r.s)<=v.mu*normal)z=0
            if(xx<0||xx>16){xx=xx<0?-xx:32-xx;z=-z}
            const b=rail(v,xx)
            if(v.mu)this.heat+=v.mass*Math.max(0,(speed**2-z**2)/2+ax*(xx-x)+ay*(b.y-y))
            this.x=xx;this.y=b.y;this.u=z*b.c;this.w=z*b.s
            break
          }
          this.on=false
        }
        const X=t=>x+t*(u+.5*ax*t),Y=t=>y+t*(w+.5*ay*t)
        const gap=t=>Y(t)-rail(v,clamp(X(t),0,16)).y
        let h=rem
        const impact=gap(h)<0&&X(h)>=0&&X(h)<=16
        if(impact){
          let lo=0
          for(let i=0;i<32;i++){const mid=(lo+h)/2;if(gap(mid)>0)lo=mid;else h=mid}
        }
        this.x=X(h);this.y=Y(h);this.u+=ax*h;this.w+=ay*h;rem-=h
        if(impact){
          const b=rail(v,this.x),n=-this.u*b.s+this.w*b.c
          this.y=b.y
          const bounce=Math.max(0,-n*v.e)
          this.on=bounce<.025&&v.e<1
          const out=this.on?0:bounce
          this.heat+=.5*v.mass*(n*n-out*out)
          this.u-=(out-n)*b.s;this.w+=(out-n)*b.c
        }
        if(v.g&&(this.x<0||this.x>16)){
          this.x=clamp(this.x,0,16);this.u=-this.u
          this.y=Math.max(this.y,rail(v,this.x).y)
        }
      }
      this.t+=dt;push(this.log,[this.t,...this.energy(v)],.06,180)
    },
    read(v){
      const [K,U,Q,E]=this.energy(v)
      return [['Thời gian',this.t,'s'],['Vị trí ngang',this.x,'m'],['Độ cao',this.y,'m'],['vₓ',this.u,'m/s'],['vᵧ',this.w,'m/s'],['Động năng',K,'J'],['Thế năng',U,'J'],['Nhiệt năng',Q,'J'],['Tổng năng lượng',E,'J']]
    }}
  m.log.push([0,...m.energy(v)])
  return m
}
const controls=[{k:'g',name:'Nơi trượt',at:9.81,of:[[9.81,'Trái Đất'],[1.62,'Mặt Trăng'],[24.79,'Sao Mộc'],[0,'Không trọng lực']]},
 ...['west','east','up','down'].map((hold,i)=>({hold,name:['← Đẩy trái','Đẩy phải →','↑ Đẩy lên','↓ Đẩy xuống'][i]})),
 {k:'F',name:'Lực đẩy',min:0,max:900,step:10,at:240,unit:'N'},
 {k:'mass',name:'Khối lượng',min:20,max:100,step:1,at:60,unit:'kg'},
 {k:'mu',name:'Hệ số ma sát',min:0,max:.6,step:.01,at:0},
 {k:'e',name:'Hệ số nảy',min:0,max:1,step:.05,at:.6},
 {k:'start',name:'Xuất phát',at:0,of:[[0,'Trên đường'],[1,'Trong không trung']]},
 {k:'x',name:'Vị trí ngang',min:0,max:16,step:.1,at:2,unit:'m'},
 {k:'h',name:'Cách đường theo chiều đứng',min:.5,max:8,step:.1,at:4,unit:'m',show:v=>v.start===1},
 {k:'speed',name:'Vận tốc đầu',min:-8,max:8,step:.1,at:0,unit:'m/s'},
 {name:'Thả trên mặt phẳng',do(m,v){Object.assign(v,{mid:0,left:0,right:0,start:1,x:8,speed:0});Object.assign(m,model(v))}},
 ...['left','mid','right'].map((k,i)=>({k,name:['Đầu trái','Giữa đường','Đầu phải'][i],min:0,max:7,step:.1,at:i===1?0:6,unit:'m'})),
 {text:'Kéo ba nút tròn để đổi đường. Dùng phím mũi tên khi đang ở hình vẽ. Vận tốc đầu dọc đường hoặc nằm ngang khi bay. Hai đầu chặn đàn hồi khi trượt.'},
 {text:'Bỏ qua sức cản không khí. Ma sát khi trượt và va chạm không đàn hồi sinh nhiệt. Chỉnh đường, khối lượng hoặc điều kiện đầu để làm lại.'}]
function draw(g,m,v){
  const w=g.w,H=g.h*.54,x0=Math.min(0,m.x),x1=Math.max(16,m.x),bottom=Math.min(0,m.y),top=Math.max(7,m.y)
  const X=x=>26+(w-52)*(x-x0)/(x1-x0),Y=y=>H-24-(H-89)*(y-bottom)/(top-bottom)
  g.text((m.on?'Đang trượt':'Đang bay')+'    ·    '+num(Math.hypot(m.u,m.w))+' m/s',12,16,{bold:true})
  g.text('h = '+num(m.y)+' m     t = '+num(m.t)+' s',w-12,16,{align:'right'})
  const track=Array.from({length:101},(_,i)=>[X(i*.16),Y(rail(v,i*.16).y)])
  g.path([...track,[X(16),H-12],[X(0),H-12]],{fill:C.wash})
  g.line(X(x0),Y(0),X(x1),Y(0),{dash:[4,4],color:C.line})
  g.path(track,{color:C.soft,width:5})
  ;['left','mid','right'].forEach((k,i)=>{
    const x=X(8*i),y=Y(v[k])
    g.circle(x,y,9,{fill:C.paper,color:C.green,width:3})
    g.grip(k,x,y,{axis:'y',name:'Độ cao điểm '+(i+1),value:num(v[k])+' m',move:(a,b)=>{
      v[k]=Math.round(clamp(bottom+(H-24-b)*(top-bottom)/(H-89),0,7)*10)/10;Object.assign(m,model(v))
    },by:(a,b)=>{v[k]=clamp(v[k]-b*.1,0,7);Object.assign(m,model(v))}})
  })
  const x=X(m.x),y=Y(m.y),p=rail(v,m.x).p,angle=m.on?Math.atan2(Y(p)-Y(0),X(1)-X(0)):0
  g.turned(x,y,angle,()=>{
    g.line(-15,-5,15,-5,{color:C.ink,width:4})
    for(const d of [-9,9])g.circle(d,-2,3,{fill:C.ink})
    g.path([[-8,-8],[0,-15],[8,-8]],{color:C.blue,width:4})
    g.line(0,-15,2,-24,{color:C.blue,width:6});g.circle(3,-31,6,{fill:C.orange})
    g.line(-10,-22,12,-19,{color:C.blue,width:3})
  })
  const E=m.energy(v),max=Math.max(100,...m.log.map(r=>r[4]),E[3])*1.08,
    names=['Động','Thế','Nhiệt','Tổng'],colors=[C.blue,C.green,C.orange,C.ink],b=w*.4
  const scale=max<10000?1:max<1e7?1000:1e6
  g.bars({box:[6,H,b-12,g.h-H-6],title:'Năng lượng',unit:scale===1?'J':scale===1000?'kJ':'MJ',items:E.map((value,i)=>({value:value/scale,name:names[i],color:colors[i]})),range:[0,max/scale]})
  const end=Math.max(10,m.t)
  g.graph({box:[b+4,H,w-b-16,g.h-H-4],title:'Năng lượng (J)',x:[end-10,end],xname:'t (s)',y:[0,max],
    lines:names.map((name,i)=>({name,color:colors[i],pts:m.log,i:i+1,dash:[[],[7,4],[2,4],[10,3,2,3]][i]}))})
}
own({slug:'skate-space',version:'1.0.0',screens:[{name:'Trượt và bay',time:true,dt:1/360,part:71,controls,draw,model,keep:['x','y','u','w','on','heat','log','t'],
 keys(m,v,key,down){if(keys[key]){m[keys[key]]=down;return true}},
 changed(m,v,k){if(!['F','mu','e','g'].includes(k))Object.assign(m,model(v));else if(k==='g')m.log=[[m.t,...m.energy(v)]]}}]})
})()
