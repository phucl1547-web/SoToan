;(()=>{
const {C,num,clamp,next}=kit,N=20,R=8.314462618,M=[.004,.028],names=['Nhẹ','Nặng']
// Cột khí lí tưởng đẳng nhiệt cao 10 km. p=cRT, c ∝ exp(−Mgh/RT).
// Lấy mẫu bằng hàm phân phối ngược. Pha tuần hoàn giữ phân bố đều,
// chuyển động minh họa giữa các lần đo không phải quỹ đạo phân tử.
const fold=x=>1-Math.abs(1-x%2)
function model(v){
  const rng={seed:95},gas=M.map((mass,i)=>{
    const z=mass*v.g*10000/(R*v.T),b=-Math.expm1(-z),mean=i?v.heavy:v.light
    const dots=Array.from({length:mean*12},()=>[2*next(rng),2*next(rng),(.16+.8*next(rng))*Math.sqrt(v.T/300*M[0]/mass),.1+next(rng)])
    return {dots,mean,z,b,base:mean*(z?z/b:1)}
  })
  return {gas,tick:0,count:[Array(N).fill(0),Array(N).fill(0)],
    profile(i,h){const a=gas[i],c=a.base*Math.exp(-a.z*h/10);return {c,p:c*R*v.T/1000}},
    sample(i,j){const c=this.tick?this.count[i][j]*N/(12*this.tick):this.profile(i,(j+.5)/2).c;return {c,p:c*R*v.T/1000}},
    altitude(i,d){const a=gas[i],u=fold(d[0]+this.tick*d[2]/30);return a.z?-Math.log1p(-a.b*u)/a.z:u},
    step(){
      this.tick++
      for(let i=0;i<2;i++)for(const d of gas[i].dots)this.count[i][Math.min(N-1,Math.floor(this.altitude(i,d)*N))]++
    },
    read(v){
      const j=Math.floor(2*v.h),a=this.sample(0,j),b=this.sample(1,j)
      return [['Số lần đo',this.tick],['Áp suất lớp khí',a.p+b.p,'kPa'],['Mật độ mol',a.c+b.c,'mol/m³'],
        ...[a,b].flatMap((s,i)=>[[names[i]+' · mật độ',s.c,'mol/m³'],[names[i]+' · áp suất',s.p,'kPa'],[names[i]+' · áp suất đáy',this.profile(i,0).p,'kPa']])]
    }}
}
const controls=[{k:'g',name:'Gia tốc g',at:20,min:0,max:60,step:.2,unit:'m/s²'},
 {k:'T',name:'Nhiệt độ',at:300,min:180,max:600,step:5,unit:'K'},
 {k:'light',name:'Khí nhẹ (4 g/mol)',at:15,min:0,max:30,step:1,unit:'mol/m³'},
 {k:'heavy',name:'Khí nặng (28 g/mol)',at:15,min:0,max:30,step:1,unit:'mol/m³'},
 {k:'h',name:'Độ cao lớp đo',at:2.25,min:.25,max:9.75,step:.5,unit:'km'},
 {k:'what',name:'Đồ thị theo độ cao',at:'p',of:[['p','Áp suất'],['c','Mật độ mol']]},
 {text:(m,v)=>[0,1].map(i=>{const a=m.sample(i,Math.floor(v.h*2));return names[i]+'  '+num(a.p)+' kPa, '+num(a.c)+' mol/m³'}).join('\n')},
 {text:'Khí lí tưởng đẳng nhiệt. Hai thanh khí đặt mật độ mol trung bình. Mỗi dấu là một mẫu cân bằng, chuyển động chỉ để minh họa. Đổi khí, g hoặc nhiệt độ để đo lại.'},
 {text:'Kéo vạch ngang để đo trong lớp dày 0,5 km. Chấm và ô vuông là trung bình các lần đo. Đường tính theo p = p₀ exp(−Mgh/RT).'}]
function draw(g,m,v){
  const w=g.w,h=g.h,l=36,r=w*.35,T=57,B=h-51,Y=z=>B-(B-T)*z/10,j=Math.floor(v.h*2),y=Y(v.h)
  const a=m.sample(0,j),b=m.sample(1,j),key=v.what
  g.text('Lớp '+num(v.h)+' km    ·    '+num(a.p+b.p)+' kPa    ·    '+num(a.c+b.c)+' mol/m³',12,17,{bold:true})
  g.text(m.tick?num(m.tick,0)+' lần đo':'Dự đoán',w-10,17,{align:'right'})
  g.rect(l,T,r-l,B-T,{fill:C.wash,color:C.steel})
  const L=r+54,D=w-L-18,top=Math.max(1,...[0,1].flatMap(i=>[m.profile(i,0)[key],...m.count[i].map((_,j)=>m.sample(i,j)[key])]))*1.05,X=u=>L+D*u/top
  g.text('h (km)',10,39,{color:C.soft})
  for(let i=0;i<=10;i+=2){
    g.text(num(i),l-8,Y(i),{align:'right'})
    g.line(l,Y(i),X(top),Y(i),{color:C.faint,width:1})
  }
  g.legend([{name:'● Nhẹ',color:C.blue},{name:'■ Nặng',dash:[5,4],color:C.orange}],L,39,D)
  g.line(L,T,L,B,{color:C.steel});g.line(L,B,X(top),B,{color:C.steel})
  for(let i=0;i<=4;i++)g.text(num(top*i/4,1),X(top*i/4),B+14,{align:'center'})
  g.text(key==='p'?'Áp suất (kPa)':'Mật độ mol (mol/m³)',L+D/2,B+36,{align:'center'})
  g.rect(l,Y(v.h+.25),w-l-13,(B-T)/20,{fill:C.teal,alpha:.13})
  for(let i=0;i<2;i++){
    const color=i?C.orange:C.blue
    function dot(x,y,d){if(i)g.rect(x-d,y-d,2*d,2*d,{fill:color});else g.circle(x,y,d,{fill:color})}
    for(const d of m.gas[i].dots)dot(l+4+fold(d[1]+d[3]*m.tick/30)*(r-l-8),Y(10*m.altitude(i,d)),2.4)
    g.path(Array.from({length:101},(_,k)=>[X(m.profile(i,k/10)[key]),Y(k/10)]),{color,dash:i?[6,4]:[],width:2.5})
    if(m.tick)for(let j=0;j<N;j++)dot(X(m.sample(i,j)[key]),Y((j+.5)/2),3.5)
  }
  g.line(l,y,r+18,y,{color:C.green,width:3})
  g.circle(r+19,y,13,{fill:C.green});g.text('↕',r+19,y,{align:'center',color:C.paper,halo:null})
  g.grip('layer',r+19,y,{axis:'y',name:'Lớp đo áp suất',value:num(v.h)+' km',move:(x,y)=>{v.h=clamp(Math.floor((B-y)/(B-T)*20)*.5+.25,.25,9.75)},by:(x,y)=>{v.h=clamp(v.h-.5*y,.25,9.75)}})
}
own({slug:'gas-gravity',version:'1.0.0',screens:[{name:'Khí trong trọng trường',model,controls,draw,part:65,keep:['tick','count'],time:true,dt:1/30,auto:true,
 changed(m,v,k){if(k!=='what'&&k!=='h')Object.assign(m,model(v))}}]})
})()
