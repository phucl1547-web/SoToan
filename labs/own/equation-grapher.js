// Tính trực tiếp từng số hạng. Δ = b² − 4ac, đỉnh I(−b/2a, −Δ/4a).
// Các hệ số là bội của 1/2. Xét riêng a = 0 và hàm hằng, không tìm nghiệm từ điểm ảnh.
;(()=>{
const {C,num,clamp,nice}=kit
const value=({a,b,c},x)=>(a*x+b)*x+c
const row=(v,x)=>[x,v.a*x*x,v.b*x,v.c,value(v,x)]
function features({a,b,c}){
  if(!a)return {roots:b?[-c/b]:[],all:!b&&!c}
  const D=b*b-4*a*c,h=-b/(2*a),k=-D/(4*a),r=Math.sqrt(Math.max(0,D))/(2*Math.abs(a))
  return {D,vertex:[h,k],roots:D<0?[]:D===0?[h]:[h-r,h+r]}
}
function equation({a,b,c}){
  let s=''
  for(const [k,x] of [[a,'x²'],[b,'x'],[c,'']]){
    if(!k)continue
    s+=(s?k<0?' − ':' + ':k<0?'−':'')+(x&&Math.abs(k)===1?'':num(Math.abs(k)))+x
  }
  return 'y = '+(s||'0')
}
const model=v=>({saved:[],features,value,
  table(v){return [-2,-1,0,1,2].map(i=>row(v,v.x+i/2))},
  read(v){
    const {D,vertex,roots,all}=features(v)
    return [['Hàm số',equation(v)],['ax²',v.a*v.x*v.x],['bx',v.b*v.x],['y',value(v,v.x)],['Số nghiệm thực',all?'Vô số':roots.length],
      ...roots.map((x,i)=>['Nghiệm '+(i+1),x]),
      ...(vertex?[['Biệt thức Δ',D],['Hoành độ đỉnh',vertex[0]],['Tung độ đỉnh',vertex[1]]]:[]),
      ...this.table(v).map(([x,,,,y])=>['y khi x = '+num(x),y]),
      ...this.saved.map(s=>['Đồ thị đã lưu',equation(s)])]
  }
})
const controls=[
  ...['a','b','c'].map((k,i)=>({k,name:'Hệ số '+k,min:-5,max:5,step:.5,at:[1,-2,-3][i]})),
  {k:'x',name:'Hoành độ x',min:-4,max:4,step:.5,at:2},
  ...['ax²','bx','c'].map((name,j)=>({k:'term'+j,name:'Vẽ thêm '+name,at:j===0})),
  {k:'points',name:'Đỉnh và nghiệm',at:true},
  {name:'Lưu để so sánh',do:(m,{a,b,c})=>{m.saved=[{a,b,c}]}},
  {name:'Xoá đường đã lưu',do:m=>{m.saved=[]},off:m=>!m.saved.length},
  {name:'Cho a = b = c = 0',do:(m,v)=>{v.a=v.b=v.c=0}},
  {text:'Kéo điểm trên đồ thị hoặc thay đổi x để dịch bảng. Các đường nét đứt cho thấy từng số hạng. Trục tung tự điều chỉnh theo giá trị hàm số.'}
]
function summary(v){
  const {D,vertex,roots,all}=features(v)
  const first=vertex?'I('+num(vertex[0],3)+'; '+num(vertex[1],3)+')    Δ = '+num(D):v.b?'Đường thẳng':'Hàm hằng'
  const last=all?'Mọi x đều là nghiệm':!roots.length?'Vô nghiệm thực':roots.length===1&&D===0?'Nghiệm kép '+num(roots[0],3):'x = '+roots.map(x=>num(x,3)).join(' và ')
  return first+'     ·     '+last
}
function draw(g,m,v){
  const w=g.w,h=g.h,wide=h>500,tableH=wide?186:139,dy=(tableH-6)/6
  const lines=[{name:'y',color:C.blue,width:3,f:x=>value(v,x)}]
  const terms=[['ax²',C.green,[7,4]],['bx',C.violet,[2,4]],['c',C.amber,[9,3,2,3]]]
  terms.forEach(([name,color,dash],i)=>{if(v['term'+i])lines.push({name,color,dash,f:x=>row(v,x)[i+1]})})
  if(m.saved.length)lines.push({name:'Đã lưu',color:C.soft,dash:[12,6],f:x=>value(m.saved[0],x)})
  g.text(equation(v),13,17,{bold:true,size:18,color:C.blue})
  if(m.saved.length)g.text('Đã lưu   '+equation(m.saved[0]),w-13,17,{align:'right',color:C.soft})
  const L=49,R=w-20,T=36+g.legend(lines,14,43,w-24),B=h-tableH-46
  const vals=[-2,2]
  for(const l of lines)for(let i=-100;i<=100;i++)vals.push(l.f(i/20))
  const lo=Math.min(...vals),hi=Math.max(...vals),pad=(hi-lo)*.09
  const X=x=>L+(R-L)*(x+5)/10,Y=y=>B-(B-T)*(y-lo+pad)/(hi-lo+2*pad)
  const sy=nice(hi-lo,(B-T)/31)
  for(let i=-5;i<=5;i++){
    g.line(X(i),T,X(i),B,{color:i?C.faint:C.steel,width:i?1:1.7})
    g.text(num(i),X(i),B+12,{align:'center',color:C.soft})
  }
  for(let y=Math.ceil(lo/sy)*sy;y<=hi+1e-8;y+=sy){
    g.line(L,Y(y),R,Y(y),{color:y?C.faint:C.steel,width:y?1:1.7})
    g.text(num(y),L-7,Y(y),{align:'right',color:C.soft})
  }
  g.text('x',R+11,B+12,{bold:true});g.text('y',X(0)+12,T+6,{bold:true})
  for(const l of [...lines].reverse())g.path(Array.from({length:241},(_,i)=>{
    const x=i/24-5;return [X(x),Y(l.f(x))]
  }),l)
  const {vertex,roots}=features(v)
  if(v.points){
    if(vertex&&Math.abs(vertex[0])<=5){
      const [a,b]=vertex
      g.line(X(a),T,X(a),B,{color:C.steel,dash:[3,5],width:1.3})
      g.rect(X(a)-5,Y(b)-5,10,10,{fill:C.orange,color:C.paper})
    }
    for(const x of roots)if(Math.abs(x)<=5)g.circle(X(x),Y(0),5,{color:C.green,fill:C.paper,width:2.5})
  }
  const px=X(v.x),py=Y(value(v,v.x)),move=x=>{v.x=clamp(Math.round(x*2)/2,-4,4)}
  g.line(px,py,px,B,{color:C.blue,dash:[3,4],width:1.4})
  g.circle(px,py,9,{fill:C.blue,color:C.paper,width:2.5})
  g.grip('point',px,py,{name:'Điểm trên đồ thị',r:22,value:'x = '+num(v.x)+', y = '+num(value(v,v.x),3),
    move:x=>move((x-L)*10/(R-L)-5),by:(dx,dy)=>move(v.x+(dx-dy)/2)})
  g.text(v.points?summary(v):'x = '+num(v.x)+'    y = '+num(value(v,v.x),3),w/2,B+34,{align:'center',max:w-20})
  const table=[['x','ax²','bx','c','y'],...m.table(v)]
  table.forEach((r,i)=>{
    const top=h-tableH+dy*i
    if(!i||i===3)g.rect(10,top,w-20,dy,{fill:i?C.sky:C.wash,r:4})
    r.forEach((z,j)=>g.text(i?num(z,3):z,10+(w-20)*(j+.5)/5,top+dy/2,{align:'center',bold:!i||i===3||j===4,color:j===4?C.blue:C.ink,halo:null}))
  })
}
own({slug:'equation-grapher',version:'1.0.0',screens:[{name:'Đồ thị và bảng giá trị',part:67,controls,model,keep:['saved'],draw}]})
})()
