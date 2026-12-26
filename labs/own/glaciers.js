// A valley glacier: its thickness follows from snowfall, melting and the flow of ice (one dimension along the valley,
// shallow ice). Climate sets the height where snowfall and melting balance; the front of the ice follows, years behind
;(()=>{
const {C,num,clamp,push,span}=kit
const L=80e3,N=100,DX=L/N,RHO=917,GR=9.81,YEAR=3.156e7
// The bed: steep at the head, gentle below
const bed=x=>4150-1150*(1-Math.exp(-x/11000))-.0155*x
const beds=Array.from({length:N+1},(_,i)=>bed(i*DX))
// Warmer or drier: the balance height rises. 1 °C is about 120 m of height; 0,1 m of snow a year about 60 m
const line=v=>3300+(v.temp-13)*130-(v.snow-.9)*650
// Metres of ice gained in a year at height z: snowfall limits it above, melting grows downwards
// Glen's law with n = 3, and sliding over the bed in proportion to the drag there, per year
const FLOW=2/5*7e-24*YEAR*(RHO*GR)**3,SLIDE=9e-4*RHO*GR
const gain=(z,v)=>{const e=line(v);return z>e?v.snow*Math.min(1,(z-e)/300):clamp((z-e)*.0075,-14,0)}
const melt=(z,v)=>Math.max(0,z>line(v)?v.snow*.15*Math.exp(-(z-line(v))/150):-gain(z,v)+v.snow*.25)
const model=v=>({
  t:0,h:beds.map(()=>0),u:beds.map(()=>0),log:[],marks:[],last:0,
  // The flow of ice, shallow-ice with Glen's law (n=3), written as a diffusion of the surface and solved implicitly
  step(dt,v){
    const yr=dt*20,h=this.h,D=Array(N).fill(0)
    for(let i=0;i<N;i++){const s=(beds[i+1]+h[i+1]-beds[i]-h[i])/DX,m=(h[i]+h[i+1])/2,up=s<0?h[i]:h[i+1];D[i]=FLOW*m**4*up*s*s+SLIDE*m*up}
    const a=Array(N+1).fill(0),b=Array(N+1).fill(1),c=Array(N+1).fill(0),d=Array(N+1),q=yr/DX/DX
    for(let i=0;i<=N;i++){const l=i?D[i-1]*q:0,r=i<N?D[i]*q:0;a[i]=-l;c[i]=-r;b[i]=1+l+r;const z=beds[i]+h[i];d[i]=h[i]+(i?l*(beds[i-1]-beds[i]):0)+(i<N?r*(beds[i+1]-beds[i]):0)+yr*(h[i]>0||gain(z,v)>0?gain(z,v):0)}
    for(let i=1;i<=N;i++){const w=a[i]/b[i-1];b[i]-=w*c[i-1];d[i]-=w*d[i-1]}
    const n=Array(N+1);n[N]=d[N]/b[N];for(let i=N-1;i>=0;i--)n[i]=(d[i]-c[i]*n[i+1])/b[i]
    let vol=0;for(let i=0;i<=N;i++){h[i]=Math.max(0,n[i]);vol+=h[i]*DX}
    for(let i=0;i<=N;i++){const j=Math.min(N-1,i),hh=h[i];this.u[i]=hh>1?D[j]*Math.abs((beds[j+1]+h[j+1]-beds[j]-h[j])/DX)/Math.max(20,(h[j]+h[j+1])/2):0}
    for(const f of this.marks){if(f.gone)continue;const i=clamp(Math.floor(f.x/DX),0,N-1),z=beds[i]+h[i];f.x+=this.u[i]*yr;f.d+=gain(z,v)>0?gain(z,v)*yr*.8:0;f.d=Math.min(f.d,h[i]*.9);if(gain(z,v)<0)f.d=Math.max(0,f.d+gain(z,v)*yr);if(h[i]<2||f.x>=this.front()){f.gone=true;f.x=Math.min(f.x,this.front())}}
    this.t+=yr;this.vol=vol;push(this.log,[this.t,this.front()/1000,vol/1e6,line(v)],10,1500)
  },
  // The end of the ice, between two points of the net
  front(){let i=N;while(i>=0&&this.h[i]<3)i--;if(i<0)return 0;if(i===N)return L;return Math.min(L,(i+clamp(this.h[i]/(this.h[i]+60),0,1))*DX)},
  read(v){return [['Thời gian',this.t,'năm'],['Đầu sông băng cách đỉnh',this.front()/1000,'km'],['Bề dày lớn nhất',Math.max(...this.h),'m'],['Tốc độ băng lớn nhất',Math.max(...this.u),'m/năm'],['Độ cao đường cân bằng',line(v),'m'],['Diện tích mặt cắt băng',(this.vol||0)/1e6,'km²']]}
})
// A glacier that has already grown for some centuries under the starting climate
let grown
const begin=v=>{const m=model(v);if(!grown){const g=model(v);for(let i=0;i<3600;i++)g.step(1/40*4,{temp:13,snow:1});grown=g.h.map(x=>+x.toFixed(2))}if(v.from!=='none')m.h=[...grown];m.step(1e-6,v);m.t=0;m.log=[];push(m.log,[0,m.front()/1000,m.vol/1e6,line(v)],10);return m}
function valley(g,m,v,[x,y,w,h]){
  const lo=1700,hi=4500,X=t=>x+t/L*w,Y=z=>y+h-(z-lo)/(hi-lo)*h
  const sky=g.c.createLinearGradient(0,y,0,y+h);sky.addColorStop(0,'#cfe4f2');sky.addColorStop(1,'#f4f9fb');g.rect(x,y,w,h,{fill:sky})
  g.path([[x,Y(4350)],[X(5e3),Y(3900)],[X(14e3),Y(3980)],[X(24e3),Y(3500)],[X(36e3),Y(3620)],[X(50e3),Y(3050)],[X(64e3),Y(3150)],[X(L),Y(2700)],[X(L),y+h],[x,y+h]],{fill:'#c3cfcf'})
  const top=m.h.map((q,i)=>[X(i*DX),Y(beds[i]+q)]),floor=beds.map((b,i)=>[X(i*DX),Y(b)]);let n=m.h.length-1;while(n>0&&m.h[n]<3)n--
  if(n>0){const f=[X(m.front()),Y(bed(m.front()))];g.path([...top.slice(0,n+1),f,...floor.slice(0,n+1).reverse()],{fill:'#a9d3ea',color:'#5b9dc2',width:1.5})}
  g.path([...floor,[X(L),y+h],[x,y+h]],{fill:'#8d7862'});g.path(floor,{color:'#6a5643',width:2})
  if(v.eq){const z=line(v);if(z<hi){g.line(x,Y(z),x+w,Y(z),{color:C.violet,width:1.5,dash:[6,4]});g.text(`Đường cân bằng ${num(z,0)} m`,x+w-8,Y(z)-10,{align:'right'})}}
  if(v.flow)for(let i=3;i<n;i+=Math.max(4,Math.round(N/14))){const l=clamp(m.u[i]*.35,0,44);if(l>4){const p=[X(i*DX),Y(beds[i]+m.h[i]*.55)],s=(top[Math.min(n,i+1)][1]-top[i][1])/(top[Math.min(n,i+1)][0]-top[i][0]);g.arrow(...p,p[0]+l,p[1]+l*clamp(s,-1,1),{color:C.blue,width:2.5})}}
  if(v.snow>.02){const e=line(v);g.c.fillStyle='#ffffff';for(let i=0;i<70*Math.min(1.6,v.snow);i++){const sx=(i*137.5)%w,z=(i*61.8+m.t*2)%100/100,sy=y+z*h*.42;if((hi-(sy-y)/h*(hi-lo))>e-200)g.circle(x+sx,sy,1.6,{fill:'#fff',color:'#9fbccb',width:.6})}}
  const f=m.front();if(f>0){const p=[X(f),Y(bed(f))];g.line(p[0],p[1],p[0],p[1]-46,{color:C.red,width:2});g.path([[p[0],p[1]-46],[p[0]+20,p[1]-39],[p[0],p[1]-32]],{fill:C.red});g.text(`Đầu sông băng ${num(f/1000,1)} km`,p[0]+4,p[1]-60,{align:p[0]>x+w*.6?'right':'left',bold:true})}
  else g.text('Băng đã tan hết',x+w/2,Y(3400),{align:'center',size:16,bold:true})
  for(const q of m.marks){const i=clamp(Math.round(q.x/DX),0,N);g.circle(X(q.x),Y(beds[i]+Math.max(0,m.h[i]-q.d)),6,{fill:C.orange,color:C.paper,width:2})}
  for(const k of [0,20,40,60,80])g.text(k+(k===80?' km':''),X(k*1000),y+h-10,{align:k?k===80?'right':'center':'left',halo:'#8d7862',color:'#fff'})
  for(const z of [2000,3000,4000]){g.line(x,Y(z),x+6,Y(z),{color:C.soft,width:1.5});g.text(z+' m',x+9,Y(z),{color:C.soft})}
  // The place of the probe, moved along the valley
  const i=clamp(Math.round(v.probe*1000/DX),0,N),px=X(i*DX),py=Y(beds[i]+m.h[i]);g.line(px,py-4,px,Y(beds[i]),{color:C.ink,width:2});g.circle(px,py-12,8,{fill:C.green,color:C.paper,width:2})
  g.grip('probe',px,py-12,{name:'Chỗ đo',value:num(v.probe,1)+' km',by:d=>{v.probe=clamp(v.probe+d*.8,0,80)},move:q=>{v.probe=+clamp((q-x)/w*80,0,80).toFixed(1)}})
}
const climate=[{k:'temp',name:'Nhiệt độ mực biển',min:10,max:18,step:.1,at:13,unit:'°C',digits:1},{k:'snow',name:'Tuyết rơi',min:.2,max:1.5,step:.05,at:1,unit:'m/năm'}]
const measured={text:(m,v)=>{const i=clamp(Math.round(v.probe*1000/DX),0,N),z=beds[i]+m.h[i],T=v.temp-.0065*z;return `Ở ${num(v.probe,1)} km: băng dày ${num(m.h[i],0)} m, mặt cao ${num(z,0)} m, nhiệt độ ${num(T,1)} °C, băng trôi ${num(m.u[i],0)} m/năm.`}}
const keep=['t','h','u','log','marks','vol'],from={k:'from',name:'Lúc đầu',at:'ice',of:[['ice','Đã có sông băng'],['none','Chưa có băng']]}
const speed={time:true,dt:1/20,rate:2,hop:1,slowly:true,auto:false}
const changed=(m,v,k,a)=>{if(k==='from')a.m=begin(v)}
own({slug:'glaciers',version:'1.0.0',screens:[
  {name:'Sông băng',...speed,model:begin,keep,changed,part:64,
    controls:[...climate,from,{k:'probe',name:'Chỗ đo',min:0,max:80,step:.8,at:12,unit:'km',digits:1},measured,{k:'eq',name:'Đường cân bằng',at:true},{k:'flow',name:'Mũi tên dòng băng',at:true},{do:m=>{m.marks.push({x:3000+(m.marks.length%5)*2500,d:0,gone:false});if(m.marks.length>12)m.marks.shift()},name:'Đặt mốc lên băng'},{text:m=>`Đã qua ${num(m.t,0)} năm. Mỗi giây là 40 năm.`}],
    draw(g,m,v){const h=Math.min(g.h*.66,g.h-150);valley(g,m,v,[0,0,g.w,h]);const [a,b]=span(m.log,[1],20);g.graph({box:[8,h+4,g.w-16,g.h-h-6],x:[0,Math.max(400,m.t*1.05)],y:[a,Math.max(b,60)],title:'Đầu sông băng cách đỉnh (km)',xname:'năm',lines:[{pts:m.log,color:C.red,end:true}],digits:1})}},
  {name:'Vì sao băng tiến hay lùi',...speed,model:begin,keep,changed,part:66,
    controls:[...climate,from,{k:'what',name:'Đồ thị',at:'gain',of:[['gain','Tích tụ và tan theo độ cao'],['time','Chiều dài và đường cân bằng']]},{k:'probe',name:'Chỗ đo',min:0,max:80,step:.8,at:12,unit:'km',digits:1},measured,{k:'eq',name:'Đường cân bằng',at:true},{k:'flow',name:'Mũi tên dòng băng',at:true}],
    draw(g,m,v){const h=g.h*.46;valley(g,m,v,[0,0,g.w,h]);const box=[8,h+4,g.w-16,g.h-h-6]
      if(v.what==='gain')g.graph({box,x:[2000,4500],y:[-8,2],title:'Băng thêm hoặc mất trong một năm (m)',xname:'độ cao (m)',digits:1,marks:[{x:line(v),name:'cân bằng',color:C.violet}],lines:[{name:'Tuyết tích lại',color:C.blue,f:z=>gain(z,v)+melt(z,v)},{name:'Tan',color:C.orange,f:z=>-melt(z,v)},{name:'Còn lại',color:C.ink,dash:[7,5],f:z=>gain(z,v)}]})
      else{const n=box[2]/2;const [a,b]=span(m.log,[1],20);g.graph({box:[box[0],box[1],n-6,box[3]],x:[0,Math.max(400,m.t*1.05)],y:[a,b],title:'Đầu sông băng (km)',xname:'năm',lines:[{pts:m.log,color:C.red,end:true}]});g.graph({box:[box[0]+n+6,box[1],n-6,box[3]],x:[0,Math.max(400,m.t*1.05)],y:[2000,4500],title:'Đường cân bằng (m)',xname:'năm',lines:[{pts:m.log,i:3,color:C.violet,end:true}]})}}}
]})
})()
