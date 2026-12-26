// Nuclei in a strong magnet: radio waves of just the right frequency turn them over, and they answer. A picture is made from many answers
;(()=>{
const {C,num,clamp,next,push,TAU}=kit
// MHz for each tesla
const kinds=[['Hiđrô-1',42.577],['Cacbon-13',10.708],['Natri-23',11.262],['Phốtpho-31',17.235]]
const N=60,WIDE=1.6 // width of the resonance, MHz (real ones are far narrower)
const f0=(v,B=v.B)=>kinds[v.what??0][1]*B,fit=(f,q)=>1/(1+((f-q)/WIDE)**2)
// Share in the upper level at rest; the difference is drawn many thousand times too large
const rest=B=>.5*(1-Math.tanh(B*.55))
const nmr=v=>{const m={t:0,seed:13,up:[],out:0,wave:[],log:[],turned:0,
  step(dt,v){this.t+=dt;const W=v.on?v.power*1.6*fit(v.f,f0(v)):0,p=rest(v.B),T1=1.6;let given=0
    for(let i=0;i<N;i++){const u=this.up[i];// the wave lifts and lowers alike; the surroundings bring back to rest
      if(next(this)<W*dt){this.up[i]=u?0:1;if(!u)this.turned++;continue}if(next(this)<dt/T1*(u?1-p:p)){this.up[i]=u?0:1;if(u){given++;if(this.wave.length<40)this.wave.push([i,0,+(next(this)*TAU).toFixed(2)])}}}
    this.out+=(given/dt-this.out)*(1-Math.exp(-dt/.6));for(const w of this.wave)w[1]+=dt;this.wave=this.wave.filter(w=>w[1]<.9);push(this.log,[this.t,this.many()/N*100],.1,300)},
  many(){return this.up.reduce((a,b)=>a+b,0)},
  read(v){return [['Tần số cộng hưởng',f0(v),'MHz'],['Tần số sóng vô tuyến',v.f,'MHz'],['Hạt nhân ở mức trên',this.many()/N*100,'%'],['Mức trên khi để yên',rest(v.B)*100,'%'],['Tín hiệu phát lại mỗi giây',this.out],['Đúng cộng hưởng',fit(v.f,f0(v))>.5?'có':'không']]}}
  for(let i=0;i<N;i++)m.up.push(((i*37)%N)/N<rest(v.B)?1:0);return m}
// ------- the simplified scanner: 24 × 24 places, each holding some water
const S=24,shapes=[['Quả cam',(x,y)=>{const r=Math.hypot(x,y);if(r>.86)return 0;if(r>.74)return .35;const a=Math.abs(((Math.atan2(y,x)+Math.PI)/TAU*9)%1-.5);return r<.1?.3:a>.41?.35:.95}],['Quả táo',(x,y)=>{const r=Math.hypot(x*1.02,y+.05-.12*Math.abs(x));if(r>.84)return 0;return Math.hypot(x*1.5,y*.8)<.16?.15:Math.hypot(x*1.5,y*.8)<.3?.55:.85}],['Khối thạch có ba lỗ',(x,y)=>{if(Math.abs(x)>.8||Math.abs(y)>.8)return 0;for(const [a,b,r] of [[-.35,-.3,.2],[.35,-.25,.26],[0,.42,.16]])if(Math.hypot(x-a,y-b)<r)return .08;return .8}]]
const water=(k,i,j)=>shapes[k][1]((i+.5)/S*2-1,(j+.5)/S*2-1)
const scan=v=>({t:0,seed:3,at:0,seen:Array(S).fill('.'.repeat(S)),
  // One column answers at one frequency, since the field grows along x; within it the places are told apart by a second gradient
  step(dt,v){this.t+=dt;const goal=Math.min(S*S,Math.floor(this.t*v.fast*S));while(this.at<goal){const i=Math.floor(this.at/S),j=this.at%S,noise=.42/(1+v.B*2.6)*(kit.bell(this)),own=water(v.thing,i,j)
      // a weak gradient lets neighbours answer together
      const w=1-clamp(v.G/20,.15,1),s=own*(1-w*.66)+w*.33*(water(v.thing,Math.max(0,i-1),j)+water(v.thing,Math.min(S-1,i+1),j)),g=clamp(Math.round((s+noise*.5)*25),0,25);this.seen[i]=this.seen[i].slice(0,j)+String.fromCharCode(97+g)+this.seen[i].slice(j+1);this.at++}return this.at<S*S},
  f(v,i=Math.min(S-1,Math.floor(this.at/S))){return 42.577*(v.B+v.G/1000*((i+.5)/S-.5)*.4)},
  read(v){return [['Đã quét',this.at/S/S*100,'%'],['Tần số đang phát',this.f(v),'MHz'],['Từ trường ở giữa',v.B,'T'],['Chênh lệch tần số giữa hai mép',(this.f(v,S-1)-this.f(v,0))*1000,'kHz']]}
})
own({slug:'mri',version:'1.0.0',screens:[
 {name:'Cộng hưởng từ hạt nhân',time:true,auto:true,dt:1/60,model:nmr,keep:['t','seed','up','out','wave','log','turned'],part:66,
  controls:[{k:'B',name:'Từ trường của nam châm',min:0,max:3,step:.02,at:1.5,unit:'T'},{k:'f',name:'Tần số sóng vô tuyến',min:1,max:130,step:.5,at:40,unit:'MHz',digits:1},{k:'power',name:'Công suất sóng',min:0,max:3,step:.1,at:1.5,digits:1},{k:'on',name:'Phát sóng',at:true},{k:'what',name:'Hạt nhân trong mẫu',at:0,of:kinds.map((q,i)=>[i,q[0]])},{do:(m,v)=>{v.f=clamp(Math.round(f0(v)*2)/2,1,130)},name:'Chỉnh đúng tần số cộng hưởng',main:true},{text:(m,v)=>`${kinds[v.what][0]} ở ${num(v.B)} T cộng hưởng tại ${num(kinds[v.what][1],3)} × ${num(v.B)} = ${num(f0(v),1)} MHz. ${!v.on?'Sóng đang tắt.':fit(v.f,f0(v))>.5?'Sóng khớp: các hạt nhân lật lên mức trên rồi phát lại sóng khi trở về.':'Sóng chưa khớp nên đi qua mẫu mà không lật được hạt nhân.'}`},{text:'Phần chênh lệch giữa hai mức và bề rộng cộng hưởng được phóng đại rất nhiều so với thật.'}],
  draw(g,m,v){
    const hb=Math.max(128,g.h*.34),h=g.h-hb,w=g.w,mag=22,near=fit(v.f,f0(v)),x0=70,x1=w-16;g.rect(x0-8,4,x1-x0+16,mag,{fill:C.steel,r:6});g.rect(x0-8,h-mag-4,x1-x0+16,mag,{fill:C.steel,r:6});g.text(`Cuộn dây nam châm · B = ${num(v.B)} T`,(x0+x1)/2,15,{align:'center',color:'#fff',halo:null,bold:true})
    if(v.B>0)for(let i=0;i<7;i++){const x=x0+(i+.5)*(x1-x0)/7;g.c.globalAlpha=.16+.12*v.B/3;g.arrow(x,h-mag-10,x,mag+12,{color:C.blue,width:2+v.B*2});g.c.globalAlpha=1}
    // Radio waves from the left
    g.rect(8,h/2-26,38,52,{fill:C.ink,r:6});g.text('phát',27,h/2,{align:'center',color:'#fff',halo:null});if(v.on&&v.power>0){const p=[],l=clamp(900/v.f,9,70),a=3+v.power*4;for(let x=48;x<(near>.5?x0+(x1-x0)*.55:w);x+=2)p.push([x,h/2+Math.sin((x-m.t*90)/l*TAU)*a*(x<66?(x-48)/18:1)]);g.path(p,{color:C.orange,width:2,alpha:.75})}
    const cols=Math.ceil(Math.sqrt(N*(x1-x0)/(h-2*mag-20))),rows=Math.ceil(N/cols),cw=(x1-x0)/cols,ch=(h-2*mag-24)/rows,r=clamp(Math.min(cw,ch)*.3,6,14);m.up.forEach((u,i)=>{const x=x0+(i%cols+.5)*cw,y=mag+12+(Math.floor(i/cols)+.5)*ch,a=v.B>0?(u?1:-1):0,t=v.B>0?Math.sin(m.t*6+i)*.22:Math.sin(i*7)*3;g.circle(x,y,r*.62,{fill:u?C.orange:C.blue,color:'#fff',width:1});const dx=Math.sin(t)*r*1.3,dy=(a||Math.cos(t))*r*1.3*(a?Math.cos(t):1);g.arrow(x-dx,y-dy,x+dx,y+dy,{color:u?C.orange:C.blue,width:2.4})})
    for(const [i,a,q] of m.wave){const x=x0+(i%cols+.5)*cw,y=mag+12+(Math.floor(i/cols)+.5)*ch;g.circle(x,y,r+a*46,{color:C.green,width:2,alpha:1-a/.9})}
    const bw=w*.44,y=h+4,Y=e=>y+hb-34-e*(hb-74),gap=clamp(f0(v)/130,0,1),e1=.5-gap/2,e2=.5+gap/2,many=m.many();g.text('Hai mức năng lượng',8,y+9,{bold:true});for(const [e,n,c,s] of [[e1,N-many,C.blue,'cùng chiều B'],[e2,many,C.orange,'ngược chiều B']]){g.line(8,Y(e),bw-34,Y(e),{color:c,width:3});for(let i=0;i<Math.min(n,Math.floor((bw-46)/6));i++)g.circle(13+i*6,Y(e)-5,2.4,{fill:c});if(gap>.2||e===e1)g.text(s,8,Y(e)+(e===e1?13:-18),{color:C.soft})}
    const top=Math.min(1.02,e1+v.f/130);g.arrow(bw-18,Y(e1),bw-18,Y(top),{color:near>.5?C.green:C.orange,width:4});const T=Math.max(10,m.t);g.graph({box:[bw+8,y,w-bw-18,hb-8],x:[T-10,T],y:[0,60],title:'Hạt nhân ở mức trên (%)',xname:'t (s)',lines:[{pts:m.log,i:1,color:C.orange,end:true}],marks:[{y:rest(v.B)*100,name:'khi để yên',color:C.steel}]})
  }},
 {name:'Quét tạo ảnh',time:true,go:'Quét',dt:1/30,model:scan,keep:['t','seed','at','seen'],part:66,restart:m=>m.at>=S*S,
  changed(m,v,k){if(k==='thing')Object.assign(m,scan(v),{seed:m.seed})},
  controls:[{k:'thing',name:'Vật được chụp',at:0,of:shapes.map((q,i)=>[i,q[0]])},{k:'B',name:'Từ trường chính',min:.2,max:3,step:.1,at:1.5,unit:'T',digits:1},{k:'G',name:'Từ trường tăng dần theo chiều ngang',min:1,max:20,step:1,at:12,unit:'mT/m',digits:0},{k:'fast',name:'Số cột quét mỗi giây',min:1,max:12,step:1,at:4,digits:0},{do:(m,v)=>Object.assign(m,scan(v),{seed:m.seed}),name:'Xóa ảnh, quét lại'},{text:'Từ trường mạnh dần từ trái sang phải nên mỗi cột có tần số cộng hưởng riêng. Máy phát lần lượt từng tần số và nghe cột nào trả lời, mạnh hay yếu tùy lượng nước ở đó.'},{text:'Từ trường chính mạnh thì ảnh ít nhiễu hơn. Chênh lệch từ trường nhỏ thì hai cột cạnh nhau trả lời lẫn vào nhau và ảnh nhòe. Đây là mô hình để học vật lí, không dùng để đọc ảnh y khoa.'}],
  draw(g,m,v){
    const wide=g.w>g.h*1.25,a=wide?Math.min((g.w-40)/2,g.h*.62):Math.min(g.w/2-14,g.h*.56),x0=wide?(g.w-2*a-20)/2:9,x1=wide?x0+a+20:g.w-a-9,y0=26,c=a/S,i=Math.min(S-1,Math.floor(m.at/S));g.text('Vật thật',x0,12,{bold:true});g.text('Ảnh thu được',x1,12,{bold:true});g.rect(x0,y0,a,a,{fill:'#f3f7fa',color:C.line,width:1});g.rect(x1,y0,a,a,{fill:'#10191f'})
    const tone=[[232,138,28],[200,67,58],[90,167,160]][v.thing];for(let q=0;q<S;q++)for(let j=0;j<S;j++){const w=water(v.thing,q,j);if(w)g.rect(x0+q*c,y0+j*c,c+.6,c+.6,{fill:`rgb(${tone.map((t,z)=>Math.round([243,247,250][z]+(t-[243,247,250][z])*(.18+.8*w))).join(',')})`});const s=m.seen[q][j];if(s!=='.'){const l=Math.round((s.charCodeAt(0)-97)/25*235);g.rect(x1+q*c,y0+j*c,c+.6,c+.6,{fill:`rgb(${l+12},${l+16},${l+18})`})}}
    if(m.at<S*S){g.rect(x0+i*c-1,y0-3,c+2,a+6,{color:C.green,width:3});g.rect(x1+i*c-1,y0-3,c+2,a+6,{color:C.green,width:2})}
    const y=y0+a+8,sum=q=>{let s=0;for(let j=0;j<S;j++)if(m.seen[q][j]!=='.')s+=(m.seen[q].charCodeAt(j)-97)/25;return s},pts=[];for(let q=0;q<S;q++)if(m.seen[q][S-1]!=='.')pts.push([(m.f(v,q)-42.577*v.B)*1000,sum(q)]);const e=(m.f(v,S-1)-42.577*v.B)*1000;g.graph({box:[8,y,g.w-18,g.h-y-4],x:[-e*1.06,e*1.06],y:[0,S],title:'Tín hiệu theo tần số',xname:`lệch so với ${num(42.577*v.B,1)} MHz (kHz)`,lines:[{pts,color:C.green,dots:true}]})
  }}]})
kit.water=water
})()
