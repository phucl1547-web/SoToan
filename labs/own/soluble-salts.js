// Dung dịch lí tưởng ở 25 °C, không có ion chung. Với MₐXᵦ, Ksp = (a·s)^a (b·s)^b.
// Xấp xỉ thể tích dung dịch bằng thể tích nước. NaCl dùng tích nồng độ biểu kiến theo độ tan.
// Lượng tan tiến tới min(n, sV) theo hàm mũ, thời gian minh hoạ, bỏ qua quá trình tạo mầm.
;(()=>{
const {C,num}=kit
const amount=x=>num(x,x<.0005?2:6)
const salts=[
  ['AgCl','Ag⁺','Cl⁻',1,1,1.8e-10,5e-7],
  ['CaF₂','Ca²⁺','F⁻',1,2,3.9e-11,8e-6],
  ['Ag₂CrO₄','Ag⁺','CrO₄²⁻',2,1,1.1e-12,2.5e-6],
  ['NaCl','Na⁺','Cl⁻',1,1,6.1**2,.2],
  ['M₃X₂','M²⁺','X³⁻',3,2,1e-18,4e-6]
]
function bath(v){
  const [name,plus,minus,a,b,k,unit]=salts[v.salt],K=v.salt===4?10**v.power:k
  const s=(K/(a**a*b**b))**(1/(a+b)),n=v.dose*unit,V=v.water/1000
  return {name,plus,minus,a,b,K,s,n,unit,V,target:Math.min(n,s*V)}
}
function info(m,v){
  const d=bath(v),{a,b,n,s,V,target}=d,free=Math.min(n,m.free),c=free/V
  const status=free<target?'Đang hoà tan':free>target?'Đang kết tủa':n>=s*V?'Bão hoà':'Chưa bão hoà'
  return {...d,free,solid:n-free,c,Q:(a*c)**a*(b*c)**b,status}
}
const model=v=>({t:0,free:0,
  step(dt,v){
    const {target,n,unit}=bath(v)
    this.t+=dt
    this.free=target+(Math.min(n,this.free)-target)*Math.exp(-2.4*dt)
    if(Math.abs(target-this.free)<unit*1e-5)this.free=target
  },
  back(v){const d=bath(v);if(Math.abs(this.free-d.target)<d.unit*1e-4)this.free=d.target},
  read(v){
    const {s,n,K,c,Q,plus,minus,a,b,free,solid,status}=info(this,v)
    return [['Độ tan mol',s,'mol/L'],['Tích số tan Ksp',K],['Tích ion Q',Q],['Trạng thái',status],
      ['Lượng muối đã cho',n,'mol'],['Lượng muối đã tan',free,'mol'],['Muối rắn',solid,'mol'],
      ...[[plus,a],[minus,b]].flatMap(([ion,j])=>[['Nồng độ '+ion,c*j,'mol/L'],[ion+' trong dung dịch',free*j,'mol'],[ion+' trong tinh thể',solid*j,'mol']])]
  }
})
const controls=[
  {k:'salt',name:'Muối',of:salts.map(([n],i)=>[i,i===4?n+' (tự chọn Ksp)':n]),at:1},
  {k:'water',name:'Nước',min:250,max:1000,step:25,at:600,unit:'mL'},
  {k:'dose',name:'Số phần muối',min:0,max:60,step:1,at:30,full:true},
  {k:'power',name:'Ksp của M₃X₂',min:-23,max:-13,step:.25,at:-18,fmt:x=>num(10**x),show:v=>v.salt===4,full:true},
  {name:'Thêm 5 phần',do:(m,v)=>{v.dose=Math.min(60,v.dose+5)},off:(m,v)=>v.dose===60},
  {name:'Lấy hết muối',do:(m,v)=>{v.dose=0;m.free=0}},
  {text:(m,v)=>{const d=bath(v)
    return 'Một phần '+d.name+' ứng với '+amount(d.unit)+' mol. Tổng cộng '+amount(d.n)+' mol. Hình vẽ làm tròn theo phần, mỗi dấu chỉ một nhóm ion.'}},
  {text:(m,v)=>v.salt===3?'Với NaCl đậm đặc, dùng tích nồng độ gần đúng từ độ tan 6,1 mol/L.':'Khi còn chất rắn ở cân bằng, Q = Ksp. Hãy thêm nước rồi giảm thể tích bằng cách cho nước bay hơi.'}
]
function bead(g,x,y,pos,r){
  if(pos)g.circle(x,y,r,{fill:C.blue})
  else g.rect(x-r,y-r,2*r,2*r,{fill:C.green,r:r*.22})
  g.line(x-r*.53,y,x+r*.53,y,{width:1.5,color:C.paper})
  if(pos)g.line(x,y-r*.53,x,y+r*.53,{width:1.5,color:C.paper})
}
function draw(g,m,v){
  const {name,plus,minus,a,b,K,Q,s,c,free,solid,status,unit}=info(m,v),w=g.w,h=g.h
  const W=w*.49,L=14,R=W-10,B=h-45,T=B-(B-56)*v.water/1000
  g.text(name+'   ·   '+status,14,19,{bold:true,size:16})
  g.rect(L,T,R-L,B-T,{fill:C.sky})
  g.line(L,T,R,T,{color:C.blue,width:1.5})
  for(let i=1;i<=4;i++){
    const y=B-(B-56)*i/4
    g.line(L,y,L+11,y,{color:C.soft,width:1.5})
  }
  const n=Math.round(free/unit),k=(v.dose-n)*(a+b),cols=Math.floor((R-L-14)/10)
  const size=Math.min(10,(B-T)*.46/Math.max(1,Math.ceil(k/cols))),base=B-size*Math.ceil(k/cols)
  for(let i=0;i<k;i++){
    const x=(L+R)/2+(i%cols-(cols-1)/2)*size,y=B-(Math.floor(i/cols)+.5)*size
    bead(g,x,y,i%(a+b)<a,.47*size)
  }
  const N=n*(a+b),r=Math.min(7,Math.max(2.5,Math.sqrt((base-T)*(R-L)/Math.max(1,N))*.28))
  for(let i=0;i<N;i++){
    const x=L+14+(R-L-26)*((i*.618034)%1)+4*Math.sin(i+2*m.t)
    const y=(base+T)/2+Math.max(0,(base-T)/2-r-2)*Math.sin(i*11.6+m.t*(.4+i%7*.08))
    bead(g,x,y,i%(a+b)<a,r)
  }
  g.path([[L,42],[L,B],[R,B],[R,42]],{color:C.soft,width:3})
  g.text(num(v.water)+' mL',L+4,T-11,{color:C.soft})
  bead(g,L+10,B+22,true,8);g.text(plus,L+24,B+22)
  bead(g,W/2+12,B+22,false,8);g.text(minus,W/2+26,B+22)
  const x=W+6,y=i=>21+i*(h-47)/11
  const line=(i,label,val,color=C.ink)=>{
    g.text(label,x,y(i),{color});g.text(val,w-14,y(i),{align:'right',bold:true,color})}
  const term=(j,ion)=>(j>1?j+' ':'')+ion
  g.text(name+' (r) ⇌ '+term(a,plus)+' + '+term(b,minus),x,y(0),{bold:true,max:w-x-10})
  line(1,'Ksp',amount(K));line(2,'Q',amount(Q));line(3,'s (mol/L)',amount(s))
  g.line(x,y(3.55),w-14,y(3.55),{color:C.line,width:1})
  g.text('Trong dung dịch (mol/L)',x,y(4.25),{bold:true})
  line(5.35,plus,amount(a*c),C.blue);line(6.35,minus,amount(b*c),C.green)
  g.line(x,y(7),w-14,y(7),{color:C.line,width:1})
  g.text('Lượng muối (mol)',x,y(7.7),{bold:true})
  line(8.8,'Đã tan',amount(free));line(9.8,'Còn rắn',amount(solid))
  g.text('Q = ['+plus+']'+['','','²','³'][a]+' ['+minus+']'+['','','²','³'][b],x,y(11),{color:C.soft})
}
own({slug:'soluble-salts',version:'1.0.0',screens:[{name:'Độ tan và tích số tan',time:true,auto:true,part:64,
  model,draw,controls,keep:['t','free'],dt:1/40,changed(m,v,k){
    if(k==='salt')Object.assign(m,model(v))
    if(k==='dose')m.free=Math.min(m.free,bath(v).n)
  }}]})
})()
