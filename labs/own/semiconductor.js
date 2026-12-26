// Doping a piece of silicon, and the diode: current one way, bands bent at the junction
;(()=>{
const {C,num,clamp,next}=kit,VT=.02585,IS=1e-12,BUILT=.8,GAP=1.12
// The diode in series with R across a battery of V volts: find the voltage on the diode
const across=(V,R)=>{if(V<=0){let a=V,b=0;for(let i=0;i<60;i++){const u=(a+b)/2;(u+R*IS*(Math.exp(u/VT)-1)>V)?b=u:a=u}return (a+b)/2}let a=0,b=Math.min(V,1);for(let i=0;i<60;i++){const u=(a+b)/2;(u+R*IS*(Math.exp(u/VT)-1)>V)?b=u:a=u}return (a+b)/2}
const diode=u=>IS*(Math.exp(u/VT)-1),wide=u=>Math.sqrt(Math.max(.02,BUILT-u)/BUILT)
const battery=(g,x,y,V,w=96)=>{g.rect(x-w/2,y-17,w,34,{fill:'#2b3a44',r:6});if(V){const s=V>0?0:1;g.rect(s?x+w/2-w*.24:x-w/2,y-17,w*.24,34,{fill:'#d08a2e',r:s?[0,6,6,0]:[6,0,0,6]});g.text('+',s?x+w/2-w*.12:x-w/2+w*.12,y,{align:'center',color:'#fff',halo:null,bold:true})}g.text(num(Math.abs(V))+' V',x+(V>0?w*.1:V<0?-w*.1:0),y,{align:'center',color:'#fff',halo:null,bold:true})}
const loop=(g,x0,x1,y0,y1)=>g.path([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],{close:true,color:'#c7a078',width:9})
const E=(g,x,y)=>g.circle(x,y,4.8,{fill:C.blue,color:'#fff',width:1}),hole=(g,x,y)=>g.circle(x,y,4.8,{fill:'#fff',color:C.red,width:2})
// One piece: carriers per cm³ and the current through 1 mm² × 1 mm
const NI=1e10,MU={n:1350,p:450},Q=1.602e-19
const one=v=>({t:0,pos:0,
  many(v){const d=v.dope===0?0:10**v.level,n=(d+Math.hypot(d,2*NI))/2,p=NI*NI/n;return v.dope===2?{n:p,p:n}:{n,p}},
  sigma(v){const {n,p}=this.many(v);return Q*(n*MU.n+p*MU.p)},
  I(v){return this.sigma(v)*v.V*.1},
  step(dt,v){this.t+=dt;this.pos+=Math.sign(v.V)*Math.min(1,Math.abs(v.V)/3)*dt*.18},
  read(v){const {n,p}=this.many(v);return [['Cường độ dòng điện',this.I(v)*1000,'mA'],['log₁₀ số êlectron tự do trong 1 cm³',Math.log10(n)],['log₁₀ số lỗ trống trong 1 cm³',Math.log10(p)],['Độ dẫn điện',this.sigma(v),'S/cm']]}
})
const two=v=>({t:0,seed:6,pairs:[],wait:0,
  u(v){return across(v.V*v.way,v.R)},I(v){return diode(this.u(v))},
  // Electrons from the n side and holes from the p side cross as often as the current asks and end in pairs
  step(dt,v){this.t+=dt;const I=this.I(v),rate=I>1e-6?clamp(1+I*1000*.35,1,9):0;this.wait-=dt*rate;if(rate&&this.wait<0){this.wait=.6+.8*next(this);this.pairs.push([0,next(this),next(this)])}for(const p of this.pairs)p[0]+=dt*.9;this.pairs=this.pairs.filter(p=>p[0]<1.25)},
  read(v){const u=this.u(v),I=diode(u);return [['Cường độ dòng điện',I*1000,'mA'],['Hiệu điện thế trên điôt',u,'V'],['Bậc năng lượng ở lớp chuyển tiếp',Math.max(0,BUILT-u),'eV'],['Chiều mắc',v.V===0?'không có pin':v.way>0?'thuận':'ngược']]}
})
own({slug:'semiconductor',version:'1.0.0',screens:[
 {name:'Điôt',time:true,auto:true,dt:1/60,model:two,keep:['t','seed','pairs','wait'],part:66,
  controls:[{k:'way',name:'Chiều mắc pin',at:1,of:[[1,'Thuận (+ vào p)'],[-1,'Ngược (+ vào n)']]},{k:'V',name:'Hiệu điện thế của pin',min:0,max:4,step:.05,at:2,unit:'V'},{k:'R',name:'Điện trở mắc nối tiếp',min:20,max:500,step:10,at:100,unit:'Ω',digits:0},{do:(m,v)=>{v.way=-v.way},name:'Đảo hai cực của pin',main:true},{text:(m,v)=>v.V===0?'Chưa có pin: êlectron ở bên n gặp bậc năng lượng 0,8 eV nên không sang bên p được.':v.way>0?m.I(v)>1e-5?`Mắc thuận: bậc hạ còn ${num(BUILT-m.u(v))} eV, êlectron và lỗ trống tràn qua, gặp nhau rồi mất đi thành cặp. Dòng ${num(m.I(v)*1000)} mA.`:'Mắc thuận nhưng hiệu điện thế còn nhỏ: bậc chưa hạ đủ, dòng rất nhỏ.':`Mắc ngược: bậc cao thêm thành ${num(BUILT-m.u(v))} eV, vùng nghèo rộng ra, gần như không có dòng (cỡ một phần tỉ mA).`},{text:'Silic, dòng bão hòa 10⁻¹² A. Bề rộng vùng nghèo vẽ theo tỉ lệ, không theo kích thước thật.'}],
  draw(g,m,v){
    const V=v.V*v.way,u=m.u(v),I=m.I(v),h1=Math.max(150,g.h*.3),h2=g.h-h1,X0=26,X1=g.w-26,Y0=38,Y1=h1-22,mid=g.w/2,bx=X0+22,bw=X1-X0-44
    loop(g,X0,X1,Y0,Y1);g.rect(bx,Y0-28,bw/2,56,{fill:'#fbe4dd',color:C.soft,width:1.5,r:[8,0,0,8]});g.rect(mid,Y0-28,bw/2,56,{fill:'#dfe9f8',color:C.soft,width:1.5,r:[0,8,8,0]});const d=clamp(wide(u)*bw*.075,4,bw*.26);g.rect(mid-d,Y0-27,2*d,54,{fill:'#f4f4f0',alpha:.96})
    const go=(I>1e-6?m.t*.12*clamp(.4+I*20,.4,2):0),N=16;for(let i=0;i<N;i++){const f=((i*.618+go)%1),y=Y0-19+((i*.5698)%1)*38;hole(g,bx+8+f*(bw/2-d-16),y);E(g,X1-30-f*(bw/2-d-16),y)}
    g.text('p',bx+12,Y0+42,{bold:true,size:16});g.text('n',X1-34,Y0+42,{bold:true,size:16});g.text('vùng nghèo',mid,Y0+42,{align:'center',color:C.soft});battery(g,mid,Y1-1,V,Math.min(120,g.w*.3));const say=I>5e-6?`I = ${num(I*1000)} mA`:'I ≈ 0';g.text(say,X0+12,Y1-22,{bold:true});if(I>5e-6)g.arrow(X0+4+g.wide(say,14,true)+20,Y1-22,X0+4+g.wide(say,14,true)+20+clamp(I*1800,16,g.w*.2),Y1-22,{color:C.orange,width:4})
    // Bands: the p side stands higher by the step
    const box=[10,h1+4,g.w*.56,h2-8],[x,y,w,hh]=box,step=BUILT-u,span=Math.max(3.2,GAP+step+1.1),Y=e=>y+hh-14-(e+.75)/(span)*(hh-44),c=x+w/2,D=clamp(wide(u)*w*.075,5,w*.26),bend=X=>{const t=clamp((X-(c-D))/(2*D),0,1);return step*(1-(t<.5?2*t*t:1-2*(1-t)**2))},curve=e=>{const p=[];for(let i=0;i<=60;i++){const X=x+w*i/60;p.push([X,Y(e+bend(X))])}return p}
    g.text('Vùng năng lượng của êlectron',x,y+9,{bold:true});const top=curve(GAP),low=curve(0);g.path([...top,[x+w,Y(GAP+.5)],...top.slice().reverse().map(q=>[q[0],q[1]-(Y(0)-Y(.5))])],{close:true,fill:'#e3ecf7'});g.path([...low,...low.slice().reverse().map(q=>[q[0],q[1]+(Y(0)-Y(.5))])],{close:true,fill:'#c3d5ea'});g.path(top,{color:C.blue,width:2.5});g.path(low,{color:C.blue,width:2.5})
    const k=Math.max(5,Math.floor(w*.38/15));for(let i=0;i<k;i++){const f=((i+.5)/k+go)%1;E(g,x+w-6-f*(w/2-D-12),Y(GAP)-7-(i%3)*6);hole(g,x+6+f*(w/2-D-12),Y(step)+7+(i%3)*6)}
    for(const q of m.pairs){const f=Math.min(1,q[0]),a=x+w/2+D+10-f*(D*2+w*.12),b=x+w/2-D-10+f*(D*2+w*.12)*.35,meet=q[0]>1?(q[0]-1)*4:0,ex=a+(b-a)*0,ey=Y(GAP+bend(a))-8;if(meet<1){E(g,ex,ey+(Y(bend(a))-ey)*meet*.95)}if(meet>0&&meet<1)hole(g,ex,Y(bend(a))+6)}
    if(step>.12){g.arrow(x+w*.52+D,Y(GAP),x+w*.52+D,Y(GAP+step)+1,{color:C.red,width:2});g.text(`bậc ${num(step)} eV`,Math.min(x+w-86,x+w*.52+D+8),Y(GAP+step)+4)}g.text('vùng dẫn',x+w-4,Y(GAP+.5)-9,{align:'right',color:C.soft});g.text('vùng hóa trị',x+w-4,Y(-.5)-4,{align:'right',color:C.soft})
    // The curve of the diode itself
    const gb=[g.w*.56+22,h1+4,g.w*.44-34,h2-8],most=Math.max(5,I*1000*1.25),lo=Math.min(-1,V*1.1);g.graph({box:gb,x:[lo,1],y:[-most*.08,most],title:'Dòng qua điôt (mA)',xname:g.w>620?'U trên điôt (V)':'U (V)',digits:1,lines:[{f:q=>Math.min(most*1.2,diode(q)*1000),color:C.violet}],marks:[{x:u,y:I*1000,name:`${num(u)} V`,color:C.orange}]})
  }},
 {name:'Pha tạp',time:true,auto:true,dt:1/60,model:one,keep:['t','pos'],part:62,
  controls:[{k:'dope',name:'Pha tạp vào silic',at:1,of:[[0,'Không pha'],[1,'Loại n (P)'],[2,'Loại p (B)']]},{k:'level',name:'Mức pha tạp: 10 mũ',min:13,max:16,step:.25,at:15,unit:'/cm³',digits:2,show:v=>v.dope>0},{k:'V',name:'Hiệu điện thế',min:-4,max:4,step:.1,at:2,unit:'V'},{text:(m,v)=>v.dope===0?'Silic tinh khiết ở 300 K: rất ít êlectron và lỗ trống, dẫn điện rất kém.':v.dope===1?'Mỗi nguyên tử phôtpho thừa một êlectron nằm ngay dưới vùng dẫn nên dễ thành êlectron tự do.':'Mỗi nguyên tử bo thiếu một êlectron nên để lại một lỗ trống ở vùng hóa trị.'},{text:'Đảo dấu hiệu điện thế thì dòng đổi chiều nhưng độ lớn không đổi: một miếng bán dẫn không phải là điôt. Miếng dài 1 mm, tiết diện 1 mm².'}],
  draw(g,m,v){
    const h=g.h*.46,X0=28,X1=g.w-28,Y0=h*.4,Y1=h-22,bx=X0+22,bw=X1-X0-44,I=m.I(v)*1000;loop(g,X0,X1,Y0,Y1);g.rect(bx,Y0-34,bw,68,{fill:v.dope===0?'#eef0ee':v.dope===1?'#dfe9f8':'#fbe4dd',color:C.soft,width:1.5,r:8});battery(g,g.w/2,Y1,v.V);const n=v.dope===0?1:Math.round(4+(v.level-13)*7)
    for(let i=0;i<Math.floor(bw/30);i++)for(const r of [-18,8])g.text(v.dope&&(i*7+r)%Math.max(3,Math.round(11-(v.level-13)*2.6))===0?(v.dope===1?'P':'B'):'Si',bx+16+i*30,Y0+r+4,{align:'center',color:v.dope&&(i*7+r)%Math.max(3,Math.round(11-(v.level-13)*2.6))===0?C.ink:'#a9b4ba',halo:null,size:14})
    for(let i=0;i<n;i++){const f=(((i*.618-m.pos*(v.dope===2?-1:1)*(1))%1)+1)%1,y=Y0-26+((i*.5698)%1)*52;v.dope===2?hole(g,bx+8+f*(bw-16),y):E(g,bx+8+f*(bw-16),y);if(v.dope===0)hole(g,bx+8+(((.4+m.pos)%1+1)%1)*(bw-16),Y0+20)}g.text(Math.abs(I)<.001?'I ≈ 0 (rất nhỏ)':`I = ${num(I)} mA`,X0+12,Y1-24,{bold:true})
    const y=h+6,H=g.h-y-4,w=g.w*.46,Y=e=>y+H-16-(e+.5)/2.2*(H-46);g.text('Vùng năng lượng',10,y+9,{bold:true});g.rect(10,Y(GAP+.5),w,Y(GAP)-Y(GAP+.5),{fill:'#e3ecf7',color:C.blue,width:1.5});g.rect(10,Y(0),w,Y(-.45)-Y(0),{fill:'#c3d5ea',color:C.blue,width:1.5});if(v.dope)g.line(10,Y(v.dope===1?GAP-.1:.1),10+w,Y(v.dope===1?GAP-.1:.1),{color:v.dope===1?C.blue:C.red,dash:[5,5],width:2});const k=Math.max(1,Math.min(Math.round(n*.8),Math.floor(w/14)));for(let i=0;i<k;i++){const X=16+(((i+.5)/k-m.pos*(v.dope===2?-1:1)+9)%1)*(w-12);if(v.dope!==2)E(g,X,Y(GAP)-8);if(v.dope!==1)hole(g,X,Y(0)+9)}g.text(`khe ${num(GAP)} eV`,10+w/2,Y(GAP/2),{align:'center',color:C.soft})
    g.graph({box:[w+22,y,g.w-w-32,H],x:[-4,4],y:(q=>[-q,q])(Math.max(.01,Math.abs(m.sigma(v)*400))),title:'I (mA) theo U (V)',lines:[{f:q=>m.sigma(v)*q*100,color:C.violet}],marks:[{x:v.V,y:I,name:'',color:C.orange}]})
  }}]})
})()
