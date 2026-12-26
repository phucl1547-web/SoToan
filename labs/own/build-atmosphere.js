;(()=>{
const {C,num,next}=kit,sigma=5.670374419e-8,gases=['CH₄','CO₂','H₂O','N₂','O₂']
// Một lớp xám cân bằng tức thời với mặt đất, phát đều hai phía.
// ε = 1 − exp(−Στ). C dT/dt = S − (1 − ε/2)σT⁴. Nhiệt dung quy ước để tăng tốc.
// Hai chùm thử độc lập với cân bằng nhiệt. Mỗi lần hấp thụ phát lại một phôtôn.
function absorption(v){return -Math.expm1(-(.8*v.a+1.4*v.b+2*v.c)/100)}
function model(v){
  return {T:(v.S/sigma)**.25,seed:'573',tick:0,counts:[[0,0,0,0],[0,0,0,0]],rays:[],
    balance(v){
      const e=absorption(v),surface=sigma*this.T**4,down=surface*e/2
      return {e,down,out:surface-down,eq:(v.S/(sigma*(1-e/2)))**.25}
    },
    step(dt,v){
      const {e,out}=this.balance(v),rng={seed:+this.seed}
      this.T+=dt*(v.S-out)/10;this.tick++
      if(this.tick%3===0)for(const i of [0,1]){
        if(v.beam!==2&&i!==v.beam)continue
        const hit=i===1&&next(rng)<e,dir=hit&&next(rng)<.5?-1:1,c=this.counts[i]
        c[0]++;c[hit?2:1]++;if(hit)c[3]++
        this.rays.push([i,next(rng),0,hit,dir])
      }
      this.seed=String(rng.seed)
      for(const p of this.rays)p[2]+=dt
      this.rays=this.rays.filter(p=>p[2]<1)
    },
    read(v){
      const s=this.balance(v)
      return [['Nhiệt độ mặt đất',this.T,'K'],['Nhiệt độ cân bằng',s.eq,'K'],['Hấp thụ hồng ngoại',100*s.e,'%'],['Năng lượng đến',v.S,'W/m²'],['Thoát ra ngoài',s.out,'W/m²'],['Phát xuống đất',s.down,'W/m²'],
        ...this.counts.flatMap((c,i)=>c.map((n,j)=>[(i?'Hồng ngoại':'Nhìn thấy')+' · '+['phát','qua','hấp thụ','phát lại'][j],n,'phôtôn']))]
    }}
}
const controls=[{k:'beam',name:'Chùm thử hướng lên',at:2,of:[[2,'Cả hai'],[0,'Nhìn thấy'],[1,'Hồng ngoại']]},
 {title:'Lượng khí (thang quy ước)'},
 ...gases.map((name,i)=>({name,k:'abcde'[i],min:0,max:100,step:1,at:[5,30,40,80,20][i]})),
 {k:'S',name:'Bức xạ tới đã trừ phản xạ',at:240,min:150,max:350,step:5,unit:'W/m²'},
 {name:'Chỉ giữ N₂ và O₂',do(m,v){v.a=v.b=v.c=0;clear(m)}},
 {name:'Đếm lại',do:clear},
 {text:(m,v)=>{const s=m.balance(v);return 'Nhiệt độ cân bằng '+num(s.eq,1)+' K. Lớp khí phát xuống '+num(s.down,1)+' W/m². Đổi hỗn hợp sẽ đếm lại.'}},
 {text:'Mô hình đơn giản một lớp, bỏ qua đối lưu và mây. Hệ số hấp thụ giả định, thời gian rút ngắn. Lớp khí phát hồng ngoại đều lên và xuống. Hai chùm thử chỉ dùng để đếm, kết quả tính ngay khi phát.'}]
function clear(m){m.counts=[[0,0,0,0],[0,0,0,0]];m.rays=[]}
function draw(g,m,v){
  const {w,h}=g,s=m.balance(v),T=51,B=h-125,Y=(T+B)/2
  g.text('Mặt đất   '+num(m.T,1)+' K',13,17,{bold:true,size:17})
  g.text('Hấp thụ hồng ngoại   '+num(100*s.e,1)+' %',w-12,17,{align:'right',bold:true})
  g.text('Đến '+num(v.S)+' W/m²     ·     Thoát ra '+num(s.out,1)+' W/m²',13,39)
  g.rect(12,T,w-24,B-T,{fill:C.wash,r:8})
  g.rect(12,Y-27,w-24,54,{fill:C.sky})
  g.rect(12,B,w-24,10,{fill:C.ground,r:3})
  for(let i=0;i<5;i++){
    const n=v['abcde'[i]],x=12+(i+.5)*(w-24)/5
    if(n){
      g.text(gases[i],x,Y-10,{align:'center',bold:true,halo:null})
      for(let k=0;k<Math.ceil(n/10);k++)g.circle(x+(k-4.5)*6,Y+12,2.5,{fill:C.soft})
    }
  }
  for(const [i,f,u,hit,dir] of m.rays){
    const x=w*(.08+.5*i+.34*f),y=B-(B-T)*(u<=.5?u:.5+(u-.5)*dir)
    if(!i)g.circle(x,y,4,{fill:C.amber,color:C.paper})
    else if(u>.5&&hit)g.arrow(x,y+dir*6,x,y-dir*6,{color:C.violet,width:2.5})
    else g.path([[x-4,y+5],[x+4,y],[x-4,y-5]],{color:C.red,width:2.5})
  }
  g.text('● Nhìn thấy ↑',w*.25,B+25,{align:'center',color:C.amber,bold:true})
  g.text('› Hồng ngoại ↑     ↕ Phát lại',w*.75,B+25,{align:'center',color:C.red,bold:true})
  const cols=[.14,.36,.52,.71,.9]
  ;[['Phôtôn','Phát','Qua','Hấp thụ','Phát lại'],['Nhìn thấy',...m.counts[0]],['Hồng ngoại',...m.counts[1]]].forEach((row,j)=>{
    if(j===0)g.rect(10,B+41,w-20,25,{fill:C.faint,r:4})
    row.forEach((x,i)=>g.text(typeof x==='number'?num(x,0):x,w*cols[i],B+54+j*26,{align:'center',bold:!j}))
  })
}
own({slug:'build-atmosphere',version:'1.0.0',screens:[{name:'Khí quyển một lớp',model,controls,draw,time:true,auto:true,part:66,dt:1/60,keep:['T','seed','tick','counts','rays'],
 changed(m,v,k){if(k!=='S')clear(m)}}]})
})()
