// Inside a battery: chemistry carries charges to one end until they push back just as hard. The voltage tells how many
;(()=>{
const {C,num,clamp,next}=kit,N=36,UNIT=1.5/6 // volts for each pair of charges parted
const model=v=>{const m={t:0,seed:9,left:[],moving:null,wait:0,seat:null,
  // charges at the right end against those at the left, each pair makes UNIT volts
  apart(){return this.left.filter(x=>x===0).length-N/2},
  volts(){return this.apart()*UNIT},
  step(dt,v){this.t+=dt;const want=Math.round(v.V/UNIT),now=this.apart()
    if(this.moving){this.moving[1]+=dt*v.pace*1.3;if(this.moving[1]>=1){const [i]=this.moving;this.left[i]=this.left[i]===-1?0:-1;this.left[i]=this.moving[2]>0?0:1;this.moving=null;this.wait=.08}}
    else if((this.wait-=dt)<=0&&want!==now){const dir=want>now?1:-1,from=dir>0?1:0,all=this.left.map((x,i)=>x===from?i:-1).filter(i=>i>=0);if(all.length)this.moving=[all[Math.floor(next(this)*all.length)],0,dir]}},
  read(v){return [['Vôn kế chỉ',this.volts(),'V'],['Điện tích dương ở cực phải',N/2+this.apart()],['Điện tích dương ở cực trái',N/2-this.apart()],['Năng lượng cho mỗi êlectron',Math.abs(this.volts()),'eV']]}}
  for(let i=0;i<N;i++)m.left.push(i%2);return m}
// 0: at the right end, 1: at the left end
own({slug:'battery-voltage',version:'1.0.0',screens:[{name:'Bên trong pin',time:true,auto:true,dt:1/60,model,keep:['t','seed','left','moving','wait'],part:66,
  controls:[{k:'V',name:'Hiệu điện thế muốn có',min:-3,max:3,step:.25,at:1.5,unit:'V'},{k:'pace',name:'Nhanh chậm',min:.3,max:4,step:.1,at:1.5,digits:1},{k:'graph',name:'Đồ thị điện thế trong pin',at:true},{k:'field',name:'Hiện lực điện lên điện tích đang được đẩy',at:true},{text:m=>{const a=m.apart();return a===0?'Hai cực có số điện tích bằng nhau: vôn kế chỉ 0 V.':`Cực ${a>0?'phải':'trái'} thừa ${Math.abs(a)} điện tích dương so với lúc đầu, vôn kế chỉ ${num(m.volts())} V. ${m.moving?'Phản ứng hóa học đang đẩy một điện tích ngược lại lực điện.':'Đẩy thêm nữa thì lực điện kéo về mạnh hơn lực đẩy hóa học, nên việc chuyển dừng lại.'}`}},{text:'Kéo tới 0 V để so với lúc chưa có gì chuyển.'}],
  draw(g,m,v){
    const h=v.graph?Math.max(g.h*.6,g.h-210):g.h,x=22,w=g.w-44,y=58,H=h-y-22,end=w*.27,U=m.volts();g.text(`Vôn kế: ${num(U)} V`,g.w/2,18,{align:'center',size:16,bold:true});g.rect(x-13,y+H*.38,13,H*.24,{fill:C.steel,r:3});g.rect(x+w,y+H*.38,13,H*.24,{fill:C.steel,r:3});g.line(x-6,y+H*.38,x-6,20,{color:C.red,width:2});g.line(x+w+6,y+H*.38,x+w+6,20,{color:C.red,width:2});g.line(x-6,20,g.w/2-90,20,{color:C.red,width:2});g.line(x+w+6,20,g.w/2+90,20,{color:C.red,width:2})
    g.rect(x,y,w,H,{fill:'#f5efe1',color:C.ink,width:2.5,r:12});const over=m.apart()/N*2;for(const s of [0,1])g.rect(s?x+w-end:x,y,end,H,{fill:(s?over:-over)>0?C.orange:C.blue,alpha:Math.min(.32,Math.abs(over)*.5),r:12})
    for(const s of [0,1]){const up=s?m.apart():-m.apart();g.text(up>0?'+':up<0?'−':'0',s?x+w-end/2:x+end/2,y-13,{size:20,bold:true,align:'center',halo:null})}
    // each charge has its own seat at both ends; the grey ones behind are the negative ground that stays
    const cols=Math.max(3,Math.floor((end-16)/24)),seat=(i,s)=>{const c=i%cols,r=Math.floor(i/cols),rows=Math.ceil(N/cols);return [(s?x+w-end+8:x+8)+(c+.5)*(end-16)/cols,y+12+(r+.5)*(H-24)/rows]};for(let i=0;i<N;i++)for(const s of [0,1])g.circle(...seat(i,s),4,{color:C.line,width:1})
    m.left.forEach((q,i)=>{if(m.moving?.[0]===i)return;const p=seat(i,q===0?1:0);g.circle(...p,8,{fill:C.orange,color:'#fff',width:1});g.text('+',p[0],p[1]+.5,{align:'center',color:'#fff',halo:null,bold:true,size:14})})
    if(m.moving){const [i,u,d]=m.moving,a=seat(i,d>0?0:1),b=seat(i,d>0?1:0),p=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-Math.sin(Math.PI*u)*10];g.circle(p[0]-d*20,p[1],10,{fill:C.green,color:'#fff',width:1.5});g.arrow(p[0]-d*18,p[1]-18,p[0]+d*16,p[1]-18,{color:C.green,width:4});g.text('đẩy hóa học',p[0],p[1]-34,{align:'center'});const back=-U*d;if(v.field&&Math.abs(U)>.1)g.arrow(p[0],p[1]+17,p[0]+Math.sign(-U)*Math.min(54,Math.abs(U)*18+10),p[1]+17,{color:C.red,width:4,name:'lực điện'});g.circle(...p,9,{fill:C.orange,color:'#fff',width:1.5});g.text('+',p[0],p[1]+.5,{align:'center',color:'#fff',halo:null,bold:true})}
    if(v.graph)g.graph({box:[8,h+2,g.w-16,g.h-h-4],x:[0,1],y:[-2,2],title:'Điện thế dọc theo pin (V)',xticks:false,xname:'từ cực trái sang cực phải',lines:[{color:C.violet,f:t=>U*(clamp((t-.27)/.46,0,1)-.5)}]})
  }}]})
})()
