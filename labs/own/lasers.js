// uses: lib-light
// Absorbing, giving off by itself and by being asked; many atoms between two mirrors make a laser
;(()=>{
const {C,num,clamp,next,TAU,push}=kit,{nm,tint,kind,wave}=kit.light,W=10,H=4,FLY=5.5
// Atoms: [x,y,level,time left]. Photons: [x,y,dx,dy,k] where k says which gap they belong to: 0 = 1–2, 1 = 1–3, 2 = 2–3
const gapOf=(v,k)=>k===0?v.e2:k===1?v.e3:v.e3-v.e2,same=(a,b)=>Math.abs(a-b)<.026
const die=(m,life)=>-Math.log(1-next(m)*.9999)*life
const make=n=>v=>{const m={t:0,seed:21,atoms:[],ph:[],out:0,rate:0,made:[0,0,0],lamp:0,pump:0,log:[],
  put(a,l,v){a[2]=l;a[3]=l===2?die(this,v.life3):l===1?die(this,v.life2):0},
  step(dt,v){
    this.t+=dt;const three=v.levels===3
    // Lamp of the lower side: photons of its own energy; pump lamp from above: energy of level 3
    if(n===1&&v.beam>0){this.lamp-=dt*v.beam;if(this.lamp<=0){this.lamp+=1;this.ph.push([.1,H/2+(next(this)-.5)*.3,1,0,9])}}
    if(v.pump>0&&(three||n>1)){this.pump-=dt*v.pump;while(this.pump<=0){this.pump+=n===1?1:.05;const a=this.atoms[Math.floor(next(this)*n)];if(a[2]===0)this.put(a,three?2:1,v);else if(a[2]===(three?2:1)&&!three){this.free(a,0,v)}}}
    for(const a of this.atoms)if(a[2]&&(a[3]-=dt)<=0){if(a[2]===2&&next(this)<.9){this.free(a,2,v);this.put(a,1,v)}else{this.free(a,a[2]===2?1:0,v);this.put(a,0,v)}}
    let out=0;for(const p of this.ph){p[0]+=p[2]*dt*FLY;p[1]+=p[3]*dt*FLY;const E=p[4]===9?v.E:gapOf(v,p[4])
      for(const a of this.atoms){if(p[5]===1||Math.abs(p[0]-a[0])>.3||Math.abs(p[1]-a[1])>.3||p[6]===a[0]*100+a[1])continue;p[6]=a[0]*100+a[1]
        const up=a[2]===0?(same(E,v.e2)?1:three&&same(E,v.e3)?2:0):a[2]===1&&three&&same(E,v.e3-v.e2)?2:0
        if(up&&(n===1||next(this)<.5)){p[5]=1;this.put(a,up,v);continue}
        const down=a[2]===1&&same(E,v.e2)?0:a[2]===2&&same(E,v.e3)?0:a[2]===2&&same(E,v.e3-v.e2)?1:-1
        if(down>=0&&(n===1||next(this)<.5)){this.ph.push([p[0]-p[2]*.35,p[1]-p[3]*.35+.12,p[2],p[3],a[2]===1?0:down===0?1:2,0,p[6]]);this.made[1]++;this.put(a,down,v)}}
      // Mirrors at both ends: the left one throws all back, the right one lets a part through
      if(n>1&&v.mirror&&Math.abs(p[3])<.12&&p[1]>0&&p[1]<H){if(p[2]<0&&p[0]<=0){p[2]=-p[2];p[0]=0;p[3]*=.25;p[6]=0}else if(p[2]>0&&p[0]>=W&&!p[7]){if(next(this)<v.back/100){p[2]=-p[2];p[0]=W;p[3]*=.25;p[6]=0}else{p[7]=1;out++}}}}
    this.out+=out;this.rate+=(out/dt-this.rate)*(1-Math.exp(-dt/.8));this.ph=this.ph.filter(p=>!p[5]&&p[0]>-1&&p[0]<W+2.2&&p[1]>-1&&p[1]<H+1);if(this.ph.length>400)this.ph.length=400
    push(this.log,[this.t,this.up(1),this.up(0),this.rate],.1,300)},
  up(l){return this.atoms.filter(a=>a[2]===l).length},
  free(a,k,v){const s=next(this)*TAU,q=n>1&&next(this)<.12;const d=q?(next(this)<.5?0:Math.PI)+(next(this)-.5)*.1:s;this.ph.push([a[0],a[1],Math.cos(d),Math.sin(d),k,0,a[0]*100+a[1]]);this.made[0]++;if(k===0)a[2]=0},
  read(v){return [['Nguyên tử ở mức 1',this.up(0)],['Nguyên tử ở mức 2',this.up(1)],['Nguyên tử ở mức 3',this.up(2)],['Phôtôn tự phát',this.made[0]],['Phôtôn do kích thích',this.made[1]],...(n>1?[['Phôtôn ra khỏi gương phải mỗi giây',this.rate]]:[['Năng lượng phôtôn của đèn',v.E,'eV']])]}}
  if(n===1)m.atoms.push([W*.5,H/2,0,0]);else for(let i=0;i<n;i++)m.atoms.push([.7+(i%10)*.95+(Math.floor(i/10)%2)*.35,.45+Math.floor(i/10)*.77,0,0]);return m}
const LV=['#7d919e',C.orange,C.violet]
const energy=(g,m,v,box)=>{const three=v.levels===3,list=[[0,'mức 1',LV[0]],[v.e2,'mức 2',LV[1]]];if(three)list.push([v.e3,'mức 3',LV[2]]);const L=kit.light.levels(g,box,list,{top:3.4,title:'Mức năng lượng',counts:list.map((_,i)=>m.up(i))});const x=L.R-14,ar=(a,b,k)=>{const c=tint(nm(b-a));g.arrow(x-k*30,L.Y(b),x-k*30,L.Y(a)-1,{color:c,width:3})};ar(0,v.e2,0);if(three){ar(v.e2,v.e3,1)}return L}
const col=(p,v)=>tint(nm(p[4]===9?v.E:gapOf(v,p[4])))
const base=[{k:'levels',name:'Số mức năng lượng',at:2,of:[[2,'2 mức'],[3,'3 mức']]},{k:'e2',name:'Mức 2',min:1.7,max:2.4,step:.05,at:1.9,unit:'eV'},{k:'e3',name:'Mức 3',min:2.5,max:3.2,step:.05,at:2.7,unit:'eV',show:v=>v.levels===3},{k:'life2',name:'Thời gian sống ở mức 2',min:.2,max:8,step:.1,at:2.5,unit:'s',digits:1},{k:'life3',name:'Thời gian sống ở mức 3',min:.05,max:3,step:.05,at:.3,unit:'s',show:v=>v.levels===3}]
const scene=(g,m,v,box,lasing)=>{const [x,y,w,h]=box,k=Math.min((w-(lasing?78:30))/W,(h-24)/H),X0=x+(w-W*k-(lasing?46:0))/2,Y0=y+(h-H*k)/2,X=q=>X0+q*k,Y=q=>Y0+q*k;
  g.within(x,y,w,h,()=>{if(lasing)g.rect(X(0),Y(0),W*k,H*k,{fill:'#f3f7fa',color:C.steel,width:2,r:v.mirror?0:16});for(const p of m.ph)wave(g,X(p[0]),Y(p[1]),p[2],p[3],col(p,v),{long:Math.min(28,k*.62),high:clamp(k*.09,3,5)});
    if(lasing&&v.mirror){g.rect(X(0)-9,Y(0)-6,9,H*k+12,{fill:C.steel,r:2});g.rect(X(W),Y(0)-6,9,H*k+12,{fill:C.steel,alpha:.25+.75*v.back/100,r:2})}})
  const r=lasing?clamp(k*.21,5,14):clamp(k*.6,18,40);for(const a of m.atoms){if(a[2])g.circle(X(a[0]),Y(a[1]),r*1.35,{fill:LV[a[2]],alpha:.25});g.circle(X(a[0]),Y(a[1]),r,{fill:LV[a[2]],color:'#fff',width:1.5});if(!lasing)g.text(`mức ${a[2]+1}`,X(a[0]),Y(a[1]),{align:'center',color:'#fff',halo:null,bold:true})}return {X,Y,k}}
const keep=['t','seed','atoms','ph','out','rate','made','lamp','pump','log']
own({slug:'lasers',version:'1.0.0',screens:[
 {name:'Laze',time:true,auto:true,dt:1/60,model:make(50),keep,part:66,
  controls:[{k:'pump',name:'Đèn bơm',min:0,max:4,step:.1,at:2.5,digits:1},{k:'mirror',name:'Đặt hai gương',at:true},{k:'back',name:'Gương phải phản xạ',min:0,max:100,step:1,at:75,unit:'%',digits:0,show:v=>v.mirror},{...base[0],at:3},...base.slice(1).map(c=>c.k==='life2'?{...c,at:5}:c),{text:(m,v)=>{const a=m.up(1),b=m.up(0);return a>b?`Có ${a} nguyên tử ở mức 2 và ${b} ở mức 1: đảo mật độ. Mỗi phôtôn đi qua gọi thêm được phôtôn cùng hướng, nên ánh sáng mạnh dần lên.`:v.levels===2?'Với 2 mức, đèn bơm vừa đưa lên vừa kéo xuống nên mức 2 không đông hơn mức 1 được lâu. Hãy thử 3 mức.':`Mức 2 có ${a}, mức 1 có ${b} nguyên tử: chưa đảo mật độ. Tăng đèn bơm hoặc thời gian sống ở mức 2.`}},{text:'Các nguyên tử, tốc độ ánh sáng và thời gian sống đã đổi tỉ lệ để nhìn thấy được.'}],
  draw(g,m,v){const hb=Math.max(150,g.h*.36),h=g.h-hb,x=g.w*.47;if(v.pump>0){const c=tint(nm(v.levels===3?v.e3:v.e2));for(let i=0;i<4;i++){const cx=g.w*(.17+i*.2);g.path([[cx-10,2],[cx+10,2],[cx+g.w*.1,h],[cx-g.w*.1,h]],{close:true,fill:c,alpha:.05+.04*v.pump})}}scene(g,m,v,[4,18,g.w-8,h-20],true);g.text(`Ánh sáng ra: ${num(m.rate,1)} phôtôn mỗi giây`,g.w-10,11,{align:'right',bold:true});g.text('Đèn bơm',10,11,{color:C.soft});energy(g,m,v,[8,h+4,x-20,hb-8]);const T=Math.max(15,m.t);g.graph({box:[x,h+4,g.w-x-10,hb-8],x:[T-15,T],y:[0,50],title:'Số nguyên tử ở mỗi mức',xname:'t (s)',legend:true,lines:[{pts:m.log,i:1,name:'Mức 2',color:LV[1]},{pts:m.log,i:2,name:'Mức 1',color:LV[0]}]})}},
 {name:'Một nguyên tử',time:true,auto:true,dt:1/60,model:make(1),keep,part:66,
  controls:[{k:'E',name:'Năng lượng phôtôn của đèn',min:.5,max:3.3,step:.05,at:1.9,unit:'eV'},{k:'beam',name:'Số phôtôn mỗi giây',min:0,max:4,step:.1,at:.8,digits:1},...base,{k:'pump',name:'Đèn thứ hai đưa thẳng lên mức 3',min:0,max:2,step:.1,at:0,digits:1,show:v=>v.levels===3},{do:(m,v)=>{v.E=+v.e2.toFixed(2)},name:'Chỉnh đèn khớp mức 2'},{text:(m,v)=>{const w=nm(v.E),fit=same(v.E,v.e2)||(v.levels===3&&(same(v.E,v.e3)||same(v.E,v.e3-v.e2)));return `Đèn ${num(v.E)} eV ứng với ${num(w,0)} nm (${kind(w)}). ${fit?'Khớp khoảng cách hai mức: phôtôn bị hấp thụ khi nguyên tử ở mức dưới, hoặc gọi thêm một phôtôn giống hệt khi nguyên tử ở mức trên.':'Không khớp khoảng cách nào nên phôtôn đi qua nguyên tử.'}`}}],
  draw(g,m,v){const wide=g.w>560,lw=wide?g.w*.36:g.w,h=wide?g.h:g.h*.56,w=wide?g.w-lw:g.w;const s=scene(g,m,v,[4,26,w-8,h-30],false),c=tint(nm(v.E));g.rect(s.X(0)-14,s.Y(H/2)-22,26,44,{fill:C.ink,r:6});g.rect(s.X(0)+10,s.Y(H/2)-17,6,34,{fill:c,r:2});g.text(`${num(v.E)} eV`,s.X(0)-12,s.Y(H/2)+38,{bold:true});g.text(`Tự phát ${m.made[0]} · kích thích ${m.made[1]}`,10,13,{bold:true});const L=energy(g,m,v,wide?[w,8,lw-12,h-14]:[8,h,g.w-20,g.h-h-2]);g.line(L.L+6,L.Y(0),L.L+6,L.Y(Math.min(3.35,v.E)),{color:c,width:4});g.text('đèn',L.L+12,L.Y(Math.min(3.3,v.E))-8)}}]})
})()
