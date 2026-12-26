;(()=>{
const {C,num,clamp}=kit,letters='abcde',powers=['','x','x²','x³','x⁴']
const value=(a,x)=>a.reduceRight((s,b)=>s*x+b,0)
// Cực tiểu Σ[(y−f(x))/σ]². QR bằng phép quay Givens trên ma trận
// Vandermonde đã dịch và co giãn. Thế ngược rồi đổi về lũy thừa của x.
function fit(data,degree){
  const n=degree+1
  if(data.length<n)return null
  const x=data.map(p=>p[0]),lo=Math.min(...x),hi=Math.max(...x),c=(lo+hi)/2,r=(hi-lo)/2
  if(!r)return null
  const A=data.map(([x,y,s])=>Array.from({length:n},(_,j)=>((x-c)/r)**j/s).concat(y/s))
  for(let j=0;j<n;j++){
    for(let i=j+1;i<A.length;i++){
      const a=A[j],b=A[i],d=Math.hypot(a[j],b[j])
      if(!d)continue
      const u=a[j]/d,v=b[j]/d
      for(let k=j;k<=n;k++){
        const t=u*a[k]+v*b[k];b[k]=u*b[k]-v*a[k];a[k]=t
      }
    }
    if(Math.abs(A[j][j])<1e-11)return null
  }
  const b=Array(n)
  let a=[]
  for(let i=n-1;i>=0;i--){
    let z=A[i][n]
    for(let j=i+1;j<n;j++)z-=A[i][j]*b[j]
    b[i]=z/A[i][i]
    const q=Array(a.length+1).fill(0)
    q[0]=b[i]
    a.forEach((p,j)=>{q[j]-=p*c/r;q[j+1]+=p/r})
    a=q
  }
  return a
}
// r² = 1 − SSE/SST với trọng số 1/σ² như khi tính χ².
function stats(data,a){
  if(!a||!data.length)return null
  let sum=0,w=0,chi=0,sst=0
  for(const [x,y,s] of data){sum+=y/s**2;w+=1/s**2;chi+=((y-value(a,x))/s)**2}
  for(const [,y,s] of data)sst+=((y-sum/w)/s)**2
  const df=data.length-a.length
  return {chi,df,reduced:df>0?chi/df:null,r2:sst>1e-20?1-chi/sst:null}
}
function model(v){
  const m={data:[[-4,4.5,.7],[-3,-2,1],[-2,-3.3,.6],[-1,.4,.8],[0,1.1,.4],[1,2.4,.8],[2,-.4,.7],[3,-1.1,.6],[4,5.5,.9]],pick:4,fit,stats,value,
    update(v){
      this.best=fit(this.data,v.degree)
      this.coef=v.manual?Array.from(letters.slice(0,v.degree+1),k=>v[k]):this.best
      this.s=stats(this.data,this.coef);this.opt=stats(this.data,this.best)
    },
    back(v){this.update(v)},
    select(i,v){
      this.pick=i
      if(i>=0)[v.x,v.y,v.error]=this.data[i]
    },
    add(x,y,v){
      if(this.data.length>=24)return
      this.data.push([x,y,v.error]);this.select(this.data.length-1,v);this.update(v)
    },
    read(v){
      const s=this.s
      return [['Số điểm',this.data.length,'điểm'],['Bậc đa thức',v.degree],['χ²',s?.chi??'Chưa xác định'],['χ² rút gọn',s?.reduced??'Chưa xác định'],['r²',s?.r2??'Chưa xác định'],['χ² nhỏ nhất',this.opt?.chi??'Chưa xác định'],
       ...(this.coef||[]).map((a,i)=>['Hệ số '+letters[i],a])]
    }}
  m.update(v);return m
}
const rounded=(x,min,max)=>Math.round(20*clamp(x,min,max))/20
function equation(a){
  if(!a)return 'Cần thêm điểm có hoành độ khác nhau.'
  return 'y = '+a.map((c,i)=>(i?(c<0?' − ':' + '):c<0?'−':'')+num(Math.abs(c)<1e-12?0:Math.abs(c),5)+powers[i]).join('')
}
const controls=[
 {k:'degree',name:'Bậc đa thức',at:4,of:[1,2,3,4].map(i=>[i,num(i)])},
 {k:'manual',at:false,name:'Cách khớp',of:[[false,'Bình phương tối thiểu'],[true,'Tự chỉnh']]},
 {text:m=>equation(m.coef)},
 ...Array.from(letters,(k,i)=>({k,name:'Hệ số '+k+(i?' của '+powers[i]:''),min:-[10,8,5,2,1][i],max:[10,8,5,2,1][i],step:i<2?.01:.001,digits:3,at:[1,.5,-1,0,.08][i],show:v=>v.manual&&v.degree>=i})),
 {name:'Lấy hệ số tối ưu',off:(m,v)=>!m.best||m.best.some((a,i)=>Math.abs(a)>[10,8,5,2,1][i]),do(m,v){v.manual=true;m.best.forEach((a,i)=>{v[letters[i]]=a});m.update(v)}},
 {text:m=>'χ² nhỏ nhất = '+(m.opt?num(m.opt.chi,5):'–')+'   ·   Bậc tự do = '+(m.s?num(m.s.df):'–')},
 {k:'residual',at:true,name:'Vẽ sai lệch bằng nét đứt'},
 {title:'Điểm đang chọn'},
 ...['x','y','error'].map((k,i)=>({k,name:['Hoành độ x','Tung độ y','Sai số σ'][i],at:[0,1.1,.4][i],min:[-4.5,-8,.1][i],max:[4.5,8,2][i],step:.05,show:(v,m)=>m.pick>=0})),
 {name:'Thêm điểm',off:m=>m.data.length>=24,do(m,v){m.add(0,0,v)}},
 {name:'Xóa điểm chọn',off:m=>m.pick<0,do(m,v){m.data.splice(m.pick,1);m.select(Math.min(m.pick,m.data.length-1),v);m.update(v)}},
 {name:'Xóa hết',do(m,v){m.data=[];m.pick=-1;m.update(v)}},
 {name:'Dữ liệu mẫu',do(m,v){Object.assign(m,model(v));m.select(4,v)}},
 {text:'Chạm vùng trống để thêm điểm. Kéo chấm để dời điểm và kéo nút vuông để chỉnh sai số. Dữ liệu không thứ nguyên, bỏ qua sai số của x.'},
 {text:'Trọng số 1/σ². Chia χ² cho số bậc tự do N − (bậc + 1) khi số này dương. r² = 1 − χ²/Σ[(y − ȳ)/σ]² dùng trung bình có trọng số, có thể âm khi tự chỉnh.'}]
function change(m,v,k){
  if(['x','y','error'].includes(k)&&m.pick>=0)m.data[m.pick]=[v.x,v.y,v.error]
  m.update(v)
}
const fmt=x=>x==null?'–':num(Math.abs(x)<1e-18?0:x,4)
function draw(g,m,v){
  const {w,h}=g,L=42,R=w-28,T=53,B=h-64,X=x=>L+(x+5)*(R-L)/10,Y=y=>T+(10-y)*(B-T)/20
  const xAt=x=>rounded((x-L)/(R-L)*10-5,-4.5,4.5),yAt=y=>rounded(10-(y-T)/(B-T)*20,-8,8)
  m.hit=(x,y)=>{if(x>=L&&x<=R&&y>=T&&y<=B)m.add(xAt(x),yAt(y),v)}
  ;[['χ²',m.s?.chi],['χ² rút gọn',m.s?.reduced],['r²',m.s?.r2]].forEach(([name,x],i)=>{
    g.text(name+' = '+fmt(x),w*(i+.5)/3,20,{align:'center',max:w/3-10,bold:true})
  })
  g.rect(L,T,R-L,B-T,{fill:C.wash,color:C.line})
  for(let x=-4;x<=4;x++){
    g.line(X(x),T,X(x),B,{color:x?C.faint:C.steel,width:x?1:1.5})
    g.text(num(x),X(x),B+14,{align:'center'})
  }
  for(let y=-10;y<=10;y+=2){
    g.line(L,Y(y),R,Y(y),{color:y?C.faint:C.steel,width:y?1:1.5})
    g.text(num(y),L-8,Y(y),{align:'right'})
  }
  g.text('x',R,B+14,{bold:true});g.text('y',L-8,T-15,{bold:true})
  if(m.coef)g.within(L,T,R-L,B-T,()=>{
    const pts=[]
    for(let i=0;i<=400;i++){const x=i/40-5;pts.push([X(x),Y(clamp(value(m.coef,x),-30,30))])}
    g.path(pts,{color:C.blue,width:2.8})
    if(v.residual)for(const [x,y] of m.data)g.line(X(x),Y(y),X(x),Y(clamp(value(m.coef,x),-15,15)),{color:C.orange,width:2.5,dash:[4,4]})
  })
  m.data.forEach(([x,y,e],i)=>{
    const a=X(x),b=Y(y)
    g.line(a,Y(y+e),a,Y(y-e))
    for(const z of [y+e,y-e])g.line(a-6,Y(z),a+6,Y(z))
    if(i===m.pick)g.circle(a,b,11,{color:C.green,width:2.5})
    g.circle(a,b,6,{fill:i===m.pick?C.green:C.ink,color:C.paper})
    g.grip('point'+i,a,b,{name:'Điểm '+(i+1),r:20,tap:()=>m.select(i,v),move:(a,b)=>{
      m.select(i,v);v.x=xAt(a);v.y=yAt(b);change(m,v,'x')
    }})
  })
  if(m.pick>=0){
    const [x,y,e]=m.data[m.pick],a=X(x),b=Y(y+e),d=a+(x>0?-48:48)
    g.line(a,b,d,b,{color:C.green,dash:[3,3]})
    g.rect(d-8,b-8,16,16,{fill:C.green,color:C.paper,r:2})
    g.grip('error',d,b,{axis:'y',r:20,name:'Sai số điểm đã chọn',value:num(e),move:(a,b)=>{
      v.error=rounded(10-(b-T)/(B-T)*20-y,.1,2);change(m,v,'error')
    },by:(a,b)=>{v.error=rounded(e-b*.05,.1,2);change(m,v,'error')}})
    g.text('Điểm '+(m.pick+1)+'    x = '+num(x)+'    y = '+num(y)+' ± '+num(e),12,h-19,{bold:true})
  }else g.text('Chạm đồ thị để thêm điểm',12,h-19)
  g.text(m.best?'N = '+m.data.length:'Chưa đủ hoành độ',w-12,h-19,{align:'right',color:C.soft})
}
own({slug:'quartic-fit',version:'1.0.0',screens:[{name:'Khớp đa thức',part:67,model,draw,controls,changed:change,keep:['data','pick'],tap(m,v,x,y){m.hit?.(x,y)}}]})
})()
