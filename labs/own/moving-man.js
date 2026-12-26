// Someone walks along a line. Whoever drives sets the place, the velocity or the acceleration; the three graphs follow
;(()=>{
const {C,num,clamp,push}=kit,W=10
const plans={none:'Tự điều khiển',even:'Đi đều',faster:'Nhanh dần đều',back:'Đi rồi quay lại',swing:'Đi qua đi lại'}
const start={even:[-8,2,0],faster:[-8,0,1],back:[-8,5,-1.4],swing:[6,0,-6]}
const model=v=>{const s=start[v.plan]||[v.x,v.v,v.a],m={t:0,x:s[0],v:s[1],a:s[2],to:s[0],log:[],
  step(dt,v){
    const {drive}=v;if(v.plan==='swing')this.a=-this.x
    if(drive==='x'&&v.plan==='none'){const k=50,d=2*Math.sqrt(k);this.a=k*(this.to-this.x)-d*this.v}else if(drive==='v'&&v.plan==='none')this.a=0
    // Velocity in the middle of the step: exact for a steady acceleration
    this.x+=this.v*dt+this.a*dt*dt/2;this.v+=this.a*dt
    if(v.walls&&Math.abs(this.x)>W-.3){this.x=clamp(this.x,.3-W,W-.3);if(this.v*this.x>0)this.v=0;if(this.a*this.x>0&&v.plan!=='swing')this.a=0}
    this.t+=dt;push(this.log,[this.t,this.x,this.v,this.a],.05,1200);if(this.t>=60)return false
  },
  read(){return [['Thời gian',this.t,'s'],['Vị trí',this.x,'m'],['Vận tốc',this.v,'m/s'],['Gia tốc',this.a,'m/s²']]}};push(m.log,[0,m.x,m.v,m.a]);return m}
function man(g,x,y,k,m){
  const dir=Math.abs(m.v)<.05?0:Math.sign(m.v),s=Math.sin(m.x*3.2),h=k*2,b=[x,y-h*.48],n=[x,y-h*.78];const o={color:'#274b6d',width:Math.max(4,k*.16)}
  for(const q of [1,-1]){const a=dir?q*s*.5:q*.14;g.line(...b,b[0]+Math.sin(a)*h*.48,b[1]+Math.cos(a)*h*.48,{...o,color:'#4d3a2c'});g.line(n[0],n[1]+h*.04,n[0]-Math.sin(a)*h*.34,n[1]+Math.cos(a)*h*.34,{...o,color:'#c79a77',width:o.width*.7})}
  g.line(...b,...n,{...o,width:o.width*1.9});g.circle(x,y-h*.92,h*.11,{fill:'#d9ab86',color:'#7d5538'});g.path([[x-h*.11,y-h*.95],[x,y-h*1.05],[x+h*.11,y-h*.95]],{fill:'#4a2f1d'});if(dir)g.circle(x+dir*h*.06,y-h*.93,1.6,{fill:C.ink})
}
function street(g,m,v,[x,y,w,h],back){
  const k=(w-30)/(2*W),X=q=>x+w/2+q*k,now=back||m,size=Math.min(k*1.9,(h-46)/2.5),Y=Math.min(y+h-30,y+h/2+size*1.5)
  g.rect(x,Y,w,h-(Y-y),{fill:C.ground});g.line(x,Y,x+w,Y,{color:'#9b8557',width:2});for(let i=-W;i<=W;i++){g.line(X(i),Y,X(i),Y+(i%2?4:8),{color:'#9b8557',width:1.5});if(i%(k<24?4:2)===0)g.text(num(i)+(i===0?' m':''),X(i),Y+19,{align:'center',halo:C.ground})}
  g.line(X(-8),Y,X(-8),Y-size*1.3,{color:'#7a5a38',width:5});for(const [a,b] of [[-.35,1.35],[.35,1.35],[0,1.7]])g.circle(X(-8)+a*size,Y-b*size,size*.42,{fill:'#5f9b5b'});g.path([[X(8)-size*.8,Y],[X(8)-size*.8,Y-size*1.2],[X(8),Y-size*2],[X(8)+size*.8,Y-size*1.2],[X(8)+size*.8,Y]],{fill:'#e2b98f',color:'#9a6b41',width:1.5})
  if(v.walls)for(const s of [-1,1])g.rect(X(s*W)-(s>0?0:7),Y-size*1.6,7,size*1.6,{fill:'#b4694f'})
  man(g,X(now.x),Y,size,now);const top=Y-size*2.35
  if(v.vv)g.arrow(X(now.x),top,X(now.x)+now.v*k*.45,top,{color:C.red,width:5,name:'v'});if(v.va)g.arrow(X(now.x),top-13,X(now.x)+now.a*k*.45,top-13,{color:C.teal,width:5,name:'a'})
  g.grip('man',X(v.drive==='x'&&v.plan==='none'?m.to:now.x),Y-size,{name:'Người đi bộ',value:num(now.x)+' m',r:Math.max(24,size*.8),by:d=>lead(m,v,m.to+d*.25),move:q=>lead(m,v,(q-x-w/2)/k)})
}
function lead(m,v,x){x=clamp(x,.3-W,W-.3);v.plan='none';if(m.t===0){m.x=m.to=x;v.x=+x.toFixed(2);m.log=[];push(m.log,[0,x,m.v,m.a])}else m.to=x;v.drive='x';v.x=+x.toFixed(2)}
const set=(m,v,k,a)=>{if(k==='plan'){a.m=model(v);v.look=0;return}if(k==='x')lead(m,v,v.x);if(k==='v'){v.plan='none';v.drive='v';m.v=v.v;m.a=0}if(k==='a'){v.plan='none';v.drive='a';m.a=v.a}if(k==='drive'){v.plan='none';if(v.drive==='x')m.to=m.x;if(v.drive==='v')m.a=0}
  if(m.t===0){m.log=[];push(m.log,[0,m.x,m.v,m.a])}}
const drive=[{k:'plan',name:'Kiểu đi',at:'none',of:Object.entries(plans)},{k:'drive',name:'Điều khiển bằng',at:'v',of:[['x','Vị trí'],['v','Vận tốc'],['a','Gia tốc']],show:v=>v.plan==='none'},{k:'x',name:'Vị trí đích',min:-9.6,max:9.6,step:.1,at:-6,unit:'m',show:v=>v.plan==='none'&&v.drive==='x'},{k:'v',name:'Vận tốc',min:-8,max:8,step:.1,at:2,unit:'m/s',show:v=>v.plan==='none'&&v.drive!=='x'},{k:'a',name:'Gia tốc',min:-6,max:6,step:.1,at:0,unit:'m/s²',show:v=>v.plan==='none'&&v.drive==='a'}]
const rest=[{k:'vv',name:'Vectơ vận tốc',at:true},{k:'va',name:'Vectơ gia tốc',at:true},{k:'walls',name:'Có tường ở ±10 m',at:true}],keep=['t','x','v','a','to','log']
// The moment looked back at: a row of the log nearest to it
const seen=(m,v)=>{if(!v.look)return null;const t=v.look/100*m.t;let b=m.log[0];for(const r of m.log)if(Math.abs(r[0]-t)<Math.abs(b[0]-t))b=r;return {t:b[0],x:b[1],v:b[2],a:b[3]}}
own({slug:'moving-man',version:'1.0.0',screens:[
  {name:'Giới thiệu',time:true,dt:1/120,model,keep,changed:set,part:52,controls:[...drive,...rest,{text:m=>`Lúc ${num(m.t,1)} s: x = ${num(m.x)} m, v = ${num(m.v)} m/s, a = ${num(m.a)} m/s².`}],draw(g,m,v){street(g,m,v,[0,0,g.w,g.h])}},
  {name:'Ba đồ thị',time:true,dt:1/120,model,keep,changed:set,part:74,controls:[...drive,{k:'look',name:'Xem lại',min:0,max:100,step:1,at:0,fmt:x=>x?num(x,0)+'% quãng thời gian':'không',read:false},...rest,{text:(m,v)=>{const q=seen(m,v)||m;return `Lúc ${num(q.t,1)} s: x = ${num(q.x)} m, v = ${num(q.v)} m/s, a = ${num(q.a)} m/s².`}}],
    draw(g,m,v){const h=Math.min(190,g.h*.3),b=seen(m,v);street(g,m,v,[0,0,g.w,h],b);const y=h+2,r=(g.h-y)/3,T=Math.max(10,m.t*1.02),marks=b?[{x:b.t}]:[]
      const each=[['Vị trí x (m)',1,C.blue,'x',10],['Vận tốc v (m/s)',2,C.red,'v',2],['Gia tốc a (m/s²)',3,C.teal,'a',2]];each.forEach(([title,i,color,k,least],n)=>{let q=least;for(const s of m.log)q=Math.max(q,Math.abs(s[i])*1.15);if(i>1)q=Math.min(q,30);g.graph({box:[8,y+r*n,g.w-16,r-2],x:[0,T],y:[-q,q],title,xname:n===2?'t (s)':'',xticks:n===2,gutter:42,lines:[{pts:m.log,i,color,end:!b}],marks:b?[...marks,{x:b.t,y:b[k],color}]:[]})})}}
]})
})()
