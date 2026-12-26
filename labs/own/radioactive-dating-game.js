// Decay by chance and by half-life; telling the age of things from what is left
;(()=>{
const {C,num,clamp,next,bell,push}=kit
const kinds={c14:{name:'Cacbon-14',to:'Nitơ-14',T:5730,unit:1,u:'năm',color:C.orange,end:C.steel},u238:{name:'Urani-238',to:'Chì-206',T:4.468e9,unit:1e9,u:'tỉ năm',color:C.green,end:C.violet}}
const T=v=>v.kind==='own'?v.T:kinds[v.kind].T/kinds[v.kind].unit,unit=v=>v.kind==='own'?'s':kinds[v.kind].u,N=200
const decay=v=>({t:0,seed:17,left:Array(N).fill(1),log:[[0,1]],
  count(){return this.left.reduce((a,b)=>a+b,0)},
  // One half-life takes eight seconds; each atom has the same chance in every step
  step(dt,v){const p=1-.5**(dt/8),n=this.count();if(!n)return false;for(let i=0;i<N;i++)if(this.left[i]&&next(this)<p)this.left[i]=0;this.t+=dt/8;push(this.log,[this.t,this.count()/N],.02,700)},
  read(v){const n=this.count();return [['Chu kì bán rã',T(v),unit(v)],['Thời gian đã qua',this.t*T(v),unit(v)],['Số chu kì đã qua',this.t],['Số nguyên tử còn lại',n],['Phần còn lại',n/N*100,'%'],['Phần còn lại theo công thức',100*.5**this.t,'%']]}
})
const things=[['Cành cây vừa hái',0,'c'],['Mảnh gỗ cột nhà cổ',870,'c'],['Mảnh vải trong mộ cổ',2350,'c'],['Xương thú trong hang',11200,'c'],['Than trong bếp lửa cổ',24500,'c'],['Đá có dấu chân khủng long',1.5e8,'u'],['Khối đá hoa cương',1.9e9,'u'],['Thiên thạch',4.5e9,'u']]
const share=(age,kind,v)=>.5**(age/kinds[kind].T),say=(y)=>y>=1e8?`${num(y/1e9,2)} tỉ năm`:`${num(Math.round(y),0)} năm`
const date=v=>({done:Array(things.length).fill(0),tried:0,said:'',
  // What the counter shows: the share left in the thing; carbon tells nothing in rock without old plants or animals
  shows(v){const [,age,k]=things[v.thing];if(k==='u'&&v.probe==='c14')return 0;return share(age,v.probe)*100},
  guess(v){return v.probe==='c14'?v.age:v.old*1e9},
  read(v){return [['Mẫu vật',things[v.thing][0]],['Máy đếm',kinds[v.probe].name],['Phần còn lại trong mẫu',this.shows(v),'%'],['Tuổi đoán',this.guess(v)/(v.probe==='c14'?1:1e9),v.probe==='c14'?'năm':'tỉ năm'],['Số mẫu đã đúng',this.done.filter(Boolean).length],['Số lần thử',this.tried]]}
})
const check=(m,v)=>{const [name,age,k]=things[v.thing],g=m.guess(v),fine=k==='u'?v.probe==='u238'&&Math.abs(g-age)<=Math.max(6e7,age*.05):v.probe==='c14'&&Math.abs(g-age)<=Math.max(120,age*.05);m.tried++;m.done[v.thing]=fine?1:m.done[v.thing];m.said=fine?`Đúng: ${name.toLowerCase()} khoảng ${say(age)}.`:k==='u'&&v.probe==='c14'?'Đá không có cacbon của sinh vật mới chết. Hãy dùng urani-238.':k==='c'&&v.probe==='u238'?'Urani-238 phân rã quá chậm: mới vài nghìn năm thì gần như còn đủ 100 %. Hãy dùng cacbon-14.':`Chưa đúng: tuổi thật ${g<age?'lớn':'nhỏ'} hơn.`}
own({slug:'radioactive-dating-game',version:'1.0.0',screens:[
 {name:'Chu kì bán rã',time:true,dt:1/60,model:decay,keep:['t','seed','left','log'],part:70,restart:m=>m.count()===0,
  changed(m,v,k,a){if(k==='kind'||k==='T')Object.assign(m,decay(v))},
  controls:[{k:'kind',name:'Chất phóng xạ',at:'c14',of:[['c14','Cacbon-14'],['u238','Urani-238'],['own','Tự chọn']]},{k:'T',name:'Chu kì bán rã',min:1,max:100,step:1,at:10,unit:'s',digits:0,show:v=>v.kind==='own'},{k:'rule',name:'Hiện đường theo công thức',at:true},{k:'marks',name:'Hiện các chu kì',at:true},{do:(m,v)=>Object.assign(m,decay(v),{seed:m.seed}),name:'Lấy 200 nguyên tử mới'},{text:(m,v)=>m.t===0?`Nhấn Chạy. Một chu kì ${num(T(v),3)} ${unit(v)} diễn ra trong 8 giây.`:`Đã qua ${num(m.t)} chu kì, tức ${num(m.t*T(v))} ${unit(v)}. Còn ${m.count()} trên 200 nguyên tử, công thức cho ${num(200*.5**m.t,0)}. Không biết trước nguyên tử nào sẽ phân rã.`}],
  draw(g,m,v){
    const wide=g.w>560,q=kinds[v.kind]||{name:'Chất phóng xạ',to:'chất mới',color:C.blue,end:C.steel},w=wide?g.w*.36:g.w,h=wide?g.h:g.h*.42,cols=wide?10:25,rows=N/cols,s=Math.min((w-20)/cols,(h-52)/rows),x0=(w-s*cols)/2,y0=44;g.legend([{name:q.name,color:q.color,dots:true},{name:q.to,color:q.end,dots:true}],10,14,w)
    for(let i=0;i<N;i++)g.circle(x0+(i%cols+.5)*s,y0+(Math.floor(i/cols)+.5)*s,s*.4,{fill:m.left[i]?q.color:'#dfe5e8',color:m.left[i]?'#fff':q.end,width:1.3})
    const span=Math.max(4,Math.ceil(m.t+.2)),box=wide?[w+14,6,g.w-w-24,g.h-14]:[8,h+4,g.w-18,g.h-h-8],lines=[{pts:m.log.map(r=>[r[0],r[1]*100]),i:1,color:q.color,name:'Còn lại',end:true}];if(v.rule)lines.push({f:x=>100*.5**x,color:C.ink,dash:[6,5],name:'Theo công thức'})
    g.graph({box,x:[0,span],y:[0,100],title:'Phần còn lại (%)',xname:'số chu kì',legend:true,lines,marks:v.marks?[{x:1,name:`${num(T(v),3)} ${unit(v)}`,color:C.blue},{y:50,name:'',color:C.blue}]:[]})
  }},
 {name:'Đo tuổi',model:date,keep:['done','tried','said'],part:62,
  changed(m,v,k){if(k==='thing')m.said=''},
  controls:[{k:'thing',name:'Mẫu vật',at:1,of:things.map((t,i)=>[i,t[0]])},{k:'probe',name:'Máy đếm chất',at:'c14',of:[['c14','Cacbon-14'],['u238','Urani-238']]},{k:'age',name:'Tuổi đoán',min:0,max:50000,step:50,at:0,unit:'năm',digits:0,show:v=>v.probe==='c14'},{k:'old',name:'Tuổi đoán',min:0,max:6,step:.05,at:0,unit:'tỉ năm',show:v=>v.probe==='u238'},{do:check,name:'Kiểm tra tuổi',main:true},{text:m=>m.said||'Đọc phần còn lại trên máy đếm, kéo tuổi đoán tới khi đường cong cho cùng số đó, rồi kiểm tra. Sai lệch dưới 5 % là được.'},{text:'Giả thiết: lúc đầu mẫu có đủ 100 % và từ đó không thêm, không mất. Các mẫu vật chỉ là ví dụ.'}],
  draw(g,m,v){
    const k=kinds[v.probe],left=m.shows(v),h=Math.min(150,g.h*.36),t=things[v.thing];g.rect(8,8,g.w-16,h-12,{fill:'#f5efe1',r:10});const cx=g.w*.24,cy=h*.47,r=Math.min(38,h*.25);picture(g,v.thing,cx,cy,r);g.text(t[0],cx,h-18,{align:'center',bold:true,max:g.w*.46})
    const mx=g.w*.52,mw=g.w*.42;g.rect(mx,20,mw,h-40,{fill:'#22333d',r:8});g.text(k.name,mx+mw/2,38,{align:'center',color:'#cfe',halo:null});g.text(num(left,left>99.95?1:left<10?2:1)+' %',mx+mw/2,h*.53,{align:'center',color:'#fff',halo:null,bold:true,size:24});g.line(cx+r+8,cy,mx-4,cy,{color:C.soft,width:2,dash:[4,4]})
    const c=v.probe==='c14',x=c?v.age/1000:v.old,span=c?50:6,X=.5**(x/(c?5.73:4.468))*100;const {x:gx,y:gy}=g.graph({box:[8,h+2,g.w-18,g.h-h-(m.done?44:8)],x:[0,span],y:[0,100],title:`Phần ${k.name} còn lại (%)`,xname:c?'nghìn năm':'tỉ năm',lines:[{f:q=>.5**(q/(c?5.73:4.468))*100,color:k.color}],marks:[{y:left,name:'máy đếm',color:C.ink},{x,y:X,name:num(X,1)+' %',color:C.blue}]})||{}
    things.forEach((q,i)=>{const w=(g.w-20)/things.length,X=10+w*(i+.5),Y=g.h-20;g.circle(X,Y,11,{fill:m.done[i]?C.green:'#fff',color:i===v.thing?C.blue:C.line,width:i===v.thing?3:1.5});g.text(m.done[i]?'✓':String(i+1),X,Y,{align:'center',color:m.done[i]?'#fff':C.soft,halo:null})})
  }}]})
// Small drawings of the things
function picture(g,i,x,y,r){
  if(i===0){g.line(x-r,y+r*.6,x+r*.9,y-r*.7,{color:'#7a5230',width:5});for(const [a,b,s] of [[-.4,.1,1],[0,-.5,1],[.3,.2,-1],[.7,-.6,1]])g.turned(x+a*r,y+b*r,s*.7,()=>g.path(Array.from({length:17},(_,k)=>[Math.cos(k/8*Math.PI)*r*.34,Math.sin(k/8*Math.PI)*r*.15]),{fill:'#4b9a55',close:true}))}
  else if(i===1){g.rect(x-r,y-r*.4,2*r,r*.8,{fill:'#a9733f',color:'#6d4522',width:2,r:4});for(const k of [-.2,0,.2])g.line(x-r*.9,y+k*r,x+r*.9,y+k*r*1.3,{color:'#7d5128',width:1.5})}
  else if(i===2){g.path([[x-r,y-r*.6],[x+r*.8,y-r*.7],[x+r,y+r*.5],[x+r*.3,y+r*.7],[x,y+r*.45],[x-r*.8,y+r*.7]],{close:true,fill:'#dcc9a0',color:'#9b8352',width:2});for(let k=-3;k<4;k++)g.line(x+k*r*.23,y-r*.55,x+k*r*.23,y+r*.42,{color:'#b9a271',width:1})}
  else if(i===3){g.line(x-r*.7,y+r*.4,x+r*.7,y-r*.4,{color:'#efe8d6',width:13});g.line(x-r*.7,y+r*.4,x+r*.7,y-r*.4,{color:'#d9cfb4',width:3});for(const s of [-1,1])for(const [a,b] of [[-.1,.2],[.12,-.12]])g.circle(x+s*r*.78+a*r,y-s*r*.43+b*r,r*.2,{fill:'#efe8d6',color:'#b3a682',width:1.5})}
  else if(i===4)for(const [a,b,s] of [[-.5,.2,.42],[.1,.3,.5],[.55,.1,.34],[-.05,-.25,.4]])g.circle(x+a*r,y+b*r,s*r,{fill:'#2d2f33',color:'#5b5f66',width:2})
  else{g.path([[x-r,y+r*.5],[x-r*.8,y-r*.4],[x-r*.1,y-r*.8],[x+r*.7,y-r*.5],[x+r,y+r*.3],[x+r*.4,y+r*.8],[x-r*.5,y+r*.8]],{close:true,fill:i===5?'#b7a58c':i===6?'#c9b9b4':'#5a5450',color:C.soft,width:2});if(i===5)for(const a of [-.7,0,.7])g.line(x,y+r*.3,x+Math.sin(a)*r*.6,y+r*.3-Math.cos(a)*r*.75,{color:'#7b6a52',width:7});else for(const [a,b] of [[-.5,0],[.1,-.35],[.45,.1],[-.1,.4],[.2,.05]])g.circle(x+a*r,y+b*r,r*.1,{fill:i===6?'#6d5f5c':'#322d2a'})}
}
})()
