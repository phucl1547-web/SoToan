// Electrons thrown back from a crystal come out in certain directions, as waves do
;(()=>{
const {C,num,clamp,TAU}=kit,RAD=Math.PI/180
const wave=V=>1.22643/Math.sqrt(V) // nm, V in volts
// Rows of atoms: waves from every atom added up. Deeper rows are reached by less of the beam
const M=9,ROWS=4
const raw=(v,deg)=>{const k=TAU/wave(v.V),s=Math.sin(deg*RAD),c=Math.cos(deg*RAD);let re=0,im=0;for(let r=0;r<(v.deep?ROWS:1);r++)for(let i=0;i<M;i++){const x=(i-(M-1)/2+(r%2)*.5)*v.D,y=r*v.D*.866,p=k*(x*s+y*(1+c)),a=.5**r;re+=a*Math.cos(p);im+=a*Math.sin(p)}
  // One atom of radius R alone sends less to the side the larger it is
  const q=k*v.R*Math.sin(deg*RAD/2),f=Math.exp(-q*q/3);return (re*re+im*im)*f*f/M/M}
const full=v=>{const d=v.deep?(1-.5**ROWS)/.5:1;return d*d}
const model=v=>({t:0,note:null,
  I(v,a){return raw(v,a)/full(v)},step(dt){this.t+=dt},
  peaks(v){const o=[];for(let n=1;n<5;n++){const s=n*wave(v.V)/v.D;if(s<1)o.push(Math.asin(s)/RAD)}return o},
  read(v){const p=this.peaks(v);return [['Bước sóng êlectron',wave(v.V),'nm'],['Tốc độ êlectron',5.931e5*Math.sqrt(v.V)/1e6,'triệu m/s'],['Góc cực đại bậc 1',p[0]??0,'°'],['Góc đầu dò',v.a,'°'],['Cường độ tại đầu dò',this.I(v,v.a)*100,'% của tia chính']]}
})
own({slug:'davisson-germer',version:'1.0.0',screens:[{name:'Nhiễu xạ êlectron',time:true,auto:true,dt:1/60,model,keep:['t','note'],part:66,
  controls:[{k:'V',name:'Hiệu điện thế tăng tốc',min:20,max:200,step:1,at:54,unit:'V',digits:0},{k:'D',name:'Khoảng cách các nguyên tử',min:.1,max:.5,step:.005,at:.215,unit:'nm',digits:3},{k:'R',name:'Bán kính nguyên tử',min:.01,max:.12,step:.005,at:.05,unit:'nm',digits:3},{k:'a',name:'Góc đầu dò',min:-85,max:85,step:.5,at:50,unit:'°',digits:1},{k:'deep',name:'Tính cả các hàng bên dưới',at:false},{k:'fronts',name:'Vẽ sóng từ từng nguyên tử',at:true},{do:(m,v)=>{m.note=[v.V,v.D,v.R,v.deep?1:0]},name:'Giữ đường này để so'},{do:m=>{m.note=null},name:'Bỏ đường đã giữ',show:(v,m)=>!!m.note},{text:(m,v)=>{const p=m.peaks(v);return `λ = 1,226/√${num(v.V)} = ${num(wave(v.V),3)} nm. ${p.length?`Cực đại khi D·sin θ = nλ: θ = ${p.map(q=>num(q,1)+'°').join(', ')}.`:'λ lớn hơn khoảng cách nguyên tử nên không có cực đại bên cạnh.'}`}},{text:'Thí nghiệm năm 1927 trên niken: 54 V, D = 0,215 nm, cực đại gần 50°.'}],
  draw(g,m,v){
    const wide=g.w>620,hg=wide?0:g.h*.4,w=wide?g.w*.52:g.w,h=g.h-hg,cx=w/2,cy=h-58,R=Math.min(w/2-34,h-104),lam=wave(v.V),px=clamp(R*.2,22,44)/.215 // px for each nm near the crystal
    const at=(a,r)=>[cx+r*Math.sin(a*RAD),cy-r*Math.cos(a*RAD)],step=clamp(v.D*px,8,90),n=Math.floor((w-24)/step)
    // Pattern in every direction
    for(let a=-88;a<=88;a+=1){const I=m.I(v,a);g.path([at(a-.55,R*.62),at(a+.55,R*.62),at(a+.55,R),at(a-.55,R)],{close:true,fill:C.blue,alpha:clamp(Math.sqrt(I)*.95+.03,.03,1)})}
    if(v.fronts){const l=lam*px,c=(m.t*l*.9)%l;g.within(0,0,w,cy,()=>{for(let i=-2;i<=2;i++)for(let r=c;r<R*.6;r+=l)g.arc(cx+i*step,cy,r,-Math.PI,0,{color:C.blue,width:1.3,alpha:.5*(1-r/R/.62)+.04})});g.text(`λ = ${num(lam,3)} nm`,10,h-14)}
    for(let r=0;r<2;r++)for(let i=-Math.ceil(n/2);i<=Math.ceil(n/2);i++){const x=cx+(i+(r%2)*.5)*step,y=cy+r*step*.866;if(x>10&&x<w-10&&y<h-24)g.circle(x,y,clamp(v.R*px,3,step*.48),{fill:r?'#b9c3c9':C.steel,color:'#fff',width:1})}
    // Beam from above
    g.rect(cx-15,2,30,26,{fill:C.ink,r:5});for(let i=0;i<7;i++){const y=30+((m.t*.8+i/7)%1)*(cy-44);g.circle(cx,y,3.4,{fill:C.orange})}g.text(`${num(v.V,0)} V`,cx+22,15,{bold:true})
    const L=[],K=[];for(let a=-85;a<=85;a+=.5){L.push([a,m.I(v,a)*100]);if(m.note){const [V,D,Q,z]=m.note;K.push([a,raw({V,D,R:Q,deep:z},a)/full({deep:z})*100])}}
    const most=Math.max(20,...L.filter(q=>Math.abs(q[0])>12).map(q=>q[1]))*1.15;g.graph({box:wide?[w+14,8,g.w-w-24,g.h-14]:[8,h+2,g.w-18,hg-6],x:[-85,85],y:[0,Math.min(100,most)],title:'Cường độ theo góc (% của tia chính)',xname:'góc θ (°)',legend:!!m.note,lines:[...(m.note?[{pts:K,color:C.steel,name:`${num(m.note[0])} V, ${num(m.note[1],3)} nm`}]:[]),{pts:L,color:C.blue,name:'bây giờ'}],marks:[{x:v.a,y:Math.min(most,m.I(v,v.a)*100),name:num(m.I(v,v.a)*100,1)+' %',color:C.orange},...m.peaks(v).slice(0,1).map(x=>({x,name:'',color:C.green}))]})
    const d=at(v.a,R+14);g.line(...at(v.a,R*.12),...at(v.a,R),{color:C.orange,width:2,dash:[6,5]});g.turned(...d,v.a*RAD,()=>g.rect(-13,-9,26,18,{fill:C.orange,color:'#fff',width:1.5,r:4}));g.text(`θ = ${num(v.a,1)}°`,clamp(d[0],40,w-44),Math.max(44,d[1]-22),{align:'center',bold:true})
    g.grip('det',...d,{name:'Đầu dò',value:num(v.a,1)+'°',r:26,by:(a,b)=>{v.a=clamp(v.a+a-b,-85,85)},move:(x,y)=>{v.a=clamp(Math.round(Math.atan2(x-cx,Math.max(1,cy-y))/RAD*2)/2,-85,85)}})
  }}]})
})()
