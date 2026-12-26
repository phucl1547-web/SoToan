;(()=>{
const {C,num,clamp,next,TAU}=kit,{sqrt}=Math
// Hai nguồn cùng cường độ. Trung bình theo thời gian dài triệt số hạng
// giao thoa nếu khác tần số. Góc nhỏ, i = λL/d (nm, m, mm → mm).
const bins=240,spacing=v=>.001*v.lambda*v.L/v.d
function light(v){
  const both=v.a&&v.b,contrast=+(both&&v.same),period=spacing(v)
  return {seed:'319',n:0,bin:Array(bins).fill(0),last:0,period,contrast,
    intensity(x){return +!!(v.a||v.b)*(1+contrast*Math.cos(TAU*x/period))},
    fire(){
      if(!v.a&&!v.b)return
      const r={seed:+this.seed}
      let x
      do{x=12*next(r)-6}while(next(r)*(1+contrast)>this.intensity(x))
      this.n++;this.last=x;this.bin[Math.floor((x+6)*bins/12)]++;this.seed=String(r.seed)
    },
    step(){this.fire()},
    read(){return [['Số phôtôn',this.n,'hạt'],['Độ tương phản lí thuyết',contrast],['Khoảng vân',contrast?period:0,'mm'],['Vị trí lần cuối',this.last,'mm'],['Tỉ số cường độ tại i/2 và tâm',this.intensity(period/2)/(this.intensity(0)||1)]]}}
}
const photon={name:'Hai laze',time:true,dt:1/90,hop:1/90,auto:true,model:light,part:66,keep:['seed','n','bin','last'],
 controls:[{k:'a',at:true,name:'Laze A'},{k:'b',at:true,name:'Laze B'},{k:'same',at:true,name:'Cùng tần số, giữ hiệu pha bằng 0'},
 {k:'lambda',name:'Bước sóng A',min:400,max:700,at:600,step:5,unit:'nm'},
 {k:'d',name:'Khoảng cách hai nguồn',min:.2,max:1,at:.5,step:.01,unit:'mm'},
 {k:'L',name:'Đến màn',min:1,max:2.5,at:1.5,step:.1,unit:'m'},
 {name:'Phát một phôtôn',do(m,v,a){a.run=false;m.fire()}},
 {name:'Xóa màn',do(m,v){Object.assign(m,light(v))}},
 {text:'Hai chùm đều, góc nhỏ. Giả sử hai nguồn cùng tần số được khóa pha. Khi khác tần số, máy đo lấy trung bình qua nhiều chu kì phách. Mỗi chấm là một lần thu. Đổi nguồn hoặc hình học sẽ xóa màn.'}],
 changed(m,v){Object.assign(m,light(v))},
 draw(g,m,v){
   const w=g.w,H=g.h*.48
   g.text(num(m.n,0)+' phôtôn',12,16,{bold:true})
   g.text(m.contrast?'Khoảng vân '+num(m.period,3)+' mm':v.a||v.b?'Không có vân':'Đã tắt hai nguồn',w-12,16,{align:'right',bold:true})
   const L=44,R=w-20,X=x=>L+(R-L)*(x+6)/12
   for(const i of [0,1]){
     const x=w*(i?.7:.3),on=i?v.b:v.a
     if(on)g.path([[x-12,58],[x+12,58],[R,93],[L,93]],{fill:C.blue,alpha:.1})
     g.rect(x-43,34,86,27,{fill:on?C.green:C.steel,r:5})
     g.text((i?'B':'A')+(on?'  bật':'  tắt'),x,47,{align:'center',color:C.paper,halo:null})
   }
   g.rect(L,88,R-L,H-92,{fill:C.ink,r:4})
   for(let j=0;j<bins;j++)for(let k=0;k<Math.min(48,m.bin[j]);k++){
     const y=92+((j*13.177+k*.618)%1)*(H-101)
     g.rect(L+(j+.5)*(R-L)/bins-1,y,2,2,{fill:C.paper})
   }
   if(m.n)g.circle(X(m.last),84,4,{fill:C.orange})
   const pts=m.bin.map((c,j)=>[(j+.5)*12/bins-6,c]),mean=m.n/bins
   const top=Math.max(3,...m.bin,2*mean)*1.08
   g.graph({box:[10,H+6,w-24,g.h-H-12],x:[-6,6],y:[-.08*top,top],xname:'x (mm)',title:'Số hạt trong mỗi khoảng 0,05 mm',
     lines:[{pts,name:'Đếm được',color:C.blue},{f:x=>mean*m.intensity(x),name:'Dạng dự kiến',color:C.orange,dash:[6,4]}]})
 }}
// Hạt êlectron. iħ∂ψ/∂t = (−K∇² + V)ψ. Tách bước đối xứng của thế,
// hai phép Cayley đơn nhất theo x và y, biên phản xạ. Chuẩn ô là |ψ|².
// Dùng lưới 0,2 nm. Máy đo đường đi gắn hai trạng thái trực giao vào hai khe:
// trung bình hai nghiệm có pha liên kết tại khe dưới là 0 và π.
const NX=144,NY=100,N=NX*NY,dx=.2,K=.0380998,HB=.658212,dt=.16
function sweep(length,lines,stride,step,flat){
  const r=K*dt/(2*HB*dx*dx),ar=new Float64Array(length),ai=new Float64Array(length)
  for(let j=0;j<length;j++){
    const a=1+(j?r*r*ar[j-1]:0),b=r*(flat&&(!j||j===length-1)?1:2)+(j?r*r*ai[j-1]:0)
    ar[j]=a/(a*a+b*b);ai[j]=-b/(a*a+b*b)
  }
  const pr=new Float64Array(length),pi=new Float64Array(length)
  return (u,w)=>{
    for(let k=0;k<lines;k++){
      let idx=k*step,re=0,im=0
      for(let j=0;j<length;j++,idx+=stride){
        const a=u[idx]-r*im,b=w[idx]+r*re
        pr[j]=re=a*ar[j]-b*ai[j];pi[j]=im=a*ai[j]+b*ar[j]
      }
      re=im=0
      for(let j=length-1;j>=0;j--){
        idx-=stride
        const a=pr[j]-r*(ar[j]*im+ai[j]*re),b=pi[j]+r*(ar[j]*re-ai[j]*im)
        u[idx]=2*a-u[idx];w[idx]=2*b-w[idx];re=a;im=b
      }
    }
  }
}
const sweepX=sweep(NX,NY,1,NX,false),sweepY=sweep(NY,NX,NX,1,true)
function through(E,V,a){
  if(E===V)return 1/(1+E*a*a/(4*K))
  const z=a*Math.sqrt(Math.abs(V-E)/K)
  return 1/(1+V*V*(E<V?Math.sinh(z):Math.sin(z))**2/(4*E*Math.abs(V-E)))
}
function walls(v){
  const arr=[]
  if(v.slits){
    const d=v.width/2
    for(const [a,b] of [[0,8-d],[8+d,12-d],[12+d,20]])arr.push([11.6,a,.8,b-a,6])
  }
  for(let i=0;i<v.n;i++){
    const h=v['h'+i],y=clamp(v['y'+i]-h/2,0,20-h)
    arr.push([v['x'+i],y,v['a'+i],h,v['V'+i],i])
  }
  return arr
}
function electrons(v){
  const rects=walls(v),active=v.slits&&v.watch,channels=[],mask=[]
  const u=new Float64Array(N),w=new Float64Array(N),k=Math.sqrt(v.E/K)
  let sum=0
  for(let i=0;i<N;i++){
    const x=(i%NX+.5)*dx,y=(Math.floor(i/NX)+.5)*dx,p=Math.exp(-((x-6)**2)/14.44)
    u[i]=p*Math.cos(k*x);w[i]=p*Math.sin(k*x);sum+=p*p
    let V=0
    for(const [l,b,a,h,q] of rects)if(x>=l&&x<l+a&&y>=b&&y<b+h)V+=q
    if(V)mask.push([i,Math.cos(V*dt/(2*HB)),Math.sin(V*dt/(2*HB))])
  }
  for(let i=0;i<N;i++){u[i]/=Math.sqrt(sum);w[i]/=Math.sqrt(sum)}
  channels.push([u,w]);if(active)channels.push([u.slice(),w.slice()])
  function phase(u,w){
    for(let j=0;j<mask.length;j++){
      const item=mask[j],i=item[0],c=item[1],s=item[2],a=u[i]
      u[i]=a*c+w[i]*s;w[i]=w[i]*c-a*s
    }
  }
  function flip(u,w){
    for(let y=0;y<NY/2;y++)for(let i=y*NX+60;i<(y+1)*NX;i++){u[i]=-u[i];w[i]=-w[i]}
  }
  const m={tick:0,rects,through,wave:channels[0],density:new Float64Array(N),
    measure(){
      let total=0,right=0,peak=0
      const end=rects.length?Math.max(...rects.map(r=>r[0]+r[2])):12
      const [a,b]=channels[0],[c,d]=channels[1]||channels[0]
      for(let i=0;i<N;i++){
        let p=a[i]*a[i]+b[i]*b[i]
        if(active)p=(p+c[i]*c[i]+d[i]*d[i])*.5
        this.density[i]=p;total+=p;if(p>peak)peak=p
        if((i%NX+.5)*dx>=end)right+=p
      }
      this.total=total;this.right=right;this.peak=peak
    },
    detector(v,j){
      const x=Math.round(v['dx'+j]/dx),y=Math.round(v['dy'+j]/dx)
      let p=0
      for(let a=x-7;a<x+7;a++)for(let b=y-5;b<y+5;b++)p+=this.density[b*NX+a]
      return p
    },
    step(){
      if(this.tick>=450)return false
      for(let j=0;j<channels.length;j++){
        const [a,b]=channels[j]
        phase(a,b);if(j)flip(a,b);sweepX(a,b);if(j)flip(a,b);sweepY(a,b);phase(a,b)
      }
      this.tick++;this.measure();return this.tick<450
    },
    back(){const n=this.tick;this.tick=0;for(let j=0;j<Math.min(n,450);j++)this.step()},
    read(v){return [['Thời gian',this.tick*dt,'fs'],['Tổng xác suất',this.total],['Phía sau rào',this.right*100,'%'],... [0,1,2].map(j=>['Máy '+(j+1),this.detector(v,j)*100,'%']),
      ...(!v.slits&&v.n===1&&v.h0===20?[['Truyền qua của sóng phẳng',100*through(v.E,v.V0,v.a0),'%']]:[])]}}
  m.measure();return m
}
const controls=[{k:'slits',name:'Hai khe cách nhau 4 nm',at:true},
 {k:'width',name:'Bề rộng mỗi khe',min:.4,max:3.2,step:.4,at:1.6,unit:'nm',show:v=>v.slits},
 {k:'watch',name:'Đo đường đi ngay sau khe dưới',at:false,show:v=>v.slits},
 {k:'hue',name:'Tô màu theo',at:0,of:[[0,'Xác suất'],[1,'Pha']],show:v=>!(v.slits&&v.watch)},
 {k:'E',name:'Năng lượng',at:.25,min:.1,max:.5,step:.01,unit:'eV'},
 {k:'n',name:'Rào chữ nhật thêm vào',at:0,of:[[0,'Không'],[1,'Một'],[2,'Hai']]},
 {name:'Thử một rào kín',do(m,v){Object.assign(v,{slits:false,n:1,x0:12,h0:20});Object.assign(m,electrons(v))}}]
for(let i=0;i<2;i++)for(const [k,name,min,max,step,at] of [
 ['x','Mé trái',8,23,.2,i?18:12],['y','Tâm theo y',0,20,.2,10],['a','Bề dày',.2,2,.2,.6],['h','Chiều dài',1.2,20,.4,i?8:20],['V','Độ cao thế',0,1,.01,.3]])
 controls.push({k:k+i,name:name+' rào '+(i+1),at,min,max,step,unit:k==='V'?'eV':'nm',show:v=>v.n>i&&(k!=='y'||v['h'+i]<20)})
for(let i=0;i<3;i++)for(const k of ['x','y'])controls.push({k:'d'+k+i,name:k+' máy '+(i+1),min:k==='x'?1.4:1,max:k==='x'?27.4:19,step:.2,at:k==='x'?20:14-i*4,unit:'nm'})
controls.push({text:(m,v)=>'Xác suất phía sau '+num(100*m.right,2)+' %.'+(!v.slits&&v.n===1&&v.h0===20?' Sóng phẳng T = '+num(100*through(v.E,v.V0,v.a0),2)+' %.':'')},
 {text:'Kéo các khung đo hoặc rào. Ba khung chỉ đọc xác suất, mỗi khung 2,8 × 2 nm. Đo đường đi ở một khe làm mất vân.'},
 {text:'Bó sóng êlectron có nhiều năng lượng. Lưới 0,2 nm, biên phản xạ. Đọc trước khi sóng trở lại. Đổi rào hoặc phép đo đường đi sẽ phóng lại.'},
 {text:'Tô theo pha: đỏ là 0°, lục 120°, lam 240°. Khi đo đường đi, êlectron không còn một pha chung nên chỉ tô theo xác suất.'})
const PAPER=[243,247,248],FADE=[211,151,41]
function waveDraw(g,m,v){
  const k=Math.min((g.w-46)/28.8,(g.h-83)/20),l=(g.w-k*28.8)/2,B=g.h-39,T=B-k*20,X=x=>l+k*x,Y=y=>B-k*y
  g.text('t = '+num(m.tick*dt)+' fs',12,17,{bold:true})
  g.text('Tổng xác suất '+num(m.total,5),g.w-12,17,{align:'right',bold:true})
  if(typeof document!=='undefined'){
    if(!m.canvas){
      m.canvas=document.createElement('canvas');m.canvas.width=NX;m.canvas.height=NY
      m.ctx=m.canvas.getContext('2d');m.img=m.ctx.createImageData(NX,NY)
    }
    const a=m.img.data,hue=v.hue&&!(v.slits&&v.watch)
    for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){
      const i=y*NX+x,j=4*((NY-1-y)*NX+x),t=sqrt(m.density[i]/m.peak)
      // Pha đi một vòng màu từ đỏ (0) qua lục (120°) và lam (240°), nhạt dần nơi xác suất nhỏ
      const f=hue?Math.atan2(m.wave[1][i],m.wave[0][i]):0
      for(let q=0;q<3;q++)a[j+q]=hue?PAPER[q]+(120+110*Math.cos(f-q*TAU/3)-PAPER[q])*Math.min(1,1.3*t):PAPER[q]-FADE[q]*t
      a[j+3]=255
    }
    m.ctx.putImageData(m.img,0,0)
    g.c.drawImage(m.canvas,l,T,NX*k*dx,NY*k*dx)
  }
  g.rect(l,T,28.8*k,20*k,{color:C.steel})
  const labels=[]
  function tag(x,y){
    for(let d=0;d<5;d++){
      const xx=x+([0,1,-1,2,-2][d])*25
      if(xx>l+6&&xx<X(28.8)-6&&labels.every(([a,b])=>Math.abs(xx-a)>20||Math.abs(y-b)>20)){
        labels.push([xx,y])
        if(d)g.line(x,y,xx,y,{color:C.soft,width:1})
        return xx
      }
    }
    return x
  }
  for(const [x,y,a,h,q,i] of m.rects){
    g.rect(X(x),Y(y+h),a*k,h*k,{color:C.ink,fill:C.steel,alpha:.45+.5*Math.min(1,q)})
    if(i===undefined)continue
    const yy=Y(y+h/2),xx=tag(X(x+a/2),yy)
    g.circle(xx,yy,10,{fill:C.ink});g.text('↔',xx,yy,{align:'center',color:C.paper,halo:null})
    g.grip('r'+i,xx,yy,{name:'Rào '+(i+1),move:(px,py)=>{
      v['x'+i]=clamp(Math.round(5*(x+(px-xx)/k))/5,8,23)
      v['y'+i]=clamp(Math.round(5*(B-py)/k)/5,h/2,20-h/2);Object.assign(m,electrons(v))
    }})
  }
  if(v.slits&&v.watch)g.line(X(12.6),Y(8-v.width/2),X(12.6),Y(8+v.width/2),{width:5,color:C.red,dash:[3,3]})
  g.text('0',l-6,B,{align:'right'});g.text('20',l-6,T+6,{align:'right'});g.text('y (nm)',l,T-10,{align:'left'})
  for(const x of [5,10,15,20,25]){
    g.line(X(x),B,X(x),B+4,{color:C.steel,width:1})
    g.text(num(x),X(x),B+11,{align:'center',color:C.soft})
  }
  g.text('x (nm)',X(28.8),B+11,{align:'right',color:C.soft})
  for(let i=0;i<3;i++){
    const x=X(v['dx'+i]),y=Y(v['dy'+i])
    g.rect(x-1.4*k,y-k,2.8*k,2*k,{color:C.ink,dash:[5,3]})
    const tx=tag(x,y)
    g.text(i+1,tx,y,{bold:true,align:'center'})
    g.grip('d'+i,tx,y,{r:20,name:'Máy đo '+(i+1),move:(a,b)=>{
      v['dx'+i]=clamp(Math.round((a-tx+x-l)/k*5)/5,1.4,27.4)
      v['dy'+i]=clamp(Math.round((B-b)/k*5)/5,1,19)
    }})
    g.text('Máy '+(i+1)+'   '+num(100*m.detector(v,i),3)+' %',g.w*(i+.5)/3,g.h-10,{align:'center',bold:true})
  }
}
const matter={name:'Sóng vật chất',time:true,dt:1/60,hop:1/60,part:71,model:electrons,controls,keep:['tick'],draw:waveDraw,
 restart:m=>m.tick>=450,changed(m,v,k){if(!k.startsWith('d'))Object.assign(m,electrons(v))}}
own({slug:'two-lasers',version:'1.0.0',screens:[photon,matter]})
})()
