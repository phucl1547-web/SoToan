// Water in a microwave: the field turns the molecules to and fro, bumps turn that into heat
;(()=>{
const {C,num,clamp,bell,push,TAU}=kit,I=1,GAM=1.3 // turning mass and drag of one molecule, in units of the drawing; temperature 20 °C counts as 1
const heat=T=>(T+273)/293,K=.35
const make=n=>v=>{const m={t:0,seed:31,T:20,q:0,power:0,mol:[],log:[],
  E(v){return v.field?v.E*Math.cos(TAU*v.f*this.t):0},
  // Turning molecules: the field's turning force p×E, drag from the neighbours and their random knocks, matched so that rest means the temperature
  step(dt,v){
    const E=this.E(v)*(v.kind?0:1)*2.2,s=Math.sqrt(2*GAM*K*heat(this.T)*dt);let work=0
    for(const a of this.mol){const f=E*Math.cos(a[2]),w0=a[3];a[3]+=(f-GAM*a[3])/I*dt+s*bell(this)/I;a[2]+=a[3]*dt;work+=f*(w0+a[3])/2*dt}
    this.t+=dt;const p=work/n/dt;this.power+=(p-this.power)*(1-Math.exp(-dt/1.5));this.q+=work/n
    this.T=clamp(this.T+(work/n)*v.speed*(this.T<100?1:0)-(this.T-20)*(v.cool?.02:0)*dt,-50,100);push(this.log,[this.t,this.T],.15,600)},
  read(v){return [['Nhiệt độ',this.T,'°C'],['Điện trường lúc này',this.E(v)],['Năng lượng nhận mỗi giây (đơn vị hình vẽ)',this.power],['Thời gian',this.t,'s'],['Phân tử',v.kind?'không phân cực':'nước']]}}
  let r=5;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<n;i++)m.mol.push(n===1?[.5,.5,2.2,0]:[((i%8)+.5+(rnd()-.5)*.4)/8,(Math.floor(i/8)+.5+(rnd()-.5)*.4)/5,+(rnd()*TAU).toFixed(3),0]);return m}
// A water molecule: its positive end (hydrogen) looks along the angle, up is π/2
const water=(g,x,y,a,r)=>{for(const s of [-1,1])g.circle(x+Math.cos(a+s*.91)*r*1.05,y-Math.sin(a+s*.91)*r*1.05,r*.58,{fill:'#fff',color:C.soft,width:1.5});g.circle(x,y,r*.82,{fill:C.red})}
const plain=(g,x,y,a,r)=>{for(const s of [-1,1])g.circle(x+Math.cos(a)*r*.6*s,y-Math.sin(a)*r*.6*s,r*.72,{fill:'#7f9a4a',color:'#fff',width:1.2})}
const controls=[{k:'field',name:'Bật sóng',at:true},{k:'E',name:'Độ mạnh của điện trường',min:.2,max:4,step:.1,at:2.4,digits:1},{k:'f',name:'Tần số (đã chậm đi)',min:.1,max:2,step:.05,at:.35,unit:'Hz'},{k:'kind',name:'Loại phân tử',at:0,of:[[0,'Nước (phân cực)'],[1,'Không phân cực']]},{k:'speed',name:'Nóng nhanh hay chậm',min:.1,max:4,step:.1,at:1.5,digits:1,read:false},{k:'cool',name:'Tỏa nhiệt ra ngoài',at:false},{k:'mom',name:'Hiện chiều phân cực',at:false}]
const said={text:(m,v)=>v.kind?'Phân tử không phân cực không có đầu dương, đầu âm nên điện trường không xoay được chúng: gần như không nóng lên.':!v.field?'Chưa có sóng: các phân tử chỉ quay hỗn loạn do va chạm.':m.T>=100?'Đã tới 100 °C: năng lượng thêm vào sẽ làm nước sôi, nhiệt độ không tăng nữa.':`Đầu dương (hiđrô) bị kéo theo chiều điện trường, đầu âm (ôxi) ngược lại. Điện trường đổi chiều ${num(v.f*2)} lần mỗi giây nên phân tử phải xoay theo và đụng các phân tử bên cạnh.`}
const note={text:'Lò thật dùng tần số 2,45 GHz, tức khoảng 5 tỉ lần đổi chiều mỗi giây. Ở đây đã chậm đi để nhìn thấy.'}
const draw=many=>(g,m,v)=>{
  const hb=many?Math.max(118,g.h*.28):Math.max(110,g.h*.26),h=g.h-hb,tw=62,x=8,w=g.w-tw-20,E=m.E(v),n=Math.max(3,Math.floor(w/70));g.rect(x,26,w,h-32,{fill:'#eef6fb',color:C.line,width:1.5,r:10});g.text(v.field?`Điện trường: ${E>=0?'hướng lên':'hướng xuống'}`:'Sóng đang tắt',x,12,{bold:true})
  if(v.field)for(let i=0;i<n;i++){const cx=x+(i+.5)*w/n,cy=26+(h-32)/2,l=(h-60)*.46*E/4;if(Math.abs(l)>3){g.c.globalAlpha=.35;g.arrow(cx,cy+l,cx,cy-l,{color:C.blue,width:6});g.c.globalAlpha=1}}
  const r=many?clamp(Math.min(w/8,(h-32)/5)*.27,8,17):clamp(Math.min(w,h)*.13,24,48);for(const a of m.mol){const X=x+a[0]*w,Y=26+a[1]*(h-32);(v.kind?plain:water)(g,X,Y,a[2],r);if(v.mom&&!v.kind)g.arrow(X-Math.cos(a[2])*r*1.5,Y+Math.sin(a[2])*r*1.5,X+Math.cos(a[2])*r*1.7,Y-Math.sin(a[2])*r*1.7,{color:C.ink,width:2})}
  // Thermometer
  const tx=g.w-tw/2-4,t0=h-34,t1=44,Y=T=>t0-(T-0)/100*(t0-t1);g.rect(tx-8,t1-8,16,t0-t1+16,{fill:'#fff',color:C.soft,width:2,r:8});g.rect(tx-4,Y(clamp(m.T,0,100)),8,t0-Y(clamp(m.T,0,100))+8,{fill:C.red});g.circle(tx,t0+12,13,{fill:C.red,color:C.soft,width:2});g.text(num(m.T,0)+' °C',tx,22,{align:'center',bold:true});for(const q of [0,50,100])g.line(tx+8,Y(q),tx+14,Y(q),{color:C.soft,width:1.5})
  const T=Math.max(20,m.t);if(many){g.graph({box:[8,h+4,g.w-18,hb-8],x:[0,T],y:[0,100],title:'Nhiệt độ (°C)',xname:'t (s)',lines:[{pts:m.log,i:1,color:C.red,end:true}]})}
  else g.graph({box:[8,h+4,g.w-18,hb-8],x:[m.t-6,m.t],y:[-4,4],xticks:false,title:'Điện trường theo thời gian',xname:'6 giây vừa qua',lines:[{color:C.blue,f:q=>v.field&&q>=0?v.E*Math.cos(TAU*v.f*q):0}]})
}
const keep=['t','seed','T','q','power','mol','log']
own({slug:'microwaves',version:'1.0.0',screens:[{name:'Nhiều phân tử',time:true,auto:true,dt:1/120,model:make(40),keep,part:68,controls:[...controls,{do:m=>{m.T=20;m.log=[[m.t,20]]},name:'Để nguội về 20 °C'},said,note],draw:draw(true)},{name:'Một phân tử',time:true,auto:true,dt:1/120,model:make(1),keep,part:68,controls:[...controls.filter(c=>c.k!=='cool').map(c=>c.k==='mom'?{...c,at:true}:c.k==='speed'?{...c,at:.3}:c),said,note],draw:draw(false)}]})
})()
