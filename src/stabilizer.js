// Input stabilisation: pen -> preprocessor (dead zone or inertia) -> averaging -> stroke.
// Everything runs on a fixed time grid, so a setting feels the same at 60 Hz and at 240 Hz.
// Such filters trail behind the pen. tail() returns the rest of the way to the pen as if it stopped
// now: it is shown while writing and becomes part of the stroke only when the pen is lifted.
const STEP=4,PAUSE=40,ARM=5
export const averaging={none:'Không',mean:'Trung bình cộng',gauss:'Gauss theo vận tốc'}
export const preprocessors={none:'Không',deadzone:'Vùng chết',inertia:'Quán tính'}
// Slider name: [smallest, largest, default]. Distances are screen pixels, the window is milliseconds.
export const ranges={window:[10,200,60],sigma:[2,40,6],radius:[1,40,2],mass:[1,100,5],drag:[0,100,30]}
export const recommended={avg:'gauss',pre:'inertia',corners:true,...Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,v[2]]))}
// Saved settings may be missing or damaged: keep what is valid, use the recommended value for the rest
export function restore(saved){
  const o={...recommended}
  if(!saved||typeof saved!=='object')return o
  if(Object.hasOwn(averaging,saved.avg))o.avg=saved.avg
  if(Object.hasOwn(preprocessors,saved.pre))o.pre=saved.pre
  if(typeof saved.corners==='boolean')o.corners=saved.corners
  for(const [k,[low,high]] of Object.entries(ranges))if(Number.isFinite(saved[k])&&saved[k]>=low&&saved[k]<=high)o[k]=saved[k]
  return o
}
export const active=o=>o.avg!=='none'||o.pre!=='none'

