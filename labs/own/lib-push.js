// A thing pushed along a straight way that may turn into a ramp: the model, with an exact account of work and
// energy, and its picture. Used by the-ramp, forces-1d, forces-and-motion and ramp-forces-and-motion
;(()=>{
const {C,num,clamp,push,span}=kit
// name, mass, friction moving, friction at rest, width and height in metres
const things={crate:['Thùng gỗ',100,.3,.5,1.1,1],fridge:['Tủ lạnh',175,.4,.5,1,1.7],piano:['Đàn piano',225,.4,.6,1.7,1.25],dog:['Chó ngủ',25,.1,.2,1.1,.5]}
const G=v=>v.g??9.8,cos=v=>Math.cos((v.angle||0)*Math.PI/180),sin=v=>Math.sin((v.angle||0)*Math.PI/180),COLS={k:1,p:2,q:3,all:4,wa:5,wg:6,wf:7,push:8,pull:9,fr:10,net:11,x:12,v:13,a:14}
// flat and ramp: metres to the left and right of the foot; every: seconds between points of the graphs
const maker=({flat=4,ramp=8,every=.05}={})=>v=>{
  const m={
    flat,ramp,t:0,s:v.start,u:0,wa:0,wg:0,wf:0,heat:0,e0:0,log:[],
    // At rest the ground gives as much friction as is needed, up to its most
    forces(v){
      const F=this.pushed?.(v)??v.push,up=this.s>0,N=v.mass*G(v)*(up?cos(v):1),pull=up?-v.mass*G(v)*sin(v):0,rest=F+pull,moving=Math.abs(this.u)>1e-6,most=(moving?v.mu:Math.max(v.mu,v.mus??v.mu))*N
      const wall=!moving&&v.walls!==false&&(this.s<=-flat+.6+1e-9&&rest<0||this.s>=ramp-.6-1e-9&&rest>0)
      const fr=moving?-Math.sign(this.u)*most:Math.abs(rest)<=most*1.0000001?-rest:-Math.sign(rest)*v.mu*N,left=rest+fr
      return {F,N,pull,fr,wall:wall?-left:0,net:wall?0:left}
    },
    height(v){return Math.max(0,this.s)*sin(v)},
    energy(v){const k=.5*v.mass*this.u**2,p=v.mass*G(v)*this.height(v);return {k,p,q:this.heat,all:k+p+this.heat}},
    step(dt,v){
      const f=this.forces(v),a=f.net/v.mass;let h=dt
      if(this.u&&this.u*(this.u+a*dt)<0)h=Math.min(dt,-this.u/a)
      // Speed after the step comes from the work done in it, so nothing is lost to rounding
      const far=v.walls===false?1e4:0;let ds=this.u*h+a*h*h/2;const to=clamp(this.s+ds,-flat+.6-far,ramp-.6+far),hit=to!==this.s+ds;ds=to-this.s
      if(this.s*to<0&&sin(v))ds=-this.s // stop at the foot for the rest of this step: the forces change there
      const y=this.height(v),wa=f.F*ds,wf=f.fr*ds;this.s+=ds;if(Math.abs(this.s)<1e-12)this.s=ds>0?1e-9:-1e-9
      const wg=-v.mass*G(v)*(this.height(v)-y),k=.5*v.mass*this.u**2+wa+wg+wf,way=Math.sign(this.u+a*h)||Math.sign(ds)
      this.wa+=wa;this.wg+=wg;this.wf+=wf;this.heat-=wf
      if(hit){this.crash=Math.abs(this.u);this.heat+=Math.max(0,k);this.u=0}else this.u=h<dt&&this.u?0:way*Math.sqrt(Math.max(0,2*k/v.mass))
      this.t+=dt;this.note(v)
    },
    note(v){const e=this.energy(v),f=this.forces(v);push(this.log,[this.t,e.k,e.p,e.q,e.all,this.wa,this.wg,this.wf,f.F,f.pull,f.fr,f.net,this.s,this.u,f.net/v.mass],every,1200)},
    // The account starts anew when the ramp or the thing is another
    anew(v){this.wa=this.wg=this.wf=this.heat=0;this.t=0;this.log=[];this.e0=this.energy(v).all;this.note(v)}
  }
  m.anew(v);return m
}
const draws={
  crate(g,w,h){g.rect(-w/2,-h,w,h,{fill:'#d9a662',color:'#8a5a21',width:2});for(const i of [1/3,2/3])g.line(-w/2,-h*i,w/2,-h*i,{color:'#8a5a21',width:1.5});g.line(-w/2+2,-2,w/2-2,-h+2,{color:'#8a5a21',width:1.5})},
  fridge(g,w,h){g.rect(-w/2,-h,w,h,{fill:'#eef3f5',color:C.steel,width:2,r:4});g.line(-w/2,-h*.66,w/2,-h*.66,{color:C.steel});g.line(-w*.33,-h*.6,-w*.33,-h*.35,{color:C.soft,width:3});g.line(-w*.33,-h*.92,-w*.33,-h*.74,{color:C.soft,width:3})},
  piano(g,w,h){g.rect(-w/2,-h,w,h,{fill:'#6b3f2a',color:'#3d2114',width:2,r:3});g.rect(-w/2,-h*.55,w,h*.16,{fill:'#fff',color:'#3d2114',width:1});for(let i=1;i<8;i++)g.rect(-w/2+w*i/8-1.5,-h*.55,3,h*.1,{fill:'#222'})},
  dog(g,w,h){g.circle(-w*.05,-h*.42,h*.42,{fill:'#b98554'});g.rect(-w*.38,-h*.72,w*.76,h*.72,{fill:'#b98554',r:h*.34});g.circle(w*.38,-h*.42,h*.36,{fill:'#c99767'});g.path([[w*.3,-h*.7],[w*.22,-h*.25],[w*.36,-h*.3]],{fill:'#7d532d'});g.line(w*.42,-h*.45,w*.52,-h*.45,{color:C.ink,width:1.5});g.circle(w*.56,-h*.34,2.5,{fill:C.ink})}
}
// The way, the thing and its forces. free: the thing may be put elsewhere before the start; hand: the push is pulled out by hand
const scene=(g,m,v,b,o)=>g.within(...b,()=>picture(g,m,v,b,o))
function picture(g,m,v,[x,y,w,h],{free=true,hand=true,goal,robot}={}){
  const {flat:FLAT,ramp:RAMP}=m,[name,,,,ow,oh]=things[v.thing],tilted=v.angle!==undefined,follow=v.walls===false,k=Math.min((w-24)/(FLAT+RAMP*cos(v)+(tilted?1.4:.4)),(h-14)/(RAMP*sin(v)+(tilted?2.6:3.1))),all=tilted?RAMP*sin(v)*k+k*2:k*3.4,Y0=Math.round(Math.min(y+h-(tilted?20:30),y+h/2+all/2))
  const X0=follow?x+w/2-m.s*k*cos(v):x+(w-k*(FLAT+RAMP*cos(v)+(tilted?1:0)))/2+k*FLAT,a=-(v.angle||0)*Math.PI/180
  const place=s=>s<=0?[X0+s*k,Y0]:[X0+s*k*cos(v),Y0-s*k*sin(v)],top=place(RAMP),end=place(-FLAT),un0=[Math.cos(a),Math.sin(a)]
  g.rect(x,Y0,w,h-(Y0-y),{fill:C.ground})
  if(a){g.path([[X0,Y0],top,[top[0],Y0]],{fill:'#e9dcc2',color:'#9b8557',width:2});if(v.angle>4){g.arc(X0,Y0,44,a,0,{color:C.soft});g.text(num(v.angle)+'°',X0+52*Math.cos(a/2),Y0+52*Math.sin(a/2)-2,{halo:'#e9dcc2'})}}
  if(!tilted){const lo=follow?Math.floor(m.s-w/2/k)-1:-FLAT,hi=follow?Math.ceil(m.s+w/2/k)+1:RAMP;for(let i=lo;i<=hi;i++){const X=X0+i*k,big=i%(k<34?5:2)===0;g.line(X,Y0,X,Y0+(big?7:4),{color:'#9b8557',width:1.5});if(big&&X>x+8&&X<x+w-8)g.text(num(i)+(i===0?' m':''),X,Y0+18,{align:'center',halo:C.ground})}}
  g.line(follow?x:end[0],Y0,follow?x+w:a?X0:place(RAMP)[0],Y0,{color:'#9b8557',width:2})
  if(!follow){const t=Math.min(k*1.1,h*.4);g.turned(top[0],top[1],a,()=>g.rect(-3,-t,9,t,{fill:'#b4694f',color:'#8b4a34'}));g.rect(end[0]-6,Y0-t,9,t,{fill:'#b4694f',color:'#8b4a34'})}
  if(goal){const p=place(goal[0]),q=place(goal[1]);g.line(...p,...q,{color:C.green,width:7});const c=[(p[0]+q[0])/2,(p[1]+q[1])/2],z=k*2.1;g.turned(c[0],c[1],a,()=>{g.rect(-z/2,-z*.62,z,z*.62,{fill:'#fff7e2',color:C.green,width:2,alpha:.8});g.path([[-z*.6,-z*.6],[0,-z*.98],[z*.6,-z*.6]],{fill:'#cfe6df',color:C.green,close:true})})}
  const p=place(m.s),tilt=m.s>0?a:0,W=ow*k,H=oh*k,heat=clamp(m.heat/9000,0,1)
  if(heat>.02)g.line(...place(Math.max(follow?-1e9:-FLAT,m.s-1.6)),...p,{color:C.red,width:5,alpha:heat*.7})
  g.turned(p[0],p[1],tilt,()=>{draws[v.thing](g,W,H);if(robot){const b=k*.55,side=m.forces(v).F<0?1:-1,q=side*(W/2+b*.62);g.rect(q-b/2,-b*1.25,b,b,{fill:'#7fa7b8',color:'#3c5a68',width:2,r:5});g.circle(q-side*b*.2,-b*.92,b*.13,{fill:'#fff',color:'#3c5a68'});g.line(q-side*b*.5,-b*.6,q-side*b*.75,-b*.6,{color:'#3c5a68',width:4});g.circle(q-b*.25,-b*.13,b*.14,{fill:'#3c5a68'});g.circle(q+b*.25,-b*.13,b*.14,{fill:'#3c5a68'})}})
  // The forces, from the middle of the thing
  const f=m.forces(v),un=[Math.cos(tilt),Math.sin(tilt)],n=[un[1],-un[0]],c=[p[0]+n[0]*H/2,p[1]+n[1]*H/2],big=Math.max(400,v.mass*G(v)),len=Math.min(k*2.6,h*.42)/big*1.05
  const along=(F,off,color,name)=>g.arrow(c[0]+n[0]*off,c[1]+n[1]*off,c[0]+n[0]*off+un[0]*F*len,c[1]+n[1]*off+un[1]*F*len,{color,width:5,name:Math.abs(F*len)>12?name:''})
  if(v.arrows){
    if(v.parts&&m.s>0&&a){along(f.pull,H*.28,C.violet,'P∥');const q=f.N*len;g.arrow(c[0],c[1],c[0]-n[0]*q,c[1]-n[1]*q,{color:C.violet,width:4,name:'P⊥'})}
    else if(tilted)g.arrow(c[0],c[1],c[0],c[1]+Math.min(v.mass*G(v)*len,h),{color:C.violet,width:5,name:'P'})
    if(v.parts)g.arrow(c[0],c[1],c[0]+n[0]*f.N*len,c[1]+n[1]*f.N*len,{color:C.steel,width:4,name:'N'})
    along(f.fr,-H*.42,C.red,'Fms');if(Math.abs(f.net)>.5)along(f.net,H*.75,C.teal,'F hợp')
  }
  if(free&&m.t===0&&!follow)g.grip('thing',p[0]+n[0]*H*.5-un[0]*W*.4,p[1]+n[1]*H*.5-un[1]*W*.4,{name:'Vị trí đặt vật',value:num(v.start)+' m',r:20,by:dx=>{v.start=clamp(+(v.start+dx*.2).toFixed(2),.6-FLAT,RAMP-.6);m.s=v.start;m.anew(v)},move:(px,py)=>{px+=un[0]*W*.4;const s=(px-X0)/k;v.start=+clamp(s>0?s/cos(v):s,.6-FLAT,RAMP-.6).toFixed(2);m.s=v.start;m.anew(v)}})
  const F=f.F,tip=[c[0]+un[0]*F*len,c[1]+un[1]*F*len];if(F)g.arrow(...c,...tip,{color:C.orange,width:7,name:'F đẩy'});else if(hand)g.circle(...c,8,{fill:C.orange,color:C.paper,width:2})
  if(hand)g.grip('push',...(F?tip:c),{name:'Lực đẩy',value:num(v.push,0)+' N',r:24,by:(dx,dy)=>{v.push=clamp(Math.round(v.push/10)*10+(dx-dy)*10,-1500,1500)},move:(px,py)=>{const q=((px-c[0])*un[0]+(py-c[1])*un[1])/len;v.push=Math.abs(q)<25?0:clamp(Math.round(q/10)*10,-1500,1500)}})
  if(tilted&&!goal){const t=[top[0]+un0[0]*14,top[1]+un0[1]*14+12];g.circle(...t,8,{fill:C.paper,color:C.green,width:3})
    const to=b=>{v.angle=clamp(Math.round(b),0,45);m.anew(v)};g.grip('angle',...t,{name:'Góc nghiêng',value:num(v.angle)+' độ',by:(dx,dy)=>to(v.angle-dy+dx),move:(px,py)=>to(Math.atan2(Y0-py+12,Math.max(20,px-14-X0))*180/Math.PI)})}
  return {c,len}
}
// All forces on the thing from one point, to scale
function body(g,m,v,[x,y,w,h]){
  const f=m.forces(v),a=m.s>0?-(v.angle||0)*Math.PI/180:0,u=[Math.cos(a),Math.sin(a)],n=[u[1],-u[0]],c=[x+w/2,y+h/2+4],k=Math.min(w/2-34,h/2-24)/Math.max(300,v.mass*G(v),Math.abs(f.F),f.N)
  g.rect(x,y,w,h,{fill:C.paper,color:C.line,r:8});g.text('Các lực lên vật',x+8,y+13,{color:C.soft,halo:null})
  g.line(c[0]-u[0]*(w/2-10),c[1]-u[1]*(w/2-10),c[0]+u[0]*(w/2-10),c[1]+u[1]*(w/2-10),{color:C.faint,width:1})
  g.arrow(...c,c[0],c[1]+v.mass*G(v)*k,{color:C.violet,width:4,name:'P'});g.arrow(...c,c[0]+n[0]*f.N*k,c[1]+n[1]*f.N*k,{color:C.steel,width:4,name:'N'})
  g.arrow(...c,c[0]+u[0]*f.F*k,c[1]+u[1]*f.F*k,{color:C.orange,width:5,name:'F đẩy'});g.arrow(...c,c[0]+u[0]*f.fr*k,c[1]+u[1]*f.fr*k,{color:C.red,width:4,name:'Fms'});g.circle(...c,5,{fill:C.ink})
}
const names={k:['Động năng',C.blue],p:['Thế năng',C.orange],q:['Nhiệt',C.teal],all:['Toàn phần',C.ink],wa:['Lực đẩy',C.orange],wg:['Trọng lực',C.violet],wf:['Ma sát',C.red],push:['Lực đẩy',C.orange],pull:['P dọc dốc',C.violet],fr:['Ma sát',C.red],net:['Hợp lực',C.teal],x:['Vị trí',C.blue],v:['Vận tốc',C.red],a:['Gia tốc',C.teal]}
const graph=(g,m,box,title,cols,{unit='J',least=100,digits=0,long=5,lone}={})=>{const [p,q]=span(m.log,cols.map(c=>COLS[c]),least);g.graph({box,x:[0,Math.max(long,m.t*1.05)],y:[p,q],title:`${title} (${unit})`,xname:'t (s)',digits,lines:cols.map(c=>({name:lone?'':names[c][0],color:names[c][1],i:COLS[c],pts:m.log,dash:c==='all'?[7,5]:undefined,end:lone}))})}
// Controls shared by the simulations
const ctl={
  push:{k:'push',name:'Lực đẩy',min:-1500,max:1500,step:10,at:0,unit:'N',digits:0},angle:{k:'angle',name:'Góc nghiêng',min:0,max:45,step:1,at:20,unit:'°'},mu:{k:'mu',name:'Hệ số ma sát trượt μ',min:0,max:1,step:.01,at:.3},mus:{k:'mus',name:'Hệ số ma sát nghỉ μ₀',min:0,max:1,step:.01,at:.5},
  mass:{k:'mass',name:'Khối lượng',min:10,max:300,step:5,at:100,unit:'kg'},thing:{k:'thing',name:'Vật',at:'crate',of:Object.entries(things).map(([k,t])=>[k,t[0]])},g:{k:'g',name:'Gia tốc trọng trường',at:9.8,of:[[9.8,'Trái Đất'],[1.6,'Mặt Trăng'],[24.8,'Sao Mộc']]},arrows:{k:'arrows',name:'Hiện các lực',at:true},walls:{k:'walls',name:'Có tường chắn hai đầu',at:true}
}
const changing=make=>(m,v,k,a)=>{
  if(k==='thing'){const t=things[v.thing];v.mass=t[1];if('mu' in v)v.mu=t[2];if('mus' in v)v.mus=t[3]}
  if(k==='mu'&&v.mus<v.mu)v.mus=v.mu;if(k==='mus'&&v.mu>v.mus)v.mu=v.mus
  if(k==='start'||k==='walls'){a.m=make(v)}else if(['thing','angle','mass','mu','mus','g','ice'].includes(k))m.anew(v)
}
// The screens of "Lực và Chuyển động" and "Mặt phẳng nghiêng: Lực và Chuyển động", which differ only in the ramp
function series(tilted){
  const size=tilted?{flat:4,ramp:8}:{flat:10,ramp:10},base=maker(size),start={k:'start',name:'Chỗ đặt vật lúc đầu',min:.6-size.flat,max:size.ramp-.6,step:.2,at:tilted?1:-4,unit:'m'}
  const numbers=function(v){const f=this.forces(v);return [['Thời gian',this.t,'s'],['Vị trí',this.s,'m'],['Vận tốc',this.u,'m/s'],['Gia tốc',f.net/v.mass,'m/s²'],...(tilted?[['Trọng lực dọc dốc',Math.abs(f.pull),'N'],['Trọng lực ép vào dốc',f.N,'N']]:[['Phản lực N',f.N,'N']]),['Lực ma sát',f.fr,'N'],['Hợp lực dọc đường',f.net,'N']]}
  const model=v=>Object.assign(base(v),{read:numbers}),changed=changing(model),a=tilted?[ctl.angle]:[],parts={k:'parts',name:tilted?'Tách trọng lực: dọc dốc và vuông góc':'Hiện cả phản lực N',at:tilted,show:v=>v.arrows}
  const slip=tilted&&{text:(m,v)=>{const p=v.mass*G(v)*Math.abs(sin(v)),most=(v.mus??v.mu)*v.mass*G(v)*cos(v);return `P∥ = mg·sin${num(v.angle)}° = ${num(p,0)} N. Ma sát nghỉ lớn nhất ${num(most,0)} N: ${p>most?'vật tự trượt xuống khi không đẩy.':'vật nằm yên khi không đẩy.'}`}}
  const intro={name:'Giới thiệu',time:true,dt:1/120,model,changed,keep:kit.pushing.keep,part:58,
    controls:[ctl.push,...a,ctl.thing,{k:'ice',name:'Mặt đường',at:false,of:[[false,'Gỗ, có ma sát'],[true,'Băng, không ma sát']]},start,ctl.arrows,parts,...(slip?[slip]:[])],
    draw(g,m,v){v.mu=v.ice?0:things[v.thing][2];v.mus=v.ice?0:things[v.thing][3];v.mass=things[v.thing][1];scene(g,m,v,[0,0,g.w,g.h])}}
  // The values that follow from the thing chosen
  const of=v=>{const t=things[v.thing];v.mass=t[1];v.mu=v.ice?0:t[2];v.mus=v.ice?0:t[3];return v};intro.model=v=>model(of(v));intro.changed=(m,v,k,a)=>{of(v);if(k==='start')a.m=model(v);else if(k!=='push'&&k!=='arrows'&&k!=='parts')m.anew(v)}
  intro.draw=(g,m,v)=>scene(g,m,v,[0,0,g.w,g.h])
  const rub={name:'Ma sát',time:true,dt:1/120,model,changed,keep:kit.pushing.keep,part:60,
    controls:[ctl.push,...a,ctl.mus,ctl.mu,ctl.mass,ctl.g,ctl.thing,start,...(tilted?[]:[ctl.walls]),ctl.arrows,parts,...(slip?[slip]:[])],
    draw(g,m,v){const side=g.w>620,h=side?g.h:g.h*.56,w=side?g.w*.56:g.w;scene(g,m,v,[0,0,w,h]);const box=side?[w+8,8,g.w-w-16,g.h-16]:[8,h+6,g.w-16,g.h-h-10],W=v.mass*G(v)
      if(tilted){const q=W*Math.max(.75,v.mus);g.graph({box,x:[0,45],y:[0,q],title:'Kéo xuống và giữ lại (N)',xname:'góc (°)',digits:0,lines:[{name:'P dọc dốc',color:C.violet,f:x=>W*Math.sin(x*Math.PI/180)},{name:'Ma sát nghỉ lớn nhất',color:C.red,f:x=>v.mus*W*Math.cos(x*Math.PI/180),dash:[7,5]}],marks:[{x:v.angle,name:num(v.angle)+'°'},{x:v.angle,y:W*Math.sin(v.angle*Math.PI/180),color:C.violet}]})}
      else{const f=m.forces(v),q=Math.max(v.mus*W*1.6,Math.abs(v.push)*1.1,300);g.graph({box,x:[0,q],y:[0,Math.max(100,v.mus*W*1.25)],title:'Độ lớn lực ma sát (N)',xname:'lực đẩy (N)',digits:0,lines:[{name:'Lúc đứng yên',color:C.blue,f:x=>x<=v.mus*W?x:NaN},{name:'Lúc trượt',color:C.red,f:x=>x>=v.mu*W*.999?v.mu*W:NaN,dash:[7,5]}],marks:[{x:Math.abs(v.push),y:Math.abs(f.fr),color:C.ink}]})}}}
  const graphs={name:'Đồ thị',time:true,dt:1/120,model,changed,keep:kit.pushing.keep,part:72,
    controls:[ctl.push,...a,{k:'which',name:'Đồ thị theo thời gian',at:'both',of:[['both','Lực và chuyển động'],['force','Chỉ các lực'],['move','Chỉ chuyển động']]},ctl.mu,{...ctl.mus},ctl.mass,ctl.thing,start,ctl.arrows,...(slip?[slip]:[])],
    draw(g,m,v){const h=Math.min(g.h*.34,190);scene(g,m,v,[0,0,g.w,h]);const y=h+6,r=g.h-y-2,x=8,w=g.w-16,fs=tilted?['push','pull','fr','net']:['push','fr','net']
      const force=b=>graph(g,m,b,'Các lực dọc đường',fs,{unit:'N',least:200}),move=(x,y,w,h)=>{const each=[['Vị trí','x','m',2],['Vận tốc','v','m/s',2],['Gia tốc','a','m/s²',2]];each.forEach((e,i)=>{const n=w/3;graph(g,m,[x+n*i,y,n-8,h],e[0],[e[1]],{unit:e[2],least:e[3],digits:2,lone:true})})}
      if(v.which==='force')force([x,y,w,r]);else if(v.which==='move')move(x,y,w,r);else{force([x,y,w,r*.56]);move(x,y+r*.58,w,r*.42)}}}
  // The game: a robot with a battery takes things to a house
  const order=['crate','dog','fridge','piano'],goal=tilted?[4.8,7.4]:[5.4,9.4],from=tilted?-3:-8
  const load=v=>{const id=order[m0.level%4],t=things[id];return Object.assign(v,{thing:id,mass:t[1],mu:t[2],mus:t[3],start:from,push:0,walls:true,arrows:true,...(tilted?{angle:20}:{})})};let m0={level:0}
  const need=v=>v.mass*9.8*(v.mu*(Math.max(0,-from)+goal[0]*cos(v))+goal[0]*sin(v))
  const game=v=>{const make=level=>{m0={level};load(v);const m=base(v),full=Math.round(need(v)*1.6/100)*100;return Object.assign(m,{level,full,battery:full,state:0,why:'',done:m?.done||0,left:false,right:false,pushed(v){return this.battery>0&&this.state===0?((this.right?1:0)-(this.left?1:0))*v.power:0},
      read(v){return [['Vật đang chở',things[v.thing][0]],['Pin còn',this.battery,'J'],['Vận tốc',this.u,'m/s'],['Đã giao',this.done],['Kết quả',['đang chở','giao xong','hỏng'][this.state]]]},
      back(v){m0={level:this.level};load(v)}})}
    const m=make(0),step=m.step;const wrap=m=>{const go=m.step;m.step=function(dt,v){if(this.state)return false;const w=this.wa;this.crash=0;go.call(this,dt,v);this.battery=Math.max(0,this.battery-Math.abs(this.wa-w));if(this.crash>1){this.state=2;this.why='Vật đâm vào tường, vỡ mất rồi.';return false}if(this.u===0&&!this.left&&!this.right&&this.s>=goal[0]&&this.s<=goal[1]&&Math.abs(this.forces(v).net)<1e-6){this.state=1;this.done++;return false}if(this.battery<=0&&this.u===0&&Math.abs(this.forces(v).net)<1e-6){this.state=2;this.why='Hết pin giữa đường.';return false}};m.next=(v,up)=>{const done=m.done,k=wrap(make(m.level+(up?1:0)));k.done=done;return k};return m};return wrap(m)}
  const robot={name:'Robot chuyển nhà',time:true,dt:1/120,slowly:false,model:game,keep:['t','s','u','wa','wg','wf','heat','e0','level','full','battery','state','done','why'],part:64,
    keys(m,v,key,down){const k={ArrowLeft:'left',ArrowRight:'right'}[key];if(!k)return false;m[k]=down;return true},
    controls:[{text:'Đưa vật vào nhà rồi để nó dừng hẳn trong đó, trước khi hết pin. Giữ hai nút dưới đây hoặc phím ← →.'},{hold:'left',name:'← Đẩy sang trái'},{hold:'right',name:'Đẩy sang phải →'},{k:'power',name:'Độ mạnh của robot',min:100,max:1500,step:50,at:900,unit:'N',digits:0},{do(m,v,a){a.m=m.next(v,false);a.run=false},name:'Chở lại vật này'},{do(m,v,a){a.m=m.next(v,true);a.run=false},name:'Vật tiếp theo',main:true,off:m=>m.state!==1}],
    draw(g,m,v){scene(g,m,v,[0,44,g.w,g.h-44],{free:false,hand:false,goal,robot:true});g.text('Pin',12,22);g.rect(44,13,130,18,{color:C.ink,r:4});g.rect(46,15,126*m.battery/m.full,14,{fill:m.battery/m.full>.25?C.teal:C.red,r:3});g.text(num(m.battery,0)+' J',184,22);g.text(`${things[v.thing][0]} ${num(v.mass)} kg · đã giao ${m.done}`,g.w-12,22,{align:'right'});if(m.state)g.text(m.state===1?'Giao xong! Chọn vật tiếp theo.':m.why||'Chưa giao được. Thử lại nhé.',g.w/2,62,{align:'center',size:16,bold:true,color:m.state===1?C.green:C.red})}}
  return [intro,rub,graphs,robot]
}
kit.pushing={series,things,maker,scene,body,graph,ctl,changing,keep:['t','s','u','wa','wg','wf','heat','e0','log'],G,cos,sin}
})()
