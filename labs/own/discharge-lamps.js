// uses: lib-light
// A discharge lamp: electrons run between two plates, hit atoms and lift them; the atoms give the energy back as light
;(()=>{
const {C,num,clamp,next,TAU}=kit,{nm,tint,kind,wave}=kit.light
// Levels above the ground state (eV) and which falls happen: [from, to, share]. Values from the tables of atomic spectra, rounded
const H=n=>13.6025*(1-1/n/n) // so that the lines come out as measured in air: 656,3; 486,1; 434,0
const gases=[
 {name:'Hiđrô',e:[0,H(2),H(3),H(4),H(5)],falls:[[1,0,1],[2,1,.5],[2,0,.5],[3,1,.4],[3,2,.2],[3,0,.4],[4,1,.45],[4,2,.2],[4,0,.35]]},
 {name:'Natri',e:[0,2.104,3.191,3.617,4.116,4.283],falls:[[1,0,1],[2,1,1],[3,1,1],[4,1,1],[5,1,1]]},
 {name:'Thủy ngân',e:[0,4.667,4.886,5.461,6.703,7.730,8.844],falls:[[1,0,1],[2,0,1],[3,0,1],[4,0,1],[5,1,.2],[5,2,.4],[5,3,.4],[6,4,.6],[6,2,.4]],dark:[1,3]},
 {name:'Neon',e:[0,16.619,16.671,16.848,18.382,18.555,18.637,18.726,18.966],falls:[[1,0,1],[2,0,1],[3,0,1],[4,1,.6],[4,2,.4],[5,1,1],[6,1,.6],[6,2,.4],[7,3,.6],[7,2,.4],[8,3,1]]}]
const W=10,HH=4,SPEED=.95 // electrons: speed on the screen for each √eV
const make=(count)=>v=>{
  const m={t:0,seed:11,el:[],atoms:[],ph:[],lines:[],hits:0,wait:0,
    step(dt,v){
      const G=gases[v.gas],U=v.U;this.t+=dt;if(v.beam){this.wait-=dt*v.many;if(this.wait<=0){this.wait+=1;this.el.push([.25,count===1?HH/2:.35+next(this)*(HH-.7),0,0])}}
      const acc=U/(W-.5)
      for(const q of this.el){const s=SPEED*Math.sqrt(Math.max(.4,q[2]));q[0]+=s*dt;q[2]+=acc*s*dt
        for(let i=0;i<this.atoms.length;i++){const a=this.atoms[i];if(q[3]===i+1||Math.hypot(q[0]-a[0],q[1]-a[1])>.36)continue;q[3]=i+1;if(a[2])continue;const can=[]; // only atoms at rest are lifted
          for(let l=a[2]+1;l<G.e.length;l++)if(G.e[l]-G.e[a[2]]<=q[2])can.push(l);if(can.length){const share=l=>1/(l-a[2])**1.5;let z=next(this)*can.reduce((s,l)=>s+share(l),0),c=0;while(c<can.length-1&&(z-=share(can[c]))>0)c++;const l=can[c]; // near levels are reached more often
          q[2]-=G.e[l]-G.e[a[2]];a[2]=l;a[3]=.35+next(this)*.9;this.hits++}}}
      this.el=this.el.filter(q=>q[0]<W-.25)
      for(const a of this.atoms)if(a[2]&&(a[3]-=dt)<=0){const f=G.falls.filter(x=>x[0]===a[2]);let r=next(this)*f.reduce((s,x)=>s+x[2],0),k=0;while(k<f.length-1&&(r-=f[k][2])>0)k++;const [from,to]=f[k],w=nm(G.e[from]-G.e[to]),turn=next(this)*TAU
        a[2]=to;a[3]=.3+next(this)*.7;if(!(to===0&&G.dark?.includes(from))){this.ph.push([a[0],a[1],+turn.toFixed(3),+w.toFixed(1)]);const key=Math.round(w*10)/10,l=this.lines.find(x=>x[0]===key);l?l[1]++:this.lines.push([key,1])}}
      for(const p of this.ph){p[0]+=Math.cos(p[2])*dt*4.5;p[1]+=Math.sin(p[2])*dt*4.5}this.ph=this.ph.filter(p=>p[0]>-1.5&&p[0]<W+1.5&&p[1]>-1.4&&p[1]<HH+1.4)
    },
    read(v){const best=[...this.lines].filter(l=>l[0]>380&&l[0]<750).sort((a,b)=>b[1]-a[1]);return [['Chất khí',gases[v.gas].name],['Hiệu điện thế',v.U,'V'],['Số va chạm kích thích',this.hits],['Số phôtôn đã phát',this.lines.reduce((s,l)=>s+l[1],0)],['Vạch nhìn thấy mạnh nhất',best[0]?.[0]??0,'nm'],['Các vạch nhìn thấy (nm)',best.slice(0,6).map(l=>num(l[0],0)).join('; ')||'chưa có']]}}
  if(count===1)m.atoms.push([W*.62,HH/2,0,0]);else for(let i=0;i<count;i++)m.atoms.push([1.6+(i%6)*1.25+(Math.floor(i/6)%2)*.5,.6+Math.floor(i/6)*.95,0,0])
  return m}
const draw=(g,m,v)=>{
  const G=gases[v.gas],side=g.w>560,hs=side?Math.max(112,g.h*.27):Math.min(150,g.h*.45),lw=side?g.w*.33:0,h=g.h-hs,w=g.w-lw,k=Math.min((w-60)/W,(h-58)/HH),X0=(w-W*k)/2,Y0=36+(h-58-HH*k)/2,X=x=>X0+x*k,Y=y=>Y0+y*k
  g.rect(X(0)-14,Y(0)-6,W*k+28,HH*k+12,{fill:'#f3f7fa',color:C.steel,width:2.5,r:22});g.rect(X(0),Y(.2),9,(HH-.4)*k,{fill:C.steel,r:3});g.rect(X(W)-9,Y(.2),9,(HH-.4)*k,{fill:C.steel,r:3});g.text('−',X(0)+1,Y(0)-17,{bold:true,size:18});g.text('+',X(W)-9,Y(0)-17,{bold:true,size:18});g.text(`U = ${num(v.U,1)} V`,w/2,Y(0)-18,{align:'center',bold:true})
  g.within(0,0,w,h,()=>{for(const p of m.ph)wave(g,X(p[0]),Y(p[1]),Math.cos(p[2]),Math.sin(p[2]),tint(p[3]),{long:Math.min(30,k*.8),high:4})})
  const r=clamp(k*.3,8,22);m.atoms.forEach(a=>{const e=G.e[a[2]],col=['#8fa3b0',C.sky,C.teal,C.green,C.amber,C.orange,C.red,C.violet,C.violet][a[2]];if(a[2])g.circle(X(a[0]),Y(a[1]),r+5,{fill:col,alpha:.28});g.circle(X(a[0]),Y(a[1]),r,{fill:col,color:'#fff',width:1.5});if(m.atoms.length===1)g.text(a[2]?`mức ${a[2]+1}`:'mức 1',X(a[0]),Y(a[1])+r+16,{align:'center'})})
  let last=1e9;for(const q of m.el){g.circle(X(q[0]),Y(q[1]),4.6,{fill:C.blue,color:'#fff',width:1});if(v.energy&&(m.atoms.length===1||m.el.length<7)&&Math.abs(last-X(q[0]))>58&&(last=X(q[0])))g.text(num(q[2],1)+' eV',X(q[0]),Y(q[1])-13,{align:'center'})}
  const count=G.e.map((_,i)=>m.atoms.filter(a=>a[2]===i).length),box=side?[w+4,4,lw-14,h]:[8,h+2,g.w*.42,hs-6],top=G.e.at(-1);kit.light.levels(g,box,G.e.map((e,i)=>[e,undefined,i?undefined:C.ink]),{top:top*1.03,title:'Mức năng lượng',counts:count,gap:15})
  if(v.lens)kit.light.spectrum(g,side?[14,g.h-hs+2,g.w-28,hs-4]:[g.w*.42+28,h+2,g.w*.58-42,hs-6],m.lines,{from:300,to:800,title:'Phổ thu được',names:side});else g.text('Bật Máy quang phổ để đếm ánh sáng theo bước sóng.',g.w/2,g.h-hs/2,{align:'center',color:C.soft,max:g.w-20})
}
const controls=[{k:'gas',name:'Chất khí trong đèn',at:0,of:gases.map((q,i)=>[i,q.name]),most:4},{k:'U',name:'Hiệu điện thế giữa hai cực',min:1,max:30,step:.5,at:22,unit:'V',digits:1},{k:'beam',name:'Cho êlectron chạy',at:true},{k:'many',name:'Số êlectron mỗi giây',min:.5,max:12,step:.5,at:4,digits:1},{k:'lens',name:'Máy quang phổ',at:true},{k:'energy',name:'Ghi năng lượng êlectron',at:true},{do:m=>{m.lines=[];m.hits=0},name:'Xóa phổ đã thu'}]
const told={text:(m,v)=>{const G=gases[v.gas],best=m.lines.filter(l=>l[0]>380&&l[0]<750).sort((a,b)=>b[1]-a[1]).slice(0,4);return v.U<G.e[1]?`Êlectron nhận nhiều nhất ${num(v.U)} eV, chưa tới ${num(G.e[1])} eV để đưa ${G.name.toLowerCase()} lên mức 2: đèn không sáng.`:best.length?`${G.name}: ${best.map(l=>`${num(l[0],0)} nm (${kind(l[0])})`).join(', ')}. Mỗi chất khí có bộ vạch riêng.`:'Chờ các nguyên tử rơi xuống mức thấp để thấy vạch phổ.'}}
const extra={changed(m,v,k){if(k==='gas'){m.lines=[];m.hits=0;m.ph=[];for(const a of m.atoms)a[2]=a[3]=0}}},keep=['t','seed','el','atoms','ph','lines','hits','wait']
own({slug:'discharge-lamps',version:'1.0.0',screens:[
 {name:'Nhiều nguyên tử',time:true,auto:true,dt:1/60,model:make(24),keep,part:68,...extra,controls:[...controls.map(c=>c.k==='many'?{...c,at:7}:c.k==='energy'?{...c,at:false}:c),told],draw},
 {name:'Một nguyên tử',time:true,auto:true,dt:1/60,model:make(1),keep,part:68,...extra,controls:[...controls.map(c=>c.k==='many'?{...c,at:1.5}:c),told],draw}]})
})()
