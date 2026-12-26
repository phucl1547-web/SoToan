// Hai cốc loãng ở 25 °C. Coi chất tan tan hết, V dung dịch ≈ V nước. NaCl phân li hoàn toàn.
// κ = Σ λᵢ° cᵢ với λ° tính bằng S·cm²/mol và c bằng mol/L, cho κ bằng mS/cm.
// Bỏ qua độ dẫn của nước và tương tác ion. Hình phóng đại minh hoạ, không theo tỉ lệ kích thước.
;(()=>{
const {C,num,TAU}=kit
function cups(v){
  const a=v.salt,b=v.equal?a:v.sugar,c=a/v.volume,d=b/v.volume
  return [{name:'Muối NaCl',n:a,c,particles:2*a,k:50.1*c+76.3*c},
    {name:'Đường C₁₂H₂₂O₁₁',n:b,c:d,particles:b,k:0}]
}
const model=v=>({t:0,step(dt){this.t=(this.t+dt)%3600},cups,
  read(v){
    const [a,b]=cups(v)
    return [['Nồng độ Na⁺',a.c,'mol/L'],['Nồng độ Cl⁻',a.c,'mol/L'],['Nồng độ đường',b.c,'mol/L'],
      ['Ion trong cốc muối',a.particles,'mmol'],['Phân tử đường',b.particles,'mmol'],
      ['Số ion Na⁺',a.n*6.02214076e20,'ion'],['Số ion Cl⁻',a.n*6.02214076e20,'ion'],
      ['Số phân tử đường',b.n*6.02214076e20,'phân tử'],['Độ dẫn điện của cốc muối',a.k,'mS/cm'],['Độ dẫn điện của cốc đường',b.k,'mS/cm']]
  }
})
const controls=[
  {k:'view',name:'Cách quan sát',at:0,of:[[0,'Hai cốc'],[1,'Các hạt'],[2,'Phân tử nước']]},
  {k:'volume',name:'Mỗi cốc',min:250,max:1000,step:50,at:650,unit:'mL'},
  {k:'salt',name:'Muối',min:0,max:12,step:1,at:8,unit:'mmol'},
  {k:'equal',name:'Cùng số mol chất tan',at:true},
  {k:'sugar',name:'Đường',min:0,max:12,step:1,at:8,unit:'mmol',show:v=>!v.equal},
  {name:'Chỉ để lại nước',do:(m,v)=>{v.salt=v.sugar=0}},
  {k:'charges',name:'Điện tích riêng phần của nước',full:true,at:true,show:v=>v.view===2},
  {text:(m,v)=>[
    'Đèn sáng khi có ion chuyển động trong dung dịch. Số đo là độ dẫn điện ước tính ở 25 °C. Bỏ qua độ dẫn điện rất nhỏ của nước tinh khiết.',
    'Mỗi kí hiệu ứng với 1 mmol hạt. Một đơn vị NaCl cho hai ion trái dấu. Phân tử đường giữ nguyên khi tan.',
    'Đầu O của nước mang điện tích âm một phần, hướng về Na⁺. Đầu H hướng về Cl⁻. Các nhóm OH của đường cũng tương tác với nước. Hình chỉ vẽ khung hai vòng của đường.'
  ][v.view]}]
function vessel(g,x,y,w,h,d,v){
  const B=y+h-6,H=(h-61)*v.volume/1000,L=x-w/2,R=x+w/2
  g.rect(L,B-H,w,H,{fill:C.sky});g.line(L,B-H,R,B-H,{color:C.blue,width:1})
  g.path([[L,y+44],[L,B],[R,B],[R,y+44]],{color:C.soft,width:3})
  for(let i=1;i<=4;i++)g.line(L,B-(h-61)*i/4,L+10,B-(h-61)*i/4,{color:C.soft,width:1})
  const Y=y+22
  for(const s of [-1,1]){
    g.path([[x+s*17,Y],[x+s*w*.23,Y],[x+s*w*.23,y+52]],{color:C.soft,width:3})
    g.rect(x+s*w*.23-5,y+48,10,h-66,{fill:C.steel,color:C.soft,r:3})
  }
  if(d.k)g.circle(x,Y,22,{fill:C.orange,alpha:.15+.5*Math.min(1,d.k/4)})
  g.circle(x,Y,16,{fill:d.k?C.orange:C.paper,color:C.ink})
  g.path([[x-9,Y+6],[x-5,Y-6],[x,Y+2],[x+5,Y-6],[x+9,Y+6]],{color:d.k?C.paper:C.ink})
  g.text(d.k?'Sáng':'Tắt',x,y+56,{align:'center',bold:true})
  g.text(num(v.volume)+' mL',x,B-17,{align:'center'})
}
function field(g,x,y,w,h,d,j,t){
  g.rect(x-w/2,y+4,w,h-8,{fill:C.sky,r:12})
  const cols=4,rows=Math.ceil(d.particles/cols),sy=(h-22)/Math.max(rows,1)
  for(let i=0;i<d.particles;i++){
    const X=x+w*((i%cols+.5)/cols-.5)+5*Math.sin(i*4+t)
    const Y=y+11+sy*(Math.floor(i/cols)+.5)+Math.min(6,sy*.14)*Math.cos(t*1.2+i*3.8)
    if(j){
      for(const side of [-1,1])g.circle(X+side*6,Y,9,{color:C.violet,fill:C.paper,width:2.5})
      g.line(X-4,Y,X+4,Y,{color:C.violet,width:3})
    }else{
      const plus=(i+Math.floor(i/4))%2===0,r=Math.min(13,sy*.39)
      if(plus)g.circle(X,Y,r,{fill:C.blue})
      else g.rect(X-r,Y-r,2*r,2*r,{fill:C.green,r:4})
      g.text(plus?'+':'−',X,Y,{size:16,bold:true,align:'center',halo:null,color:C.paper})
    }
  }
  if(!d.n)g.text('Chỉ có nước',x,y+h/2,{align:'center'})
}
function water(g,x,y,angle,r,charges){
  // Góc H–O–H xấp xỉ 104,5°. Trục phân giác hướng từ O về phía hai H.
  for(const a of [angle-.912,angle+.912]){
    const X=x+1.5*r*Math.cos(a),Y=y+1.5*r*Math.sin(a)
    g.line(x,y,X,Y,{color:C.soft,width:3});g.circle(X,Y,.68*r,{fill:C.paper,color:C.soft,width:1})
  }
  g.circle(x,y,r,{fill:C.red})
  if(charges){
    const label=(s,l)=>g.text(s,x+l*Math.cos(angle),y+l*Math.sin(angle),{align:'center',color:C.ink})
    label('δ−',-r-10);label('δ+',2*r+8)
  }
}
function closeup(g,x,y,w,h,d,j,v,t){
  g.rect(x-w/2,y+4,w,h-8,{fill:C.wash,r:12})
  const r=Math.min(11,w/22,h/23),Y=y+h/2
  if(!d.n){
    water(g,x,Y,0,2*r,v.charges);g.text('H₂O',x,Y+4*r,{align:'center'});return
  }
  if(!j){
    for(let i=0;i<2;i++){
      const cy=y+h*(i?.73:.27)
      g.circle(x,cy,20,{fill:i?C.green:C.blue})
      g.text(i?'Cl⁻':'Na⁺',x,cy,{align:'center',bold:true,halo:null,color:C.paper})
      for(let s of [-1,1])water(g,x+s*(w*.275+2*Math.sin(t+i)),cy,(s<0)!==!!i?Math.PI:0,r,v.charges)
    }
  }else{
    // Hai vòng nối qua một nguyên tử oxygen, lược bỏ các nhánh và cấu hình không gian.
    const size=Math.min(w*.155,h*.143)
    for(const s of [-1,1]){
      const n=s<0?6:5,cx=x+s*size*1.62
      const pts=Array.from({length:n},(_,i)=>[cx-s*size*Math.cos(i*TAU/n),Y+size*Math.sin(i*TAU/n)])
      g.path(pts,{close:true,color:C.violet,width:3})
      g.line(...pts[0],x,Y,{color:C.violet,width:3})
      g.text('O',...pts[n-1],{align:'center',bold:true,color:C.red})
      g.text('OH',...pts[2],{align:'center',color:C.violet})
      water(g,cx,Y-size-3.4*r,Math.PI/2,r,false)
    }
    g.text('O',x,Y,{align:'center',bold:true,color:C.red})
    g.text('Phân tử trung hoà',x,y+h-20,{align:'center'})
  }
}
function draw(g,m,v){
  const w=g.w/2,H=g.h,h=H-137
  g.line(w,12,w,H-12,{color:C.line,width:1})
  cups(v).forEach((d,j)=>{
    const x=w*(j+.5),label=(s,y,o)=>g.text(s,x,y,{align:'center',...o})
    label(d.name,19,{bold:true,size:17})
    label(num(d.n)+' mmol   ·   '+num(d.c,4)+' mol/L',43,{color:C.soft})
    const args=[g,x,56,w-34,h,d]
    if(!v.view)vessel(...args,v)
    else if(v.view===1)field(...args,j,m.t)
    else closeup(...args,j,v,m.t)
    label(j?num(d.n)+' mmol phân tử đường':num(d.n)+' mmol Na⁺ + '+num(d.n)+' mmol Cl⁻',H-63)
    label('κ ≈ '+num(d.k,3)+' mS/cm',H-37,{bold:true,size:16,color:j?C.violet:C.blue})
    label(v.view===2?'O lớn · H nhỏ':j?'Không có ion chất tan':d.n?'Có ion tự do':'Chỉ có nước',H-14,{color:C.soft})
  })
}
own({slug:'sugar-and-salt-solutions',version:'1.0.0',screens:[{name:'So sánh hai dung dịch',controls,model,draw,time:true,auto:true,part:64,dt:1/40,keep:['t'],
  changed(m,v,k){if(k==='equal'&&!v.equal)v.sugar=v.salt}
}]})
})()
