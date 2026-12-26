// Why a lamp lights at once although electrons crawl: closing the switch starts a wave that tells all of them to move
;(()=>{
const {C,num,clamp,TAU}=kit,FAST=2e8,COPPER=8.5e28*1.6e-19
const model=v=>({t:0,on:false,sent:0,pos:0,lit:0,seen:[],
  // Seconds of the circuit while a second passes here: 1/slow
  I(v){return v.V/10},drift(v){return this.I(v)/(COPPER*v.area*1e-6)},
  // The news goes both ways round from the switch; at place s (metres from it, one way round) it is there after s/c
  far(){return FAST*this.sent},reaches(s,v){return this.on&&Math.min(s,v.L-s)<=this.far()},
  step(dt,v){this.t+=dt;if(this.on){this.sent+=dt/v.slow;this.pos+=dt/v.slow*this.drift(v);this.lit=clamp(this.lit+(this.reaches(v.L/2,v)?dt*6:-dt*3),0,1)}else this.lit=clamp(this.lit-dt*4,0,1)},
  read(v){const s=v.L/2/FAST;return [['Tín hiệu tới đèn sau',s*1e9,'ns'],['Công tắc đã đóng',this.sent*1e9,'ns'],['Đèn',this.on&&this.reaches(v.L/2,v)?'sáng':'tắt'],['Tốc độ trôi của êlectron',this.drift(v)*1000,'mm/s'],['Êlectron tới đèn sau',v.L/2/this.drift(v)/3600,'giờ'],['Êlectron đã đi',this.pos*1e6,'µm']]}
})
const flip=m=>{m.on=!m.on;m.sent=0;m.pos=0},slows=[[2e7,'Chậm 20 triệu lần'],[1e8,'Chậm 100 triệu lần'],[1,'Thời gian thật']]
own({slug:'signal-circuit',version:'1.0.0',screens:[{name:'Mạch bóng đèn',time:true,auto:true,dt:1/60,slowly:false,model,keep:['t','on','sent','pos','lit'],part:66,
  controls:[{do:(m,v)=>flip(m),name:'Đóng hoặc mở công tắc',main:true},{k:'slow',name:'Xem ở nhịp',at:2e7,of:slows},{k:'L',name:'Chiều dài cả vòng dây',min:2,max:60,step:1,at:20,unit:'m',digits:0},{k:'V',name:'Hiệu điện thế',min:1,max:12,step:.5,at:6,unit:'V'},{k:'area',name:'Tiết diện dây đồng',min:.2,max:4,step:.1,at:1,unit:'mm²'},{k:'wave',name:'Tô phần dây đã nhận tín hiệu',at:true},{text:(m,v)=>`Tín hiệu chạy ${num(FAST/1000,0)} km mỗi giây nên tới đèn sau ${num(v.L/2/FAST*1e9)} phần tỉ giây. Mỗi êlectron chỉ trôi ${num(m.drift(v)*1000)} mm mỗi giây: tự nó phải mất ${num(v.L/2/m.drift(v)/3600)} giờ mới tới đèn. Đèn sáng vì các êlectron ở sẵn trong dây tóc bắt đầu trôi.`},{text:'Ở nhịp chậm, các chấm được vẽ trôi nhanh hơn thật để còn thấy được.'}],
  changed(m,v,k){if(k==='L'||k==='slow'){m.sent=0;m.pos=0}},
  draw(g,m,v){
    const time=v.slow>1,h=g.h-(time?104:58),X0=44,X1=g.w-44,Y0=52,Y1=h-30,W=X1-X0,H=Y1-Y0,all=2*(W+H),at=q=>{let s=(((q%1)+1)%1)*all;s=(s+W/2)%all;return s<W?[X0+s,Y1]:s<W+H?[X1,Y1-(s-W)]:s<2*W+H?[X1-(s-W-H),Y0]:[X0,Y0+(s-2*W-H)]} // 0: the switch, in the middle below; ½: the lamp above
    const n=Math.round(all/20),part=(a,b,o)=>{const p=[];for(let i=0;i<=80;i++)p.push(at(a+(b-a)*i/80));g.path(p,o)};part(0,1,{color:'#d9c3a4',width:15});if(v.wave&&m.on){const f=Math.min(.5,m.far()/v.L);if(f>.002){part(0,f,{color:'#ffd35c',width:15});part(1-f,1,{color:'#ffd35c',width:15})}if(f<.5)for(const e of [f,1-f])g.circle(...at(e),9,{fill:C.orange,color:'#fff',width:2})}
    // The dots in place: they move only where the news has come
    const show=v.slow>1?m.I(v)*.9:m.I(v)*.02;for(let i=0;i<n;i++){const s=i/n,t=m.on?Math.max(0,m.sent-Math.min(s,1-s)*v.L/FAST)*(time?v.slow:1):0;g.circle(...at(s+t*show/n),4.2,{fill:i===0?C.red:C.blue,color:'#fff',width:1})}
    // battery at the left, lamp above, switch below
    const by=Y0+H*.5;g.rect(X0-17,by-36,34,72,{fill:'#2b3a44',r:6});g.rect(X0-17,by-36,34,17,{fill:'#d08a2e',r:[6,6,0,0]});g.text(num(v.V)+' V',X0+24,by,{bold:true})
    const L=[g.w/2,Y0];if(m.lit>.02)for(const r of [46,34,24])g.circle(...L,r,{fill:'#ffd84a',alpha:m.lit*.28});g.circle(...L,19,{fill:m.lit>.3?'#fff3b0':'#fff',color:C.ink,width:2});g.path([[L[0]-9,L[1]+8],[L[0]-5,L[1]-5],[L[0],L[1]+3],[L[0]+5,L[1]-5],[L[0]+9,L[1]+8]],{color:m.lit>.3?C.orange:C.soft,width:2.5});g.text(m.lit>.3?'đèn sáng':'đèn tắt',L[0],L[1]+32,{align:'center',bold:true})
    const s=[g.w/2,Y1];g.rect(s[0]-26,s[1]-10,52,20,{fill:'#fff'});g.circle(s[0]-22,s[1],5,{fill:C.ink});g.circle(s[0]+22,s[1],5,{fill:C.ink});const a=m.on?0:-.6,e=[s[0]-22+46*Math.cos(a),s[1]+46*Math.sin(a)];g.line(s[0]-22,s[1],...e,{color:C.ink,width:5});g.grip('switch',s[0],s[1]-8,{name:m.on?'Mở công tắc':'Đóng công tắc',r:30,tap:()=>flip(m)});g.text(m.on?'công tắc đóng':'công tắc mở, chạm để đóng',s[0],s[1]+22,{align:'center'})
    // One ruler for the time since the switch was closed
    if(time){const T=v.L/FAST*1e9,x=16,w=g.w-32,y=g.h-34,X=t=>x+clamp(t/T,0,1)*w;g.text('Từ lúc đóng công tắc',x,y-34,{bold:true});g.text(m.on?num(Math.min(m.sent*1e9,1e6),0)+' ns':'–',g.w-16,y-34,{align:'right',bold:true});g.line(x,y,x+w,y,{color:C.line,width:6});if(m.on)g.line(x,y,X(m.sent*1e9),y,{color:C.orange,width:6});g.line(X(T/2),y-11,X(T/2),y+8,{color:C.green,width:2.5});g.text(`tín hiệu tới đèn: ${num(T/2,0)} ns`,X(T/2),y+20,{align:'center'});g.text('đóng: 0',x,y+20)}
    else g.text(m.on?'Ở thời gian thật, đèn sáng ngay khi đóng công tắc.':'Đóng công tắc và nhìn đèn.',g.w/2,g.h-24,{align:'center',max:g.w-20})
  }}]})
})()
