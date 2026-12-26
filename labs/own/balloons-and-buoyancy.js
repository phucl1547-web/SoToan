// Three things that float in a gas: a hot-air balloon, a stiff ball and a helium balloon. Forces from the ideal gas law and
// Archimedes; the dots only show how dense and how fast each gas is
;(()=>{
const {C,num,clamp,next,bell,TAU,Pen}=kit,R=8.314,H=60
const gases={heavy:['Khí nặng (không khí)',.029,C.blue],light:['Khí nhẹ (heli)',.004,C.orange]}
const kinds={
  hot:{V:()=>2000,load:380,name:'Khinh khí cầu',inside:'heavy',r:()=>14},
  ball:{V:()=>4,load:1.2,name:'Quả cầu cứng, kín',r:()=>9},
  helium:{load:.9,name:'Bóng heli, vỏ co giãn',inside:'light',r:V=>9*Math.cbrt(V/2)}
}
const make=kind=>v=>{
  const K=kinds[kind],m={kind,t:0,y:0,u:0,seed:5,dots:[],lines:[],
    // Pressures in pascals, temperatures in kelvins, volumes in cubic metres, masses in kilograms
    state(v){
      const P=v.p*1000,To=v.out+273.15,Mo=gases[v.gas][1],ro=P*Mo/R/To;let V,ri,mi,Ti,Pi=P
      if(kind==='hot'){V=K.V();Ti=v.hot+273.15;ri=P*Mo/R/Ti;mi=ri*V} // open below: the same gas at the same pressure, only hotter
      else if(kind==='ball'){V=K.V();Ti=To;mi=v.fill==='none'?0:101325*V*gases[v.fill][1]/R/293.15;ri=mi/V;Pi=v.fill==='none'?0:101325*Ti/293.15} // sealed at 20 °C and 101 kPa
      else{Ti=To;const n=v.moles;mi=n*gases.light[1];V=n*R*Ti/P;ri=mi/V} // the skin gives way until the pressures are equal
      const mass=K.load*(v.load/100)+mi,lift=ro*V*v.g,weight=mass*v.g;return {P,Pi,To,Ti,V,ro,ri,mi,mass,lift,weight,net:lift-weight}
    },
    step(dt,v){
      const s=this.state(v),A=Math.PI*(3*s.V/4/Math.PI)**(2/3),drag=.5*s.ro*.47*A,all=s.mass+.5*s.ro*s.V // the gas pushed aside moves too
      // Steps short enough for light things in thick gas
      for(let i=0;i<4;i++){const h=dt/4*3,k=drag*Math.abs(this.u)/all;this.u=(this.u+s.net/all*h)/(1+k*h);this.y+=this.u*h;if(this.y<=0){this.y=0;this.u=Math.max(0,this.u)}if(this.y>=H){this.y=H;this.u=Math.min(0,this.u)}}
      this.t+=dt
      for(const d of this.dots){const w=d[4]?Math.sqrt(s.Ti*.029/293/.029):Math.sqrt(s.To/293);d[0]+=d[2]*w*dt;d[1]+=d[3]*w*dt}
    },
    read(v){const s=this.state(v);return [['Khối lượng riêng khí ngoài',s.ro,'kg/m³'],['Khối lượng riêng khí trong',s.ri,'kg/m³'],['Thể tích',s.V,'m³'],['Lực đẩy Archimedes',s.lift,'N'],['Trọng lượng cả vật',s.weight,'N'],['Hợp lực',s.net,'N'],['Áp suất trong',s.Pi/1000,'kPa'],['Độ cao',this.y,'m'],['Vận tốc',this.u,'m/s']]}}
  for(let i=0;i<150;i++)m.dots.push([next(m),next(m),(next(m)-.5)*.5,(next(m)-.5)*.5,i>=110])
  return m
}
function draw(g,m,v){
  const s=m.state(v),K=kinds[m.kind],w=g.w,table=m.lines.length?Math.min(24+m.lines.length*20,104):0,h=g.h-table,side=Math.min(210,w*.4),W=w-side,k=(h-30)/(H+24),r=clamp(K.r(s.V)*k,8,Math.min(W*.36,h*.36)),cx=W/2,low=h-18-(m.kind==='hot'?r*1.75:r),high=r+8,cy=low-(low-high)*m.y/H
  g.within(0,0,W,h,()=>{
    g.rect(0,0,W,h,{fill:'#eef6fb'});g.rect(0,h-18,W,18,{fill:'#bcd3a5'})
    const seen=(list,n,color,box,test)=>{for(let i=0;i<n;i++){const d=list[i%list.length],q=i>=list.length?.37:0,f=x=>{x=(x+q)%2;x=x<0?x+2:x;return x>1?2-x:x},px=box[0]+f(d[0])*box[2],py=box[1]+f(d[1])*box[3];if(test(px,py))g.circle(px,py,2.6,{fill:color})}}
    const out=clamp(Math.round(s.ro/gases[v.gas][1]*W*h/140000*3),8,320);seen(m.dots.slice(0,110),out,gases[v.gas][2],[0,0,W,h-18],(x,y)=>Math.hypot(x-cx,y-cy)>r+3&&!(m.kind==='hot'&&Math.abs(x-cx)<r*.5&&y>cy))
    g.circle(cx,cy,r,{fill:m.kind==='helium'?'#ffe9dd':m.kind==='hot'?'#fff4da':'#f5f5f5',alpha:.75})
    if(s.ri>0){const kind=m.kind==='hot'?v.gas:m.kind==='helium'?'light':v.fill,n=clamp(Math.round(s.ri/gases[kind][1]*Math.PI*r*r/140000*3),3,220),l=m.dots.slice(110);for(let i=0;i<n;i++){const d=l[i%l.length],q=i*.618,f=x=>{x=((x+q)%2+2)%2;return x>1?2-x:x},a=TAU*f(d[0])+i*2.4,b=(r-5)*Math.sqrt(f(d[1]));g.circle(cx+Math.cos(a)*b,cy+Math.sin(a)*b,2.6,{fill:gases[kind][2]})}}
    if(m.kind==='hot'){g.path([[cx-r,cy],[cx-r*.96,cy+r*.3],[cx-r*.34,cy+r*1.12]],{color:C.red,width:3});g.path([[cx+r,cy],[cx+r*.96,cy+r*.3],[cx+r*.34,cy+r*1.12]],{color:C.red,width:3});g.arc(cx,cy,r,Math.PI,TAU,{color:C.red,width:3});g.line(cx-r*.3,cy+r*1.15,cx-r*.2,cy+r*1.45,{color:C.soft});g.line(cx+r*.3,cy+r*1.15,cx+r*.2,cy+r*1.45,{color:C.soft});g.rect(cx-r*.24,cy+r*1.45,r*.48,r*.3,{fill:'#a8743e',color:'#6d4720',r:2});if(v.hot>v.out+5)g.path([[cx-r*.1,cy+r*1.4],[cx+r*.1,cy+r*1.4],[cx,cy+r*(1.3-v.hot/400)]],{fill:'#ff9a2e'})}
    else g.circle(cx,cy,r,{color:m.kind==='ball'?C.ink:C.orange,width:m.kind==='ball'?5:2.5})
    const big=Math.max(s.lift,s.weight,1e-6),q=Math.min(h*.24,90)/big;g.arrow(cx-9,cy,cx-9,cy-s.lift*q,{color:C.green,width:6,name:'Fᴀ'});g.arrow(cx+9,cy,cx+9,cy+s.weight*q,{color:C.violet,width:6,name:'P'})
    g.text(`cao ${num(m.y,1)} m`,8,h-8,{halo:'#bcd3a5'})
  })
  g.line(W,0,W,h,{color:C.line,width:1});const big=Math.max(s.lift,s.weight,1e-3),e=10**Math.floor(Math.log10(big)),top=Math.ceil(big*1.05/e)*e,bh=Math.min(h*.5,240);g.bars({box:[W+8,8,side-14,bh],range:[0,top],title:'Lực',unit:'N',digits:big<20?2:big<200?1:0,items:[{name:'Đẩy lên',value:s.lift,color:C.green},{name:'Trọng lượng',value:s.weight,color:C.violet}]})
  const y=bh+22,row=(a,b,i)=>{g.text(a,W+8,y+i*20,{color:C.soft,halo:null});g.text(b,w-6,y+i*20,{align:'right',halo:null,bold:true})};g.text('Khối lượng riêng (kg/m³)',W+8,y,{halo:null,max:side-12});row('khí ngoài',num(s.ro,3),1);row('khí trong',num(s.ri,3),2);if(h-y>84){row('thể tích',num(s.V)+' m³',3)}if(h-y>112)g.text(Math.abs(s.net)<big*.004?'Lơ lửng':s.net>0?'Bay lên':'Chìm xuống',W+8,y+86,{bold:true,color:s.net>0?C.green:C.ink,halo:null})
  if(table){g.line(0,h,w,h,{color:C.line,width:1});g.text('Trường hợp đã ghi',10,h+13,{bold:true});m.lines.slice(-4).forEach((l,i)=>g.text(l,10,h+34+i*20,{halo:null,max:w-20}))}
}
const common=[{k:'p',name:'Áp suất khí ngoài',min:20,max:300,step:1,at:101,unit:'kPa',digits:0},{k:'g',name:'Gia tốc trọng trường',at:9.8,of:[[9.8,'Trái Đất'],[1.6,'Mặt Trăng'],[24.8,'Sao Mộc'],[0,'Không có']],show:()=>true}],load={k:'load',name:'Vỏ và tải',min:20,max:200,step:5,at:100,unit:'%',digits:0}
const note=say=>({do(m,v){const s=m.state(v);m.lines.push(`${say(v)}: đẩy ${num(s.lift,s.lift<100?1:0)} N, nặng ${num(s.weight,s.weight<100?1:0)} N, ${Math.abs(s.net)<s.weight*.004?'lơ lửng':s.net>0?'bay lên':'chìm'}`);if(m.lines.length>8)m.lines.shift()},name:'Ghi lại trường hợp này'}),clear={do:m=>{m.lines=[]},name:'Xóa bảng ghi',show:(v,m)=>m.lines.length>0}
const out={k:'out',name:'Nhiệt độ khí ngoài',min:-40,max:200,step:1,at:15,unit:'°C',digits:0},gas={k:'gas',name:'Khí ở ngoài',at:'heavy',of:Object.entries(gases).map(([k,q])=>[k,q[0]])},base={time:true,auto:true,dt:1/60,keep:['t','y','u','lines'],draw,part:66}
own({slug:'balloons-and-buoyancy',version:'1.0.0',screens:[
  {...base,name:'Khinh khí cầu',model:make('hot'),controls:[{k:'hot',name:'Nhiệt độ khí trong bóng',min:15,max:200,step:1,at:60,unit:'°C',digits:0},out,note(v=>`Khí trong ${num(v.hot)} °C, ngoài ${num(v.out)} °C`),clear,load,gas,...common,{text:'Bóng hở ở dưới nên áp suất trong và ngoài như nhau. Khí nóng loãng hơn nên cả bóng nhẹ hơn phần khí nó chiếm chỗ.'}]},
  {...base,name:'Quả cầu kín',model:make('ball'),controls:[{k:'fill',name:'Trong quả cầu',at:'light',of:[['light','Heli'],['heavy','Không khí'],['none','Hút hết khí']]},out,note(v=>`${{light:'Heli',heavy:'Không khí',none:'Hút hết'}[v.fill]}, ${num(v.out)} °C, ngoài ${num(v.p)} kPa`),clear,load,gas,...common,{text:'Thể tích và lượng khí trong quả cầu không đổi. Nung nóng chỉ làm khí ngoài loãng đi.'}]},
  {...base,name:'Bóng heli',model:make('helium'),controls:[{k:'moles',name:'Lượng heli trong bóng',min:10,max:200,step:1,at:60,unit:'mol',digits:0},out,note(v=>`${num(v.moles)} mol heli, ${num(v.out)} °C, ngoài ${num(v.p)} kPa`),clear,load,gas,...common,{text:'Vỏ co giãn nên khi đổi nhiệt độ hay áp suất, thể tích đổi theo và lực đẩy vẫn như cũ.'}]}
]})
})()
