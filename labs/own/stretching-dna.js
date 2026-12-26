// Pulling one DNA strand: easy at first, very stiff when it is nearly straight
;(()=>{
const {C,num,clamp,bell,push}=kit,KT=4.11,N=44
// Force of a worm-like chain (Marko and Siggia's formula), z = share of the full length
const worm=(z,P)=>KT/P*(1/(4*(1-z)**2)-.25+z)
// The freely jointed chain: joints every 2P that turn without effort; the force for a given z by halving
const joints=(z,P)=>{const L=x=>x<1e-4?x/3:1/Math.tanh(x)-1/x;let a=0,b=4000;for(let i=0;i<60;i++){const q=(a+b)/2;L(q)<z?a=q:b=q}return (a+b)/2*KT/(2*P)}
const drag=a=>6*Math.PI*1e-3*a*1e-9*1e6 // pN·ms/nm
const at=(F,P)=>{let a=0,b=.9995;for(let i=0;i<50;i++){const q=(a+b)/2;worm(q,P)<F?a=q:b=q}return (a+b)/2}
const model=v=>{const m={t:0,seed:77,z:.45,p:[],notes:[],
  // The strand for the eye: links of equal length shaken about between its two ends
  step(dt,v){this.t+=dt;if(v.how==='flow'){const want=at(drag(500)*v.flow,v.P);this.z+=(want-this.z)*(1-Math.exp(-dt*2.5))}const p=this.p,l=1/(N-1);for(let i=1;i<N-1;i++){p[i][0]+=bell(this)*.0045;p[i][1]+=bell(this)*.0045}this.tidy(l)},
  tidy(l){const p=this.p;for(let k=0;k<26;k++){p[0][0]=0;p[0][1]=0;p[N-1][0]=this.z;p[N-1][1]=0;for(let i=0;i<N-1;i++){const a=p[i],b=p[i+1],x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||1e-6,s=(d-l)/d,u=i===0?0:i===N-2?1:.5;a[0]+=x*s*u;a[1]+=y*s*u;const w=i===N-2?0:i===0?1:.5;b[0]-=x*s*w;b[1]-=y*s*w}for(const q of p)q[1]=clamp(q[1],-.2,.2)}},
  F(v){return worm(this.z,v.P)},
  read(v){return [['Hai đầu cách nhau',this.z*v.L,'nm'],['Phần đã kéo thẳng',this.z*100,'%'],['Lực kéo',this.F(v),'pN'],['Lực theo mô hình các khúc nối',joints(this.z,v.P),'pN'],['Số điểm đã ghi',this.notes.length]]}}
  for(let i=0;i<N;i++)m.p.push([i/(N-1)*m.z,.1*Math.sin(i*1.4)*Math.sin(i/(N-1)*Math.PI)]);for(let i=0;i<30;i++)m.tidy(1/(N-1));return m}
const own1={text:(m,v)=>{const F=m.F(v);return m.z<.5?`Sợi còn cuộn nhiều: chỉ cần ${num(F,3)} pN. Lực này không phải do sợi bị giãn mà do chuyển động nhiệt luôn làm nó rối lại.`:m.z<.9?`Đã thẳng ${num(m.z*100,0)} %, lực ${num(F,2)} pN và đang tăng nhanh dần.`:`Gần thẳng hết: ${num(F,1)} pN. Kéo thêm một chút nữa lực đã tăng rất nhiều.`}}
own({slug:'stretching-dna',version:'1.0.0',screens:[{name:'Kéo giãn sợi ADN',time:true,auto:true,dt:1/60,model,keep:['t','seed','z','p','notes'],part:68,
  controls:[{k:'how',name:'Kéo bằng',at:'trap',of:[['trap','Bẫy quang học'],['flow','Dòng nước']]},{k:'flow',name:'Tốc độ dòng nước',min:0,max:1500,step:10,at:60,unit:'µm/s',digits:0,show:v=>v.how==='flow'},{do:m=>{m.z=clamp(m.z+.05,.02,.985)},name:'Kéo thêm 5 %',show:v=>v.how==='trap'},{do:m=>{m.z=clamp(m.z-.05,.02,.985)},name:'Nhả bớt 5 %',show:v=>v.how==='trap'},{k:'L',name:'Chiều dài của sợi khi thẳng',min:600,max:6000,step:100,at:2400,unit:'nm',digits:0},{k:'P',name:'Độ dài bền (sợi cứng hay mềm)',min:20,max:100,step:5,at:50,unit:'nm',digits:0},{k:'other',name:'Vẽ thêm mô hình các khúc nối',at:false},{do:(m,v)=>{if(m.notes.length<14)m.notes.push([+(m.z*v.L).toFixed(1),+m.F(v).toFixed(4)])},name:'Ghi điểm này lên đồ thị',main:true},{do:m=>{m.notes=[]},name:'Xóa các điểm',show:(v,m)=>m.notes.length>0},own1,{text:'ADN xoắn kép có độ dài bền khoảng 50 nm. Trên khoảng 60 pN, sợi thật còn đổi cấu trúc; mô hình này không tính phần đó.'}],
  draw(g,m,v){
    const wide=g.w>640,h=wide?g.h*.44:g.h*.42,x0=34,W=g.w-74,X=z=>x0+z*W,cy=h*.52,k=Math.min(W,h*2.2);g.rect(0,0,g.w,h,{fill:'#eef6fb'});if(v.how==='flow')for(let i=0;i<14;i++){const y=(i+.5)*h/14,x=((i*.618+m.t*v.flow/1500*.8+m.t*.02)%1)*g.w;g.line(x,y,x+12+v.flow*.02,y,{color:C.sky,width:1.6})}
    g.rect(6,cy-h*.3,x0-14,h*.6,{fill:C.steel,r:4});g.text('ghim',8,cy+h*.3+13,{color:C.soft});let pt=m.p.map(q=>[X(q[0]),cy+q[1]*k]);for(let j=0;j<3;j++)pt=pt.map((q,i)=>i&&i<N-1?[(pt[i-1][0]+2*q[0]+pt[i+1][0])/4,(pt[i-1][1]+2*q[1]+pt[i+1][1])/4]:q);g.path(pt,{color:'#fff',width:7});g.path(pt,{color:C.violet,width:3.5});const bx=X(m.z),r=17;if(v.how==='trap'){g.path([[bx-26,0],[bx+26,0],[bx+9,cy],[bx+26,h],[bx-26,h],[bx-9,cy]],{close:true,fill:'#e2452f',alpha:.22});g.text('laze',bx+30,14,{color:C.soft,align:bx>g.w-70?'right':'left'})}
    const F=m.F(v);g.circle(bx,cy,r,{fill:'#8fa7b5',color:C.ink,width:1.5});g.arrow(bx,cy,Math.max(4,bx-clamp(20+Math.log10(1+F*20)*34,20,g.w*.3)),cy,{color:C.orange,width:4});g.text(`sợi kéo hạt ${num(F,F<1?3:1)} pN`,Math.max(150,bx-6),cy-r-15,{align:'right',bold:true})
    if(v.how==='trap')g.grip('bead',bx,cy,{name:'Hạt ở đầu sợi',value:num(m.z*v.L,0)+' nm',axis:'x',r:30,by:a=>{m.z=clamp(m.z+a*.01,.02,.985)},move:x=>{m.z=clamp((x-x0)/W,.02,.985)}});const yr=h-12;g.line(X(0),yr,X(m.z),yr,{color:C.ink,width:1.5});for(const q of [0,m.z])g.line(X(q),yr-5,X(q),yr+5,{color:C.ink,width:1.5});g.text(`${num(m.z*v.L,0)} nm trên ${num(v.L,0)} nm`,Math.max(x0+70,X(m.z/2)),yr-13,{align:'center'})
    const top=Math.max(2,Math.min(80,F*1.35),...m.notes.map(q=>q[1]*1.1)),lines=[{f:x=>Math.min(top*1.3,worm(Math.min(.9995,x/v.L),v.P)),color:C.violet,name:'Mô hình sợi uốn được'}];if(v.other)lines.push({f:x=>Math.min(top*1.3,joints(Math.min(.9995,x/v.L),v.P)),color:C.teal,dash:[6,5],name:'Mô hình các khúc nối'});if(m.notes.length)lines.push({pts:[...m.notes].sort((a,b)=>a[0]-b[0]),color:C.ink,dots:true,name:'Điểm đã ghi'});g.graph({box:[8,h+6,g.w-18,g.h-h-10],x:[0,v.L*1.02],y:[0,top],title:'Lực (pN) theo khoảng cách hai đầu',xname:'nm',legend:true,lines,marks:[{x:m.z*v.L,y:Math.min(top,F),name:'',color:C.orange}]})
  }}]})
kit.strand={worm,joints}
})()
