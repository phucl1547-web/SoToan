// A charged puck is led into the goal by charges laid on the ice
;(()=>{
const {C,num,clamp,push,TAU}=kit,W=20,H=11,R=.36,GOAL=[18.9,4.4,.8,2.2]
const levels=[['Tập',[]],['Mức 1',[[9.4,3.4,.6,4.2]]],['Mức 2',[[7,0,.6,6.6],[12.4,4.4,.6,6.6]]],['Mức 3',[[5.6,3,.6,8],[9.6,0,.6,7.6],[13.6,3.4,.6,7.6],[16.4,2.2,.6,3.4]]]]
const START=[2.2,5.5],K=16
const field=(m,x,y)=>{let u=0,w=0;for(const c of m.charges){const dx=x-c[0],dy=y-c[1],r2=Math.max(.5,dx*dx+dy*dy),f=K*c[2]/r2/Math.sqrt(r2);u+=f*dx;w+=f*dy}return [u,w]}
const model=v=>({t:0,x:START[0],y:START[1],u:0,w:0,charges:[],tries:0,wins:0,state:0,why:'',log:[],
  acc(v){const [a,b]=field(this,this.x,this.y);return [a*v.sign/v.mass,b*v.sign/v.mass]},
  step(dt,v){
    if(this.state)return false;if(this.t===0)this.tries++
    // Half a kick, a move, half a kick: keeps the energy
    for(let i=0;i<2;i++){const h=dt/2;let [a,b]=this.acc(v);this.u+=a*h/2;this.w+=b*h/2;this.x+=this.u*h;this.y+=this.w*h;[a,b]=this.acc(v);this.u+=a*h/2;this.w+=b*h/2;
      const inside=([x,y,w,h])=>this.x>x-R&&this.x<x+w+R&&this.y>y-R&&this.y<y+h+R,end=(s,t)=>{this.state=s;this.why=t;if(s===1)this.wins++;this.t+=dt;this.log.push([this.t,this.x,this.y]);return false}
      if(this.x>GOAL[0]-R*.2&&this.x<GOAL[0]+GOAL[2]&&this.y>GOAL[1]&&this.y<GOAL[1]+GOAL[3])return end(1,'Vào gôn!');if(levels[v.level][1].some(inside))return end(2,'Đĩa đụng vật cản.');if(this.x<R||this.x>W-R||this.y<R||this.y>H-R)return end(2,'Đĩa ra khỏi sân.')}
    this.t+=dt;push(this.log,[this.t,this.x,this.y],.03,900);if(this.t>40){this.state=2;this.why='Quá lâu mà chưa vào gôn.';return false}
  },
  again(){Object.assign(this,{t:0,x:START[0],y:START[1],u:0,w:0,state:0,why:'',log:[]})},
  read(v){const [a,b]=this.acc(v);return [['Số lần thử',this.tries],['Số lần vào gôn',this.wins],['Số điện tích đã đặt',this.charges.length],['Tốc độ đĩa',Math.hypot(this.u,this.w),'m/s'],['Gia tốc đĩa',Math.hypot(a,b),'m/s²'],['Kết quả',['đang chơi','vào gôn','chưa được'][this.state]]]}
})
const spot=(m,q)=>{const n=m.charges.length;return [3.4+(n*2.3)%13,q>0?1.4+n%3*.7:9.6-n%3*.7,q]},add=q=>({do:m=>{if(m.charges.length<14){if(m.t)m.again();m.charges.push(spot(m,q))}},name:q>0?'+ Đặt điện tích dương':'− Đặt điện tích âm',off:m=>m.charges.length>=14})
own({slug:'electric-hockey',version:'1.0.0',screens:[{name:'Hockey điện',time:true,go:'Thả đĩa',dt:1/120,model,restart:()=>false,keep:['t','x','y','u','w','charges','tries','wins','state','why','log'],part:64,
  changed(m,v,k){if(k==='level'||k==='sign'||k==='mass'){m.again();if(k==='level'){m.tries=m.wins=0}}},
  controls:[add(1),add(-1),{do:(m,v,a)=>{m.again();a.run=false},name:'Thử lại'},{do:(m,v,a)=>{m.again();m.charges=[];a.run=false},name:'Dọn hết điện tích'},{k:'level',name:'Mức chơi',at:1,of:levels.map((l,i)=>[i,l[0]])},{k:'sign',name:'Đĩa mang điện',at:1,of:[[1,'Dương'],[-1,'Âm']]},{k:'mass',name:'Khối lượng đĩa',min:.5,max:8,step:.5,at:2,unit:'kg'},{k:'field',name:'Hiện điện trường',at:false},{k:'force',name:'Hiện lực lên đĩa',at:true},{k:'trace',name:'Hiện vết',at:true},{text:'Đặt điện tích rồi kéo chúng quanh sân. Kéo ra khỏi sân để bỏ đi. Đĩa không được đụng vật cản hay ra ngoài.'}],
  draw(g,m,v){
    const k=Math.min((g.w-12)/W,(g.h-40)/H),X0=(g.w-W*k)/2,Y0=34+(g.h-40-H*k)/2*.6,X=x=>X0+x*k,Y=y=>Y0+y*k;g.text(`${levels[v.level][0]} · thử ${m.tries} lần · vào gôn ${m.wins} lần`,X0+2,Y0-15,{bold:true})
    g.rect(X(0),Y(0),W*k,H*k,{fill:'#eef6fb',color:C.ink,width:3,r:12});g.line(X(W/2),Y(0),X(W/2),Y(H),{color:'#e9b5ad',width:3});g.circle(X(W/2),Y(H/2),k*1.6,{color:'#b9d3e6',width:2})
    if(v.field&&m.charges.length)for(let x=.8;x<W;x+=1.15)for(let y=.8;y<H;y+=1.15){const [a,b]=field(m,x,y),n=Math.hypot(a,b),l=k*.85;if(n>1e-3)g.arrow(X(x)-a/n*l/2,Y(y)-b/n*l/2,X(x)+a/n*l/2,Y(y)+b/n*l/2,{color:`rgba(32,96,207,${clamp(.15+Math.log10(1+n*6)*.55,.15,.9)})`,width:1.8})}
    g.rect(X(GOAL[0]),Y(GOAL[1]),GOAL[2]*k,GOAL[3]*k,{fill:'#cfeadf',color:C.green,width:3});g.text('Gôn',X(GOAL[0]+GOAL[2]/2),Y(GOAL[1])-10,{align:'center',bold:true});for(const [x,y,w,h] of levels[v.level][1])g.rect(X(x),Y(y),w*k,h*k,{fill:'#5a6d78',r:2});if(v.trace)g.path(m.log.map(r=>[X(r[1]),Y(r[2])]),{color:C.violet,width:2.5})
    const p=[X(m.x),Y(m.y)];if(v.force&&!m.state){const [a,b]=m.acc(v),n=Math.hypot(a,b)*v.mass;if(n>.01){const l=clamp(Math.sqrt(n)*k*1.1,12,k*4);g.arrow(...p,p[0]+a*v.mass/n*l,p[1]+b*v.mass/n*l,{color:C.orange,width:4,name:'F'})}}
    g.circle(...p,Math.max(7,R*k),{fill:C.ink,color:'#fff',width:2});g.text(v.sign>0?'+':'−',p[0],p[1],{align:'center',color:'#fff',halo:null,bold:true})
    m.charges.forEach((c,i)=>{const q=[X(c[0]),Y(c[1])],r=Math.max(10,k*.42);g.circle(...q,r,{fill:c[2]>0?C.red:C.blue,color:'#fff',width:2});g.text(c[2]>0?'+':'−',...q,{align:'center',color:'#fff',halo:null,bold:true,size:17});g.grip('c'+i,...q,{name:`Điện tích ${c[2]>0?'dương':'âm'} ${i+1}`,value:`${num(c[0],1)}; ${num(c[1],1)}`,r:Math.max(20,r),by:(a,b)=>{if(m.t)m.again();c[0]+=a*.2;c[1]+=b*.2;out(m)},move:(a,b)=>{if(m.t)m.again();c[0]=(a-X0)/k;c[1]=(b-Y0)/k;out(m)}})})
    if(m.state){const y=Y(H/2);g.rect(g.w/2-125,y-23,250,46,{fill:m.state===1?C.green:'#8c2f22',r:10,alpha:.95});g.text(m.why,g.w/2,y,{align:'center',bold:true,color:'#fff',halo:null,size:16})}
  }}]})
const out=m=>{m.charges=m.charges.filter(c=>c[0]>-.4&&c[0]<W+.4&&c[1]>-.4&&c[1]<H+.4)}
})()
