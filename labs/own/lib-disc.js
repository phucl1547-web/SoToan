// A turning platform seen from above, with two beetles on it. Used by rotation and torque
;(()=>{
const {C,num,clamp,TAU,push,Pen}=kit
const beetle=(g,x,y,a,r,color,dots)=>g.turned(x,y,a,()=>{for(const s of [-1,1])for(const i of [-.5,.05,.55])g.line(i*r,s*r*.6,i*r+(i-.1)*r*.4,s*r*1.12,{color:C.ink,width:1.6});g.circle(r*.95,0,r*.42,{fill:C.ink});g.circle(0,0,r,{fill:color,color:C.ink,width:1.2});g.line(-r,0,r,0,{color:C.ink,width:1.4});if(dots)for(const [p,q] of [[-.5,.45],[.05,.6],[.5,.35],[-.5,-.45],[.05,-.6],[.5,-.35]])g.circle(p*r,q*r,r*.16,{fill:C.ink})})
// R in metres on the platform of radius `big`; hole: the inner radius
function disc(g,cx,cy,k,big,hole,turn){
  g.circle(cx,cy,big*k,{fill:'#e8eef0',color:C.steel,width:2});const cs=['#cfe6df','#f3dcc9','#d5e2f5','#f1ecca'];for(let i=0;i<4;i++){const a=-turn+i*TAU/4;g.c.save();g.c.beginPath();g.c.moveTo(cx,cy);g.c.arc(cx,cy,big*k-1,-a-TAU/4,-a);g.c.closePath();g.c.fillStyle=cs[i];g.c.globalAlpha=.75;g.c.fill();g.c.restore()}
  if(hole>.02)g.circle(cx,cy,hole*k,{fill:C.paper,color:C.steel,width:2});g.circle(cx,cy,5,{fill:C.ink});for(let i=0;i<12;i++){const a=i*TAU/12;g.line(cx+Math.cos(a)*(big*k+3),cy+Math.sin(a)*(big*k+3),cx+Math.cos(a)*(big*k+(i%3?7:11)),cy+Math.sin(a)*(big*k+(i%3?7:11)),{color:C.soft,width:1.2})}
}
kit.turning={beetle,disc}
})()
