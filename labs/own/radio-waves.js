// A swinging electron in one antenna, the wave on its way, and the electron of the other antenna that answers later
;(()=>{
const {C,num,clamp,push,TAU}=kit,CV=3,FAR=[.8,9.2],GAP=1/60,OLD=4.2 // the wave runs 3 lengths a second across a drawing 10 wide
const model=v=>({t:0,y:0,u:0,aim:0,r:0,ru:0,past:[],log:[],since:0,
  // The electron follows the oscillator or the hand; the wave carries its acceleration
  step(dt,v){this.t+=dt;const w=TAU*v.f;let a;if(v.how==='auto'){const s=Math.min(1,this.t*1.5),y=v.A*s*Math.sin(w*this.t),u=(y-this.y)/dt;a=-w*w*y;this.y=y;this.u=u}else{a=clamp((this.aim-this.y)*60-this.u*15,-40,40);this.u+=a*dt;this.y=clamp(this.y+this.u*dt,-1,1)}
    this.since+=dt;if(this.since>=GAP){this.since-=GAP;this.past.push(+a.toFixed(2));if(this.past.length>OLD/GAP)this.past.shift()}
    // The other electron: pushed by the field that arrives, weakly held in place
    const E=this.field(FAR[1]-FAR[0],v);this.ru+=(E*5.5-6*this.r-2.2*this.ru)*dt;this.r=clamp(this.r+this.ru*dt,-1,1);push(this.log,[this.t,this.y,this.r],.04,400)},
  // Field at a way from the first antenna: the acceleration as it was that much earlier, turned round for the negative charge pushing
  field(d,v){const i=(d/CV-this.since)/GAP,n=this.past.length,k=n-1-Math.floor(i);if(i<0)return n?-this.past[n-1]*.12:0;if(k<1)return 0;const f=i-Math.floor(i);return -(this.past[k]+(this.past[k-1]-this.past[k])*f)*.12/(v.fall?Math.sqrt(1+d*.35):1)},
  read(v){return [['Êlectron ở ăng-ten phát',this.y],['Êlectron ở ăng-ten thu',this.r],['Tin tới ăng-ten thu sau',(FAR[1]-FAR[0])/CV,'s'],['Tần số',v.how==='auto'?v.f:0,'Hz'],['Bước sóng trên hình',v.how==='auto'?CV/v.f:0,'ô'],['Thời gian',this.t,'s']]}
})
own({slug:'radio-waves',version:'1.0.0',screens:[{name:'Phát và thu sóng',time:true,auto:true,dt:1/120,model,keep:['t','y','u','aim','r','ru','since','past','log'],part:72,
  changed(m,v,k,a){if(k==='how'){m.aim=0;m.u=0}},
  controls:[{k:'how',name:'Êlectron ở ăng-ten phát',at:'auto',of:[['auto','Tự dao động'],['hand','Kéo bằng tay']]},{k:'f',name:'Tần số',min:.2,max:1.6,step:.05,at:.7,unit:'Hz',show:v=>v.how==='auto'},{k:'A',name:'Biên độ',min:.05,max:.9,step:.05,at:.45,show:v=>v.how==='auto'},{k:'see',name:'Hiện điện trường',at:'both',of:[['both','Mũi tên và đường'],['line','Chỉ đường'],['none','Ẩn']]},{k:'force',name:'Hiện lực lên êlectron',at:false},{k:'fall',name:'Sóng yếu dần khi đi xa',at:true},{text:(m,v)=>`Ăng-ten thu trả lời sau ${num((FAR[1]-FAR[0])/CV)} s: đó là thời gian sóng chạy hết quãng đường giữa hai ăng-ten, dù tần số lớn hay nhỏ. ${v.how==='auto'?`Bước sóng = tốc độ/tần số = ${num(CV/v.f)} ô.`:'Lắc êlectron một cái rồi giữ yên để thấy một xung chạy đi.'}`},{text:'Sóng thật chạy 300 000 km mỗi giây; ở đây đã chậm đi để nhìn thấy.'}],
  draw(g,m,v){
    const hg=Math.max(120,g.h*.32),h=g.h-hg,k=g.w/10,X=x=>x*k,mid=h*.47,S=Math.min(h*.33,120),Y=y=>mid-y*S;g.rect(0,h-24,g.w,24,{fill:'#dfe8d8'});g.line(0,h-24,g.w,h-24,{color:'#9fb58d',width:2})
    for(const [x,name] of [[FAR[0],'phát'],[FAR[1],'thu']]){g.line(X(x)-9,h-24,X(x)-4,Y(1.15),{color:C.steel,width:2});g.line(X(x)+9,h-24,X(x)+4,Y(1.15),{color:C.steel,width:2});for(let i=0;i<4;i++){const y=h-24-(i+.5)*(h-24-Y(1.15))/4;g.line(X(x)-8+i,y,X(x)+8-i,y-14,{color:C.steel,width:1.3})}g.rect(X(x)-5,Y(1.15),10,Y(-1.05)-Y(1.15),{fill:'#e9eef1',color:C.soft,width:1.5,r:5});g.text(name,X(x),h-11,{align:'center',bold:true})}
    if(v.see!=='none'){const p=[];for(let x=FAR[0]+.25;x<=10;x+=.05)p.push([X(x),Y(clamp(m.field(x-FAR[0],v),-1.25,1.25))]);g.line(X(FAR[0]+.25),mid,g.w,mid,{color:C.line,width:1});if(v.see==='both')for(let x=FAR[0]+.45;x<9.9;x+=.36){const E=clamp(m.field(x-FAR[0],v),-1.25,1.25);if(Math.abs(E)*S>5)g.arrow(X(x),mid,X(x),Y(E),{color:C.sky,width:2})}g.path(p,{color:C.blue,width:2.5});g.text('điện trường',X(5),Y(1.2)-4,{align:'center',color:C.soft})}
    if(v.how==='hand')g.grip('e',X(FAR[0]),Y(m.y),{name:'Êlectron phát',value:num(m.y),axis:'y',r:26,by:(a,b)=>{m.aim=clamp(m.aim-b*.2,-.9,.9)},move:(a,b)=>{m.aim=clamp((mid-b)/S,-.9,.9)}});for(const [x,y] of [[FAR[0],m.y],[FAR[1],m.r]]){g.circle(X(x),Y(y),11,{fill:C.blue,color:'#fff',width:2});g.text('−',X(x),Y(y),{align:'center',color:'#fff',halo:null,bold:true})}
    if(v.force){const f=m.field(FAR[1]-FAR[0],v);if(Math.abs(f)>.05)g.arrow(X(FAR[1])-20,Y(m.r),X(FAR[1])-20,Y(m.r)-f*S*.8,{color:C.orange,width:4,name:'F'})}
    const T=Math.max(8,m.t),d=(FAR[1]-FAR[0])/CV;g.graph({box:[8,h+4,g.w-18,hg-8],x:[T-8,T],y:[-1,1],title:'Vị trí của hai êlectron',xname:'t (s)',legend:true,lines:[{pts:m.log,i:1,color:C.blue,name:'ở ăng-ten phát'},{pts:m.log,i:2,color:C.orange,name:'ở ăng-ten thu'}],marks:m.t<d+4&&d>T-8?[{x:d,name:`trễ ${num(d)} s`,color:C.green}]:[]})
  }}]})
})()
