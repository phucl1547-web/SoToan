// uses: lib-plane
// A ladybug in the plane with its velocity and acceleration
;(()=>{
const {C}=kit,P=kit.plane
const bug=(g,k)=>{const r=Math.max(11,k*.62);for(const s of [-1,1])for(const i of [-.5,.05,.55])g.line(i*r,s*r*.6,i*r+(i-.1)*r*.4,s*r*1.15,{color:C.ink,width:2});g.circle(r*.95,0,r*.45,{fill:C.ink});g.line(r*1.2,-r*.2,r*1.65,-r*.5,{color:C.ink,width:1.5});g.line(r*1.2,r*.2,r*1.65,r*.5,{color:C.ink,width:1.5});g.circle(0,0,r,{fill:'#d8352a',color:'#7f150e',width:1.5});g.line(-r,0,r,0,{color:'#7f150e',width:2});for(const [a,b] of [[-.5,.45],[.05,.6],[.5,.35],[-.5,-.45],[.05,-.6],[.5,-.35]])g.circle(a*r,b*r,r*.16,{fill:C.ink})}
own({slug:'ladybug-motion-2d',version:'1.0.0',screens:[{name:'Bọ rùa trong mặt phẳng',time:true,auto:true,dt:1/120,model:P.model,keep:P.keep,changed:P.changed,part:64,
  controls:[...P.controls(['circle','oval','line','hand','free'],'circle'),P.about],draw(g,m,v){P.field(g,m,v,[4,4,g.w-8,g.h-8],bug)}}]})
})()
