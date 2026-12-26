// uses: lib-light
// A packet of waves of one electron meets a step, one barrier or two: part comes back, part goes through
;(()=>{
const {C,num,clamp}=kit,HB=.6582,KIN=.0380998 // ħ in eV·fs, ħ²/2m in eV·nm²
const N=640,X0=-14,DX=28/(N-1),EDGE=70,X=i=>X0+i*DX,DT=.05
const pot=(v,x)=>v.kind===0?(x>=0?v.U:0):v.kind===1?(x>=0&&x<=v.w?v.U:0):((x>=0&&x<=v.w)||(x>=v.w+v.gap&&x<=2*v.w+v.gap)?v.U:0),end=v=>v.kind===0?0:v.kind===1?v.w:2*v.w+v.gap
// Share of an endless wave that gets through, by matching the wave at each border
const through=(v,E)=>{if(E<=0)return 0;const cuts=v.kind===0?[0]:v.kind===1?[0,v.w]:[0,v.w,v.w+v.gap,2*v.w+v.gap];const K=U=>{const q=(E-U)/KIN;return q>=0?[Math.sqrt(q)||1e-6,0]:[0,Math.sqrt(-q)]},mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],div=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return [(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},ex=a=>{const r=Math.exp(a[0]);return [r*Math.cos(a[1]),r*Math.sin(a[1])]}
  const last=v.kind===0?v.U:0;if(E<=last)return 0;let kr=K(last),A=[1,0],B=[0,0];const kt=kr // go back from the right side
  for(let i=cuts.length-1;i>=0;i--){const x=cuts[i],kl=K(pot(v,i===0?-1:(cuts[i-1]+cuts[i])/2));const e=ex(mul([0,x],kr)),f=ex(mul([0,-x],kr)),p=mul(A,e),q=mul(B,f),r=div(kr,kl),s=[p[0]+q[0],p[1]+q[1]],d=mul(r,[p[0]-q[0],p[1]-q[1]]),g=ex(mul([0,-x],kl)),h=ex(mul([0,x],kl));A=mul([(s[0]+d[0])/2,(s[1]+d[1])/2],g);B=mul([(s[0]-d[0])/2,(s[1]-d[1])/2],h);kr=kl}
  return kt[0]/kr[0]/(A[0]**2+A[1]**2)}
const model=v=>{const m={t:0,re:new Float64Array(N),im:new Float64Array(N),lost:[0,0],U:null,
  start(v){this.t=0;this.lost=[0,0];const k=Math.sqrt(v.E/KIN),x0=-2.6-1.9*v.width,s=v.width;let q=0;for(let i=0;i<N;i++){const x=X(i),a=Math.exp(-((x-x0)**2)/4/s/s);this.re[i]=a*Math.cos(k*x);this.im[i]=a*Math.sin(k*x);q+=a*a*DX}q=1/Math.sqrt(q);for(let i=0;i<N;i++){this.re[i]*=q;this.im[i]*=q}this.wall(v)},
  wall(v){this.U=Float64Array.from({length:N},(_,i)=>{const x=X(i);let s=0;for(const d of [-.375,-.125,.125,.375])s+=pot(v,x+d*DX);return s/4});this.eat=Float64Array.from({length:N},(_,i)=>{const e=Math.max(0,EDGE-i,i-(N-1-EDGE))/EDGE;return Math.exp(-.35*e*e*DT*2)})},
  // Crank–Nicolson: exact in the sum of probability, solved from one side to the other
  hop(){const {re,im,U}=this,r=KIN*DT/(2*HB*DX*DX),cr=this.cr||(this.cr=new Float64Array(N)),ci=this.ci||(this.ci=new Float64Array(N)),dr=this.dr||(this.dr=new Float64Array(N)),di=this.di||(this.di=new Float64Array(N))
    // (1 + iH·dt/2ħ)ψ' = (1 − iH·dt/2ħ)ψ, H = 2r on the diagonal, −r beside it
    for(let i=0;i<N;i++){const h=2*r+U[i]*DT/2/HB,lr=i?re[i-1]:0,li=i?im[i-1]:0,ur=i<N-1?re[i+1]:0,ui=i<N-1?im[i+1]:0,br=re[i]+h*im[i]-r*(li+ui),bi=im[i]-h*re[i]+r*(lr+ur);let ar=1,ai=h;const pr=i?cr[i-1]:0,pi=i?ci[i-1]:0;ar-=r*pi;ai+=r*pr;const qr=br-r*(i?di[i-1]:0),qi=bi+r*(i?dr[i-1]:0),d=ar*ar+ai*ai;cr[i]=-r*ai/d;ci[i]=-r*ar/d;dr[i]=(qr*ar+qi*ai)/d;di[i]=(qi*ar-qr*ai)/d}
    re[N-1]=dr[N-1];im[N-1]=di[N-1];for(let i=N-2;i>=0;i--){re[i]=dr[i]-(cr[i]*re[i+1]-ci[i]*im[i+1]);im[i]=di[i]-(cr[i]*im[i+1]+ci[i]*re[i+1])}
    for(let i=0;i<N;i++){const e=this.eat[i];if(e<1){const p=(re[i]**2+im[i]**2)*(1-e*e)*DX;this.lost[i<N/2?0:1]+=p;re[i]*=e;im[i]*=e}}},
  step(dt,v){this.hop();this.t+=DT;return this.t<70},
  back(v){const t=this.t;this.start(v);while(this.t<t-DT/2){this.hop();this.t+=DT}},
  parts(v){const e=end(v);let l=this.lost[0],r=this.lost[1],c=0;for(let i=0;i<N;i++){const p=(this.re[i]**2+this.im[i]**2)*DX,x=X(i);x<0?l+=p:x>e?r+=p:c+=p}return [l,c,r]},
  read(v){const [l,c,r]=this.parts(v);return [['Thời gian',this.t,'fs'],['Năng lượng của êlectron',v.E,'eV'],['Phần ở bên trái rào',l*100,'%'],['Phần đã qua bên phải',r*100,'%'],['Phần đang ở trong rào',c*100,'%'],['Phần qua được theo công thức sóng phẳng',through(v,v.E)*100,'%']]}}
  m.start(v);return m}
own({slug:'quantum-tunneling',version:'1.0.0',screens:[{name:'Bó sóng gặp rào thế',time:true,go:'Phóng',dt:1/60,model,keep:['t'],part:68,restart:m=>m.t>=70,
  changed(m,v,k){if('kind E U w gap width'.split(' ').includes(k))m.start(v)},
  controls:[{k:'kind',name:'Thế năng',at:1,of:[[0,'Bậc'],[1,'Một rào'],[2,'Hai rào']]},{k:'E',name:'Năng lượng trung bình của êlectron',min:.2,max:2,step:.02,at:.7,unit:'eV'},{k:'U',name:'Chiều cao rào',min:-1,max:2,step:.05,at:.9,unit:'eV'},{k:'w',name:'Bề rộng rào',min:.1,max:2,step:.05,at:.4,unit:'nm',show:v=>v.kind>0},{k:'gap',name:'Khoảng cách hai rào',min:.2,max:3,step:.05,at:.8,unit:'nm',show:v=>v.kind===2},{k:'width',name:'Bề rộng bó sóng',min:.5,max:2.4,step:.1,at:1.2,unit:'nm',digits:1},{k:'see',name:'Vẽ',at:'p',of:[['p','Mật độ xác suất'],['r','Phần thực'],['a','Độ lớn và pha']]},{text:(m,v)=>{const [l,c,r]=m.parts(v);return `${v.E<v.U?'Năng lượng thấp hơn rào: vật cổ điển sẽ luôn dội lại, còn sóng vẫn qua được một phần.':'Năng lượng cao hơn rào: vật cổ điển luôn qua, còn sóng vẫn dội lại một phần.'} Lúc này ${num(l*100,1)} % ở bên trái, ${num(r*100,1)} % ở bên phải.`}},{text:'Bó sóng gồm nhiều năng lượng quanh giá trị trung bình nên phần qua được khác một chút so với công thức sóng phẳng.'}],
  draw(g,m,v){
    const h1=Math.max(110,g.h*.34),h2=g.h-h1-46,pts=[],kv=v.kind;for(let i=0;i<=200;i++){const x=-9+i*.09;pts.push([x,0])}
    const cuts=kv===0?[0]:kv===1?[0,v.w]:[0,v.w,v.w+v.gap,2*v.w+v.gap],line=[[-9,0]];cuts.forEach((c,i)=>{const on=i%2===0;line.push([c,on?0:v.U],[c,on?v.U:0])});line.push([9,kv===0?v.U:0])
    const A=g.graph({box:[8,2,g.w-18,h1],x:[-9,9],y:[-1,2.2],title:'Thế năng và năng lượng (eV)',xname:'',legend:true,lines:[{pts:line,color:C.ink,name:'thế năng'},{f:()=>v.E,color:C.orange,name:'năng lượng'}]})
    for(let i=0;i<cuts.length;i+=2){const a=A.X(cuts[i]),b=A.X(cuts[i+1]??9),t=Math.min(A.Y(v.U),A.Y(0));g.rect(a,t,b-a,Math.abs(A.Y(0)-A.Y(v.U)),{fill:C.steel,alpha:.2})}
    g.grip('U',A.X((cuts[0]+(cuts[1]??3))/2),A.Y(v.U),{name:'Chiều cao rào',value:num(v.U),axis:'y',r:22,by:(a,b)=>set(m,v,'U',v.U-b*.05,-1,2),move:(a,b)=>set(m,v,'U',2.2-(b-A.T)/(A.B-A.T)*3.2,-1,2)});g.circle(A.X((cuts[0]+(cuts[1]??3))/2),A.Y(v.U),6,{fill:'#fff',color:C.ink,width:2});g.circle(A.X(-7.6),A.Y(v.E),6,{fill:'#fff',color:C.orange,width:2.5});g.grip('E',A.X(-7.6),A.Y(v.E),{name:'Năng lượng của êlectron',value:num(v.E),axis:'y',r:22,by:(a,b)=>set(m,v,'E',v.E-b*.02,.2,2),move:(a,b)=>set(m,v,'E',2.2-(b-A.T)/(A.B-A.T)*3.2,.2,2)})
    // The wave
    const real=v.see==='r',top=(real?.75:.42)*Math.sqrt(1.2/v.width)*(real?1:Math.sqrt(1.2/v.width))*1.15,all=[];for(let i=0;i<N;i++){const x=X(i);if(x>=-9&&x<=9)all.push([x,real?m.re[i]:m.re[i]**2+m.im[i]**2])}
    const B=g.graph({box:[8,h1+4,g.w-18,h2],x:[-9,9],y:real?[-top,top]:[0,top],title:real?'Phần thực của sóng':v.see==='a'?'Mật độ xác suất, màu theo pha':'Mật độ xác suất (1/nm)',xname:'x (nm)',lines:[{pts:all,color:C.blue,area:v.see==='p'}]})
    if(v.see==='a')for(let i=0;i<N;i++){const x=X(i),p=m.re[i]**2+m.im[i]**2;if(x<-9||x>9||p<top*.004)continue;g.line(B.X(x),B.Y(0),B.X(x),B.Y(Math.min(top,p)),{color:`hsl(${Math.round(Math.atan2(m.im[i],m.re[i])*180/Math.PI+360)%360} 75% 52%)`,width:Math.max(1.6,(B.R-B.L)/400)})}
    for(let i=0;i<cuts.length;i+=2)g.rect(B.X(cuts[i]),B.T,B.X(cuts[i+1]??9)-B.X(cuts[i]),B.B-B.T,{fill:C.steel,alpha:.16})
    // How much is where
    const [l,c,r]=m.parts(v),x=12,w=g.w-24,y=g.h-20;g.rect(x,y,w*l,12,{fill:C.steel,r:3});g.rect(x+w*l,y,w*c,12,{fill:C.amber});g.rect(x+w*(1-r),y,w*r,12,{fill:C.green,r:3});g.text(`Dội lại hoặc chưa tới: ${num(l*100,1)} %`,x,y-11);g.text(`Qua: ${num(r*100,1)} %`,x+w,y-11,{align:'right',bold:true})
  }}]})
const set=(m,v,k,x,a,b)=>{v[k]=+clamp(x,a,b).toFixed(2);m.start(v)}
kit.through=through
})()