// Samples of one burst may share a timestamp: spread them over the time since the previous one
export function spread(before,times){
  const n=times.length,end=times[n-1]
  if(!times.some((t,i)=>t-(i?times[i-1]:before)<.5))return times
  const from=Math.min(before,end),span=Math.max(end-from,n)
  return times.map((_,i)=>from+span*(i+1)/n)
}
export function stabilizer(options,scale,x,y,p,t){
  const {avg,pre,corners}=options,count=avg==='none'?1:Math.max(1,Math.round(options.window/STEP))
  const sigma=options.sigma/scale,radius=options.radius/scale,near=.55/scale,arm=ARM/scale
  // Heavier means slower to follow; more drag means less swinging past the pen
  const pull=STEP/(8+options.mass*.9),damp=2*(.6+options.drag*.01)*pull
  let s={x,y,p,vx:0,vy:0,buf:[[x,y,p]],pen:[x,y,p],t,left:0},last=[x,y]
  // Pen samples waiting to be checked for a corner, and those already used
  let queue=[],past=[[x,y,p]],since=Infinity

  // step: how far the pen moved in this tick. Once it has (almost) stopped, brake instead of
  // swinging past it, which would leave a small hook at the end of the stroke.
  function lead(s,x,y,p,out,step){
    if(pre==='inertia'){
      const a=x-s.x,b=y-s.y,brake=step<.25*Math.hypot(s.vx,s.vy),grip=brake?Math.max(damp,2*pull):damp
      s.vx+=a*pull*pull-s.vx*grip/(1+grip);s.vy+=b*pull*pull-s.vy*grip/(1+grip)
      if(brake&&(a-s.vx)*a+(b-s.vy)*b<=0){s.x=x;s.y=y;s.vx=s.vy=0}
      else{s.x+=s.vx;s.y+=s.vy}
      s.p+=(p-s.p)*Math.min(1,pull)
    }else if(pre==='deadzone'){
      const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy)
      if(d>radius){s.x+=dx*(1-radius/d);s.y+=dy*(1-radius/d);s.p=p}
    }else{s.x=x;s.y=y;s.p=p}
    average(s,s.x,s.y,s.p,out)
  }
  function average(s,x,y,p,out){
    if(avg==='none'){out.push([x,y,p]);return}
    const b=s.buf;b.push([x,y,p]);if(b.length>count)b.shift()
    let w=0,a=0,c=0,q=0,way=0
    for(let i=b.length-1;i>=0;i--){
      if(avg==='gauss'&&i<b.length-1)way+=Math.hypot(b[i+1][0]-b[i][0],b[i+1][1]-b[i][1])
      const k=avg==='gauss'?Math.exp(-way*way/(2*sigma*sigma)):1
      w+=k;a+=k*b[i][0];c+=k*b[i][1];q+=k*b[i][2]
    }
    out.push([a/w,c/w,q/w])
  }
  // How sharply the pen turns at queue[i]: 1 = straight on, -1 = straight back
  function bend(i){
    const [x,y]=queue[i],away=q=>Math.hypot(q[0]-x,q[1]-y)
    let a=null,b=null
    for(let j=i-1;j>=-past.length&&!a;j--){const q=j<0?past[past.length+j]:queue[j];if(away(q)>=arm)a=q}
    for(let j=i+1;j<queue.length&&!b;j++)if(away(queue[j])>=arm)b=queue[j]
    return a&&b?((x-a[0])*(b[0]-x)+(y-a[1])*(b[1]-y))/(away(a)*away(b)):1
  }
  function isCorner(){
    const here=bend(0),[x,y]=queue[0]
    if(here>.3||since<arm)return false
    for(let j=1;j<queue.length&&Math.hypot(queue[j][0]-x,queue[j][1]-y)<arm*.6;j++)if(bend(j)<here)return false
    return true
  }
  // Follow the pen to where it is now, as if it stopped there
  function settle(c,x,y,p,out){
    if(pre==='deadzone'){
      const {x:a,y:b}=c,n=Math.min(12,Math.ceil(Math.hypot(x-a,y-b)*scale/2))
      for(let i=1;i<=n;i++)average(c,a+(x-a)*i/n,b+(y-b)*i/n,p,out)
      c.x=x;c.y=y
    }
    for(let i=0;i<150;i++){
      if(pre==='inertia')lead(c,x,y,p,out,0);else average(c,x,y,p,out)
      const q=out.at(-1)
      if(Math.hypot(q[0]-x,q[1]-y)<near&&Math.hypot(c.x-x,c.y-y)<near)break
    }
  }
  function take(out){
    const [a,b,c,step]=queue[0],was=past.at(-1)
    since+=Math.hypot(a-was[0],b-was[1])
    if(isCorner()){
      // Finish the stroke up to the corner, then start afresh from it
      settle(s,a,b,c,out);out.push([a,b,c,true])
      Object.assign(s,{x:a,y:b,p:c,vx:0,vy:0,buf:[[a,b,c]]});since=0
    }else lead(s,a,b,c,out,step)
    past.push(queue.shift());if(past.length>120)past.shift()
  }
  function feed(x,y,p,out,step){
    if(!corners){lead(s,x,y,p,out,step);return}
    queue.push([x,y,p,step])
    while(queue.length>100||queue.length&&Math.hypot(x-queue[0][0],y-queue[0][1])>arm*1.7)take(out)
  }
  const thin=(points,from)=>points.filter(q=>{
    if(Math.hypot(q[0]-from[0],q[1]-from[1])<=(q[3]?0:near))return false
    from=q;return true
  })
  return {
    // Returns the points that are now settled, as [x,y,width,time]
    push(x,y,p,t){
      const out=[],[a,b,c]=s.pen;let dt=t-s.t
      if(dt>PAUSE){
        // No events: the pen was resting, so let the filters catch up with it
        for(let i=Math.min(150,Math.floor((dt-2*STEP)/STEP));i>0;i--)feed(a,b,c,out,0)
        dt=2*STEP;s.left=0
      }
      if(dt>0){
        s.left+=dt
        const step=Math.hypot(x-a,y-b)*STEP/dt
        while(s.left>=STEP){s.left-=STEP;const f=1-s.left/dt;feed(a+(x-a)*f,b+(y-b)*f,c+(p-c)*f,out,step)}
      }
      s.pen=[x,y,p];s.t=Math.max(s.t,t)
      const kept=thin(out,last)
      if(kept.length)last=kept.at(-1)
      return kept.map(([x,y,p])=>[x,y,p,s.t])
    },
    tail(){
      const out=[],[x,y,p]=s.pen,keep=[s,queue,past,since]
      s={...s,buf:s.buf.slice()};queue=queue.slice();past=past.slice()
      while(queue.length)take(out)
      settle(s,x,y,p,out);[s,queue,past,since]=keep
      const kept=thin(out,last)
      if(kept.length&&Math.hypot(kept.at(-1)[0]-x,kept.at(-1)[1]-y)<=near)kept.pop()
      if(x!==last[0]||y!==last[1])kept.push([x,y,p])
      return kept.map(([x,y,p],i)=>[x,y,p,s.t+(i+1)*STEP])
    }
  }
}
// A whole stroke at once: points [x,y,width,time]
export function stabilize(points,options,scale=1){
  if(!active(options)||!points.length)return points
  const s=stabilizer(options,scale,...points[0]),out=[points[0]]
  for(const q of points.slice(1))out.push(...s.push(...q))
  return out.concat(s.tail())
}
