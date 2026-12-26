// Hai trạng thái trong bể nhiệt. Cùng hệ số tiền hàm mũ, bỏ qua tương tác giữa các hạt.
// k = ν exp(−Ea/RT). Tích phân đúng xác suất đổi trạng thái sau dt của chuỗi Markov hai trạng thái.
// Vị trí trong mỗi ngăn và quỹ đạo rời đỉnh chỉ minh hoạ chuyển động nhiệt.
;(()=>{
const {C,num,next,push}=kit,R=.008314
function rates(v){
  const f=12*Math.exp(-v.peak/(R*v.T)),b=12*Math.exp((v.delta-v.peak)/(R*v.T))
  return {f,b,K:f/b,p:f/(f+b)}
}
function model(v){
  const n=v.A+v.B
  return {t:0,seed:'27',side:Array.from({length:n},(_,i)=>+(i>=v.A)),age:Array(n).fill(1),
    mean:v.B,log:[[0,v.A,v.B,v.B]],
    count(){return this.side.reduce((a,b)=>a+b,0)},
    step(dt,v){
      const {f,b,p}=rates(v),q=-Math.expm1(-(f+b)*dt),rng={seed:+this.seed}
      this.mean+=(n*p-this.mean)*q
      for(let i=0;i<n;i++){
        if(next(rng)<q*(this.side[i]?1-p:p)){this.side[i]^=1;this.age[i]=0}
        else this.age[i]=Math.min(1,this.age[i]+dt)
      }
      this.seed=String(rng.seed);this.t+=dt
      const B=this.count()
      push(this.log,[this.t,n-B,B,this.mean],.1,241)
    },
    read(v){
      const B=this.count(),{f,b,K,p}=rates(v)
      return [['Thời gian',this.t,'s'],['Số hạt A',n-B,'hạt'],['Số hạt B',B,'hạt'],['Tổng',n,'hạt'],
        ['Hằng số thuận',f,'s⁻¹'],['Hằng số nghịch',b,'s⁻¹'],['Hằng số cân bằng K',K],
        ['Số hạt B trung bình ở cân bằng',n*p,'hạt'],['Tốc độ thuận',f*(n-B),'hạt/s'],['Tốc độ nghịch',b*B,'hạt/s']]
    }}
}
const controls=[
  {k:'T',name:'Nhiệt độ',min:220,max:600,step:10,at:300,unit:'K'},
  {k:'peak',name:'Eₐ thuận',min:6,max:16,step:.5,at:9,unit:'kJ/mol'},
  {k:'A',name:'A ban đầu',min:0,max:80,step:1,at:60,unit:'hạt'},
  {k:'B',name:'B ban đầu',min:0,max:80,step:1,at:0,unit:'hạt'},
  {k:'delta',name:'Eʙ − Eᴀ',min:-5,max:5,step:.5,at:-2,unit:'kJ/mol'},
  {k:'theory',name:'Kì vọng của B',at:true},
  {text:(m,v)=>{const {f,b,p}=rates(v),B=m.count()
    return 'Thuận '+num(f*(m.side.length-B))+' hạt/s · Nghịch '+num(b*B)+' hạt/s. Ở cân bằng hoá học, hai tốc độ bằng nhau về trung bình. Số hạt B dao động quanh '+num(p*m.side.length,1)+'.'}},
  {text:'Đổi số hạt ban đầu để làm lại. Thử nâng đỉnh năng lượng rồi so sánh thời gian đạt cân bằng.'}
]
function draw(g,m,v){
  const w=g.w,H=g.h*.49,M=w/2,n=m.side.length,B=m.count(),{p,K}=rates(v)
  g.text('●  A   '+(n-B),14,17,{bold:true,size:17,color:C.blue})
  g.text('A  ⇌  B     K = '+num(K,3),M,17,{align:'center',bold:true})
  g.text('■  B   '+B,w-14,17,{align:'right',bold:true,size:17,color:C.green})
  const Y=e=>H-9-(e+5)*(H-72)/21,top=Y(v.peak)
  g.rect(12,36,w-24,H-44,{fill:C.wash,color:C.line,r:8})
  const floor=[[12,Y(0)],[M-48,Y(0)],[M,top],[M+48,Y(v.delta)],[w-12,Y(v.delta)]]
  g.path([...floor,[w-12,H-8],[12,H-8]],{fill:C.ground})
  g.path(floor,{color:C.soft})
  g.text(num(v.peak)+' kJ/mol',M,top-12,{align:'center',bold:true})
  const time=m.t*Math.sqrt(v.T/300),r=Math.min(5,Math.sqrt((M-80)*(H-90)/Math.max(1,n))*.34)
  m.side.forEach((b,i)=>{
    const d=b?1:-1,u=Math.min(1,m.age[i]*5),f=Y(b?v.delta:0)
    const x=M+d*(55+(M-78)*(.5+.5*Math.sin(i*13.8+time*(.9+i%7*.15))))
    const y=44+(f-52)*(.5+.5*Math.cos(i*4.7+time*(1.6+i%9*.2)))
    const X=M+(x-M)*u,Yp=top-6+(y-top+6)*u-18*Math.sin(Math.PI*u)
    if(b)g.rect(X-r,Yp-r,2*r,2*r,{fill:C.green,r:1})
    else g.circle(X,Yp,r,{fill:C.blue})
  })
  g.text('0',18,Y(0)+11,{halo:null})
  g.text(num(v.delta),w-18,Math.min(H-9,Y(v.delta)+11),{align:'right'})
  const end=Math.max(24,m.t),lines=[{pts:m.log,name:'A',color:C.blue},{pts:m.log,i:2,name:'B',color:C.green,dash:[7,4]}]
  if(v.theory)lines.push({pts:m.log,i:3,name:'B kì vọng',color:C.violet,dash:[2,4]})
  g.graph({box:[12,H+5,w-26,g.h-H-10],x:[end-24,end],y:[0,Math.max(1,n)],xname:'t (s)',title:'Số hạt    ·    B ở cân bằng ≈ '+num(n*p,1),lines})
}
own({slug:'reversible-reactions',version:'1.0.0',screens:[{name:'Phản ứng thuận nghịch',time:true,auto:true,dt:1/40,part:67,
  model,controls,draw,keep:['t','seed','side','age','mean','log'],
  changed(m,v,k){if(k==='A'||k==='B')Object.assign(m,model(v))}
}]})
})()
