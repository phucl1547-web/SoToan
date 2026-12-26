// Current through a resistor, and the heat it makes there
;(()=>{
const {C,num,clamp,next,push,TAU}=kit
// Wire of the drawing as a closed way, 0…1, against the clock from the upper left corner; the resistor lies on the upper side
const model=v=>{const m={t:0,T:20,q:0,pos:0,log:[],a:null,b:null,seed:3,
  I(v){return v.V/v.R},
  // The resistor warms by I²R and gives heat to the air in proportion to how much warmer it is
  step(dt,v){const I=this.I(v),P=I*I*v.R;this.T+=(P-(this.T-20)*.32)/9*dt;this.q+=P*dt;this.pos+=I*.05*dt;this.t+=dt;push(this.log,[this.t,I,P,this.q,this.T],.1,900)},
  read(v){const I=this.I(v);return [['Cường độ dòng điện',I,'A'],['Công suất tỏa nhiệt',I*I*v.R,'W'],['Nhiệt đã tỏa ra',this.q,'J'],['Thời gian',this.t,'s'],['Nhiệt độ điện trở',this.T,'°C']]}};return m}
const hot=T=>{const u=clamp((T-20)/420,0,1);return `rgb(${Math.round(214+41*u)},${Math.round(196-110*u)},${Math.round(160-120*u)})`}
function circuit(g,m,v,[x,y,w,h]){
  const X0=x+34,X1=x+w-34,Y0=y+58,Y1=y+h-44,W=X1-X0,H=Y1-Y0,round=2*(W+H),I=m.I(v),rx=X0+W*.2,rw=W*.6
  const at=s=>{s=((s%1)+1)%1*round;return s<W?[X1-s,Y0]:s<W+H?[X0,Y0+s-W]:s<2*W+H?[X0+s-W-H,Y1]:[X1,Y1-(s-2*W-H)]}
  g.path([[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1]],{close:true,color:'#c7a078',width:15});g.rect(rx,Y0-24,rw,48,{fill:hot(m.T),color:C.soft,width:2,r:14})
  // Atoms of the resistor swing the more the hotter it is
  const amp=clamp(Math.sqrt(Math.max(0,m.T))*.32,1,8);if(v.cores)for(let i=0;i<Math.floor(rw/26);i++)for(const r of [-11,11]){const f=i*1.9+r;g.circle(rx+18+i*26+(r>0?10:0)+Math.sin(m.t*23+f)*amp*.6,Y0+r+Math.cos(m.t*19+f*2)*amp*.5,5,{fill:'#3f8f6b',alpha:.9})}
  const n=Math.round(round/17);for(let i=0;i<n;i++){let [px,py]=at(i/n+m.pos*40/round*17/17);if(py===Y0&&px>rx&&px<rx+rw)py+=Math.sin(px*.31+i)*9;g.circle(px,py,4.2,{fill:C.blue,color:'#fff',width:1})}
  // The battery on the lower side: the current leaves its + end at the left and runs along the top to the right, electrons run against it
  const bw=Math.min(150,W*.5),bx=x+w/2-bw/2;g.rect(bx,Y1-23,bw,46,{fill:'#2b3a44',r:7});g.rect(bx,Y1-23,bw*.24,46,{fill:'#d08a2e',r:[7,0,0,7]});g.rect(bx-7,Y1-10,7,20,{fill:C.steel,r:2});g.text('+',bx+15,Y1,{color:'#fff',halo:null,size:20,bold:true,align:'center'});g.text('−',bx+bw-14,Y1,{color:'#fff',halo:null,size:20,bold:true,align:'center'});g.text(num(v.V)+' V',bx+bw*.58,Y1,{align:'center',color:'#fff',halo:null,bold:true})
  g.text(`R = ${num(v.R)} Ω · ${num(m.T,0)} °C`,x+w/2,Y0-36,{align:'center',bold:true});if(I>.001){g.arrow(X0+8,Y0+44,X0+8+clamp(I*26,14,W*.7),Y0+44,{color:C.orange,width:4,name:`I = ${num(I)} A`});g.text('êlectron đi ngược chiều dòng điện',X0+8,Y0+68,{color:C.soft})}
}
const note=k=>({do(m,v){m[k]=[v.V,v.R,m.I(v),m.I(v)**2*v.R]},name:`Ghi làm mức ${k==='a'?1:2}`})
own({slug:'battery-resistor-circuit',version:'1.0.0',screens:[{name:'Mạch pin và điện trở',time:true,auto:true,dt:1/60,model,keep:['t','T','q','pos','log','a','b'],part:66,
  controls:[{k:'V',name:'Hiệu điện thế của pin',min:0,max:12,step:.1,at:6,unit:'V'},{k:'R',name:'Điện trở',min:1,max:20,step:.1,at:4,unit:'Ω'},note('a'),note('b'),{k:'cores',name:'Hiện các nguyên tử',at:true},{do:m=>{m.a=m.b=null},name:'Xóa hai mức',show:(v,m)=>!!(m.a||m.b)},{text:(m,v)=>m.a&&m.b?`Mức 1 (${num(m.a[0])} V): ${num(m.a[2])} A, ${num(m.a[3])} W. Mức 2 (${num(m.b[0])} V): ${num(m.b[2])} A, ${num(m.b[3])} W.${m.a[1]===m.b[1]&&m.a[0]&&m.b[0]?` Hiệu điện thế gấp ${num(m.b[0]/m.a[0])} thì dòng gấp ${num(m.b[2]/m.a[2])}, nhiệt mỗi giây gấp ${num(m.b[3]/m.a[3])}.`:''}`:`I = U/R = ${num(v.V)}/${num(v.R)} = ${num(m.I(v))} A. Mỗi giây tỏa ${num(m.I(v)**2*v.R)} J. Ghi hai mức để so.`}],
  draw(g,m,v){const h=Math.max(g.h*.56,190),I=m.I(v),y=h+4,H=g.h-y-2;circuit(g,m,v,[0,0,g.w,h]);const items=[];if(m.a)items.push(['Mức 1',m.a,C.steel]);if(m.b)items.push(['Mức 2',m.b,C.violet]);items.push(['Bây giờ',[v.V,v.R,I,I*I*v.R],C.blue]);const top=(i,least)=>Math.max(least,...items.map(q=>q[1][i]))*1.1,n=g.w/(g.w>520?4:3)
    g.bars({box:[8,y,n-12,H],range:[0,top(2,2)],title:'Dòng (A)',digits:2,items:items.map(q=>({name:q[0],value:q[1][2],color:q[2]}))});g.bars({box:[8+n,y,n-12,H],range:[0,top(3,10)],title:'Nhiệt mỗi giây (J)',digits:1,items:items.map(q=>({name:q[0],value:q[1][3],color:q[2]===C.blue?C.orange:q[2]}))})
    const T=Math.max(10,m.t);let q=60;for(const r of m.log)if(r[0]>T-10.1)q=Math.max(q,r[4]*1.1);g.graph({box:[8+2*n,y,g.w-2*n-14,H],x:[T-10,T],y:[0,q],title:g.w>520?'Nhiệt độ điện trở (°C)':'Nhiệt độ (°C)',xname:'t (s)',lines:[{pts:m.log,i:4,color:C.red,end:true}]})}}]})
})()
