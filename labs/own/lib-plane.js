// A point that moves in the plane: along set paths, after the hand, or by its own velocity and acceleration. Used by
// ladybug-motion-2d and motion-2d
;(()=>{
const {C,num,clamp,push}=kit,WX=10,WY=7
const paths={circle:['Tròn'],oval:['Elip'],line:['Thẳng, nhanh dần rồi chậm dần'],shm:['Dao động điều hòa'],hand:['Kéo bằng tay'],free:['Tự đặt vận tốc và gia tốc']}
const at={ // place, velocity and acceleration at time t, with the pace p in rad/s
  circle:(t,p)=>{const r=4,a=p*t;return [r*Math.cos(a),r*Math.sin(a),-r*p*Math.sin(a),r*p*Math.cos(a),-r*p*p*Math.cos(a),-r*p*p*Math.sin(a)]},
  oval:(t,p)=>{const a=7,b=3.2,q=p*t;return [a*Math.cos(q),b*Math.sin(q),-a*p*Math.sin(q),b*p*Math.cos(q),-a*p*p*Math.cos(q),-b*p*p*Math.sin(q)]},
  shm:(t,p)=>{const a=7,q=p*t;return [a*Math.cos(q),0,-a*p*Math.sin(q),0,-a*p*p*Math.cos(q),0]},
  // There and back between ±7: speeds up steadily to the middle, slows down steadily after it
  line:(t,p)=>{const T=Math.PI/2/p*1.3,a=14/T/T,n=Math.floor(t/T/2),s=t-n*2*T,w=n%2?-1:1;return s<T?[w*(-7+a*s*s/2),0,w*a*s,0,w*a,0]:[w*(-7+a*T*T/2+a*T*(s-T)-a*(s-T)**2/2),0,w*(a*T-a*(s-T)),0,-w*a,0]}
}
const model=v=>{
  const m={t:0,x:0,y:0,u:0,w:0,ax:0,ay:0,face:0,to:[3,2],log:[],
    set(q){[this.x,this.y,this.u,this.w,this.ax,this.ay]=q},
    step(dt,v){
      this.t+=dt
      if(at[v.path])this.set(at[v.path](this.t,v.pace))
      else if(v.path==='hand'){const k=60,d=2*Math.sqrt(k);this.ax=k*(this.to[0]-this.x)-d*this.u;this.ay=k*(this.to[1]-this.y)-d*this.w;this.u+=this.ax*dt;this.w+=this.ay*dt;this.x+=this.u*dt;this.y+=this.w*dt}
      else{this.x+=this.u*dt+this.ax*dt*dt/2;this.y+=this.w*dt+this.ay*dt*dt/2;this.u+=this.ax*dt;this.w+=this.ay*dt;const X=WX-.4,Y=WY-.4;if(Math.abs(this.x)>X){this.x=clamp(this.x,-X,X);this.u=0}if(Math.abs(this.y)>Y){this.y=clamp(this.y,-Y,Y);this.w=0}}
      this.note()
    },
    note(){push(this.log,[this.t,this.x,this.y,Math.hypot(this.u,this.w),Math.hypot(this.ax,this.ay)],.05,600)},
    read(){const v=Math.hypot(this.u,this.w),a=Math.hypot(this.ax,this.ay),along=v>1e-6?(this.u*this.ax+this.w*this.ay)/v:0,ac=Math.sqrt(Math.max(0,a*a-along*along));return [['Thời gian',this.t,'s'],['x',this.x,'m'],['y',this.y,'m'],['Tốc độ',v,'m/s'],['Gia tốc',a,'m/s²'],['Gia tốc dọc đường đi',along,'m/s²'],['Gia tốc hướng tâm',ac,'m/s²'],['Góc giữa v và a',v>1e-6&&a>1e-6?Math.acos(clamp((this.u*this.ax+this.w*this.ay)/v/a,-1,1))*180/Math.PI:0,'°']]}}
  if(at[v.path])m.set(at[v.path](0,v.pace));else if(v.path==='hand'){m.x=m.to[0];m.y=m.to[1]}else{m.x=-6;m.y=-4;m.u=3;m.w=3;m.ay=-1}
  m.note();return m
}
// what: draws the thing itself at 0,0, facing to the right
function field(g,m,v,[x,y,w,h],what){
  const k=Math.min(w/(2*WX),h/(2*WY)),X0=x+w/2,Y0=y+h/2,X=q=>X0+q*k,Y=q=>Y0-q*k,V=k*.42,A=k*.42
  g.rect(X(-WX),Y(WY),2*WX*k,2*WY*k,{fill:'#f1f7ec',color:C.line,r:10});for(let i=-8;i<=8;i+=2){g.line(X(i),Y(WY)+2,X(i),Y(-WY)-2,{color:'#e0ead8',width:1});if(Math.abs(i)<WY)g.line(X(-WX)+2,Y(i),X(WX)-2,Y(i),{color:'#e0ead8',width:1})}
  g.text('Ô 2 m',X(-WX)+10,Y(-WY)-14,{color:C.soft,halo:null})
  if(v.trail!=='off'){const l=m.log.slice(-Math.round(v.keep*20));if(v.trail==='line')for(let i=1;i<l.length;i++)g.line(X(l[i-1][1]),Y(l[i-1][2]),X(l[i][1]),Y(l[i][2]),{color:C.steel,width:2.5,alpha:.25+.75*i/l.length});else l.forEach((r,i)=>{if(Math.round(r[0]/.05)%4===0)g.circle(X(r[1]),Y(r[2]),3.5,{fill:C.steel,alpha:.25+.75*i/l.length})})}
  const p=[X(m.x),Y(m.y)],still=Math.hypot(m.u,m.w)<.02;if(!still)m.face=Math.atan2(-m.w,m.u);g.turned(p[0],p[1],m.face||0,()=>what(g,k))
  const tv=[p[0]+m.u*V,p[1]-m.w*V],ta=[p[0]+m.ax*A,p[1]-m.ay*A]
  if(v.vel)g.arrow(...p,...tv,{color:C.green,width:5,name:'v'});if(v.acc)g.arrow(...p,...ta,{color:C.violet,width:5,name:'a'})
  if(v.path==='free'){
    const hold=(id,name,tip,k1,k2,most)=>{const r=Math.hypot(tip[0]-p[0],tip[1]-p[1]),h=r<16?[p[0]+(id==='vel'?-22:22),p[1]+22]:tip;g.circle(...h,9,{fill:C.paper,color:id==='vel'?C.green:C.violet,width:3});g.grip(id,...h,{name,value:`${num(m[k1])}; ${num(m[k2])}`,r:20,by:(a,b)=>{m[k1]=clamp(+(m[k1]+a*.25).toFixed(3),-most,most);m[k2]=clamp(+(m[k2]-b*.25).toFixed(3),-most,most)},move:(a,b)=>{const q=(a-p[0])/(id==='vel'?V:A),s=-(b-p[1])/(id==='vel'?V:A),n=Math.hypot(q,s);[m[k1],m[k2]]=n<.7?[0,0]:[clamp(q,-most,most),clamp(s,-most,most)]}})}
    hold('acc','Đầu vectơ gia tốc',ta,'ax','ay',10);hold('vel','Đầu vectơ vận tốc',tv,'u','w',12)}
  const free=v.path==='free';g.grip('thing',...(v.path==='hand'?[X(m.to[0]),Y(m.to[1])]:p),{name:free?'Chỗ của vật':'Kéo vật đi',value:`${num(m.x)}; ${num(m.y)}`,r:26,by:(a,b)=>go(m,v,(free?m.x:m.to[0])+a*.4,(free?m.y:m.to[1])-b*.4),move:(a,b)=>go(m,v,(a-X0)/k,(Y0-b)/k)})
}
// Taking hold of it on a set path hands it over to the hand
function go(m,v,x,y){x=clamp(x,.4-WX,WX-.4);y=clamp(y,.4-WY,WY-.4);if(v.path==='free'){m.x=x;m.y=y;return}v.path='hand';m.to=[x,y]}
const speeds=(g,m,box)=>{const [x,y,w,h]=box,top=i=>Math.max(2,...m.log.slice(-200).map(r=>r[i]))*1.15,t=Math.max(10,m.t),n=w/2;[['Tốc độ (m/s)',3,C.green],['Độ lớn gia tốc (m/s²)',4,C.violet]].forEach(([title,i,color],q)=>g.graph({box:[x+q*n,y,n-8,h],x:[t-10,t],y:[0,top(i)],title,xname:'t (s)',lines:[{pts:m.log,i,color,end:true}],digits:1}))}
const controls=(list,first)=>[{k:'path',name:'Chuyển động',at:first,of:list.map(p=>[p,paths[p][0]])},{k:'pace',name:'Nhanh chậm',min:.3,max:2,step:.05,at:1,unit:'rad/s',show:v=>!!at[v.path]},{text:'Kéo đầu mũi tên v và a, hoặc kéo chính vật.',show:v=>v.path==='free'},{text:'Kéo vật đi trong khi chạy.',show:v=>v.path==='hand'},{k:'vel',name:'Vectơ vận tốc v',at:true},{k:'acc',name:'Vectơ gia tốc a',at:true},{k:'trail',name:'Vết',at:'line',of:[['line','Đường'],['dots','Chấm đều 0,2 s'],['off','Không']]},{k:'keep',name:'Vết dài',min:1,max:20,step:1,at:6,unit:'s',show:v=>v.trail!=='off'},{do:m=>{m.log=m.log.slice(-1)},name:'Xóa vết'}]
const about={text:m=>{const r=Object.fromEntries(m.read().map(q=>[q[0],q[1]]));return `v = ${num(r['Tốc độ'])} m/s, a = ${num(r['Gia tốc'])} m/s². Dọc đường đi ${num(r['Gia tốc dọc đường đi'])}, hướng tâm ${num(r['Gia tốc hướng tâm'])}.`}}
kit.plane={at,model,field,speeds,controls,about,keep:['t','x','y','u','w','ax','ay','to','log','face'],changed(m,v,k,a){if(k==='path'){const old=a.m;a.m=model(v);if(v.path==='hand'){Object.assign(a.m,{x:old.x,y:old.y,u:old.u,w:old.w,to:[old.x,old.y]})}}else if(k==='pace')a.m=model(v)}}
})()
