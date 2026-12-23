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
// Where the pen would be after t milliseconds. It goes on along an arc, since a hand turns evenly along its way
// however fast it moves, and slows down as it was slowing down, but never runs backwards.
const LINE=1.2,SPUR=.8,BEND=1.1,TIGHT=.16,HALT=.5
function arc({last,vx,vy,ax,ay},unit){
  const v=Math.hypot(vx,vy),along=2*(vx*ax+vy*ay)/v,pull=along*(along<0?LINE:SPUR),most=TIGHT/unit
  const k=Math.min(most,Math.max(-most,2*(vx*ay-vy*ax)/v**3*BEND)),until=pull<0?-v/pull*HALT:Infinity
  return {k,length(t){t=Math.min(t,until);return v*t+pull*t*t/2},at(s){
    const a=k*s,flat=Math.abs(a)<1e-4,x=flat?s:Math.sin(a)/k,y=flat?0:(1-Math.cos(a))/k
    return [last[0]+(x*vx-y*vy)/v,last[1]+(x*vy+y*vx)/v]
  }}
}
// How far off the same method would have been a moment ago, as a share of the way gone since
function miss(trace,unit){
  const now=trace.at(-1);let i=trace.length-2
  while(i>0&&now[2]-trace[i][2]<AHEAD*.75)i--
  const f=i>0&&fit(trace,i)
  if(!f)return .3
  const t=now[2]-f.last[2],moved=Math.hypot(now[0]-f.last[0],now[1]-f.last[1])
  if(t>AHEAD*2||!moved||!(f.vx||f.vy))return Infinity
  const way=arc(f,unit),[x,y]=way.at(way.length(t))
  return Math.hypot(x-now[0],y-now[1])/moved
}
// trace: [x,y,time in ms], oldest first. reach: longest tail, still: slowest speed per ms worth predicting,
// unit: the size of a pixel of the screen
export function predict(trace,reach=Infinity,still=0,unit=1){
  const pts=thin(trace),f=pts.length>2&&fit(pts,pts.length-1)
  if(!f||!(Math.hypot(f.vx,f.vy)>still))return []
  // Sure of it, the tail reaches all the way; unsure, less than half; and a pen that jumps about gets none
  const {last,span}=f,off=miss(pts,unit),within=v=>Math.min(1,Math.max(0,v)),sure=within(1.4-2.8*off)**2
  const ahead=Math.min(AHEAD,span)*(.45*within(2.6-1.3*off)*(1-sure)+sure)
  // Never run further ahead than the pen itself has just moved, nor far round a corner
  let gone=0
  for(let i=pts.length-1;i>0&&last[2]-pts[i-1][2]<=AHEAD;i--)gone+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
  const way=arc(f,unit),far=Math.min(reach,gone*(.9+.1*sure),way.length(ahead),1.7/Math.abs(way.k))
  if(!(far>.2*unit))return []
  return Array.from({length:STEPS},(_,i)=>way.at(far*(i+1)/STEPS))
}
