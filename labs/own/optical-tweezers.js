// A small bead held by a focused laser beam in water: pulled to the centre, shaken by the molecules, dragged by a flow
;(()=>{
const {C,num,clamp,bell,push}=kit,KT=4.11,WAIST=500 // pN·nm; width of the beam at its narrowest, nm
// Units: nm, ms, pN. Drag of a ball in water 6πηa, stiffness in proportion to the power
const drag=v=>6*Math.PI*1e-3*v.a*1e-9*1e6,stiff=v=>v.P*1.2e-4 // pN·ms/nm ; pN/nm
const pull=(v,dx,dy)=>{const f=-stiff(v)*Math.exp(-(dx*dx+dy*dy)/WAIST/WAIST*2);return [f*dx,f*dy]}
const model=v=>({t:0,seed:23,x:60,y:0,X:0,Y:0,free:false,log:[],s2:0,s1:0,n:0,
  step(dt,v){const g=drag(v),h=dt*v.slow/8,flow=v.flow // 1 µm/s = 1 nm/ms
    for(let i=0;i<8;i++){const [fx,fy]=v.P>0?pull(v,this.x-this.X,this.y-this.Y):[0,0],s=v.shake?Math.sqrt(2*KT*h/g):0;this.x+=(fx/g+flow)*h+s*bell(this);this.y+=fy/g*h+s*bell(this)}
    this.y=clamp(this.y,-620,620);this.free=Math.hypot(this.x-this.X,this.y-this.Y)>WAIST*1.3;if(Math.abs(this.x)>1500){this.x=clamp(this.x,-1500,1500)}
    this.t+=dt*v.slow;push(this.log,[this.t,this.x-this.X],v.slow*.03,400);const d=this.x-this.X;this.n++;this.s1+=d;this.s2+=d*d},
  F(v){return v.P>0?pull(v,this.x-this.X,this.y-this.Y):[0,0]},
  read(v){const [a,b]=this.F(v);return [['Hạt lệch khỏi tâm bẫy',Math.hypot(this.x-this.X,this.y-this.Y),'nm'],['Lực của bẫy lên hạt',Math.hypot(a,b),'pN'],['Lực kéo của dòng nước',drag(v)*v.flow,'pN'],['Độ cứng của bẫy',stiff(v),'pN/nm'],['Lực giữ lớn nhất',stiff(v)*WAIST/2*Math.exp(-.5),'pN'],['Hạt trong bẫy',this.free?'đã thoát ra':'có']]}
})
const home=m=>{m.x=m.X;m.y=m.Y;m.free=false;m.n=m.s1=m.s2=0},still=m=>{m.n=m.s1=m.s2=0}
own({slug:'optical-tweezers',version:'1.0.0',screens:[{name:'Bẫy quang học',time:true,auto:true,dt:1/60,model,keep:['t','seed','x','y','X','Y','free','log','n','s1','s2'],part:68,changed:m=>still(m),
  controls:[{k:'P',name:'Công suất laze',min:0,max:1000,step:10,at:400,unit:'mW',digits:0},{k:'flow',name:'Tốc độ dòng nước',min:-600,max:600,step:10,at:0,unit:'µm/s',digits:0},{k:'a',name:'Bán kính hạt',min:100,max:300,step:10,at:200,unit:'nm',digits:0},{k:'slow',name:'Mỗi giây trên màn hình là',at:1,of:[[.1,'0,1 ms'],[1,'1 ms'],[10,'10 ms']]},{k:'shake',name:'Chuyển động Brown',at:true},{k:'forces',name:'Hiện các lực',at:true},{do:home,name:'Đưa hạt về tâm bẫy'},{text:(m,v)=>m.free?'Hạt đã ra khỏi vùng laze giữ được. Nhấn Đưa hạt về tâm bẫy để thử lại.':`Gần tâm, lực kéo về tỉ lệ với độ lệch: F = k·x, k = ${num(stiff(v),3)} pN/nm. ${v.flow?`Dòng nước kéo ${num(drag(v)*Math.abs(v.flow),2)} pN nên hạt nằm lệch khoảng ${num(drag(v)*Math.abs(v.flow)/stiff(v),0)} nm.`:v.shake&&m.n>30?`Các phân tử nước làm hạt rung khoảng ${num(Math.sqrt(m.s2/m.n),1)} nm quanh tâm.`:''}`},{text:'Kéo chùm laze để mang hạt đi. Kéo hạt ra xa rồi thả để xem nó trở về.'}],
  draw(g,m,v){
    const hb=Math.max(126,g.h*.33),h=g.h-hb,k=Math.min(g.w/1500,h/900),cx=g.w/2,cy=h/2,X=x=>cx+x*k,Y=y=>cy-y*k;g.rect(0,0,g.w,h,{fill:'#eef6fb'});g.within(0,0,g.w,h,()=>{
      // Beam: narrow in the middle, wide above and below
      const side=s=>{const p=[];for(let i=0;i<=40;i++){const y=h*i/40,z=(y-Y(m.Y))/(300*k);p.push([X(m.X)+s*WAIST*.5*k*Math.sqrt(1+z*z*.45),y])}return p};g.path([...side(-1),...side(1).reverse()],{close:true,fill:'#e2452f',alpha:.05+.3*v.P/1000});if(v.flow)for(let i=0;i<12;i++){const y=(i+.5)*h/12,x=(((i*.618+m.t*v.flow*k/g.w/v.slow*.25)%1)+1)%1*g.w,l=Math.min(46,8+Math.abs(v.flow)*.08);g.line(x-l/2,y,x+l/2,y,{color:C.sky,width:1.6})}
      g.line(X(m.X)-9,Y(m.Y),X(m.X)+9,Y(m.Y),{color:C.red,width:2});g.line(X(m.X),Y(m.Y)-9,X(m.X),Y(m.Y)+9,{color:C.red,width:2});const r=Math.max(9,v.a*k);g.circle(X(m.x),Y(m.y),r,{fill:'#8fa7b5',alpha:.88,color:C.ink,width:1.5});g.circle(X(m.x)-r*.3,Y(m.y)-r*.35,r*.25,{fill:'#fff',alpha:.7})
      if(v.forces){const [a,b]=m.F(v),f=Math.hypot(a,b),s=f>.05?clamp(18+f*26,18,g.w*.27)/f:0;if(s)g.arrow(X(m.x),Y(m.y),X(m.x)+a*s,Y(m.y)-b*s,{color:C.orange,width:4,name:`${num(f,1)} pN`});const d=drag(v)*v.flow;if(Math.abs(d)>.05)g.arrow(X(m.x),Y(m.y)+r+9,X(m.x)+Math.sign(d)*clamp(18+Math.abs(d)*26,18,g.w*.27),Y(m.y)+r+9,{color:C.blue,width:4,name:`nước ${num(Math.abs(d),1)} pN`})}})
    g.grip('trap',X(m.X),Math.max(18,Y(m.Y)-h*.36),{name:'Chùm laze',value:num(m.X,0)+' nm',axis:'x',r:26,by:a=>{m.X=clamp(m.X+a*20,-600,600);still(m)},move:x=>{m.X=clamp((x-cx)/k,-600,600);still(m)}});const ty=Math.max(18,Y(m.Y)-h*.36);g.rect(X(m.X)-20,ty-11,40,22,{fill:C.red,color:'#fff',width:1.5,r:8});g.text('laze',X(m.X),ty,{align:'center',color:'#fff',halo:null})
    g.grip('bead',X(m.x),Y(m.y),{name:'Hạt',value:`${num(m.x-m.X,0)} nm`,r:Math.max(24,v.a*k),by:(a,b)=>{m.x=clamp(m.x+a*40,-700,700);m.y=clamp(m.y-b*40,-400,400);still(m)},move:(x,y)=>{m.x=clamp((x-cx)/k,-700,700);m.y=clamp((cy-y)/k,-400,400);still(m)}});g.line(12,h-14,12+200*k,h-14,{color:C.ink,width:2.5});g.text('200 nm',18+200*k,h-14)
    const w=g.w*.46,D=v.flow||Math.abs(m.x-m.X)>150?600:120,U=x=>-stiff(v)*WAIST*WAIST/4*Math.exp(-2*x*x/WAIST/WAIST)/KT,d=m.x-m.X,span=v.slow*12*.6;g.graph({box:[8,h+4,w-14,hb-8],x:[-600,600],y:[U(0)*1.12-1,0],title:'Thế năng (kT)',xname:'lệch (nm)',lines:[{f:U,color:C.violet}],marks:Math.abs(d)<600?[{x:d,y:U(d),name:'',color:C.ink}]:[]});const T=Math.max(span,m.t);g.graph({box:[w+4,h+4,g.w-w-14,hb-8],x:[T-span,T],y:[-D,D],title:'Độ lệch theo thời gian (nm)',xname:'t (ms)',lines:[{pts:m.log,i:1,color:C.orange}]})
  }}]})
kit.trap={drag,stiff,KT}
})()
