// The crust floats on the mantle; and what comes of two plates that meet, part or slide past each other. Drawn from simple
// rules (a steady speed, floating in balance, the denser plate goes under), not a computation of the Earth's interior
;(()=>{
const {C,num,clamp,lerp,push,next}=kit,MANTLE=3.3,SEA=5.87
// thickness of the crust and of the whole plate, density, height of the top against the sea, all in km and g/cm³
const crusts={land:['Lục địa',40,120,2.75,.8,'#c9a877'],young:['Đại dương trẻ',7,45,2.95,-2.8,'#6f7f86'],old:['Đại dương già',7,90,3.05,-4.8,'#59676e']}
const moves={meet:'Tiến vào nhau',part:'Tách xa nhau',slide:'Trượt qua nhau'},SPEED=50 // km in a million years: 5 cm a year
// ---- Which boundary it is and what is seen there
const kind=v=>{const a=v.left,b=v.right;if(v.move==='part')return 'part';if(v.move==='slide')return 'slide';if(a==='land'&&b==='land')return 'crash';return 'dive'}
// The denser goes under; between equals the right one does
const diver=v=>crusts[v.left][3]>crusts[v.right][3]?-1:1
const names={part:'Phân kì (tách giãn)',slide:'Trượt ngang (biến dạng)',crash:'Hội tụ: hai lục địa va nhau',dive:'Hội tụ: một mảng chìm xuống'}
const model=v=>({t:0,
  way(v){return this.t*SPEED*v.speed/5},
  step(dt){this.t+=dt*2;if(this.t>=20){this.t=20;return false}},
  // The top of the diving plate, as points from the trench down: bends to 45°, then straight
  slab(v){const long=Math.min(this.way(v),520),p=[[0,0]];let x=0,z=0;for(let s=0;s<long;s+=10){const a=Math.min(Math.PI/4,s/230);x+=10*Math.cos(a);z+=10*Math.sin(a);p.push([x,z])}return p},
  tip(v){return kind(v)==='dive'?this.slab(v).at(-1)[1]:0},
  // Where the diving plate is 110 km deep, the mantle above it melts: the volcanoes stand over that place
  fire(v){if(kind(v)!=='dive')return null;const q=this.slab(v).find(p=>p[1]>=110);return q?q[0]:null},
  high(v){return kind(v)==='crash'?.8+Math.min(6.2,this.way(v)*.0125):0},
  seen(v){const k=kind(v),w=this.way(v);if(k==='dive')return ['rãnh đại dương',...(this.fire(v)?[diver(v)>0&&v.left==='land'||diver(v)<0&&v.right==='land'?'dãy núi lửa ven lục địa':'vòng cung đảo núi lửa']:[]),'động đất nông tới sâu'];if(k==='crash')return w>60?['dãy núi cao','vỏ dày lên','động đất nông']:['hai lục địa bắt đầu ép vào nhau'];if(k==='part')return ['sống núi hoặc thung lũng tách giãn','vỏ mới sinh ra','động đất nông'];return ['đứt gãy trượt','động đất nông','không có núi lửa, không sinh hay mất vỏ']},
  read(v){const k=kind(v);return [['Thời gian',this.t,'triệu năm'],['Kiểu ranh giới',names[k]],['Quãng đường hai mảng đã dời',this.way(v),'km'],['Độ sâu mép mảng chìm',this.tip(v),'km'],['Vỏ mới sinh ra',k==='part'?this.way(v):0,'km'],['Độ cao núi do va chạm',this.high(v),'km']]}
})
function section(g,m,v,[x,y,w,h]){
  const HALF=430,DEEP=230,k=w/(2*HALF),X=q=>x+w/2+q*k,top=y+h*.27,down=(h*.73)/DEEP,Y=z=>top+z*down,UP=Math.min(5.2,h*.02),E=e=>top-e*UP,kd=kind(v),way=m.way(v),L=crusts[v.left],R=crusts[v.right]
  g.within(x,y,w,h,()=>{
    g.rect(x,y,w,h,{fill:'#dceefa'});const mg=g.c.createLinearGradient(0,top,0,y+h);mg.addColorStop(0,'#e58a5b');mg.addColorStop(1,'#d3603d');g.rect(x,E(-5.4),w,y+h-E(-5.4),{fill:mg});g.rect(x,E(0),w,E(-5.4)-E(0)+2,{fill:'#7fb6db'})
    const plate=(c,a,b,deepA=0)=>{ // a flat piece of plate from a to b
      if(b<=a)return;const t=E(c[4]);g.rect(X(a),t,X(b)-X(a),Y(c[2])-t,{fill:'#a99687'});g.rect(X(a),t,X(b)-X(a),Y(c[1])-top+(top-t)*(c[4]>0?1:0)+(c[4]<0?6:0),{fill:c[5]})}
    if(kd==='dive'){
      const s=diver(v),low=s<0?L:R,over=s<0?R:L,pts=m.slab(v),ye=E(low[4]),P=(q,d)=>[X(-s*q[0]),ye+q[1]*down+d];
      // the plate that dives: flat, then bending under the other
      const line=[[-HALF*1.1,0],...pts],band=(d,color)=>{const up=line.map(q=>P(q,0)),lo=line.map((q,i)=>{const a=line[Math.min(i+1,line.length-1)],b=line[Math.max(i-1,0)],dx=a[0]-b[0],dz=a[1]-b[1],l=Math.hypot(dx,dz)||1;return [X(-s*(q[0]-dz/l*d)),ye+(q[1]+dx/l*d)*down]});g.path([...up,...lo.reverse()],{fill:color})}
      band(low[2],'#8f7f73');band(Math.max(low[1],9),low[5])
      // the plate that stays on top, cut along the slope of the other
      const cut=[[0,0]];for(const q of pts)if(q[1]<over[2])cut.push(q);while(cut.at(-1)[1]<over[2]-.1&&cut.length<60){const q=cut.at(-1);cut.push([q[0]+Math.max(4,8-q[1]*.05),Math.min(over[2],q[1]+8)])}
      const t=E(over[4]),far=-s*HALF*1.1,face=(d,color)=>{const e=cut.filter(q=>ye+q[1]*down<Y(d));g.path([[X(0),ye],[X(-s*26),t],[X(far),t],[X(far),Y(d)],[X(e.length?-s*(e.at(-1)[0]+3):0),Y(d)],...e.reverse().map(q=>[X(-s*q[0]),Math.max(t,ye+q[1]*down)])],{fill:color})};face(over[2],'#a99687');face(over[1],over[5])
      const f=m.fire(v);if(f){const grow=clamp((m.tip(v)-110)/90,.15,1),vx=X(-s*f),hh=grow*Math.min(34,h*.11),base=t;g.line(vx,ye+110*down-4,vx,base-hh*.6,{color:'#c8321c',width:3});for(let i=0;i<6;i++){const u=((m.t*.7+i/6)%1);g.circle(vx+Math.sin(i*2+m.t)*3,lerp(ye+108*down,base,u),3.2,{fill:'#ff7a2f'})}g.path([[vx-hh*1.5,base+2],[vx-hh*.22,base-hh],[vx+hh*.22,base-hh],[vx+hh*1.5,base+2]],{fill:over===crusts.land?'#8d6c48':'#5b5048'});g.circle(vx,base-hh-3,4,{fill:'#ff5a2b'});g.text('núi lửa',vx,base-hh-18,{align:'center'})}
      g.text('rãnh',X(0),Math.min(ye,t)-12,{align:'center'});const q={seed:11};for(let i=0;i<14;i++){const p=pts[Math.floor(next(q)*pts.length)];if(p&&(m.t*1.7+i*.37)%1<.4)star(g,...P(p,6))}
    }else if(kd==='crash'){
      const up=m.high(v),thick=40+Math.min(34,way*.07),n=80,W=130+way*.12,bell=q=>Math.exp(-((q/W)**2)*1.6),tp=[],mo=[],bo=[];for(let i=0;i<=n;i++){const q=-HALF*1.05+2.1*HALF*i/n,b=bell(q),rough=1+.28*Math.sin(q*.13)+.18*Math.sin(q*.31);tp.push([X(q),E(.8+(up-.8)*b*rough)]);mo.push([X(q),Y(40+(thick-40)*b)]);bo.push([X(q),Y(120+(thick-40)*.9*b)])}
      g.path([...tp,...bo.reverse()],{fill:'#a99687'});g.path([...tp,...mo.reverse()],{fill:L[5]});g.path([[X(0),tp[40][1]],[X(8),Y(20)],[X(-8),Y(thick)],[X(6),Y(thick+50)]],{color:'#7a5b34',width:2,dash:[6,4]});const snow=tp.filter(p=>p[1]<E(4.2));if(snow.length>1)g.path(snow,{color:'#fff',width:4});if(up>1.6)g.text(`dãy núi cao ${num(up,1)} km`,X(0),E(up*1.4)-16,{align:'center'});const q={seed:4};for(let i=0;i<8;i++)if((m.t*1.7+i*.37)%1<.4)star(g,X((next(q)-.5)*200),Y(next(q)*50))
    }else if(kd==='part'){
      const e=way/2;plate(L,-HALF*1.1,-e);plate(R,e,HALF*1.1);if(e>1){const n=40,tp=[],cr=[],li=[];for(let i=0;i<=n;i++){const q=-e+2*e*i/n,age=Math.abs(q)/(SPEED*v.speed/5/2),z=Math.max(-5.2,-2.5-.35*Math.sqrt(age));tp.push([X(q),E(z)]);cr.push([X(q),E(z)+8]);li.push([X(q),Y(4+11*Math.sqrt(age))])}g.path([...tp,...[...li].reverse()],{fill:'#a08c80'});g.path([...tp,...cr.reverse()],{fill:'#6f7f86'})}
      const mx=X(0);g.path([[mx-26,y+h],[mx-7,Y(20)],[mx,E(e>1?-2.5:.4)],[mx+7,Y(20)],[mx+26,y+h]],{fill:'#ff8a3d',alpha:.85});for(let i=0;i<6;i++){const u=(m.t*.7+i/6)%1;g.circle(mx+Math.sin(i*2.4)*5*(1-u),lerp(y+h,E(-2.5),u),3,{fill:'#ffd08a'})}g.text(e>1?'sống núi, vỏ mới':'magma dâng lên',mx,E(e>1?-2.5:1)-14,{align:'center'});const q={seed:9};for(let i=0;i<4;i++)if((m.t*1.7+i*.37)%1<.4)star(g,X((next(q)-.5)*40),Y(next(q)*8+3))
    }else{
      plate(L,-HALF*1.1,0);plate(R,0,HALF*1.1);g.line(X(0),E(Math.max(L[4],R[4])),X(0),Y(Math.max(L[2],R[2])),{color:C.ink,width:2.5});const c=(s,into)=>{const p=[X(s*70),Y(Math.min(L[2],R[2])*.55)];g.circle(...p,12,{fill:'#fff',color:C.ink,width:2});if(into){g.line(p[0]-6,p[1]-6,p[0]+6,p[1]+6);g.line(p[0]+6,p[1]-6,p[0]-6,p[1]+6)}else g.circle(...p,4,{fill:C.ink})};c(-1,true);c(1,false);const q={seed:2};for(let i=0;i<7;i++)if((m.t*1.7+i*.37)%1<.4)star(g,X((next(q)-.5)*16),Y(next(q)*28+3))}
    const arrows=v.move==='slide'?0:v.move==='meet'?1:-1;if(arrows)for(const s of [-1,1]){const ax=X(s*300);g.arrow(ax+s*20*arrows,y+16,ax-s*20*arrows,y+16,{color:C.ink,width:4})}
    g.text(L[0],x+8,Y(14)+ (L===crusts.land?0:14),{halo:'#e9d9c2'});g.text(R[0],x+w-8,Y(14)+(R===crusts.land?0:14),{align:'right',halo:'#e9d9c2'});g.text('manti mềm',x+8,y+h-12,{color:'#fff',halo:null});g.text(`${num(2*HALF)} km ngang`,x+w-8,y+h-12,{align:'right',color:'#fff',halo:null})
  })
}
const star=(g,x,y)=>{const p=[];for(let i=0;i<16;i++){const r=i%2?3:8,a=i*Math.PI/8;p.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}g.path(p,{fill:'#ffe04a',color:'#b03a10',width:1})}
// The same seen from above, 860 km by some 250: rivers and stripes show what moved
function map(g,m,v,[x,y,w,h]){
  const HALF=430,k=w/(2*HALF),X=q=>x+w/2+q*k,kd=kind(v),way=m.way(v),fill=c=>c==='land'?'#b9cf96':c==='young'?'#8fc0dd':'#6fa3c6'
  g.within(x,y,w,h,()=>{g.rect(x,y,w/2,h,{fill:fill(v.left)});g.rect(x+w/2,y,w/2,h,{fill:fill(v.right)});const far=way*k
    if(kd==='part'){const e=way/2;g.rect(X(-e),y,2*e*k,h,{fill:'#9fcbe4'});for(let a=1;a*SPEED*v.speed/10<e;a++)for(const s of [-1,1])g.line(X(s*a*SPEED*v.speed/10),y,X(s*a*SPEED*v.speed/10),y+h,{color:a%2?'#5f93b3':'#c7e2f1',width:3});g.line(X(0),y,X(0),y+h,{color:'#e2562c',width:4});g.text('vỏ non nhất ở giữa',X(0),y+h-12,{align:'center'})}
    else if(kd==='slide'){const s=Math.min(far,h*3);for(let i=-8;i<=8;i++){const Y0=y+h/2+i*h*.6;g.line(x,Y0-s/2,x+w/2,Y0-s/2,{color:'#3478a8',width:i?1.5:5});g.line(x+w/2,Y0+s/2,x+w,Y0+s/2,{color:'#3478a8',width:i?1.5:5})}g.line(X(0),y,X(0),y+h,{color:C.ink,width:3});g.arrow(X(-60),y+h*.75,X(-60),y+h*.25,{width:4});g.arrow(X(60),y+h*.25,X(60),y+h*.75,{width:4});g.text('các vạch vốn thẳng hàng',X(0)+8,y+12)}
    else if(kd==='dive'){const s=diver(v),f=m.fire(v);g.line(X(0),y,X(0),y+h,{color:'#1f4e70',width:6});for(let i=0;i<9;i++)g.path([[X(0),y+h*(i+.2)/9],[X(-s*16),y+h*(i+.5)/9],[X(0),y+h*(i+.8)/9]],{fill:'#1f4e70'});if(f)for(let i=0;i<6;i++){const c=[X(-s*f)+Math.sin(i*2)*4,y+h*(i+.5)/6];g.circle(...c,9,{fill:(s<0?v.right:v.left)==='land'?'#8d6c48':'#a7b57a'});g.circle(...c,3.5,{fill:'#ff5a2b'})}g.text('rãnh',X(s*14),y+12,{align:s>0?'left':'right'})}
    else{const W=(110+way*.1)*k;g.rect(X(0)-W,y,2*W,h,{fill:'#a88a5c',alpha:clamp(way/300,.15,.85)});if(way>60)for(let i=0;i<16;i++){const a=X(0)+Math.sin(i*2.7)*W*.7,b=y+h*(i+.5)/16;g.path([[a-9,b+6],[a,b-8],[a+9,b+6]],{fill:'#fff',color:'#7a5b34',width:1.5})}}
    g.text('Nhìn từ trên',x+8,y+12,{bold:true})})
}
const own_={k:'speed',name:'Tốc độ tương đối',min:1,max:15,step:1,at:5,unit:'cm/năm',digits:0},type=(k,name,at)=>({k,name,at,of:Object.entries(crusts).map(([q,c])=>[q,c[0]])})
const dense=v=>(3.08-.36*v.silica/100)*(1-3.2e-5*(v.temp-600)),lift=(t,d)=>t*(1-d/MANTLE)-SEA
own({slug:'plate-tectonics',version:'1.0.0',screens:[
  {name:'Chuyển động mảng',time:true,dt:1/60,model,part:66,keep:['t'],changed(m,v,k){m.t=0},
    controls:[{k:'move',name:'Hai mảng',at:'meet',of:Object.entries(moves)},type('left','Mảng bên trái','land'),type('right','Mảng bên phải','old'),own_,{text:(m,v)=>`${names[kind(v)]}. ${m.t?`Sau ${num(m.t,1)} triệu năm: `:'Nhấn Chạy. Sẽ thấy: '}${m.seen(v).join(', ')}.`},{text:'Địa hình được vẽ cao hơn thật nhiều lần. Mỗi giây là 2 triệu năm.'}],
    draw(g,m,v){const h=g.h*.68;section(g,m,v,[0,0,g.w,h]);map(g,m,v,[0,h+3,g.w,g.h-h-3]);g.text(`${num(m.t,1)} triệu năm`,g.w-8,h-34,{align:'right',bold:true})}},
  {name:'Vỏ nổi trên manti',model:v=>({read(v){const d=dense(v);return [['Khối lượng riêng mảnh vỏ',d,'g/cm³'],['Mặt trên so với mực biển',lift(v.thick,d),'km'],['Mặt dưới so với mực biển',lift(v.thick,d)-v.thick,'km']]}}),part:62,
    controls:[{k:'thick',name:'Bề dày',min:5,max:75,step:1,at:25,unit:'km',digits:0},{k:'temp',name:'Nhiệt độ',min:0,max:1200,step:20,at:600,unit:'°C',digits:0},{k:'silica',name:'Thành phần: nhiều silic',min:0,max:100,step:1,at:60,unit:'%',digits:0},{do:(m,v)=>Object.assign(v,{thick:40,temp:600,silica:92}),name:'Như lục địa'},{do:(m,v)=>Object.assign(v,{thick:7,temp:600,silica:22}),name:'Như đáy biển'},{k:'marks',name:'Hiện khối lượng riêng',at:true},{text:(m,v)=>{const d=dense(v),e=lift(v.thick,d);return `Mảnh vỏ của bạn ${num(d)} g/cm³, ${e>0?`nhô lên ${num(e,1)} km trên mực biển`:`mặt trên sâu ${num(-e,1)} km dưới mực biển`}. Vỏ càng dày và càng nhẹ thì mặt trên càng cao, chân càng sâu.`}}],
    draw(g,m,v){const w=g.w,h=g.h,sea=h*.24,k=(h*.76)/78,up=Math.min(9,h*.02),A=e=>e>0?sea-e*up:sea-e*Math.min(up,k*2.2),B=z=>sea+z*k;g.rect(0,0,w,h,{fill:'#dceefa'});g.rect(0,sea,w,h-sea,{fill:'#7fb6db'});const q=g.c.createLinearGradient(0,sea,0,h);q.addColorStop(0,'#e58a5b');q.addColorStop(1,'#cf5a38');g.rect(0,A(-5.6),w,h-A(-5.6),{fill:q})
      const list=[['Lục địa',40,2.75,'#c9a877',0,w*.32],['Mảnh của bạn',v.thick,dense(v),C.orange,w*.34,w*.32],['Đại dương',7,3,'#6f7f86',w*.68,w*.32]];for(const [name,t,d,color,x,l] of list){const e=lift(t,d),y=A(e),b=Math.max(y+14,B(t-e));g.rect(x+2,y,l-4,b-y,{fill:color,color:'#5b4a39',width:1.5,r:3});if(name==='Mảnh của bạn'&&v.silica<100)for(let i=0;i<(100-v.silica)/6;i++)g.circle(x+12+((i*47)%(l-26)),y+8+((i*29)%Math.max(6,b-y-14)),2.5,{fill:'#5a2b12'});g.text(name,x+l/2,y-12,{align:'center',bold:true});if(v.marks)g.text(`${num(d)} g/cm³`,x+l/2,Math.max(b+13,y+30),{align:'center'});if(b-y>44)g.text(`${num(t)} km`,x+l/2,(y+b)/2,{align:'center'})}
      g.line(0,sea,w,sea,{color:'#1f6aa0',width:1.5,dash:[6,4]});g.text('mực biển',w-6,sea-10,{align:'right',color:C.soft});g.text('manti 3,3 g/cm³',w-8,h-14,{align:'right',color:'#fff',halo:null})
      const e=lift(v.thick,dense(v)),b=Math.max(A(e)+14,B(v.thick-e));g.circle(w/2,b,8,{fill:'#fff',color:C.orange,width:3});g.grip('thick',w/2,b,{name:'Đáy mảnh vỏ',value:num(v.thick)+' km',axis:'y',by:(a,c)=>{v.thick=clamp(v.thick+c,5,75)},move:(a,c)=>{v.thick=clamp(Math.round((c-sea)/k/(dense(v)/MANTLE)-SEA/(dense(v)/MANTLE)),5,75)}})}}
]})
})()
