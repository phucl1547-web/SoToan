// uses: lib-disc
// A force on a platform: its torque, the moment of inertia, angular acceleration and angular momentum
;(()=>{
const {C,num,clamp,TAU,push}=kit,{beetle,disc}=kit.turning,BIG=2,BUG=2
const model=v=>({t:0,th:0,w:0,L:0,r:[1,1.6],p:[.9,3.6],log:[],
  inertia(v){return .5*v.M*(v.R*v.R+v.hole*v.hole)+(v.bugs?BUG*(Math.min(this.r[0],v.R)**2+Math.min(this.r[1],v.R)**2):0)},
  // The force acts at distance r from the axle, at an angle to the radius; the brake rubs at the rim against the motion
  torque(v){const f=v.push?v.r*v.F*Math.sin(v.ang*Math.PI/180):0,most=v.brake*v.R,b=Math.abs(this.w)>1e-6?-Math.sign(this.w)*most:Math.abs(f)<=most?-f:-Math.sign(f)*most;return {f,b,all:f+b}},
  step(dt,v){const q=this.torque(v),I=this.inertia(v),d=q.all*dt;let w=(this.L+d)/I;if(q.b&&this.w&&w*this.w<0&&Math.abs(q.f)<=v.brake*v.R)w=0;const old=this.L/I;this.th+=(old+w)/2*dt;this.w=w;this.L=w*I;this.t+=dt;this.note(v)},
  note(v){const q=this.torque(v),I=this.inertia(v);push(this.log,[this.t,q.f,q.b,q.all,q.all/I,this.w,I,this.L,.5*I*this.w**2],.05,1200)},
  read(v){const q=this.torque(v),I=this.inertia(v);return [['Thời gian',this.t,'s'],['Moment của lực',q.f,'N·m'],['Moment phanh',q.b,'N·m'],['Moment tổng',q.all,'N·m'],['Moment quán tính',I,'kg·m²'],['Gia tốc góc',q.all/I,'rad/s²'],['Tốc độ góc',this.w,'rad/s'],['Moment động lượng',this.L,'kg·m²/s'],['Động năng quay',.5*I*this.w**2,'J']]}
})
const begin=v=>{const m=model(v);m.note(v);return m}
function plate(g,m,v,[x,y,w,h]){
  const cx=x+w/2,cy=y+h/2,k=(Math.min(w,h)/2-34)/BIG,q=m.torque(v);disc(g,cx,cy,k,v.R,v.hole,m.th)
  if(v.bugs)for(let i=0;i<2;i++){const a=m.th+m.p[i],r=clamp(m.r[i],Math.min(v.hole+.12,v.R-.1),v.R-.05);m.r[i]=r;const px=cx+Math.cos(a)*r*k,py=cy-Math.sin(a)*r*k;beetle(g,px,py,-a-Math.PI/2*(m.w<0?-1:1),clamp(k*.16,9,14),['#d8352a','#3f8f6b'][i],!i);g.grip('bug'+i,px,py,{name:['Bọ rùa 2 kg','Bọ xanh 2 kg'][i],value:`cách trục ${num(r)} m`,r:20,by:(a,b)=>{m.r[i]=clamp(r+(a-b)*.05,v.hole+.12,v.R-.05);m.w=m.L/m.inertia(v)},move:(a,b)=>{m.r[i]=clamp(Math.hypot(a-cx,b-cy)/k,v.hole+.12,v.R-.05);m.p[i]=Math.atan2(cy-b,a-cx)-m.th;m.w=m.L/m.inertia(v)}})}
  // The place where the force acts stays before us, at the right; the platform slips under it
  const px=cx+v.r*k,py=cy,a=v.ang*Math.PI/180,len=k*.028,s=v.push?v.F*len:0,tx=px+Math.cos(a)*s,ty=py-Math.sin(a)*s;g.line(cx,cy,px,py,{color:C.ink,width:2.5,dash:[6,4]});g.text(`r = ${num(v.r)} m`,(cx+px)/2,cy+(v.push&&Math.sin(a)>0?-13:14),{align:'center'})
  if(v.arm&&v.push&&Math.abs(Math.sin(a))>.02&&Math.abs(Math.cos(a))>.03){const d=v.r*Math.sin(a),fx=cx+Math.sin(a)*d*k,fy=cy+Math.cos(a)*d*k;g.line(px-Math.cos(a)*BIG*k,py+Math.sin(a)*BIG*k,px+Math.cos(a)*BIG*k*.6,py-Math.sin(a)*BIG*k*.6,{color:C.orange,width:1.2,dash:[4,4]});g.line(cx,cy,fx,fy,{color:C.violet,width:3});g.text(`tay đòn ${num(Math.abs(d))} m`,(cx+fx)/2,(cy+fy)/2+(fy>cy?16:-14),{align:'center'})}
  if(v.push)g.arrow(px,py,tx,ty,{color:C.orange,width:6,name:'F'});g.circle(px,py,8,{fill:C.orange,color:'#fff',width:2});const far=s>34;if(v.push){const hx=far?tx:px+Math.cos(a)*34,hy=far?ty:py-Math.sin(a)*34;if(!far)g.circle(hx,hy,7,{fill:'#fff',color:C.orange,width:3});g.grip('force',hx,hy,{name:'Đầu vectơ lực',value:`${num(v.F)} N, ${num(v.ang)} độ`,r:22,by:(x,y)=>{v.F=clamp(v.F+x*1,0,50);v.ang=clamp(v.ang-y*5,-180,180)},move:(x,y)=>{const d=Math.hypot(x-px,y-py);v.F=Math.round(clamp(d/len,0,50));if(d>8)v.ang=clamp(Math.round(Math.atan2(py-y,x-px)*36/Math.PI)*5,-180,180)}})}
  g.grip('place',px,py,{name:'Điểm đặt lực',value:`cách trục ${num(v.r)} m`,r:18,by:d=>{v.r=clamp(+(v.r+d*.05).toFixed(2),.1,v.R)},move:x=>{v.r=+clamp((x-cx)/k,.1,v.R).toFixed(2)}})
  if(v.brake){const b=cy+v.R*k;g.rect(cx-20,b+1,40,12,{fill:C.red,r:3});g.text(`phanh ${num(v.brake)} N`,cx+26,b+10)}
  if(Math.abs(m.w)>.05){const R=v.R*k+14,s=m.w>0?-1:1,e=clamp(Math.abs(m.w)*.16,.2,1.5),a0=-2.2;g.arc(cx,cy,R,s>0?a0:a0-e,s>0?a0+e:a0,{color:C.blue,width:4});const t=s>0?a0+e:a0-e,X=cx+Math.cos(t)*R,Y=cy+Math.sin(t)*R;g.arrow(X,Y,X-Math.sin(t)*s*13,Y+Math.cos(t)*s*13,{color:C.blue,width:3});g.text(`ω = ${num(m.w)} rad/s`,x+8,y+12)}
}
const force=[{k:'push',name:'Có lực tác dụng',at:true},{k:'F',name:'Độ lớn lực F',min:0,max:50,step:1,at:20,unit:'N',show:v=>v.push},{k:'r',name:'Điểm đặt lực cách trục r',min:.1,max:2,step:.05,at:1.5,unit:'m',show:v=>v.push},{k:'ang',name:'Góc giữa bán kính và lực',min:-180,max:180,step:5,at:90,unit:'°',show:v=>v.push},{k:'arm',name:'Hiện tay đòn',at:true,show:v=>v.push}],body=[{k:'brake',name:'Lực phanh ở vành',min:0,max:30,step:1,at:0,unit:'N'},{k:'M',name:'Khối lượng mâm',min:5,max:60,step:1,at:20,unit:'kg'},{k:'R',name:'Bán kính ngoài',min:.8,max:2,step:.05,at:2,unit:'m'},{k:'hole',name:'Bán kính trong',min:0,max:1.6,step:.05,at:0,unit:'m'},{k:'bugs',name:'Có hai con bọ 2 kg',at:false}],zero={do:(m,v)=>{m.w=m.L=0;m.note(v)},name:'Dừng mâm'}
const changed=(m,v,k)=>{if(k==='R'){v.hole=Math.min(v.hole,+(v.R-.2).toFixed(2));v.r=Math.min(v.r,v.R)}if(k==='hole')v.hole=Math.min(v.hole,+(v.R-.2).toFixed(2));if(k==='r')v.r=Math.min(v.r,v.R)
  // What is changed on the turning platform keeps the angular momentum
  if(['M','R','hole','bugs'].includes(k))m.w=m.L/m.inertia(v)}
const words={text:(m,v)=>{const q=m.torque(v),I=m.inertia(v);return `M = r·F·sinα = ${num(v.push?v.r:0)} · ${num(v.push?v.F:0)} · sin${num(v.ang)}° = ${num(q.f)} N·m. I = ${num(I)} kg·m². Gia tốc góc = M/I = ${num(q.all/I)} rad/s².`}}
const base={time:true,dt:1/120,model:begin,changed,keep:['t','th','w','L','r','p','log'],part:70}
const lay=(g,m,v,list)=>{const side=g.w>g.h*1.15,W=side?g.w*.5:g.w,h=side?g.h:g.h*.52;plate(g,m,v,[0,0,W,h]);const X=side?W+4:8,Y=side?4:h+2,w=g.w-X-8,H=g.h-Y-2,wide=!side&&list.length===2&&H<230,n=list.length,T=Math.max(5,m.t*1.03);list.forEach(([title,is,names,cols,least],i)=>{const [a,b]=kit.span(m.log,is,least);g.graph({box:wide?[X+w/2*i,Y,w/2-6,H]:[X,Y+H/n*i,w,H/n-4],x:[0,T],y:[a,b],title,gutter:38,xname:wide||i===n-1?'t (s)':'',xticks:wide||i===n-1,digits:2,lines:is.map((c,q)=>({pts:m.log,i:c,name:names[q],color:cols[q],end:true}))})})}
own({slug:'torque',version:'1.0.0',screens:[
  {...base,name:'Moment lực',controls:[...force,body[0],zero,words,...body.slice(1)],draw(g,m,v){lay(g,m,v,[['Moment lực (N·m)',v.brake?[1,2,3]:[1],v.brake?['Lực F','Phanh','Tổng']:[''],[C.orange,C.red,C.ink],20],['Gia tốc góc (rad/s²)',[4],[''],[C.teal],1]])}},
  {...base,name:'Moment quán tính',controls:[...body.slice(1),...force.map(c=>c.k==='arm'?{...c,at:false}:c),body[0],zero,words],draw(g,m,v){lay(g,m,v,[['Moment quán tính (kg·m²)',[6],[''],[C.violet],20],['Tốc độ góc (rad/s)',[5],[''],[C.blue],2]])}},
  {...base,name:'Moment động lượng',controls:[...force.map(c=>c.k==='arm'?{...c,at:false}:c),body[0],...body.slice(1).map(c=>c.k==='bugs'?{...c,at:true}:c),zero,{text:(m,v)=>`L = I·ω = ${num(m.inertia(v))} · ${num(m.w)} = ${num(m.L)} kg·m²/s. Khi không có moment ngoài, kéo hai con bọ lại gần trục thì I giảm, ω tăng, còn L giữ nguyên.`}],draw(g,m,v){lay(g,m,v,[['Moment quán tính (kg·m²)',[6],[''],[C.violet],20],['Tốc độ góc (rad/s)',[5],[''],[C.blue],2],['Moment động lượng (kg·m²/s)',[7],[''],[C.green],20]])}}
]})
})()
