;(()=>{
const {C,num,clamp}=kit,RY=13.6
// Độ dài theo bán kính Bohr a₀, năng lượng theo Ry. −u″ + V u = E u.
// Sai phân tâm, hai đầu bằng 0. Đếm dấu trong phân tích LDLᵀ (Sturm)
// để chia đôi tìm từng trị riêng. Lặp ngược có trực giao hóa để tìm hàm riêng.
function solve(V,h,count){
  const n=V.length,b=1/(h*h),D=V.map(x=>2*b+x),low=Math.min(...V),energies=[],waves=[]
  const pivot=x=>Math.abs(x)<1e-15?-1e-15:x
  function below(E){
    let z=D[0]-E,c=+(z<0)
    for(let i=1;i<n;i++){
      z=D[i]-E-b*b/(z===0?-1e-15:z)
      if(z<0)c++
    }
    return c
  }
  const diag=new Float64Array(n)
  for(let j=0;j<count;j++){
    let lo=low,hi=2
    while(below(hi)<=j)hi*=2
    for(let k=0;k<42;k++){
      const mid=(lo+hi)/2
      if(below(mid)<=j)lo=mid;else hi=mid
    }
    const E=(lo+hi)/2,psi=Float64Array.from(V,(_,i)=>Math.sin((i+1)*(j+1)*Math.PI/(n+1))+.015*Math.cos(i*1.31))
    energies.push(E*RY)
    diag[0]=1/pivot(D[0]-E+1e-10)
    for(let i=1;i<n;i++)diag[i]=1/pivot(D[i]-E+1e-10-b*b*diag[i-1])
    for(let k=0;k<3;k++){
      for(let i=1;i<n;i++)psi[i]+=b*diag[i-1]*psi[i-1]
      psi[n-1]*=diag[n-1]
      for(let i=n-2;i>=0;i--)psi[i]=(psi[i]+b*psi[i+1])*diag[i]
      for(const u of waves){
        let s=0
        for(let i=0;i<n;i++)s+=u[i]*psi[i]
        for(let i=0;i<n;i++)psi[i]-=s*h*u[i]
      }
      let q=0
      for(let i=0;i<n;i++)q+=psi[i]*psi[i]
      q=1/Math.sqrt(h*q)
      for(let i=0;i<n;i++)psi[i]*=q
    }
    waves.push(psi)
  }
  return {energies,waves}
}
function compute(mode,v){
  const radial=mode===0&&v.radial===1,N=mode===2?v.N:mode+1,d=v.d||0
  // Cộng thế của hai tâm cho cặp giếng. Với chuỗi, lặp lại ô cơ sở
  // bằng cách lấy thế của tâm gần nhất.
  const centers=Array.from({length:N},(_,i)=>(i-(N-1)/2)*d)
  const right=radial?100:mode===2?N*d/2:mode===1?24+d/2:44,left=radial?0:-right
  const n=Math.ceil((right-left)/(radial?.025:.055))-1,h=(right-left)/(n+1)
  const x=Float64Array.from({length:n},(_,i)=>left+(i+1)*h)
  const V=x.map(t=>{
    if(radial)return -2/t
    const well=a=>-2/Math.hypot(t-a,.5)
    if(mode===2)return well(centers[clamp(Math.floor((t-left)/d),0,N-1)])
    return well(centers[0])+(mode===1?well(centers[1]):0)
  })
  const {energies,waves}=solve(V,h,mode===2?2*N:mode===1?4:5)
  return {x,V,energies,waves,h,N,radial,right}
}
function make(mode,v){
  return {mode,...compute(mode,v),
    inspect(v){
      const count=mode===2?this.N:1,start=count*(v.level-1),band=this.energies.slice(start,start+count)
      const density=new Float64Array(this.x.length)
      for(let j=start;j<start+count;j++)for(let i=0;i<density.length;i++)density[i]+=this.waves[j][i]**2/count
      const norm=density.reduce((s,p)=>s+p,0)*this.h
      this.result={band,density,norm,start}
    },
    read(v){
      const {band,norm}=this.result
      return [['Tích phân mật độ',norm],['Số mức đang xét',band.length],['Năng lượng trung bình',band.reduce((s,a)=>s+a,0)/band.length,'eV'],
        ...(mode===1?[['Độ tách hai mức thấp nhất',this.energies[1]-this.energies[0],'eV']]:[]),
        ...this.energies.map((a,i)=>['E'+(i+1),a,'eV'])]
    }}
}
function change(m,v,k){
  if(!['level','wave'].includes(k))Object.assign(m,compute(m.mode,v))
  m.inspect(v)
}
function draw(g,m,v){
  const {w,h}=g,H=h*.5,{mode,radial,N,result:{start,band,density,norm}}=m,show=v.wave&&mode!==2
  const lim=mode===2?m.right:mode===1?13:radial?Math.min(100,5+2.7*v.level**2):6+1.45*v.level**2
  const x=[radial?0:-lim,lim],pot=[],pts=[],y=show?m.waves[start]:density
  let max=0
  for(let i=0;i<m.x.length;i++)if(Math.abs(m.x[i])<=lim){
    pot.push([m.x[i],m.V[i]*RY]);pts.push([m.x[i],y[i]])
    max=Math.max(max,Math.abs(y[i]))
  }
  const low=mode===1?-76:-58
  const label=mode===2?'Dải '+v.level+'   ·   '+N+' mức':('E'+v.level+' = '+num(band[0],4)+' eV')
  g.text(label,12,16,{bold:true})
  g.text(mode===1?'ΔE₁₂ = '+num(m.energies[1]-m.energies[0],5)+' eV':mode===2?num(band[0],3)+' đến '+num(band.at(-1),3)+' eV':radial?'Ba chiều   ·   ℓ = 0':'Một chiều',w-12,16,{align:'right',bold:true,color:C.green})
  const A=g.graph({box:[10,32,w-24,H-32],x,y:[low,4],xticks:false,title:'Thế năng và các mức năng lượng (eV)',lines:[{pts:pot,color:C.ink,name:'V'}]})
  m.energies.forEach((e,j)=>{
    const on=j>=start&&j<start+band.length
    g.line(A.L,A.Y(e),A.R,A.Y(e),{width:on?2.6:1,color:on?C.orange:C.steel,dash:on?[]:[5,5]})
  })
  if(mode===1){
    const a=A.X(-v.d/2),b=A.X(v.d/2),z=A.Y(-65)
    g.line(a,z,b,z,{color:C.green});g.circle(a,z,4,{fill:C.green})
    g.circle(b,z,10,{fill:C.green});g.text('↔',b,z,{align:'center',color:C.paper,halo:null})
    g.grip('gap',b,z,{name:'Khoảng cách hai tâm',value:num(v.d)+' a₀',move:x=>{const d=clamp(Math.round(20*A.x(x))/10,1.5,10);if(d!==v.d){v.d=d;change(m,v,'d')}},by:a=>{v.d=clamp(v.d+a*.1,1.5,10);change(m,v,'d')}})
  }
  const title=show?(radial?'Hàm xuyên tâm u = rR':'Hàm sóng ψ')+' (a₀⁻¹ᐟ²)':(mode===2?'Mật độ trung bình của dải':radial?'Mật độ theo bán kính |u|²':'Mật độ xác suất |ψ|²')+' (1/a₀)'
  g.graph({box:[10,H+9,w-24,h-H-15],title,x,y:[show?-max*1.1:-max*.08,max*1.1],xname:radial?'r (a₀)':'x (a₀)',lines:[{pts,color:C.blue,area:!show,name:show?'Hàm sóng':'Mật độ'}],digits:4})
}
function screen(mode){
  return {name:['Một giếng','Hai giếng','Nhiều giếng'][mode],part:68,keep:[],model(v){const m=make(mode,v);m.inspect(v);return m},draw,changed:change,
    controls:[
      ...(mode===0?[{k:'radial',name:'Thế Coulomb',at:1,of:[[0,'Một chiều'],[1,'Ba chiều, ℓ = 0']]}]:[
        ...(mode===2?[{k:'N',name:'Số giếng',at:5,min:1,max:10,step:1}]:[]),
        {k:'d',name:'Khoảng cách tâm',at:mode===1?4:7,min:mode===1?1.5:6,max:mode===1?10:12,step:.1,unit:'a₀'}]),
      {k:'level',name:mode===2?'Dải năng lượng':'Mức năng lượng',at:1,min:1,max:[5,4,2][mode],step:1},
      ...(mode===2?[]:[{k:'wave',at:false,name:'Xem hàm sóng thay cho mật độ'}]),
      {text:m=>'Tích phân mật độ = '+num(m.result.norm,5)+'. Đường liền ngang đánh dấu mức đang xét.'},
      {text:m=>m.radial?'V(r) = −2 Ry·a₀/r. Giải cho u(0) = 0, không lấy mẫu tại tâm. So sánh với Eₙ = −13,6/n² eV. Hình cắt phần thế rất sâu.':
        'Một chiều, x tính theo a₀. V(x) = −2 Ry/√(x² + 0,5²) cho mỗi tâm. Làm tròn đáy để thế hữu hạn.'},
      {text:['Giải số trên khoảng hữu hạn.','Cộng thế của hai tâm. Kéo nút để thay đổi khoảng cách.','Chuỗi hữu hạn, mỗi ô dùng thế của tâm gần nhất. Hai đầu có tường vô hạn. Lấy trung bình đều trên các mức trong dải.'][mode]+' 1 Ry = 13,6 eV, a₀ ≈ 0,0529 nm.'},
      {text:m=>'Các mức (eV)   '+(mode===2?m.result.band:m.energies).map(a=>num(a,4)).join('  ·  ')}
    ]}
}
own({slug:'bound-states',version:'1.0.0',screens:[0,1,2].map(screen)})
})()
