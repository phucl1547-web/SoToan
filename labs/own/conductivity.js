// uses: lib-light
// Why metal conducts, plastic does not and a photoconductor only in light: the energy bands
;(()=>{
const {C,num,clamp,next}=kit,{tint,nm,wave}=kit.light
// Lower band, upper band (eV); electrons that can move without any light, each unit of current per volt
const stuff=[{name:'Kim loại',low:[0,4],high:[3,7],gap:0,free:1},{name:'Chất cách điện',low:[0,1.6],high:[6.6,8.4],gap:5,free:0},{name:'Chất quang dẫn',low:[0,2.2],high:[4,6.4],gap:1.8,free:.0}]
const LIFE=.8,PER=.5 // seconds an electron stays up; ampere for each volt at free = 1
const steady=(i,v)=>stuff[i].free||(v.lamp&&v.E>=stuff[i].gap?v.bright*.3:0)
const model=v=>({t:0,seed:4,n:stuff[v.kind].free,pos:0,rays:[],up:[],log:[],a:null,b:null,
  I(v){return this.n*PER*v.V},
  step(dt,v){const s=stuff[v.kind];this.t+=dt;this.n+=(steady(v.kind,v)-this.n)*(s.free?1:1-Math.exp(-dt/LIFE));if(this.n<1e-6)this.n=0;this.pos+=this.I(v)*dt*.35
    if(v.lamp&&next(this)<dt*(2+v.bright*9))this.rays.push([next(this),0,0]);for(const r of this.rays)r[1]+=dt*1.6
    // Light goes in and ends there when it can lift an electron; otherwise it is thrown back (metal) or goes through
    for(const r of this.rays)if(!r[2]&&r[1]>=.55+.3*r[0]){r[2]=1;if(!s.free&&v.E>=s.gap)this.up.push([next(this),LIFE*(.6+next(this))])}this.rays=this.rays.filter(r=>r[1]<1.5&&!(r[2]&&!s.free&&v.E>=s.gap));for(const u of this.up)u[1]-=dt;this.up=this.up.filter(u=>u[1]>0).slice(-24)
    kit.push(this.log,[this.t,this.I(v)],.1,300)},
  read(v){const s=stuff[v.kind];return [['Cường độ dòng điện',this.I(v),'A'],['Vật liệu',s.name],['Khe giữa hai vùng',s.gap,'eV'],['Năng lượng phôtôn',v.E,'eV'],['Bước sóng ánh sáng',nm(v.E),'nm']]}
})
const note=k=>({do(m,v){m[k]=[v.kind,v.V,+m.I(v).toFixed(3),v.lamp?1:0]},name:`Ghi làm vật liệu ${k==='a'?1:2}`}),said=q=>`${stuff[q[0]].name}${q[3]?', có chiếu sáng':', không chiếu sáng'}`
own({slug:'conductivity',version:'1.0.0',screens:[{name:'Dẫn điện và vùng năng lượng',time:true,auto:true,dt:1/60,model,keep:['t','seed','n','pos','rays','up','log','a','b'],part:64,
  changed(m,v,k){if(k==='kind'){m.n=stuff[v.kind].free;m.up=[];m.rays=[]}},
  controls:[{k:'kind',name:'Vật liệu',at:0,of:stuff.map((s,i)=>[i,s.name])},{k:'V',name:'Hiệu điện thế',min:0,max:6,step:.1,at:3,unit:'V'},{k:'lamp',name:'Bật đèn chiếu vào vật liệu',at:false},{k:'E',name:'Năng lượng mỗi phôtôn',min:1.3,max:3.3,step:.05,at:2.4,unit:'eV',show:v=>v.lamp},{k:'bright',name:'Độ sáng của đèn',min:.1,max:1,step:.05,at:.7,show:v=>v.lamp},note('a'),note('b'),{text:(m,v)=>v.kind===0?'Kim loại: hai vùng chồng lên nhau, êlectron luôn có chỗ trống sát bên để chuyển lên nên trôi được ngay. Ánh sáng không làm đổi dòng đáng kể.':v.kind===1?'Chất cách điện: vùng dưới đầy, vùng trên cách 5 eV. Ánh sáng nhìn thấy không đủ năng lượng nên không có dòng.':v.lamp?v.E>=1.8?'Mỗi phôtôn đủ 1,8 eV đưa một êlectron lên vùng trên. Êlectron đó trôi được tới khi rơi trở lại.':'Phôtôn chưa đủ 1,8 eV để vượt khe: đèn sáng mấy cũng không có dòng.':'Chất quang dẫn: khi tối, vùng dưới đầy và vùng trên trống nên không dẫn. Hãy bật đèn.'},{text:m=>m.a&&m.b?`Vật liệu 1: ${said(m.a)}, ${num(m.a[1])} V cho ${num(m.a[2])} A. Vật liệu 2: ${said(m.b)}, ${num(m.b[1])} V cho ${num(m.b[2])} A.`:'Ghi hai vật liệu để so dòng điện.'}],
  draw(g,m,v){
    const s=stuff[v.kind],wide=g.w>620,hb=Math.max(116,g.h*.27),h=g.h-hb,w=wide?g.w*.56:g.w*.54,I=m.I(v),X0=30,X1=w-22,Y0=h*.42,Y1=h-34,bx=X0+18,bw=X1-X0-36,by=Y0-34,bh=68
    // Circuit with the piece of material on top
    g.path([[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1]],{close:true,color:'#c7a078',width:9});g.rect(bx,by,bw,bh,{fill:v.kind===0?'#d5dde2':v.kind===1?'#efe3cf':'#dcd3ea',color:C.soft,width:2,r:8});g.text(s.name,bx+bw/2,by+bh+15,{align:'center',bold:true})
    const cb=(X0+X1)/2,cw=Math.min(92,(X1-X0)*.5);g.rect(cb-cw/2,Y1-17,cw,34,{fill:'#2b3a44',r:6});g.rect(cb-cw/2,Y1-17,cw*.25,34,{fill:'#d08a2e',r:[6,0,0,6]});g.text(num(v.V)+' V',cb+cw*.1,Y1,{align:'center',color:'#fff',halo:null,bold:true})
    const n=s.free?22:Math.round(m.n*40);for(let i=0;i<26;i++){const fx=((i*.618+(i<n?-m.pos*(.8+.2*Math.sin(i)):0))%1+1)%1,fy=((i*.5698)%1),free=i<n;g.circle(bx+8+fx*(bw-16),by+10+fy*(bh-20),4.4,{fill:free?C.blue:'#9db0bd',color:'#fff',width:1})}
    g.text(I>.0005?`I = ${num(I)} A`:'Không có dòng điện',X0+12,Y1-32,{bold:true});if(I>.0005)g.arrow(X0+14,Y1-52,X0+14+clamp(I*30,16,bw*.8),Y1-52,{color:C.orange,width:4})
    if(v.lamp){const c=tint(nm(v.E)),lx=bx+bw/2;g.rect(lx-24,4,48,16,{fill:C.ink,r:[8,8,2,2]});g.path([[lx-22,20],[lx+22,20],[bx+bw-8,by],[bx+8,by]],{close:true,fill:c,alpha:.12+.2*v.bright});for(const r of m.rays){const x=lx+(r[0]-.5)*(44+(bw-60)*Math.min(1,r[1]/.55)),y0=24,u=r[1]/.55;let y=y0+(by-y0)*u,d=1;if(r[2]&&s.free){y=2*(by+4)-y;d=-1}if(y>0&&y<Y1-60)wave(g,x,y+d*8,0,d,c,{long:20,high:3.5})}}
    // Bands
    const ex=w+(wide?26:8),ew=g.w-ex-10,Y=e=>h-16-(e+.2)/8.8*(h-44);g.text('Vùng năng lượng',ex,12,{bold:true})
    const lit=v.lamp?v.E:0;g.rect(ex,Y(s.high[1]),ew,Y(s.high[0])-Y(s.high[1]),{fill:'#e3ecf7',color:C.blue,width:1.5});g.rect(ex,Y(s.low[1]),ew,Y(s.low[0])-Y(s.low[1]),{fill:'#c3d5ea',color:C.blue,width:1.5})
    const row=(e,k,off,c=C.blue)=>{const n=Math.floor(ew/15);for(let i=0;i<n;i++)if(k(i))g.circle(ex+(((i+.5+off)/n)%1+1)%1*ew,Y(e),4.4,{fill:c,color:'#fff',width:1})}
    const top=s.low[1]-.25;for(let e=.3;e<=top;e+=.62)row(e,()=>true,0,'#5c7fb2');if(s.free)row(3.75+.16*v.V,()=>true,-m.pos*3)
    if(s.gap){const ym=(Y(s.low[1])+Y(s.high[0]))/2;g.arrow(ex+16,Y(s.low[1]),ex+16,Y(s.high[0])+1,{color:C.soft,width:1.5});g.text(`khe ${num(s.gap)} eV`,ex+26,ym,{color:C.soft})
      for(const u of m.up){const x=ex+(((u[0]-m.pos*2)%1+1)%1)*ew;g.circle(x,Y(s.high[0]+.35),4.6,{fill:C.blue,color:'#fff',width:1});g.circle(ex+u[0]*ew,Y(s.low[1]-.2),4.6,{fill:'#fff',color:C.red,width:1.6})}
      if(lit){const x=ex+ew-20;g.arrow(x,Y(s.low[1]),x,Y(s.low[1]+lit),{color:tint(nm(lit)),width:4});g.text(`${num(lit)} eV`,x-10,Y(s.low[1]+lit)-10,{align:'right'})}}
    // The two notes and now, and the current in time
    const items=[];if(m.a)items.push({name:'1',value:m.a[2],color:C.steel});if(m.b)items.push({name:'2',value:m.b[2],color:C.violet});items.push({name:'Bây giờ',value:I,color:C.orange});const cut=g.w*.42;g.bars({box:[8,h+4,cut-16,hb-6],range:[0,Math.max(1,...items.map(q=>q.value))*1.1],title:'Dòng điện (A)',digits:2,items});const T=Math.max(10,m.t);g.graph({box:[cut,h+4,g.w-cut-10,hb-6],x:[T-10,T],y:[0,Math.max(1,I)*1.15],title:'Dòng theo thời gian (A)',xname:'t (s)',lines:[{pts:m.log,i:1,color:C.orange,end:true}]})
  }}]})
})()
