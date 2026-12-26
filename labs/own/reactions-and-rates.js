// Phản ứng sơ cấp trong bình trộn đều, thể tích không đổi. Các chất và mức năng lượng là giả định.
// dξ/dt = k₊[A][BC] − k₋[AB][C], k = 20 exp(−Ea/RT). Dùng một biến ξ để bảo toàn từng nguyên tố.
;(()=>{
const {C,num,rk4,push,clamp}=kit
const sets=[['ABC',9,-4],['XYZ',12,3],['MNP',7,0]]
const names=i=>{const [a,b,c]=sets[i][0];return [a,b+c,a+b,c]}
const equation=i=>{const [a,b,c,d]=names(i);return a+' + '+b+' ⇌ '+c+' + '+d}
const pick=(k,name,at)=>({k,name,at,of:sets.map((s,i)=>[i,equation(i)]),most:2})
function law(i,T){
  const [,E,D]=sets[i],RT=.008314*T
  return {f:20*Math.exp(-E/RT),r:20*Math.exp((D-E)/RT),K:Math.exp(-D/RT)}
}
const mix=(v,x)=>[v.a-x,v.b-x,v.c+x,v.d+x]
function speed(v,k,x){
  const [a,b,c,d]=mix(v,x)
  return k.f*a*b-k.r*c*d
}
function equilibrium(v,k){
  let lo=-Math.min(v.c,v.d),hi=Math.min(v.a,v.b)
  for(let j=0;j<55;j++){
    const x=(lo+hi)/2
    if(speed(v,k,x)>0)lo=x
    else hi=x
  }
  return (lo+hi)/2
}
const trial=v=>({t:0,x:[0,0],log:[[0,v.c,v.c]],
  step(dt,v){
    const ks=[law(v.one,v.T),law(v.two,v.U)]
    this.x=rk4((_,z)=>z.map((x,j)=>speed(v,ks[j],x)),this.t,this.x,dt)
    this.t+=dt
    push(this.log,[this.t,...this.x.map(x=>v.c+x)],.1,301)
  },
  read(v){
    const rows=[['Thời gian',this.t,'s']]
    ;[v.one,v.two].forEach((i,j)=>{
      const k=law(i,j?v.U:v.T),s=(j+1)+' · ',n=names(i)
      rows.push([s+'Tốc độ ban đầu',speed(v,k,0),'mol/(L·s)'],[s+'Tốc độ phản ứng',speed(v,k,this.x[j]),'mol/(L·s)'],
        [s+'K',k.K],[s+n[2]+' ở cân bằng',v.c+equilibrium(v,k),'mol/L'],
        ...mix(v,this.x[j]).map((q,l)=>[s+n[l],q,'mol/L']))
    })
    return rows
  }
})
const controls=[pick('one','Thí nghiệm 1',0),pick('two','Thí nghiệm 2',1),
  ...['T','U'].map((k,j)=>({k,name:'Nhiệt độ '+(j+1),min:250,max:550,step:10,at:300,unit:'K'})),
  {title:'Nồng độ ban đầu cho cả hai bình'},
  ...['a','b','c','d'].map((k,j)=>({k,name:['Chất thứ nhất','Chất thứ hai','Sản phẩm 1','Sản phẩm 2'][j],min:0,max:1.5,step:.1,at:j<2?1:0,unit:'mol/L'})),
  {text:(m,v)=>[v.one,v.two].map((i,j)=>{
    const [,E,D]=sets[i],k=law(i,j?v.U:v.T)
    return (j+1)+'. Eₐ thuận '+num(E)+' kJ/mol, ΔE = '+num(D)+' kJ/mol, K = '+num(k.K,3)+'.'
  }).join('\n')},
  {text:'Đổi điều kiện để bắt đầu lại. Độ dốc ban đầu của đường nồng độ sản phẩm 1 là tốc độ ban đầu. Thử cùng một phản ứng ở hai nhiệt độ.'}]
function charts(g,m,v){
  const w=g.w,H=g.h,wide=H>430,dy=wide?33:24,x=[14,.52*w,.77*w,w-15],end=Math.max(10,m.t)
  const row=(items,y,bold=false)=>items.forEach((a,j)=>g.text(a,x[j],y,{align:j===0?'left':j===3?'right':'center',bold}))
  row(['Phản ứng','v₀ (mol/(L·s))', 'Hiện tại','Cân bằng'],18,true)
  const lines=[v.one,v.two].map((i,j)=>{
    const k=law(i,j?v.U:v.T),color=j?C.violet:C.blue,dash=j?[8,5]:undefined,y=18+(j+1)*dy
    g.line(14,y,35,y,{color,dash,width:3})
    row(['       '+(j+1)+'. '+equation(i),num(speed(v,k,0),3),num(v.c+m.x[j],3),num(v.c+equilibrium(v,k),3)],y)
    return {name:(j+1)+' · '+names(i)[2],color,dash,i:j+1,pts:m.log,end:true}
  })
  const y=27+2*dy
  g.line(12,y,w-12,y,{color:C.line,width:1})
  const top=y+10,bottom=wide?96:54
  g.graph({box:[10,top,w-21,H-top-bottom],x:[Math.max(0,end-30),end],y:[0,Math.max(.1,v.c+Math.min(v.a,v.b))*1.04],
    title:'Nồng độ sản phẩm 1 (mol/L)',lines,xname:'t (s)',digits:3})
  ;[v.one,v.two].forEach((i,j)=>{
    const ns=names(i),z=mix(v,m.x[j]),Y=H-bottom+(j+.5)*bottom/2
    g.text((j+1)+'    '+z.map((a,l)=>ns[l]+' '+num(a,3)).join('    ·    ')+'   mol/L',14,Y,{max:w-28})
  })
}
// Chuyển động minh hoạ theo toạ độ phản ứng chuẩn hoá, không mô phỏng góc va chạm hay dao động liên kết.
// U tăng và giảm tuyến tính. Mỗi đoạn có gia tốc không đổi, thời gian được phóng đại.
function state(v,t){
  const [,peak,D]=sets[v.kind],L=v.reverse?D:0,R=v.reverse?0:D,h=peak-L
  const u=Math.sqrt(2*v.energy),pass=v.energy>=h,b=Math.sqrt(2*Math.max(0,v.energy-h))
  const t1=(u-b)/h,a=pass?peak-R:h,dt=Math.max(0,t-t1)
  const q=t<t1?u*t-h*t*t/2:pass?1+b*dt+a*dt*dt/2:v.energy/h-a*dt*dt/2
  const z=clamp(q,0,2),s=v.reverse?2-z:z,U=s<=1?s*peak:peak+(s-1)*(D-peak)
  return {s,U,kinetic:Math.max(0,L+v.energy-U),pass,done:t>=t1&&(q<=0||q>=2),h}
}
const shot=v=>({t:0,
  step(dt,v){this.t+=dt;if(state(v,this.t).done)return false},
  read(v){const q=state(v,this.t)
    return [['Năng lượng hoạt hoá',q.h,'kJ/mol'],['Thế năng',q.U,'kJ/mol'],['Động năng',q.kinetic,'kJ/mol'],
      ['Cơ năng',q.U+q.kinetic,'kJ/mol'],['Kết quả',result(q)]]}
})
const result=q=>q.done?q.pass?'Đã đổi liên kết':'Bật trở lại':'Đang xét va chạm'
function collision(g,m,v){
  const q=state(v,m.t),w=g.w,H=g.h,h=.38*H,mid=w/2,[letters,E,D]=sets[v.kind],z=q.s/2
  g.text(equation(v.kind),14,17,{bold:true,size:16})
  g.text(result(q),w-14,17,{align:'right',bold:true})
  const r=Math.min(22,w*.037),Y=h*.55,X=[mid-2*r-(1-z)**3*w*.32,mid,mid+2*r+z**3*w*.32]
  for(let j=0;j<2;j++)if(X[j+1]-X[j]<3.4*r)g.line(X[j],Y,X[j+1],Y,{color:C.ink,width:7,dash:Math.abs(z-.5)<.1?[4,4]:undefined})
  X.forEach((x,j)=>{g.circle(x,Y,r,{fill:[C.blue,C.green,C.violet][j]});g.text(letters[j],x,Y,{bold:true,color:C.paper,align:'center',halo:null,size:16})})
  g.text('Động năng '+num(q.kinetic)+'    +    Thế năng '+num(q.U)+'    =    '+num(q.U+q.kinetic)+' kJ/mol',mid,h-12,{align:'center'})
  g.graph({box:[12,h+4,w-26,H-h-10],x:[0,2],y:[Math.min(-1,D-1),Math.max(E,q.U+q.kinetic)+2],
    title:'Năng lượng (kJ/mol)     ·     Eₐ = '+num(q.h)+' kJ/mol',xname:'Tiến trình phản ứng',xticks:false,
    lines:[{name:'Thế năng',color:C.blue,f:s=>s<1?s*E:E+(s-1)*(D-E)},{name:'Cơ năng',color:C.green,dash:[6,4],f:()=>q.kinetic+q.U}],
    marks:[{x:q.s,y:q.U,color:C.orange}]})
}
own({slug:'reactions-and-rates',version:'1.0.0',screens:[
  {name:'So sánh tốc độ',model:trial,controls,time:true,auto:true,part:69,dt:1/100,keep:['t','x','log'],
    changed(m,v){Object.assign(m,trial(v))},draw:charts},
  {name:'Va chạm',time:true,part:64,dt:1/120,rate:.35,hop:.05,model:shot,keep:['t'],draw:collision,
    restart:(m,v)=>state(v,m.t).done,changed(m){m.t=0},
    controls:[pick('kind','Phản ứng',0),{k:'reverse',name:'Xét chiều nghịch',at:false},
      {k:'energy',name:'Động năng tới',min:1,max:20,step:.5,at:11,unit:'kJ/mol',full:true},
      {text:'Nhấn Chạy để cho các hạt va chạm trực diện. Động năng tới phải ít nhất bằng năng lượng hoạt hoá để vượt đỉnh. Dùng Bước để theo dõi từng giai đoạn.'}]}
]})
})()
