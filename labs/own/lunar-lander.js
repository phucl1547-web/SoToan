// Bringing a lander down on the Moon: thrust, turning, fuel, and what the touch-down was like
;(()=>{
const {C,num,clamp,push,next,TAU}=kit,DRY=5000,FUEL=600,THRUST=30000,USE=10,G=1.62,WIDE=600,TURN=30*Math.PI/180
// A lander made up for this: 5 t empty, 30 kN. 10 kg of fuel a second is a specific impulse of about 306 s, as such engines have
// The ground: a line of heights with level pads
const lands=[{pads:[[260,340,12]],seed:7},{pads:[[90,130,40],[430,470,8]],seed:21},{pads:[[300,325,26]],seed:44}]
function ground(n){const L=lands[n],m={seed:L.seed},p=[];for(let x=-300;x<=WIDE+300;x+=20)p.push([x,18+30*next(m)+22*Math.sin(x/70+n*2)+(n?16*Math.sin(x/33):0)]);const out=p.filter(([x])=>!L.pads.some(q=>x>q[0]-16&&x<q[1]+16));for(const q of L.pads)out.push([q[0],q[2]],[q[1],q[2]]);return out.sort((a,b)=>a[0]-b[0])}
const grounds=lands.map((_,i)=>ground(i)),high=(n,x)=>{const p=grounds[n];x=clamp(x,p[0][0],p.at(-1)[0]);let i=1;while(p[i][0]<x&&i<p.length-1)i++;const [a,b]=[p[i-1],p[i]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}
const FOOT=4.6,TALL=3.4
const model=v=>({
  t:0,x:v.land===0?120:240,y:210,u:v.land===0?14:8,w:0,a:0,fuel:FUEL,on:false,left:false,right:false,burn:false,state:0,why:'',log:[],hit:null,power:0,
  step(dt,v){
    if(this.state)return false
    const alt=this.y-TALL-high(v.land,this.x);let want=this.burn?1:v.throttle/100,turn=(this.left?1:0)-(this.right?1:0)
    if(v.pilot){const [p0,p1]=lands[v.land].pads.at(-1),to=(p0+p1)/2-this.x,far=Math.abs(to),u=clamp(to*.16,-12,12),lean=clamp((this.u-u)*.045,-.42,.42),down=far>12?(this.y<120?1.5:-3):-clamp(.6+alt*.085,.8,12),m=DRY+this.fuel;turn=clamp((lean-this.a)/TURN/dt,-1,1);want=clamp((G+(down-this.w)*.9)*m/THRUST/Math.max(.6,Math.cos(this.a)),0,1);if(alt<2)turn=clamp(-this.a/TURN/dt,-1,1)}
    this.a+=turn*TURN*dt;this.power=this.fuel>0?want:0
    const m=DRY+this.fuel,F=THRUST*this.power,ax=-F*Math.sin(this.a)/m,ay=F*Math.cos(this.a)/m-G
    this.fuel=Math.max(0,this.fuel-USE*this.power*dt);this.x+=this.u*dt+ax*dt*dt/2;this.y+=this.w*dt+ay*dt*dt/2;this.u+=ax*dt;this.w+=ay*dt;this.t+=dt;push(this.log,[this.t,this.x,this.y,this.u,this.w],.1,1500)
    const c=Math.cos(this.a),s=Math.sin(this.a),feet=[-1,1].map(q=>[this.x+q*FOOT*c+TALL*s,this.y+q*FOOT*s-TALL*c]);if(feet.some(f=>f[1]<=high(v.land,f[0]))){this.touch(v,feet);return false}
    if(this.x<-280||this.x>WIDE+280||this.y>900){this.state=3;this.why='Tàu đã bay khỏi vùng quan sát.';return false}
  },
  touch(v,feet){
    const deg=Math.abs(this.a)*180/Math.PI%360,pad=lands[v.land].pads.some(p=>feet.every(f=>f[0]>=p[0]-.5&&f[0]<=p[1]+.5)),bad=[];if(!pad)bad.push('ngoài bãi đáp');if(this.w<-3)bad.push(`rơi quá nhanh, ${num(-this.w,1)} m/s`);if(Math.abs(this.u)>1.5)bad.push(`trôi ngang quá nhanh, ${num(Math.abs(this.u),1)} m/s`);if(deg>12)bad.push(`nghiêng ${num(deg,0)}°`)
    this.hit={u:this.u,w:this.w,a:deg};this.state=bad.length?2:1;this.why=bad.length?'Tàu hỏng: '+bad.join('; ')+'.':this.w>-1.2?'Hạ cánh rất êm!':'Hạ cánh an toàn.';this.power=0;if(!bad.length){this.a=0;this.y=high(v.land,this.x)+TALL}
  },
  read(v){return [['Thời gian',this.t,'s'],['Độ cao trên mặt đất',Math.max(0,this.y-TALL-high(v.land,this.x)),'m'],['Vận tốc ngang',this.hit?.u??this.u,'m/s'],['Vận tốc thẳng đứng',this.hit?.w??this.w,'m/s'],['Độ nghiêng',(this.hit?.a??this.a*180/Math.PI),'°'],['Nhiên liệu còn',this.fuel,'kg'],['Trạng thái',['đang bay','hạ cánh an toàn','tàu hỏng','bay mất'][this.state]]]}
})
function ship(g,k,m){const s=Math.max(k,1.5),p=(l,o)=>g.path(l.map(([a,b])=>[a*s,-b*s]),o)
  if(m.power>.02)p([[-1.1,-1.6],[1.1,-1.6],[0,-2.2-m.power*(5+Math.sin(m.t*60)*.6)]],{fill:'#ffb340'})
  for(const q of [-1,1]){p([[q*2,.2],[q*FOOT,-TALL]],{color:'#d7dde0',width:2});p([[q*1.4,-1.4],[q*FOOT,-TALL]],{color:'#d7dde0',width:1.5});p([[q*(FOOT-.9),-TALL],[q*(FOOT+.9),-TALL]],{color:'#d7dde0',width:3})}
  p([[-1,-1.4],[1,-1.4],[.6,-.6],[-.6,-.6]],{fill:'#8e9aa1'});p([[-2.7,-.9],[2.7,-.9],[2.9,1],[-2.9,1]],{fill:'#d8a13a',color:'#8a6110',width:1});p([[-2,1],[2,1],[2.2,2.6],[1,3.8],[-1,3.8],[-2.2,2.6]],{fill:'#e4e9eb',color:'#8e9aa1',width:1});p([[.3,2],[1.5,2],[1.1,3.1],[.3,3.1]],{fill:'#24425c'})}
own({slug:'lunar-lander',version:'1.1.0',screens:[{name:'Đáp tàu xuống Mặt Trăng',time:true,dt:1/60,go:'Bay',model,part:66,
  keep:['t','x','y','u','w','a','fuel','state','why','hit','log','power'],changed(m,v,k,a){if(k==='land')a.m=model(v)},
  keys(m,v,key,down){const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'burn',' ':'burn'}[key];if(!k||m.state)return false;m[k]=down;return true},
  controls:[{hold:'left',name:'↺ Nghiêng trái'},{hold:'right',name:'Nghiêng phải ↻'},{hold:'burn',name:'▲ Phụt hết cỡ'},{k:'throttle',name:'Lực đẩy động cơ',min:0,max:100,step:1,at:0,unit:'%',digits:0},{k:'land',name:'Địa hình',at:0,of:[[0,'Bằng phẳng'],[1,'Đồi, hai bãi đáp'],[2,'Bãi đáp hẹp']]},{k:'pilot',name:'Máy tự lái (để xem mẫu)',at:false},{k:'vec',name:'Vectơ vận tốc',at:true},{k:'way',name:'Quỹ đạo',at:true},{k:'near',name:'Nhìn gần',at:false},{text:'Phím ← → để nghiêng, ↑ để phụt. An toàn khi rơi dưới 3 m/s, trôi ngang dưới 1,5 m/s, nghiêng dưới 12° và nằm trọn trong bãi đáp.'},{text:m=>m.state?m.why:''}],
  draw(g,m,v){
    const w=g.w,h=g.h,near=v.near,k=near?Math.min(w/110,h/80):Math.min(w/WIDE,h/250),X0=near?w/2-m.x*k:w/2-WIDE/2*k,Y0=near?h*.42+m.y*k:h-6,X=x=>X0+x*k,Y=y=>Y0-y*k
    g.rect(0,0,w,h,{fill:'#101722'});const q={seed:3};for(let i=0;i<90;i++)g.circle(next(q)*w,next(q)*h,next(q)*1.1+.2,{fill:'#cfd8e6',alpha:.7});g.circle(w*.84,h*.24,Math.min(26,h*.08),{fill:'#4c86c6'});g.circle(w*.84-7,h*.24-4,Math.min(10,h*.03),{fill:'#7fb884'})
    g.path([[X(-300),h+9],...grounds[v.land].map(p=>[X(p[0]),Y(p[1])]),[X(WIDE+300),h+9]],{fill:'#a7a9ac',color:'#e1e3e5',width:2});for(const p of lands[v.land].pads){g.line(X(p[0]),Y(p[2]),X(p[1]),Y(p[2]),{color:'#37c98f',width:5});for(const e of [p[0],p[1]])g.line(X(e),Y(p[2]),X(e),Y(p[2])-13,{color:'#37c98f',width:3})}
    if(v.way&&m.log.length>1)g.path(m.log.map(r=>[X(r[1]),Y(r[2])]),{color:'#8ec5ff',width:2,dash:[3,5]})
    const p=[X(m.x),Y(m.y)];if(m.state===2){for(let i=0;i<12;i++){const a=i/12*TAU;g.line(p[0]+Math.cos(a)*6,p[1]+Math.sin(a)*6,p[0]+Math.cos(a)*(16+i%3*5),p[1]+Math.sin(a)*(16+i%3*5),{color:i%2?'#ffb340':'#ff6b4a',width:3})}}
    g.turned(...p,-m.a,()=>ship(g,k,m));if(v.vec&&!m.state)g.arrow(p[0],p[1],p[0]+m.u*3.2,p[1]-m.w*3.2,{color:'#5fe0a8',width:3})
    if(m.y*k>Y0)g.text('▲ '+num(m.y,0)+' m',clamp(p[0],20,w-60),16,{color:'#fff',halo:null})
    const say=[['Cao',num(Math.max(0,m.y-TALL-high(v.land,m.x)),0)+' m'],['Ngang',num(m.hit?.u??m.u,1)+' m/s'],['Thẳng đứng',num(m.hit?.w??m.w,1)+' m/s'],['Nhiên liệu',num(m.fuel,0)+' kg']];say.forEach(([a,b],i)=>{g.text(a,12,18+i*20,{color:'#b9c6d3',halo:null});g.text(b,96,18+i*20,{color:i===2&&(m.hit?.w??m.w)<-3?'#ff9b80':'#fff',bold:true,halo:null})})
    if(m.state){const s=m.why;g.font(16,true);const l=Math.min(w-24,g.wide(s,16,true)+28),lines=Math.ceil((g.wide(s,16,true)+10)/(w-60)),y=h*.42;g.rect(w/2-l/2,y,l,20+lines*23,{fill:m.state===1?'#0a6b55':'#8c2f22',r:10,alpha:.94});g.words(s,w/2,y+21,w-56,{size:16,bold:true,align:'center',color:'#fff',halo:null})}
  }}]})
})()
