// Masses on springs standing on one shaking plate: each swings most when shaken at its own frequency
;(()=>{
const {C,S,num,clamp,TAU,push}=kit
const own_=(k,m)=>Math.sqrt(k/m)/TAU
// How far a mass moves in the end when the plate moves by A at frequency f
const steady=(k,m,b,A,f)=>{const w=TAU*f;return A*k/Math.hypot(k-m*w*w,b*w)}
const sets={k:['Cùng lò xo, khác khối lượng',i=>[100,1+i*.55]],m:['Cùng khối lượng, khác lò xo',i=>[40+i*35,1.5]],f:['Cùng tần số riêng',i=>[60+i*30,(60+i*30)/80]],one:['Giống hệt nhau',()=>[100,1.5]]}
const plate=(t,v)=>v.on?v.A/100*Math.sin(t):0
const model=v=>{const m={t:0,ph:0,y:zeros(10),u:zeros(10),sum:0,top:zeros(10),now:zeros(10),last:0,
  spec(i,v){return i===v.pick-1&&v.mine?[v.k,v.m]:sets[v.set][1](i)},
  // Taken in steps of 1/240 s with Runge–Kutta; the plate keeps its phase when its frequency changes
  step(dt,v){
    const w=TAU*v.f,g=v.g?9.8:0;for(let i=0;i<v.n;i++){const [k,m]=this.spec(i,v),f=(t,[y,u])=>[u,(-k*(y-plate(this.ph+w*t,v))-v.b*u-m*g)/m];[this.y[i],this.u[i]]=kit.rk4(f,0,[this.y[i],this.u[i]],dt);const rest=-m*g/k;this.now[i]=Math.max(this.now[i],Math.abs(this.y[i]-rest))}
    this.ph=(this.ph+w*dt)%(TAU*1000);this.t+=dt;this.last+=dt;if(this.last>1.05/v.f){this.top=[...this.now];this.now.fill(0);this.last=0}
  },
  read(v){const i=v.pick-1,[k,m]=this.spec(i,v);return [['Thời gian',this.t,'s'],['Vật đang xem: tần số riêng',own_(k,m),'Hz'],['Vật đang xem: biên độ đo được',this.top[i]*100,'cm'],['Vật đang xem: biên độ tính được',v.on?steady(k,m,v.b,v.A/100,v.f)*100:0,'cm'],...Array.from({length:Math.min(v.n,8)},(_,j)=>[`Biên độ vật ${j+1}`,this.top[j]*100,'cm'])]}}
  const g=v.g?9.8:0;for(let i=0;i<10;i++){const [k,q]=m.spec(i,v);m.y[i]=-q*g/k}return m}
function zeros(n){return Array(n).fill(0)}
function shaker(g,m,v,[x,y,w,h]){
  const n=v.n,Y=y+h-46,k=Math.min((h-84)/.8,420),step=(w-94)/n,M=x+w-46,p=plate(m.ph,v)*k,q=Math.min(26,step*.62);g.rect(x+8,Y-p,w-16,12,{fill:C.steel,r:3});g.rect(M-34,Y+16,68,28,{fill:'#3f5663',r:5});g.line(M,Y+12-p,M,Y+18,{color:C.ink,width:7});g.text(v.on?num(v.f,2)+' Hz':'tắt',M,Y+30,{align:'center',color:'#fff',halo:null,bold:true})
  for(let i=0;i<n;i++){const [kk,mm]=m.spec(i,v),X=x+10+step*(i+.5),side=clamp(q*Math.cbrt(mm/1.5),9,Math.min(38,step*.85)),long=(h-84)*.58,py=clamp(Y-p-long-(m.y[i])*k,y+side,Y-p-side*.6),sel=i===v.pick-1;g.spring(X,Y-p,X,py+side/2,{turns:9,wide:clamp(step*.16,4,9),width:clamp(1+kk/120,1.3,4),color:C.soft});g.rect(X-side/2,py-side/2,side,side,{fill:sel?C.orange:C.blue,color:'#fff',r:3})
    g.text(String(i+1),X,py,{align:'center',color:'#fff',halo:null,bold:true});if(step>40)g.text(num(own_(kk,mm),2),X,Y+30,{align:'center',color:C.soft,halo:null});g.grip('m'+i,X,py,{name:`Vật ${i+1}, tần số riêng ${num(own_(kk,mm))} Hz`,r:clamp(step/2,14,24),tap:()=>{v.pick=i+1},by:(a,b)=>{m.y[i]=clamp(m.y[i]-b*.02,-.5,.5);m.u[i]=0},move:(a,b)=>{m.y[i]=clamp((Y-p-long-b)/k,-.6,.6);m.u[i]=0}})}
  if(step>40)g.text('f₀ (Hz)',M,Y-14,{color:C.soft,align:'center'})
}
const list=[{k:'on',name:'Bật máy rung',at:true},{k:'f',name:'Tần số máy rung',min:.2,max:4,step:.01,at:1,unit:'Hz'},{k:'A',name:'Biên độ máy rung',min:.2,max:3,step:.1,at:1,unit:'cm',digits:1},{k:'b',name:'Hệ số cản',min:.1,max:5,step:.1,at:1,unit:'N·s/m',digits:1},{k:'set',name:'Bộ vật và lò xo',at:'k',of:Object.entries(sets).map(([k,s])=>[k,s[0]]),most:3},{k:'n',name:'Số vật',min:1,max:10,step:1,at:8,digits:0},{k:'pick',name:'Vật đang xem',min:1,max:10,step:1,at:3,digits:0},{k:'mine',name:'Tự chỉnh vật đang xem',at:false},{k:'k',name:'Độ cứng lò xo',min:10,max:400,step:5,at:100,unit:'N/m',digits:0,show:v=>v.mine},{k:'m',name:'Khối lượng',min:.3,max:6,step:.1,at:2,unit:'kg',show:v=>v.mine},{k:'g',name:'Có trọng lực',at:false}]
const changed=(m,v,k,a)=>{v.pick=Math.min(v.pick,v.n);if(k==='set'||k==='g'){const f=a.m=model(v);f.ph=m.ph;f.t=m.t}}
const facts={text:(m,v)=>{const [k,q]=m.spec(v.pick-1,v),f=own_(k,q);return `Vật ${v.pick}: k = ${num(k,0)} N/m, m = ${num(q)} kg, tần số riêng ${num(f)} Hz. Đang rung ở ${num(v.f)} Hz${Math.abs(v.f/f-1)<.04&&v.on?', đúng lúc cộng hưởng.':'.'}`}}
const top=(m,v)=>{const [k,q]=m.spec(v.pick-1,v);let t=0;for(let f=.1;f<4.2;f+=.01)t=Math.max(t,steady(k,q,v.b,v.A,f));return Math.min(t*1.12,120)}
// The sweep: the machine goes over all frequencies by itself; each is held until the swing is steady, then measured
const sweeper=v=>{const m=model(v),go=m.step;return Object.assign(m,{dots:[],at:0,wait:0,step(dt,v){
  if(!v.sweep){go.call(this,dt,v);return}
  const [k,q]=this.spec(v.pick-1,v),settle=Math.max(2.5/v.f,5*2*q/v.b);for(let i=0;i<14;i++){go.call(this,dt,v);this.wait+=dt;if(this.wait>settle+2.4/v.f){this.dots=this.dots.filter(d=>Math.abs(d[0]-v.f)>1e-6).concat([[v.f,this.top[v.pick-1]*100]]).sort((a,b)=>a[0]-b[0]);this.wait=0;const f0=own_(k,q),n=v.f+(Math.abs(v.f-f0)<.25?.04:.12);if(n>4){v.sweep=false;break}v.f=+n.toFixed(2);this.now.fill(0);this.last=0}}}})}
own({slug:'resonance',version:'1.0.0',screens:[
  {name:'Nhiều vật',time:true,auto:true,dt:1/240,model,changed,keep:['t','ph','y','u','top','now','last'],controls:[...list,facts],part:62,draw(g,m,v){shaker(g,m,v,[0,0,g.w,g.h])}},
  {name:'Quét tần số',time:true,auto:true,dt:1/240,model:sweeper,keep:['t','ph','y','u','top','now','last','dots','wait'],part:70,changed(m,v,k,a){if(!['f','sweep','on','n'].includes(k)){const d=a.m=sweeper(v);d.ph=m.ph}else if(k==='sweep'&&v.sweep){v.on=true;v.f=.2;m.dots=[];m.wait=0}v.pick=Math.min(v.pick,v.n)},
    controls:[{k:'sweep',name:'Tự quét từ 0,2 đến 4 Hz',at:false,follows:true},...list.map(c=>c.k==='n'?{...c,at:5}:c.k==='f'?{...c,follows:true}:c),{do:(m,v)=>{const y=m.top[v.pick-1]*100;m.dots=m.dots.filter(d=>d[0]!==v.f).concat([[v.f,y]]).sort((a,b)=>a[0]-b[0])},name:'Ghi điểm này lên đồ thị'},{do:m=>{m.dots=[]},name:'Xóa các điểm'},{k:'line',name:'Hiện đường tính theo công thức',at:true},facts],
    draw(g,m,v){const h=Math.max(176,g.h*.46);shaker(g,m,v,[0,0,g.w,h]);const [k,q]=m.spec(v.pick-1,v),t=Math.max(top(m,v),...m.dots.map(d=>d[1]*1.1));g.graph({box:[8,h+4,g.w-16,g.h-h-6],x:[0,4],y:[0,t],title:`Biên độ của vật ${v.pick} (cm)`,xname:'tần số máy rung (Hz)',digits:2,legend:true,lines:[...(v.line?[{name:'tính theo công thức',color:C.orange,f:f=>steady(k,q,v.b,v.A,Math.max(f,1e-6))}]:[]),{name:'đo được',color:C.blue,dots:true,pts:m.dots}],marks:[{x:own_(k,q),name:`f₀ = ${num(own_(k,q))} Hz`},{x:v.f,y:Math.min(m.top[v.pick-1]*100,t),color:C.red}]})}}
]})
})()
