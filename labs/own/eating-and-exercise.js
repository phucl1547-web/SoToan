// Energy eaten and energy used by a made-up person, and what the difference does to the body mass in this model
;(()=>{
const {C,num,clamp,push}=kit,KG=7700 // kcal for each kilogram of body mass gained or lost, a common rough value
const life=[[1.2,'Ngồi nhiều'],[1.375,'Đi lại ít'],[1.55,'Đi lại vừa'],[1.725,'Vận động nhiều']],sport=[[0,'Không tập'],[3.5,'Đi bộ'],[6,'Đạp xe'],[7,'Bơi'],[9.8,'Chạy bộ']]
// Mifflin and St Jeor's formula for the energy used at rest, kcal a day
const base=(v,m,age)=>10*m+6.25*v.tall-5*age+(v.sex==='m'?5:-161)
const parts=(v,m,age)=>{const b=base(v,m,age);return [b,b*(v.life-1),v.sport?Math.max(0,v.sport-1)*m*v.min/60:0]},eaten=v=>[v.carb*4,v.prot*4,v.fat*9],sum=a=>a.reduce((x,y)=>x+y,0)
// Mass at which eating and using would meet, by halving
const even=(v,age)=>{let a=20,b=400;for(let i=0;i<50;i++){const q=(a+b)/2;sum(parts(v,q,age))<sum(eaten(v))?a=q:b=q}return (a+b)/2}
const LOW=17,HIGH=40 // the formulas are not meant for anything outside these ratios of mass and height
const model=v=>({t:0,m:v.mass,log:[],stop:0,
  age(v){return v.age+this.t/365},
  // One second here is ten days, or as chosen
  step(dt,v){if(this.stop)return false;const n=4;for(let i=0;i<n;i++){const d=dt*v.pace/n;this.m+=(sum(eaten(v))-sum(parts(v,this.m,this.age(v))))/KG*d;this.t+=d}const r=this.m/(v.tall/100)**2;push(this.log,[this.t/30.44,this.m,sum(eaten(v)),sum(parts(v,this.m,this.age(v)))],v.pace*.05/30,900);if(r<LOW||r>HIGH){this.stop=1;return false}},
  read(v){const i=sum(eaten(v)),o=sum(parts(v,this.m,this.age(v)));return [['Năng lượng ăn vào mỗi ngày',i,'kcal'],['Năng lượng dùng mỗi ngày',o,'kcal'],['Chênh lệch',i-o,'kcal'],['Khối lượng trong mô hình',this.m,'kg'],['Thời gian',this.t/30.44,'tháng']]}
})
const start=(m,v)=>{m.t=0;m.m=v.mass;m.log=[];m.stop=0}
own({slug:'eating-and-exercise',version:'1.0.0',screens:[{name:'Năng lượng vào và ra',time:true,dt:1/60,model,keep:['t','m','log','stop'],part:62,restart:()=>false,
  changed(m,v,k){if('mass tall age sex'.split(' ').includes(k))start(m,v);m.stop=0},
  controls:[{title:'Ăn mỗi ngày'},{k:'carb',name:'Tinh bột và đường',min:120,max:600,step:5,at:300,unit:'g',digits:0},{k:'prot',name:'Chất đạm',min:40,max:220,step:5,at:80,unit:'g',digits:0},{k:'fat',name:'Chất béo',min:30,max:200,step:5,at:70,unit:'g',digits:0},{title:'Vận động'},{k:'life',name:'Sinh hoạt hằng ngày',at:1.375,of:life},{k:'sport',name:'Tập thêm',at:3.5,of:sport},{k:'min',name:'Tập mỗi ngày',min:0,max:180,step:5,at:30,unit:'phút',digits:0,show:v=>v.sport>0},{title:'Người mẫu của mô hình'},{k:'sex',name:'Công thức cho',at:'m',of:[['m','Nam'],['f','Nữ']]},{k:'age',name:'Tuổi',min:20,max:70,step:1,at:30,digits:0},{k:'tall',name:'Chiều cao',min:145,max:200,step:1,at:168,unit:'cm',digits:0},{k:'mass',name:'Khối lượng lúc đầu',min:50,max:110,step:1,at:64,unit:'kg',digits:0},{k:'pace',name:'Mỗi giây là',at:10,of:[[2,'2 ngày'],[10,'10 ngày'],[60,'2 tháng']]},{do:start,name:'Trở về lúc đầu'},{text:(m,v)=>{const i=sum(eaten(v)),o=sum(parts(v,m.m,m.age(v))),d=i-o;return m.stop?'Mô hình dừng ở đây vì các công thức không còn dùng được cho mức này.':Math.abs(d)<15?'Vào và ra gần bằng nhau nên khối lượng trong mô hình hầu như không đổi.':`Mỗi ngày ${d>0?'thừa':'thiếu'} ${num(Math.abs(d),0)} kcal. Khối lượng ${d>0?'tăng':'giảm'} dần, năng lượng dùng cũng ${d>0?'tăng':'giảm'} theo, nên hai đường tiến lại gần nhau.`}},{text:'Mô hình đơn giản để học về cân bằng năng lượng, với một người tưởng tượng. Kết quả không phải là lời khuyên về ăn uống hay sức khỏe cho người thật.'}],
  draw(g,m,v){
    const E=eaten(v),P=parts(v,m.m,m.age(v)),i=sum(E),o=sum(P),wide=g.w>620,hb=wide?g.h*.42:g.h*.46,top=Math.max(i,o,2500)*1.08,x0=wide?g.w*.24:92,w=g.w-x0-14
    // The person, wider with the mass, only as a sign
    const f=clamp(Math.sqrt(m.m/v.mass),.7,1.5),cx=x0/2,fy=hb-20,H=Math.min(hb-54,190),s=H/8;g.circle(cx,fy-H+s*.8,s*.8,{fill:'#d9b08c'});g.rect(cx-s*1.05*f,fy-H+s*1.8,s*2.1*f,s*3.1,{fill:C.teal,r:s*.7});const run=m.t&&v.sport?Math.sin(m.t*.7)*.5:.12;for(const q of [-1,1]){g.line(cx+q*s*.5*f,fy-s*3.2,cx+q*s*(.5*f+run),fy,{color:C.ink,width:s*.75*f});g.line(cx+q*s*1.15*f,fy-H+s*2.3,cx+q*s*(1.5*f+run*.6),fy-s*3.2,{color:'#d9b08c',width:s*.5})}g.text(`${num(m.m,1)} kg`,cx,fy+13,{align:'center',bold:true})
    const row=(y,name,list,total)=>{g.text(name,x0,y-13,{bold:true});g.text(`${num(total,0)} kcal`,x0+w,y-13,{align:'right',bold:true});let x=x0;for(const [n,q,c] of list){const l=q/top*w;if(l>1)g.rect(x,y,Math.max(1,l-2),24,{fill:c,r:3});if(l>g.wide(n,14)+10)g.text(n,x+l/2-1,y+12,{align:'center',color:'#fff',halo:null});x+=l}}
    const y1=hb*.2+4,y2=hb*.6;row(y1,'Ăn vào mỗi ngày',[['Tinh bột',E[0],C.orange],['Đạm',E[1],C.blue],['Béo',E[2],C.violet]],i);row(y2,'Dùng mỗi ngày',[['Lúc nghỉ',P[0],C.steel],['Sinh hoạt',P[1],C.teal],['Tập',P[2],C.red]],o)
    const T=Math.max(12,m.t/30.44),gw=(g.w-30)/2,gh=g.h-hb-8;let a=Math.min(i,o),b=Math.max(i,o),c=m.m,d=m.m;for(const q of m.log){a=Math.min(a,q[2],q[3]);b=Math.max(b,q[2],q[3]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}
    g.graph({box:[8,hb+4,gw,gh],x:[0,T],y:[Math.max(0,a-250),b+250],title:wide?'Năng lượng mỗi ngày (kcal)':'Năng lượng (kcal/ngày)',xname:'tháng',legend:true,lines:[{pts:m.log,i:2,color:C.orange,name:'ăn vào'},{pts:m.log,i:3,color:C.teal,name:'dùng'}]});g.graph({box:[gw+22,hb+4,gw,gh],x:[0,T],y:[c-4,d+4],title:'Khối lượng (kg)',xname:'tháng',lines:[{pts:m.log,i:1,color:C.blue,end:true}]})
  }}]})
kit.food={base,parts,eaten,even,sum}
})()
