// Removes hand tremor and sensor noise from recorded points [x,y,width].
// Each point moves onto a parabola fitted to its neighbours along the stroke, so loops keep their
// size. The window closes towards both ends: the pen tip always stays exactly where the pen is.
// Returns the smoothed points from index `from` on, and how many points of the stroke are now final.
const COUNT=6
// Use only past samples so the same point has the same radius in every frame.
// Timestamps are transient and never become part of the saved stroke.
export function radiusAt(raw,i,scale,level,times){
  const base=(2+level*8/60)/scale
  if(!times||!i)return base
  let j=i-1
  while(j>0&&i-j<12&&times[i]-times[j]<24)j--
  const dt=times[i]-times[j]
  if(!(dt>=3))return base
  const speed=Math.hypot(raw[i][0]-raw[j][0],raw[i][1]-raw[j][1])*scale/dt
  // Keep small, slow loops local. Fast pen sweeps need a wider spatial window.
  return base*(.88+.46*Math.min(1,speed/1.5))
}
function turn(p,i,left,right){
  const a=p[left],b=p[i],c=p[right]
  const u=b[0]-a[0],v=b[1]-a[1],x=c[0]-b[0],y=c[1]-b[1]
  const length=Math.hypot(u,v)*Math.hypot(x,y)
  return length?(u*x+v*y)/length:1
}
// A single noisy sample can look like a sharp turn. Confirm the change
// against both longer arms before splitting the filter window at a corner.
function corner(raw,i,left,right,reach){
  if(i<=left||i>=right||turn(raw,i,i-1,i+1)>.65)return false
  const distance=j=>Math.hypot(raw[i][0]-raw[j][0],raw[i][1]-raw[j][1])
  let a=i-1,b=i+1
  while(a>left&&distance(a)<reach)a--
  while(b<right&&distance(b)<reach)b++
  return turn(raw,i,a,b)<.55
}
// Samples at or beyond stable are the stabilizer's temporary tail. Include
// them in the fit for display, but never freeze points that depend on them.
export function smooth(raw,radius,from=0,stable=raw.length){
  const options=typeof radius==='object'?radius:null
  const n=raw.length,pts=[];let done=from
  const {scale=1,level=60,times}=options||{}
  if(options&&level===0)return {pts:raw.slice(from).map(p=>p.slice()),done:stable}
  const gap=i=>Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1])
  for(let i=from;i<n;i++){
    const r=options?radiusAt(raw,i,scale,level,times):radius
    const near=[[0,i]];let back=0,front=0,j=i,k=i
    // Fast strokes have sparse samples: reach further, up to twice the radius, for enough of them
    const more=(d,m)=>d<r||m<COUNT&&d<r*2
    while(j>0&&more(back,i-j)){back+=gap(j);near.push([-back,--j])}
    while(k<n-1&&more(front,k-i)){front+=gap(++k);near.push([front,k])}
    // With varying radii only a contiguous settled prefix can be frozen.
    if(i===done&&k<stable&&!more(front,k-i))done=i+1
    let span=Math.min(back,front)
    for(const [d,index] of near){
      if(Math.abs(d)<span&&corner(raw,index,j,k,Math.min(6/scale,r*.7)))span=Math.abs(d)
    }
    const q=fit(raw,i,near,span,Math.min(r*.2,3/scale))
    const mix=Math.min(1,level/60)
    pts.push(mix===1?q:q.map((v,k)=>raw[i][k]+(v-raw[i][k])*mix))
  }
  return {pts,done}
}
function fit(raw,i,near,r,most){
  const [x,y,p]=raw[i]
  let count=0,s0=0,s1=0,s2=0,s3=0,s4=0,x0=0,x1=0,x2=0,y0=0,y1=0,y2=0,w0=0
  for(const [d,j] of near){
    const t=d/r
    if(!(Math.abs(t)<1))continue
    const w=(1-t*t)**2,q=t*t,dx=raw[j][0]-x,dy=raw[j][1]-y
    count++;s0+=w;s1+=w*t;s2+=w*q;s3+=w*q*t;s4+=w*q*q
    x0+=w*dx;x1+=w*t*dx;x2+=w*q*dx;y0+=w*dy;y1+=w*t*dy;y2+=w*q*dy;w0+=w*raw[j][2]
  }
  if(count<4)return [x,y,p]
  const a=s2*s4-s3*s3,b=s2*s3-s1*s4,c=s1*s3-s2*s2,det=s0*a+s1*b+s2*c
  if(!(det>1e-7*s0**3))return [x,y,p]
  const dx=(x0*a+x1*b+x2*c)/det,dy=(y0*a+y1*b+y2*c)/det
  const k=Math.min(1,most/(Math.hypot(dx,dy)||1))
  return [x+dx*k,y+dy*k,w0/s0]
}
// Bezier handles for the segment p[i-1] -> p[i]. They shrink at sharp corners, so corners stay corners.
export function handles(p,i,crisp=true){
  const slope=j=>{
    const a=p[j-1]||p[j],b=p[j],c=p[j+1]||p[j]
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1])
    if(!l&&!m)return [0,0]
    if(!l||!m)return [(c[0]-a[0])/(l+m),(c[1]-a[1])/(l+m)]
    if(crisp&&turn(p,j,j-1,j+1)<.55)return [0,0]
    return [0,1].map(k=>((b[k]-a[k])/l*m+(c[k]-b[k])/m*l)/(l+m))
  }
  const [a,b]=p[i-1],[u,v]=p[i],h=Math.hypot(u-a,v-b)/3,s=slope(i-1),e=slope(i)
  return [a+s[0]*h,b+s[1]*h,u-e[0]*h,v-e[1]*h]
}
