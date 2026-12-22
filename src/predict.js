// Predicts where the pen is heading. The result is only ever painted temporarily:
// recorded points are never moved, and the next real sample replaces the tail.
const WINDOW=50,AHEAD=20,STEPS=5,APART=3
// Some pens deliver samples in bursts that share almost the same time, which makes the speed look
// enormous. Keep only the newest sample of each burst.
function thin(trace){
  const out=[]
  for(let i=trace.length-1;i>=0;i--)if(!out.length||out.at(-1)[2]-trace[i][2]>=APART)out.push(trace[i])
  return out.reverse()
}
// Fit p(t)=last+v*t+a*t² to the samples before `end`, favouring the newest
function fit(trace,end){
  const last=trace[end]
  let n=0,s2=0,s3=0,s4=0,x1=0,x2=0,y1=0,y2=0,span=0
  for(let i=end-1;i>=0;i--){
    const t=trace[i][2]-last[2],dx=trace[i][0]-last[0],dy=trace[i][1]-last[1]
    if(t<-WINDOW)break
    const w=(1+t/WINDOW)**2+.02,q=t*t
    n++;span=-t;s2+=w*q;s3+=w*q*t;s4+=w*q*q
    x1+=w*t*dx;x2+=w*q*dx;y1+=w*t*dy;y2+=w*q*dy
  }
  if(n<2||span<6)return null
  const det=s2*s4-s3*s3
  if(n>2&&det>1e-6*s2*s4)return {last,span,vx:(x1*s4-x2*s3)/det,vy:(y1*s4-y2*s3)/det,ax:(x2*s2-x1*s3)/det,ay:(y2*s2-y1*s3)/det}
  return {last,span,vx:x1/s2,vy:y1/s2,ax:0,ay:0}
}
// Would the same method have predicted the current position a moment ago? 1 = yes, 0 = not at all
function trust(trace){
  const now=trace.at(-1);let i=trace.length-2
  while(i>0&&now[2]-trace[i][2]<AHEAD*.75)i--
  const f=i>0&&fit(trace,i)
  if(!f)return .5
  const t=now[2]-f.last[2],moved=Math.hypot(now[0]-f.last[0],now[1]-f.last[1])
  if(t>AHEAD*2||!moved)return 0
  const miss=Math.hypot(f.last[0]+f.vx*t+f.ax*t*t-now[0],f.last[1]+f.vy*t+f.ay*t*t-now[1])
  return Math.min(1,Math.max(0,1.4-miss/moved*1.4))
}
// trace: [x,y,time in ms], oldest first. reach: longest tail, still: slowest speed per ms worth predicting.
export function predict(trace,reach=Infinity,still=0){
  const pts=thin(trace),f=pts.length>2&&fit(pts,pts.length-1)
  if(!f)return []
  const {last,span,vx,vy,ax,ay}=f,speed=Math.hypot(vx,vy)
  if(!(speed>still))return []
  const out=[],ahead=Math.min(AHEAD,span)*trust(pts)
  if(ahead<2)return []
  // Never run further ahead than the pen itself has just moved
  let gone=0
  for(let i=pts.length-1;i>0&&last[2]-pts[i-1][2]<=AHEAD*1.7;i--)gone+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
  reach=Math.min(reach,gone)
  let [px,py]=last,length=0
  for(let i=1;i<=STEPS;i++){
    const t=ahead*i/STEPS
    // Stop at a sharp turn or a halt instead of overshooting the corner
    if((vx+2*ax*t)*vx+(vy+2*ay*t)*vy<=.15*speed*speed)break
    const x=last[0]+vx*t+ax*t*t,y=last[1]+vy*t+ay*t*t
    length+=Math.hypot(x-px,y-py)
    if(length>reach)break
    out.push([x,y]);px=x;py=y
  }
  return out
}
