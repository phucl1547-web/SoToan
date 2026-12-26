// Two walking molecules, kinesin and myosin V: one step for each ATP, held back by a load
;(()=>{
const {C,num,clamp,next,push}=kit
// Step (nm), fastest steps per second, ATP at half speed (µM), force that stops it (pN) — rounded from published measurements
const kinds=[{name:'Kinesin',road:'vi ống',step:8,k:100,half:50,stall:7,color:C.blue},{name:'Miosin V',road:'sợi actin',step:36,k:13,half:15,stall:2.6,color:C.orange}]
const rate=(q,A)=>q.k*A/(q.half+A),back=(q,F)=>F<=0?0:Math.min(.98,.5*(F/q.stall)**2),mean=(q,v)=>rate(q,v.atp)*q.step*(1-2*back(q,v.load))
const model=v=>({t:0,seed:61,n:[0,0],go:[1,1],dir:[1,1],wait:[.02,.05],used:[0,0],log:[[0,0,0]],ctrl:0,
  // Between steps a random wait; a step itself is drawn as a short swing of the rear head
  step(dt,v){for(let j=0;j<8;j++)this.bit(dt*v.slow/8,v);push(this.log,[this.t,this.x(0),this.x(1)],.02*v.slow/.05,500)},
  bit(s,v){this.t+=s;kinds.forEach((q,i)=>{const r=rate(q,v.atp);if(this.go[i]<1){this.go[i]=Math.min(1,this.go[i]+s*Math.max(r*2.5,q.k*.8));if(this.go[i]>=1)this.n[i]+=this.dir[i]}
      // what the swing took is taken off the wait, so that the mean stays 1/rate
      this.wait[i]-=s;if(this.wait[i]<=0&&this.go[i]>=1&&r>0){const w=-Math.log(1-next(this)*.99999)/r;this.wait[i]+=w;this.dir[i]=next(this)<back(q,v.load)?-1:1;this.go[i]=0;this.used[i]++}})},
  x(i){return (this.n[i]+(this.go[i]<1?this.dir[i]*this.go[i]:0))*kinds[i].step},
  read(v){return kinds.flatMap((q,i)=>[[`${q.name}: đã đi`,this.x(i),'nm'],[`${q.name}: tốc độ trung bình theo công thức`,mean(q,v),'nm/s'],[`${q.name}: số ATP đã dùng`,this.used[i]]])}
})
const wipe=m=>Object.assign(m,{t:0,n:[0,0],go:[1,1],dir:[1,1],wait:[.02,.05],used:[0,0],log:[[0,0,0]]})
const PX=[2.6,1.15] // pixels for a nm, so that both walks can be seen
own({slug:'molecular-motors',version:'1.0.0',screens:[{name:'Hai phân tử bước đi',time:true,auto:true,dt:1/60,slowly:false,model,keep:['t','seed','n','go','dir','wait','used','log'],part:72,changed:(m,v,k)=>{if(k==='slow')wipe(m)},
  controls:[{k:'atp',name:'Nồng độ ATP',min:1,max:2000,step:1,at:1000,unit:'µM',digits:0,log:true},{k:'load',name:'Lực kéo ngược lại',min:0,max:7,step:.1,at:0,unit:'pN',digits:1},{k:'slow',name:'Xem chậm lại',at:.05,of:[[.02,'50 lần'],[.05,'20 lần'],[.2,'5 lần']]},{do:wipe,name:'Đưa cả hai về vạch đầu'},{text:(m,v)=>kinds.map((q,i)=>`${q.name}: bước ${q.step} nm, khoảng ${num(rate(q,v.atp),1)} bước mỗi giây, trung bình ${num(mean(q,v),0)} nm/s.${v.load>=q.stall?' Tải lớn hơn sức kéo của nó nên không tiến được nữa.':''}`).join(' ')},{text:'Mỗi bước dùng một phân tử ATP. Khi đi thật, chúng còn rời khỏi sợi sau khoảng một trăm bước; mô hình bỏ qua điều đó.'}],
  draw(g,m,v){
    const hg=Math.max(140,g.h*.34),h=g.h-hg,H=h/2;kinds.forEach((q,i)=>{const y0=i*H,road=y0+H-24,k=PX[i]*(g.w>640?1.5:1),x=m.x(i),X=n=>g.w*.42+(n-x)*k,s=q.step;g.text(`${q.name} trên ${q.road}`,10,y0+15,{bold:true});g.text(`${num(x,0)} nm`,g.w-10,y0+15,{align:'right',bold:true})
      g.within(0,y0,g.w,H,()=>{const a=Math.floor((x-g.w*.42/k)/8)-1,b=Math.ceil((x+g.w*.58/k)/8)+1;if(i===0)for(let j=a;j<=b;j++)for(const r of [0,1])g.circle(X(j*8+r*4),road+6+r*2,k*2.05,{fill:r?'#9ccfc0':'#6fb3a0',color:'#fff',width:1});else for(let j=Math.floor(a*8/5.5);j<=b*8/5.5;j++){const w=Math.sin(j*5.5/36*Math.PI)*3;g.circle(X(j*5.5),road+7+w,4.6,{fill:'#d8a7a0',color:'#fff',width:1});g.circle(X(j*5.5+2.7),road+7-w,4.6,{fill:'#c98b82',color:'#fff',width:1})}
        // where the feet may stand
        for(let j=Math.floor((x-g.w*.42/k)/s);j<=(x+g.w*.58/k)/s;j++)g.line(X(j*s),road-3,X(j*s),road+1,{color:C.ink,width:1.5})
        // feet: the front one stands, the rear one swings over it
        const n=m.n[i],u=m.go[i]<1?m.go[i]:0,d=m.dir[i],odd=((n%2)+2)%2,A=[n+.5,0],B=[n-.5,0];if(u){if(d>0){B[0]=n-.5+2*u;B[1]=Math.sin(Math.PI*u)}else{A[0]=n+.5-2*u;A[1]=Math.sin(Math.PI*u)}}
        const lift=Math.min(16,H*.12),hip=[X(x),road-(i?H*.42:H*.34)],foot=f=>[X((f[0]-.5+.5)*s),road-6-f[1]*lift];for(const [f,first] of [[B,!odd],[A,odd]]){const p=foot(f),c=first?q.color:i?'#a8480d':'#4f7fd8';if(i){const mx=(p[0]+hip[0])/2+(p[0]<hip[0]?-6:6),my=(p[1]+hip[1])/2-6;g.path([p,[mx,my],hip],{color:c,width:7})}else g.line(...p,...hip,{color:c,width:5});g.c.beginPath();g.c.ellipse(p[0],p[1]-3,i?11:9,i?8:7.5,0,0,7);g.c.fillStyle=c;g.c.fill();g.c.strokeStyle='#fff';g.c.lineWidth=1.3;g.c.stroke()}
        const top=[hip[0]-v.load*3,y0+H*.36],R=Math.min(H*.17,24);g.line(...hip,top[0],top[1]+R*.8,{color:C.soft,width:4});g.circle(...top,R,{fill:'#cfd9de',color:C.soft,width:2});if(v.load>0)g.arrow(top[0]-R,top[1],top[0]-R-14-v.load*8,top[1],{color:C.red,width:4,name:`${num(v.load,1)} pN`})
        const D=Math.round(2+Math.log10(v.atp)*5);for(let j=0;j<D;j++){const px=((j*.7549+m.t*.6*(j%2?1:-1)+9)%1)*g.w,py=y0+28+((j*.5698)%1)*(H-66);g.circle(px,py,3.4,{fill:C.green,alpha:.55})}})
      if(!i)g.line(0,H,g.w,H,{color:C.line,width:1})})
    const T=Math.max(12*v.slow,m.t),top=Math.max(80,...m.log.map(r=>Math.max(r[1],r[2])))*1.05,low=Math.min(0,...m.log.map(r=>Math.min(r[1],r[2])));g.graph({box:[8,h+4,g.w-18,hg-8],x:[0,T],y:[low,top],title:'Quãng đường (nm)',xname:'t (s)',legend:true,lines:kinds.map((q,i)=>({pts:m.log,i:i+1,color:q.color,name:q.name}))})
  }}]})
kit.walkers={kinds,rate,mean}
})()
