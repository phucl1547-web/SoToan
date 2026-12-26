// uses: lib-light
// Shaping a pulse of light: the parts of a pulse are weakened or shifted until their sum matches the pulse that breaks a molecule
;(()=>{
const {C,num,clamp,TAU}=kit,{tint}=kit.light,K=7,HUE=[690,640,600,560,520,475,430]
// Shape in one period: part n makes n+3 swings under a common hill, so the sum is one pulse
const hill=t=>Math.exp(-((t-.5)**2)/.045),shape=(a,p,t)=>{let s=0;for(let n=0;n<K;n++)s+=a[n]*Math.cos(TAU*(n+3)*(t-.5)+p[n]*Math.PI);return s*hill(t)}
const D=Math.PI,goals=[['A–B',[1,1,1,0,0,0,0],[0,0,0,0,0,0,0]],['C–D',[0,0,1,1,1,1,0],[0,0,0,0,0,0,0]],['E–F',[1,0,0,1,0,0,1],[0,0,0,0,0,0,0]],['G–H',[1,.4,0,0,0,.4,1],[0,0,0,0,0,0,0]],['K–L',[1,1,1,1,1,1,1],[0,0,0,.5,0,0,0]],['M–N',[.5,1,.5,0,.5,1,.5],[0,.5,1,0,-.5,-1,0]]]
const dot=(a,p,b,q)=>{let s=0;for(let i=0;i<240;i++){const t=(i+.5)/240;s+=shape(a,p,t)*shape(b,q,t)}return s/240}
const model=v=>({t:0,amp:Array(K).fill(1),ph:Array(K).fill(0),broke:0,moved:0,done:Array(goals.length).fill(0),
  near(v){const [,b,q]=goals[v.goal],x=dot(this.amp,this.ph,this.amp,this.ph);return x<1e-9?0:Math.max(0,dot(this.amp,this.ph,b,q)/Math.sqrt(x*dot(b,q,b,q)))},
  step(dt,v){this.t+=dt;if(this.broke)this.broke=Math.min(1,this.broke+dt*.6)
    // A pulse arrives every two seconds
    if(this.t%2<dt&&this.t>dt&&!this.broke&&this.near(v)>=.96){this.broke=.02;this.done[v.goal]=1}},
  read(v){return [['Độ giống xung mục tiêu',this.near(v)*100,'%'],['Phân tử',goals[v.goal][0]],['Liên kết',this.broke>0?'đã đứt':'còn nguyên'],['Số phân tử đã phá',this.done.reduce((a,b)=>a+b,0)],['Độ mạnh các phần',this.amp.map(x=>num(x,1)).join(' ')],['Pha các phần (×180°)',this.ph.map(x=>num(x,1)).join(' ')]]}
})
own({slug:'optical-quantum-control',version:'1.0.0',screens:[{name:'Nắn xung ánh sáng',time:true,auto:true,dt:1/60,model,keep:['t','amp','ph','broke','moved','done'],part:74,
  changed(m,v,k){if(k==='goal')m.broke=0},
  controls:[{k:'goal',name:'Phân tử cần phá liên kết',at:0,of:goals.map((q,i)=>[i,'Phân tử '+q[0]])},{k:'which',name:'Kéo các cột để chỉnh',at:'amp',of:[['amp','Độ mạnh'],['ph','Pha']]},{do:m=>{m.amp=Array(K).fill(1);m.ph=Array(K).fill(0);m.broke=0},name:'Trả về xung ban đầu'},{do:(m,v)=>{const i=hint(m,v);if(i){m[i[0]][i[1]]=i[2];m.broke=0}},name:'Gợi ý một cột',off:(m,v)=>!hint(m,v)},{k:'parts',name:'Hiện từng phần của xung',at:false},{text:(m,v)=>m.broke?`Xung giống mục tiêu ${num(m.near(v)*100,1)} %: liên kết của phân tử ${goals[v.goal][0]} đã đứt.`:`Giống mục tiêu ${num(m.near(v)*100,1)} %. Cần từ 96 % để phá liên kết.`},{text:'Xung laze được tách thành 7 phần có tần số khác nhau. Mặt nạ làm yếu hoặc làm trễ từng phần rồi gộp lại thành xung mới. Hình dạng mục tiêu ở đây là ví dụ, không phải của phân tử có thật.'}],
  draw(g,m,v){
    const wide=g.w>620,h1=wide?g.h*.42:g.h*.4,w=wide?g.w*.6:g.w,[,b,q]=goals[v.goal],ph=v.which==='ph',arr=ph?m.ph:m.amp,x0=48,cw=(w-x0-14)/K,T=34,B=h1-22,Y=a=>ph?(T+B)/2-a*(B-T)/2:B-a*(B-T)
    g.text(ph?'Pha của từng phần':'Độ mạnh của từng phần',10,13,{bold:true});for(const s of ph?[-1,0,1]:[0,.5,1]){g.line(x0,Y(s),w-10,Y(s),{color:C.line,width:1});g.text(ph?num(s*180,0)+'°':num(s*100,0)+'%',x0-6,Y(s),{align:'right',color:C.soft})}
    for(let i=0;i<K;i++){const x=x0+cw*(i+.5),bw=Math.min(30,cw*.6),y=Y(arr[i]),z=Y(0),c=tint(HUE[i]);g.rect(x-bw/2,Math.min(y,z),bw,Math.max(2,Math.abs(y-z)),{fill:c,r:3});g.rect(x-bw/2-3,y-4,bw+6,8,{fill:'#fff',color:C.ink,width:1.8,r:4});g.text(`${i+1}`,x,h1-8,{align:'center',color:C.soft});const set=a=>{arr[i]=+clamp(Math.round(a*20)/20,ph?-1:0,1).toFixed(2);m.broke=0;m.moved++};g.grip('b'+i,x,y,{name:`${ph?'Pha':'Độ mạnh'} phần ${i+1}`,value:num(arr[i]),axis:'y',r:Math.min(24,cw*.5),by:(a,b)=>set(arr[i]-b*.05),move:(a,b)=>set(ph?((T+B)/2-b)/((B-T)/2):(B-b)/(B-T))})}
    // Sum against the goal
    const best=Math.max(.5,...Array.from({length:120},(_,i)=>Math.max(Math.abs(shape(m.amp,m.ph,i/120)),Math.abs(shape(b,q,i/120)))))*1.08,lines=[];if(v.parts)for(let i=0;i<K;i++)if(m.amp[i]>.02){const a=Array(K).fill(0);a[i]=m.amp[i];lines.push({f:t=>shape(a,m.ph,t),color:tint(HUE[i]),width:1})}
    lines.push({f:t=>shape(b,q,t),color:C.orange,name:'Mục tiêu',dash:[6,5]},{f:t=>shape(m.amp,m.ph,t),color:C.blue,name:'Xung ra'});const hm=wide?0:Math.min(74,g.h*.18);g.graph({box:[8,h1+6,g.w-18,g.h-h1-hm-12],x:[0,1],y:[-best,best],title:'Điện trường của xung',xname:'thời gian',xticks:false,legend:true,lines})
    // Molecule and the likeness
    const n=m.near(v),mx=wide?w+20:14,my=wide?20:g.h-hm+4,mw=wide?g.w-w-36:g.w*.46,cx=mx+mw/2,cy=wide?h1*.33+8:my+hm/2-4,r=wide?clamp(mw*.12,16,28):18,far=m.broke?r*(1.3+3*m.broke):r*(1.05+.1*Math.sin(m.t*9)*(m.t%2<.5?1:.25)),[A,Z]=goals[v.goal][0].split('–');g.within(mx-4,my-10,mw+8,wide?h1*.62:hm,()=>{if(!m.broke)g.line(cx-far,cy,cx+far,cy,{color:C.soft,width:7});for(const [s,l,c] of [[-1,A,C.violet],[1,Z,C.teal]]){g.circle(cx+s*far,cy,r,{fill:c,color:'#fff',width:2});g.text(l,cx+s*far,cy,{align:'center',color:'#fff',halo:null,bold:true})}
      const u=(m.t%2)/.35;if(u<1&&m.t>.4){const x=mx+u*mw*.55;g.path(Array.from({length:40},(_,i)=>[x-42+i*2.1,cy-shape(m.amp,m.ph,i/40)/best*r*1.3]),{color:C.blue,width:2})}})
    const bx=wide?mx:g.w*.52,bw=wide?mw:g.w*.45,by=wide?h1*.8:g.h-24;g.text(`Giống mục tiêu ${num(n*100,0)} %`,bx,by-17,{bold:true});g.rect(bx,by-6,bw,12,{fill:C.line,r:6});g.rect(bx,by-6,bw*clamp(n,0,1),12,{fill:n>=.96?C.green:C.orange,r:6});g.line(bx+bw*.96,by-10,bx+bw*.96,by+10,{color:C.ink,width:2})
  }}]})
// The setting farthest from the goal
function hint(m,v){const [,b,q]=goals[v.goal];let best=null,far=.04;for(let i=0;i<K;i++){const d=Math.abs(m.amp[i]-b[i]);if(d>far){far=d;best=['amp',i,b[i]]}if(b[i]>.05){const e=Math.abs(m.ph[i]-q[i]);if(e>far){far=e;best=['ph',i,q[i]]}}}return best}
})()
