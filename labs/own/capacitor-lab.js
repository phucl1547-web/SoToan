;(()=>{
const {C,num,clamp}=kit
// Hai phần song song, bỏ qua hiệu ứng mép. Dùng mm², mm, pF, pC, pJ.
// Trong phần có điện môi, E bản = D/ε₀ và E phân cực = −P/ε₀.
function geometry(v){
  const k=[v.k,2.1,3.5,5][v.mat],bare=.0088541878128*v.A/v.d,f=v.insert/100
  return {k,bare,f,c:bare*(1+(k-1)*f)}
}
function slab(v){
  return {held:geometry(v).c*v.V,
    state(v){
      const {c,k,f,bare}=geometry(v),q=v.on?c*v.V:this.held,u=q/c,E=1000*u/v.d
      return {c,k,f,q,u,W:q*u/2,bound:-bare*f*(k-1)*u,E,free:f?k*E:E,pol:f?(1-k)*E:0}
    },
    read(v){
      const s=this.state(v)
      return [['Điện dung',s.c,'pF'],['Bản trên',s.q,'pC'],['Bản dưới',-s.q,'pC'],['Mặt trên điện môi',s.bound,'pC'],['Hiệu điện thế',s.u,'V'],['Năng lượng',s.W,'pJ'],['Hằng số điện môi',s.k],['Điện trường do bản',s.free,'V/m'],['Điện trường phân cực',s.pol,'V/m'],['Điện trường tổng hợp',s.E,'V/m']]
    }}
}
const volts={k:'V',name:'Điện áp nguồn',min:-12,max:12,step:.1,unit:'V',at:6}
const dielectric={name:'Điện môi',model:slab,keep:['held'],part:65,
  changed(m,v,k){if(v.on||k==='on')m.held=geometry(v).c*v.V},
  controls:[{k:'on',at:true,name:'Nối với nguồn'}, {...volts,show:v=>v.on},
    {k:'insert',name:'Phần lấp đầy',at:45,min:0,max:100,step:1,unit:'%'},
    {k:'mat',name:'Tấm điện môi',at:3,of:[[1,'Teflon'],[2,'Giấy'],[3,'Thủy tinh'],[0,'Tự chọn']]},
    {k:'k',name:'Hằng số κ',at:4,min:1,max:12,step:.1,show:v=>!v.mat},
    {k:'A',name:'Diện tích bản',at:400,min:100,max:900,step:10,unit:'mm²'},
    {k:'d',name:'Khoảng cách',at:3,min:1,max:8,step:.1,unit:'mm'},
    {k:'charge',at:1,name:'Điện tích',of:[[2,'Tất cả'],[1,'Phần dư'],[0,'Ẩn']]},
    {k:'field',name:'Vẽ vectơ điện trường',at:true},
    {text:(m,v)=>{const s=m.state(v);return 'Mặt trên tấm có điện tích phân cực '+num(s.bound)+' pC. '+(v.on?'Nguồn giữ nguyên hiệu điện thế.':'Ngắt nguồn nên điện tích mỗi bản giữ nguyên.')}},
    {text:'Kéo nút tròn để trượt tấm. Bỏ qua hiệu ứng mép. Số dấu điện tích chỉ để minh họa. Chọn chiều dương hướng xuống.'}],
  draw(g,m,v){
    const s=m.state(v),w=g.w,h=g.h,L=65,D=(w-104)*(.32+.17*Math.sqrt(v.A/900)),R=L+D,X=R-D*s.f,
      mid=(h-48)/2,gap=82+(h-286)*v.d/8,T=mid-gap/2,B=mid+gap/2
    g.text('C = '+num(s.c)+' pF     U = '+num(s.u)+' V',12,17,{bold:true})
    g.text('W = '+num(s.W)+' pJ',w-12,17,{align:'right',bold:true})
    g.path([[L,T-11],[30,T-11],[30,mid-19]],{color:C.soft})
    g.path([[L,B+11],[30,B+11],[30,mid+19]],{color:C.soft})
    if(v.on){g.rect(9,mid-20,42,40,{fill:C.ink,r:6});g.text(num(v.V)+' V',30,mid,{max:39,align:'center',color:C.paper,halo:null})}
    else g.line(30,mid-19,12,mid+8,{color:C.orange,width:3})
    g.rect(X,T,D,gap,{color:C.teal,fill:C.sky,r:3})
    const mark=(x,y,sign)=>{if(sign)g.text(sign>0?'+':'−',x,y,{color:sign>0?C.red:C.blue,bold:true,align:'center',halo:null,size:16})}
    for(const j of [1,-1]){
      const y=mid-j*(gap/2+11)
      g.rect(L,y-10,D,20,{fill:C.faint,color:C.steel,r:4})
      if(v.charge){
        for(let x=L+10;x<R-5;x+=20)mark(x,y,j*s.q)
        for(let x=X+10;x<R-5;x+=20)mark(x,y+j*23,j*s.bound)
        if(v.charge===2)for(let x=X+16;x<X+D-10;x+=30)mark(x,mid-j*10,x<R&&s.bound?j*s.bound:-j)
      }
    }
    g.text('Q = '+num(s.q)+' pC',L,T-35,{bold:true})
    g.text('κ = '+num(s.k)+'   ·   '+num(v.insert)+' %',X+D/2,B+36,{align:'center'})
    const bx=X+D
    g.circle(bx,mid,16,{fill:C.green,color:C.paper,width:2})
    g.text('↔',bx,mid,{size:18,align:'center',color:C.paper,halo:null})
    g.grip('slab',bx,mid,{name:'Trượt tấm điện môi',value:num(v.insert)+' %',move:x=>{v.insert=clamp(Math.round(100*(R+D-x)/D),0,100);if(v.on)m.held=geometry(v).c*v.V}})
    g.text((s.f?'Trong điện môi':'Trong chân không')+'  ·  E (V/m)',12,h-65,{bold:true})
    ;[s.free,s.pol,s.E].forEach((e,i)=>{
      const x=12+i*w/3,a=18*e/Math.max(1,Math.abs(s.free))
      if(v.field)g.arrow(x+6,h-32-a,x+6,h-32+a,{width:2.5,color:[C.blue,C.orange,C.green][i]})
      g.text(['Do bản','Phân cực','Tổng'][i],x+24,h-42)
      g.text(num(e,1),x+24,h-20,{bold:true})
    })
  }}
// Cây mạch. Mắc nối tiếp chia điện áp theo 1/C, mắc song song cùng điện áp.
const configs=[0,['s',0,1],['p',0,1],['s',0,1,2],['p',0,1,2],['p',['s',0,1],2],['s',['p',0,1],2]]
function network(v){
  const rows=[]
  function build(a){
    if(typeof a==='number')return {c:v['c'+a],i:a}
    const children=a.slice(1).map(build),series=a[0]==='s',sum=children.reduce((s,b)=>s+(series?1/b.c:b.c),0)
    return {children,series,c:series?1/sum:sum}
  }
  function solve(b,u){
    Object.assign(b,{u,q:u*b.c,W:.5*b.c*u*u})
    if(b.children)for(const a of b.children)solve(a,b.series?b.q/a.c:u)
    else rows[b.i]=b
  }
  const root=build(configs[v.type]);solve(root,v.V)
  return {root,rows}
}
const circuit={name:'Ghép tụ',part:62,keep:[],model:()=>({network,read(v){
  const {rows,root}=network(v)
  return [...rows,root].flatMap((b,i)=>[['Điện dung',b.c,'pF'],['Điện áp',b.u,'V'],['Điện tích',b.q,'pC'],['Năng lượng',b.W,'pJ']].map(([name,x,u])=>[name+(i===rows.length?' tương đương':' tụ '+(i+1)),x,u]))
}}),controls:[{k:'type',name:'Cách mắc',at:5,of:['Một tụ','Hai tụ nối tiếp','Hai tụ song song','Ba tụ nối tiếp','Ba tụ song song','(1 nối tiếp 2) // 3','(1 // 2) nối tiếp 3'].map((s,i)=>[i,s])},volts,
 ...[2,3,6].map((at,i)=>({k:'c'+i,name:'Điện dung C'+(i+1),min:.5,max:12,step:.5,at,unit:'pF',show:v=>i===0||v.type>=(i===1?1:3)})),
 {text:'Dấu // chỉ cách mắc song song. Tụ lí tưởng, ban đầu chưa tích điện. Q tính trên bản bên trái.'}],
 draw(g,m,v){
   const {root,rows}=network(v),w=g.w,H=g.h-160
   function branch(b,l,r,y,d){
     const x=(l+r)/2,n=b.children?.length
     if(!n){
       g.line(l,y,x-6,y);g.line(x+6,y,r,y)
       for(const s of [-6,6])g.line(x+s,y-14,x+s,y+14,{width:4,color:C.blue})
       g.text('C'+(b.i+1),x+14,y-12,{bold:true})
     }else if(b.series)b.children.forEach((a,i)=>branch(a,l+(r-l)*i/n,l+(r-l)*(i+1)/n,y,d))
     else{
       for(const z of [l,r])g.line(z,y-d*(n-1)/2,z,y+d*(n-1)/2)
       b.children.forEach((a,i)=>branch(a,l,r,y+d*(i-(n-1)/2),d))
     }
   }
   const y=H/2,d=Math.min(84,(H-54)/2)
   branch(root,32,w-32,y,d)
   g.path([[32,y],[15,y],[15,H],[w-15,H],[w-15,y],[w-32,y]],{color:C.soft})
   g.rect(w/2-52,H-15,104,30,{fill:C.ink,r:6});g.text('+   '+num(v.V)+' V   −',w/2,H,{align:'center',color:C.paper,halo:null})
   ;[['Tụ','C (pF)','U (V)','Q (pC)','W (pJ)'],...[...rows,root].map((b,i)=>[i<rows.length?'C'+(i+1):'C tương đương',...[b.c,b.u,b.q,b.W].map(x=>num(x,3))])].forEach((row,i)=>{
     const t=H+36+i*26
     if(i%2===0)g.rect(7,t-12,w-14,24,{fill:C.wash})
     row.forEach((s,j)=>g.text(s,w*(j+.5)/5,t,{max:w/5-6,align:'center',bold:!i||i>rows.length}))
   })
 }}
own({slug:'capacitor-lab',version:'1.0.0',screens:[dielectric,circuit]})
})()
