import {trace,pattern} from './figures.js'
import {paint,tone} from './ground.js'
export const shapes={
  tri:'Tam giác',right:'Vuông',equal:'Đều',quad:'Tứ giác',rect:'Chữ nhật',square:'Hình vuông',diamond:'Hình thoi',trap:'Hình thang',para:'Bình hành',pent:'Ngũ giác',hex:'Lục giác',circle:'Tròn',ellipse:'Elip',axes:'Trục Oxy',
  pyr3:'Chóp tam giác',pyr4:'Chóp tứ giác',pyr6:'Chóp lục giác',cube:'Lập phương',box:'Hộp chữ nhật',prism3:'Lăng trụ 3',prism5:'Lăng trụ 5',prism6:'Lăng trụ 6',frustum:'Chóp cụt',cylinder:'Trụ',cone:'Hình nón',sphere:'Hình cầu'
}
export const is3=t=>Object.keys(shapes).indexOf(t)>=14
const tau=2*Math.PI
const ring=(n,y,r=1)=>Array.from({length:n},(_,i)=>[r*Math.cos(tau*i/n),y,r*Math.sin(tau*i/n)])
const polygons={
  tri:[[.41,.09],[.05,.9],[.95,.9]],right:[[.1,.08],[.1,.91],[.91,.91]],quad:[[.23,.1],[.9,.21],[.8,.93],[.06,.78]],
  diamond:[[.5,.06],[.96,.5],[.5,.94],[.04,.5]],trap:[[.3,.1],[.69,.1],[.96,.9],[.04,.9]],
  para:[[.28,.1],[.95,.1],[.72,.9],[.05,.9]],rect:[[.06,.08],[.94,.08],[.94,.92],[.06,.92]]
}
export function makeGeo(type,x,y,w,color='#24426a'){
  const solid=is3(type),o={kind:'geo',type,x,y,w,h:w*(solid?1:type==='ellipse'?.61:['tri','right','rect','quad','para','trap','diamond'].includes(type)?.72:1),color,solid,yaw:.55,pitch:-.34,labels:type==='axes',marks:true,aux:[],pts:[],faces:[],names:[]}
  if(!solid){
    let n={equal:3,pent:5,hex:6}[type]||4
    o.pts=structuredClone(polygons[type]||polygons.rect)
    if(type==='square')o.pts=[[.08,.08],[.92,.08],[.92,.92],[.08,.92]]
    if(['equal','pent','hex'].includes(type))o.pts=Array.from({length:n},(_,i)=>[.5+.43*Math.sin(tau*i/n),.5-.43*Math.cos(tau*i/n)])
    if(['circle','ellipse','axes'].includes(type))o.pts=[[.5,.5]]
    o.names=[...(o.pts.length===1?'O':'ABCDEF'.slice(0,o.pts.length))]
  }else if(type==='sphere'){
    o.pts=[[0,0,0]];o.names=['O']
  }else{
    const n=+(type.at(-1))||(['cone','cylinder'].includes(type)?48:4)
    const apex=type.startsWith('pyr')||type==='cone',r=type==='cube'?.94:1
    const height=type==='box'?.44:type==='cube'?r/Math.sqrt(2):.72
    let base=ring(n,height,r)
    if(type==='box')base=base.map(([x,y,z])=>[x,y,z*.77])
    o.pts=base.concat(apex?[[0,-1,0]]:base.map(([x,y,z])=>[x*(type==='frustum'?.51:1),-y,z*(type==='frustum'?.51:1)]))
    o.faces=[base.map((_,i)=>i)]
    if(!apex)o.faces.push(base.map((_,i)=>i+n))
    for(let i=0;i<n;i++){
      let j=(i+1)%n
      o.faces.push(apex?[i,j,n]:[i,j,j+n,i+n])
    }
    if(n<12)o.names=o.pts.map((_,i)=>i<n?'ABCDEF'[i]:apex?'S':'ABCDEF'[i-n]+'′')
    else {o.round=true;o.names=Array(o.pts.length).fill('');if(apex)o.names[n]='S'}
  }
  return o
}
const avg=a=>a[0].map((_,k)=>a.reduce((v,p)=>v+p[k],0)/a.length)
const sub=(a,b)=>a.map((v,k)=>v-b[k])
const add=(a,b)=>a.map((v,k)=>v+b[k])
const mul=(a,k)=>a.map(v=>v*k)
const dot=(a,b)=>a.reduce((v,t,i)=>v+t*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export function view(o){
  let a=Math.cos(o.yaw),b=Math.sin(o.yaw),c=Math.cos(o.pitch),d=Math.sin(o.pitch)
  return [[a,0,-b],[-b*d,c,-a*d],[b*c,d,a*c]]
}
export function movePoint(o,i,dx,dy){
  if(!o.solid){o.pts[i][0]+=dx/o.w;o.pts[i][1]+=dy/o.h;return}
  let [u,v]=view(o)
  o.pts[i]=add(o.pts[i],mul(add(mul(u,dx),mul(v,dy)),1/(o.w*.32)))
}
export const commands={mid:['Trung điểm',2],join:['Nối điểm',2],foot:['Vuông góc',3],parallel:['Song song',3],meet:['Giao điểm',4],centroid:['Trọng tâm',3]}
export function mesh(o){
  // Flat figures are measured on the paper, where right angles are right even if the frame is not square
  let p=o.solid?o.pts.slice():o.pts.map(q=>[q[0]*o.w,q[1]*o.h]),names=o.names.slice(),edges=[],faces=[],helpers=[],still=new Set()
  // Extra points of a sketch may lie outside the solid, so only its faces say where the middle is
  const rot=view(o),center=avg(o.faces.length?[...new Set(o.faces.flat())].map(i=>p[i]):p)
  if(o.solid){
    let list=new Map()
    o.faces.forEach(f=>{
      let [a,b,c]=f.map(i=>p[i]),norm=cross(sub(b,a),sub(c,a))
      let front=dot(norm,sub(a,center))*dot(norm,rot[2])>1e-7
      if(front)faces.push(f)
      f.forEach((i,k)=>{
        const j=f[(k+1)%f.length],id=Math.min(i,j)+'-'+Math.max(i,j)
        const pair=list.get(id)||[i,j,true,false]
        if(front)pair[2]=false
        else pair[3]=true
        list.set(id,pair)
      })
    })
    edges=[...list.values()].filter(([i,j,h,b])=>!o.round||Math.abs(j-i)===1||Math.abs(j-i)===47||(!h&&b))
  }else if(p.length>1)edges=p.map((_,i)=>[i,(i+1)%p.length,false])
  for(const act of o.aux){
    const {mode,ids}=act,[i,j,k,l]=ids,[a,b,c,d]=ids.map(i=>p[i])
    let point=null
    if(mode==='join'){helpers.push([i,j]);continue}
    if(!ids.some(i=>!p[i])){
      if(mode==='mid')point=avg([a,b])
      if(mode==='on'){point=add(a,mul(sub(b,a),act.t));still.add(p.length)}
      if(mode==='centroid')point=avg([a,b,c])
      if(mode==='parallel')point=add(a,sub(c,b))
      if(mode==='foot'){
        let v=sub(c,b)
        if(dot(v,v)>1e-10)point=add(b,mul(v,dot(sub(a,b),v)/dot(v,v)))
      }
      if(mode==='meet'){
        let u=sub(b,a),v=sub(d,c),r=sub(c,a),den=dot(u,u)*dot(v,v)-dot(u,v)**2
        if(Math.abs(den)>1e-9){
          let t=(dot(r,u)*dot(v,v)-dot(r,v)*dot(u,v))/den
          let s=(t*dot(u,v)-dot(r,v))/dot(v,v)
          let q=add(a,mul(u,t))
          if(Math.hypot(...sub(q,add(c,mul(v,s))))<1e-6)point=q
        }
      }
    }
    if(mode==='parallel'||mode==='foot')helpers.push([i,p.length])
    names.push(act.name);p.push(point)
  }
  // Lines drawn across a solid show when they lie in a face that can be seen
  const level=(f,i)=>{const [a,b,c]=f.map(k=>p[k]),n=cross(sub(b,a),sub(c,a));return Math.abs(dot(n,sub(p[i],a)))<.04*Math.hypot(...n)}
  for(const [i,j,dash] of o.wires||[])if(p[i]&&p[j])edges.push([i,j,o.faces.length?!faces.some(f=>level(f,i)&&level(f,j)):dash])
  const project=q=>o.solid?[o.w*(.5+.32*dot(q,rot[0])),o.h*(.5+.32*dot(q,rot[1]))]:q
  return {points:p.map(q=>q&&project(q)),edges,faces,helpers,names,still,center:project(center)}
}
// Ready-made figures get a width that suits their size until one is set
export const thickness=o=>o.size||o.pen||Math.max(1.4,o.w/150)
export function geometry(c,o,select=false,picks=[]){
  const {points:p,edges,faces,helpers,names,still,center}=mesh(o)
  const {w,h,type}=o,color=paint(c,o.color)
  c.save();c.strokeStyle=color;c.fillStyle=color;c.lineJoin='round';c.lineCap='round';c.lineWidth=thickness(o)
  function line(i,j,dash){
    if(!p[i]||!p[j])return
    c.setLineDash(!dash?[]:o.pen&&(o.type==='sketch'||dash!==true)?pattern({dash:dash===true?'dash':dash,size:o.pen}):[6,6]);c.beginPath();c.moveTo(...p[i]);c.lineTo(...p[j]);c.stroke()
  }
  if(o.size){
    // Drawn by dragging, see figures.js
    trace(c,o);if(o.fill)c.fill()
    c.setLineDash(pattern(o)||[]);c.stroke();c.setLineDash([])
  }else if(['circle','ellipse','sphere'].includes(type)){
    c.beginPath();c.ellipse(w/2,h/2,w*.425,h*.425,0,0,tau);c.stroke()
    if(type==='sphere'){
      for(let i=0;i<2;i++){
        c.setLineDash(i?[5,5]:[]);c.beginPath();c.ellipse(w/2,h/2,w*.425,h*.425*Math.abs(Math.sin(o.pitch)),0,i*Math.PI,(i+1)*Math.PI);c.stroke()
      }
      c.setLineDash([]);c.beginPath();c.moveTo(w/2,h/2);c.lineTo(w/2+w*.425*Math.cos(o.yaw),h/2+h*.425*Math.sin(o.yaw));c.stroke()
    }
  }else if(type==='axes'){
    c.beginPath();c.moveTo(w*.04,h/2);c.lineTo(w*.96,h/2);c.lineTo(w*.93,h/2-5);c.moveTo(w*.96,h/2);c.lineTo(w*.93,h/2+5)
    c.moveTo(w/2,h*.96);c.lineTo(w/2,h*.04);c.lineTo(w/2-5,h*.07);c.moveTo(w/2,h*.04);c.lineTo(w/2+5,h*.07);c.stroke()
    c.font='italic 18px Georgia';c.fillText('x',.94*w,h/2+21);c.fillText('y',w/2+13,h*.06)
  }else{
    if(o.solid&&!o.round)for(const f of faces){
      c.beginPath();f.forEach(i=>c.lineTo(...p[i]));c.closePath();c.globalAlpha=.045+(f[0]%3)*.025;c.fill();c.globalAlpha=1
    }
    for(const [i,j,d] of edges){const own=o.tint?.[Math.min(i,j)+'-'+Math.max(i,j)];c.strokeStyle=own?paint(c,own):color;line(i,j,d)}
  }
  c.strokeStyle=paint(c,'#de6244');c.lineWidth=Math.max(1.5,o.pen?o.pen*.88:w/170)
  for(const [i,j] of helpers)line(i,j,true)
  c.setLineDash([]);c.font='italic '+Math.min(25,Math.max(15,w*.064))+'px Georgia'
  c.textAlign='center';c.textBaseline='middle'
  p.forEach((v,i)=>{
    if(!v||!names[i])return
    let [x,y]=v,th=Math.atan2(y-center[1],x-center[0])
    if(i>=o.pts.length||names[i]==='O')th=-.82
    c.fillStyle=i>=o.pts.length?tone('#d95334'):color
    // A constructed point keeps its dot when names are hidden, or it could not be seen at all
    if(o.labels||o.marks&&i>=o.pts.length&&!still.has(i)){c.beginPath();c.arc(x,y,3.2,0,tau);c.fill()}
    if(o.labels){
      c.fillText(names[i],x+17*Math.cos(th),y+17*Math.sin(th))
    }
    if(select&&p.length>1){
      c.fillStyle=picks.includes(i)?'#ff974a':'#fff';c.strokeStyle=i<o.pts.length?'#087c72':'#dc704c';c.lineWidth=2*select
      c.beginPath();c.arc(x,y,6*select,0,tau);c.fill();c.stroke()
    }
  })
  c.restore()
}
