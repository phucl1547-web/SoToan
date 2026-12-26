// Field lines of a moving charge: news of every change runs out at the speed of light
;(()=>{
const {C,num,clamp,TAU}=kit,CV=2.4,OLD=5,GAP=1/30 // speed of light in lengths of the drawing per second; how much past is kept
// Where the charge is and how fast, for the motions that follow a rule
const place=(v,t)=>{const s=v.beta*CV;if(v.how==='line'){const x=((s*t+4)%14+14)%14-4-3;return [x,0,s,0]}if(v.how==='swing'){const w=TAU*v.f,A=Math.min(1.6,s/w);return [A*Math.sin(w*t),0,A*w*Math.cos(w*t),0]}if(v.how==='ring'){const w=TAU*v.f,A=Math.min(1.6,s/w);return [A*Math.cos(w*t),A*Math.sin(w*t),-A*w*Math.sin(w*t),A*w*Math.cos(w*t)]}
  if(v.how==='jump'){const T=.35,A=Math.min(1.2,s*T/2),u=(t%4)/T-2;if(t<2*T-1e-9||u<0)return [0,0,0,0];if(u>1){const back=(t%4)>2.6;const q=((t%4)-2.6)/T;return back&&q<1?[A*(1-(q-Math.sin(TAU*q)/TAU)),0,-A*(1-Math.cos(TAU*q))/T,0]:back?[0,0,0,0]:[A,0,0,0]}return [A*(u-Math.sin(TAU*u)/TAU),0,A*(1-Math.cos(TAU*u))/T,0]}
  return [0,0,0,0]}
const model=v=>({t:0,x:0,y:0,u:0,w:0,tx:0,ty:0,past:[],since:0,
  now(v){return v.how==='hand'?[this.x,this.y,this.u,this.w]:place(v,this.t)},
  step(dt,v){this.t+=dt;if(v.how==='hand'){// follows the pointer, never faster than 0,9 c, and gathers speed smoothly
      let a=clamp((this.tx-this.x)*90-this.u*19,-60,60),b=clamp((this.ty-this.y)*90-this.w*19,-60,60);this.u+=a*dt;this.w+=b*dt;const s=Math.hypot(this.u,this.w),m=.9*CV;if(s>m){this.u*=m/s;this.w*=m/s}this.x+=this.u*dt;this.y+=this.w*dt
      this.since+=dt;if(this.since>=GAP){this.since-=GAP;this.past.push([+this.x.toFixed(3),+this.y.toFixed(3),+this.u.toFixed(3),+this.w.toFixed(3)]);if(this.past.length>OLD/GAP)this.past.shift()}}},
  // The charge as it was s seconds ago
  ago(s,v){if(v.how!=='hand')return place(v,Math.max(v.how==='line'?-1e9:0,this.t-s));if(s<=this.since)return this.now(v);const i=(s-this.since)/GAP,n=this.past.length,k=n-1-Math.floor(i);if(n===0)return [0,0,0,0];if(k<1){const q=this.past[0];return [q[0],q[1],0,0]}const f=i-Math.floor(i),a=this.past[k],b=this.past[k-1];return a.map((x,j)=>x+(b[j]-x)*f)},
  // One field line: points sent out at each past moment, in the direction that the line has for the moving charge
  line(q,v){const p=[],n=v.how==='jump'?340:190;let seam=null;for(let i=0;i<=n;i++){const s=OLD*i/n,[x,y,u,w]=this.ago(s,v),b=Math.hypot(u,w)/CV;let dx=Math.cos(q),dy=Math.sin(q);if(b>1e-4){const ex=u/b/CV,ey=w/b/CV,al=dx*ex+dy*ey,ac=-dx*ey+dy*ex,g=Math.sqrt(1-b*b),d=1+b*al,A=(al+b)/d,B=ac*g/d;dx=A*ex-B*ey;dy=A*ey+B*ex}
    if(v.how==='line'&&seam!==null&&x>seam+1)break;seam=x;p.push([x+CV*s*dx,y+CV*s*dy])}return p},
  read(v){const [x,y,u,w]=this.now(v);return [['Tốc độ của điện tích so với ánh sáng',Math.hypot(u,w)/CV],['Vị trí x',x],['Vị trí y',y],['Thời gian',this.t,'s']]}
})
own({slug:'radiating-charge',version:'1.0.0',screens:[{name:'Điện tích chuyển động',time:true,auto:true,dt:1/120,model,keep:['t','x','y','u','w','tx','ty','since','past'],part:74,
  changed(m,v,k){if(k==='how')Object.assign(m,{t:0,x:0,y:0,u:0,w:0,tx:0,ty:0,since:0,past:[]})},
  controls:[{k:'how',name:'Cách chuyển động',at:'swing',of:[['hand','Tự kéo'],['line','Thẳng đều'],['swing','Dao động'],['ring','Tròn đều'],['jump','Dịch một đoạn rồi dừng']],most:3},{k:'beta',name:'Tốc độ lớn nhất, so với ánh sáng',min:0,max:.95,step:.01,at:.5,show:v=>v.how!=='hand'},{k:'f',name:'Tần số',min:.1,max:1.5,step:.05,at:.5,unit:'Hz',show:v=>v.how==='swing'||v.how==='ring'},{k:'n',name:'Số đường sức',min:4,max:32,step:4,at:16,digits:0},{k:'rings',name:'Hiện các vòng tròn lan ra với tốc độ ánh sáng',at:false},{do:m=>{m.tx=m.x;m.ty=m.y;m.u=m.w=0},name:'Dừng ngay điện tích',show:v=>v.how==='hand'},{text:(m,v)=>({hand:'Kéo điện tích, hoặc chọn nó rồi dùng phím mũi tên. Kéo nhanh rồi dừng: chỗ gấp của đường sức chạy ra xa với tốc độ ánh sáng.',line:'Chuyển động thẳng đều: đường sức vẫn thẳng và hướng từ đúng vị trí hiện tại, chỉ dồn lại theo phương vuông góc khi tốc độ lớn. Không có sóng.',swing:'Điện tích dao động nên luôn có gia tốc: các chỗ cong nối tiếp nhau lan ra thành sóng điện từ, mạnh nhất theo phương vuông góc với phương dao động.',ring:'Chuyển động tròn cũng có gia tốc nên phát sóng: đường sức cuộn thành hình xoắn.',jump:'Bên ngoài vòng tròn, đường sức vẫn hướng về chỗ cũ vì tin chưa tới. Bên trong đã hướng về chỗ mới. Chỗ gấp nối hai phần là xung sóng.'})[v.how]}],
  draw(g,m,v){const k=Math.min(g.w/9,g.h/6.4),X=x=>g.w/2+x*k,Y=y=>g.h/2-y*k,[x,y,u,w]=m.now(v);if(v.rings)for(let i=1;i<9;i++){const s=(m.t%.5)+(i-1)*.5,[a,b]=m.ago(s,v);if(s<=OLD&&(v.how!=='line'||a<=x))g.circle(X(a),Y(b),CV*s*k,{color:C.amber,width:1.2,alpha:.6})}
    for(let i=0;i<v.n;i++){const p=m.line(TAU*(i+.5)/v.n,v).map(q=>[X(q[0]),Y(q[1])]);g.path(p,{color:C.blue,width:1.8});const j=p.findIndex(q=>Math.hypot(q[0]-X(x),q[1]-Y(y))>k*.75);if(j>0){const a=p[j-1],b=p[j];g.arrow(a[0],a[1],b[0]+(b[0]-a[0])*.2,b[1]+(b[1]-a[1])*.2,{color:C.blue,width:2})}}
    const s=Math.hypot(u,w);if(s>.05)g.arrow(X(x),Y(y),X(x)+u*k*.45,Y(y)-w*k*.45,{color:C.green,width:4,name:'v'});g.circle(X(x),Y(y),13,{fill:C.red,color:'#fff',width:2});g.text('+',X(x),Y(y)+.5,{align:'center',color:'#fff',halo:null,bold:true,size:18});if(v.how==='hand')g.grip('q',X(x),Y(y),{name:'Điện tích',value:`${num(x)}; ${num(y)}`,r:30,by:(a,b)=>{m.tx=clamp(m.tx+a*.4,-3.6,3.6);m.ty=clamp(m.ty-b*.4,-2.6,2.6)},move:(a,b)=>{m.tx=clamp((a-g.w/2)/k,-3.6,3.6);m.ty=clamp((g.h/2-b)/k,-2.6,2.6)}})
    g.text(`v = ${num(s/CV)} c`,12,16,{bold:true});g.line(12,g.h-16,12+k,g.h-16,{color:C.ink,width:2});g.text(`ánh sáng đi hết đoạn này trong ${num(1/CV)} s`,20+k,g.h-16,{color:C.soft})
  }}]})
kit.moving={CV}
})()
