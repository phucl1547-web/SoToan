// uses: lib-disc
// Ladybug revolution: two beetles on one turning platform share the angle, the angular velocity and acceleration, but not
// the velocity along the circle
;(()=>{
const {C,num,clamp,TAU,push}=kit,{beetle,disc}=kit.turning,BIG=4
const model=v=>({t:0,th:v.th/180*Math.PI,w:v.w,al:v.a,r:[2,3.5],p:[0,2.2],to:null,log:[],
  step(dt,v){
    if(v.drive==='th'){const k=60,d=2*Math.sqrt(k);this.al=k*((this.to??this.th)-this.th)-d*this.w;this.w+=this.al*dt;this.th+=this.w*dt}
    else{const a=v.drive==='a'?v.a:0;this.al=a;if(v.drive==='w')this.w=v.w;this.th+=this.w*dt+a*dt*dt/2;this.w=clamp(this.w+a*dt,-9,9);if(Math.abs(this.w)>=9&&a*this.w>0)this.al=0}
    this.t+=dt;this.note()
  },
  note(){push(this.log,[this.t,this.th,this.w,this.al,Math.abs(this.w)*this.r[0],Math.abs(this.w)*this.r[1],...this.r.map(r=>Math.hypot(this.w*this.w*r,this.al*r))],.05,900)},
  back(){},
  read(){const w=Math.abs(this.w);return [['Thời gian',this.t,'s'],['Góc quay',this.th*180/Math.PI,'°'],['Tốc độ góc',this.w,'rad/s'],['Gia tốc góc',this.al,'rad/s²'],...['Bọ rùa','Bọ xanh'].flatMap((n,i)=>[[n+': bán kính',this.r[i],'m'],[n+': vận tốc dài',w*this.r[i],'m/s'],[n+': gia tốc',Math.hypot(w*w*this.r[i],this.al*this.r[i]),'m/s²']])]}
})
const begin=v=>{const m=model(v);m.note();return m}
function plate(g,m,v,[x,y,w,h]){
  const cx=x+w/2,cy=y+h/2,k=(Math.min(w,h)/2-26)/BIG;disc(g,cx,cy,k,BIG,0,m.th);const names=['Bọ rùa','Bọ xanh'],cols=['#d8352a','#3f8f6b']
  if(v.path)for(let i=0;i<2;i++)g.circle(cx,cy,m.r[i]*k,{color:cols[i],dash:[4,5],width:1.5})
  // The edge turns the platform by hand; the beetles lie above it
  const hx=cx+Math.cos(m.th)*BIG*k,hy=cy-Math.sin(m.th)*BIG*k;g.circle(hx,hy,9,{fill:C.green,color:'#fff',width:2});g.grip('edge',hx,hy,{name:'Quay mâm',value:num(m.th*180/Math.PI,0)+' độ',by:(a,b)=>turn(m,v,m.th+(a-b)*.1),move:(a,b)=>{let t=Math.atan2(cy-b,a-cx);const now=m.to??m.th;t+=Math.round((now-t)/TAU)*TAU;turn(m,v,t)}})
  for(let i=0;i<2;i++){const a=m.th+m.p[i],r=m.r[i],px=cx+Math.cos(a)*r*k,py=cy-Math.sin(a)*r*k,u=[-Math.sin(a),-Math.cos(a)],n=[-Math.cos(a),Math.sin(a)],s=clamp(k*.33,9,15),dir=m.w<0?-1:1;beetle(g,px,py,Math.atan2(u[1]*dir,u[0]*dir),s,cols[i],i===0)
    const V=k*.17,A=k*.05;if(v.vv)g.arrow(px,py,px+u[0]*m.w*r*V,py+u[1]*m.w*r*V,{color:C.blue,width:4,name:'v'+'₁₂'[i]});if(v.va){const an=m.w*m.w*r,at=m.al*r;g.arrow(px,py,px+(n[0]*an+u[0]*at)*A,py+(n[1]*an+u[1]*at)*A,{color:C.orange,width:4,name:'a'+'₁₂'[i]})}
    g.grip('bug'+i,px,py,{name:names[i],value:`bán kính ${num(r)} m`,r:22,by:(a,b)=>{m.r[i]=clamp(r+(a-b)*.1,.3,BIG-.2)},move:(a,b)=>{m.r[i]=clamp(Math.hypot(a-cx,b-cy)/k,.3,BIG-.2);if(Math.hypot(a-cx,b-cy)>6)m.p[i]=Math.atan2(cy-b,a-cx)-m.th}})}
}
const turn=(m,v,t)=>{v.drive='th';m.to=t}
const controls=[{k:'drive',name:'Điều khiển bằng',at:'w',of:[['th','Kéo mâm'],['w','Tốc độ góc'],['a','Gia tốc góc']]},{k:'w',name:'Tốc độ góc ω',min:-6,max:6,step:.1,at:1.5,unit:'rad/s',show:v=>v.drive==='w'},{k:'a',name:'Gia tốc góc',min:-3,max:3,step:.05,at:.5,unit:'rad/s²',show:v=>v.drive==='a'},{k:'th',name:'Góc lúc đầu',min:-180,max:180,step:5,at:0,unit:'°',show:v=>v.drive!=='th'},{k:'vv',name:'Vectơ vận tốc dài',at:true},{k:'va',name:'Vectơ gia tốc',at:false},{k:'path',name:'Đường tròn đi qua',at:true}]
const pair={text:m=>`Cùng ω = ${num(m.w)} rad/s. Bọ rùa cách trục ${num(m.r[0])} m: v₁ = ${num(Math.abs(m.w)*m.r[0])} m/s. Bọ xanh cách trục ${num(m.r[1])} m: v₂ = ${num(Math.abs(m.w)*m.r[1])} m/s.`}
const changed=(m,v,k,a)=>{if(k==='drive'&&v.drive==='th')m.to=m.th;if(k==='th'){const r=m.r,p=m.p;a.m=begin(v);a.m.r=r;a.m.p=p}},keep=['t','th','w','al','r','p','to','log']
own({slug:'rotation',version:'1.0.0',screens:[
  {name:'Hai con bọ',time:true,auto:true,dt:1/120,model:begin,changed,keep,part:60,controls:[...controls,pair],draw(g,m,v){plate(g,m,v,[0,0,g.w,g.h])}},
  {name:'Đồ thị',time:true,auto:true,dt:1/120,model:begin,changed,keep,part:72,controls:[controls[0],controls[1],controls[2],{k:'what',name:'Đồ thị',at:'line',of:[['angle','Góc, ω và gia tốc góc'],['line','ω và vận tốc dài'],['acc','Gia tốc của hai con']]},...controls.slice(3),pair],
    draw(g,m,v){const side=g.w>g.h*1.15,W=side?g.w*.45:g.w,h=side?g.h:g.h*.44;plate(g,m,v,[0,0,W,h]);const X=side?W+4:8,Y=side?4:h+2,w=g.w-X-8,H=g.h-Y-2,t=Math.max(10,m.t),near=(is,least,low)=>{let a=0,b=least;for(const r of m.log)if(r[0]>t-10.1)for(const i of is){b=Math.max(b,r[i]*1.12);a=Math.min(a,r[i]*1.12)}return [low?Math.min(a,low):a,b]}
      const G=(n,all,title,is,names,cols,least,low)=>g.graph({box:[X,Y+H/all*n,w,H/all-4],x:[t-10,t],y:near(is,least,low),title,gutter:38,xname:n===all-1?'t (s)':'',xticks:n===all-1,digits:2,lines:is.map((i,q)=>({pts:m.log,i,name:names[q],color:cols[q],end:true}))}),two=['Bọ rùa','Bọ xanh'],col=[C.red,C.green]
      if(v.what==='angle'){G(0,3,'Góc quay (rad)',[1],[''],[C.blue],2);G(1,3,'ω (rad/s)',[2],[''],[C.orange],2);G(2,3,'Gia tốc góc (rad/s²)',[3],[''],[C.teal],1)}else if(v.what==='line'){G(0,2,'Tốc độ góc chung ω (rad/s)',[2],[''],[C.orange],2);G(1,2,'Vận tốc dài (m/s)',[4,5],two,col,3)}else{G(0,2,'Gia tốc góc chung (rad/s²)',[3],[''],[C.teal],1);G(1,2,'Độ lớn gia tốc (m/s²)',[6,7],two,col,3)}}}
]})
})()
