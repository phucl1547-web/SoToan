// Các cạnh là bội nguyên của đơn vị 1 cm. Xếp không hở nên số vật bằng tỉ số độ dài,
// diện tích hoặc thể tích. Hình chiếu song song giữ cùng tỉ lệ trên các cạnh cùng hướng.
;(()=>{
const {C,num,clamp}=kit
const unit=['','cm','cm²','cm³'],pieces=['','đoạn','ô vuông','khối lập phương']
const modes=['Hỗn hợp','Độ dài','Diện tích','Thể tích'],keys=['','length','area','volume'],max=[0,24,144,512]
const count=sides=>sides.reduce((p,a)=>p*a,1)
const error=(guess,n)=>100*(guess-n)/n
const points=(guess,n)=>Math.max(0,Math.round(100-Math.abs(error(guess,n))))
// Dùng hạt giống 16 bit để giữ nguyên chuỗi câu hỏi sau khi mở lại vở.
function next(m,max){
  m.seed=(25173*m.seed+13849)%65536
  return Math.floor(max*m.seed/65536)
}
function question(m,v){
  const d=v.mode||(m.round%3+1)
  m.sides=Array.from({length:d},()=>d===1?5+next(m,20):d===2?3+next(m,10):2+next(m,7))
  m.answer=0
}
function submit(m,v){
  if(m.answer)return
  const n=count(m.sides)
  m.answer=v[keys[m.sides.length]]
  m.score+=points(m.answer,n);m.round++
}
function model(v){
  const m={seed:62,sides:[],round:0,score:0,answer:0,count,
    read(v){
      const d=this.sides.length,n=count(this.sides),a=this.answer
      const rows=[['Đại lượng',modes[d]],['Một mẫu',1,unit[d]],['Đã trả lời',this.round,'câu'],['Tổng điểm',this.score,'điểm'],
        ['Ước lượng',a||v[keys[d]],pieces[d]]]
      if(a)rows.push(...this.sides.map((s,i)=>[['Chiều dài','Chiều rộng','Chiều cao'][i],s,'cm']),
        [modes[d]+' hình lớn',n,unit[d]],['Đáp án',n,pieces[d]],['Sai lệch',a-n,pieces[d]],['Sai số tuyệt đối',Math.abs(a-n),pieces[d]],
        ['Sai lệch tương đối',error(a,n),'%'],['Điểm câu này',points(a,n),'điểm'])
      return rows
    }}
  question(m,v);return m
}
const controls=[
  {k:'mode',name:'Dạng câu hỏi',of:modes.map((s,i)=>[i,s]),at:0,show:(v,m)=>!m.answer},
  ...[-1,1].map(s=>({name:s<0?'Giảm 1':'Tăng 1',show:(v,m)=>!m.answer,do:(m,v)=>{
    const d=m.sides.length,k=keys[d];v[k]=clamp(v[k]+s,1,max[d])
  }})),
  ...[1,2,3].map(d=>({k:keys[d],name:'Số '+pieces[d]+' ước lượng',min:1,max:max[d],step:1,at:[0,10,36,100][d],
    show:(v,m)=>!m.answer&&m.sides.length===d,full:true})),
  {name:'Trả lời',do:submit,main:true,full:true,show:(v,m)=>!m.answer},
  {name:'Câu tiếp theo',do:question,main:true,show:(v,m)=>!!m.answer&&m.round<6},
  {name:'Chơi lại',do:(m,v)=>{const seed=m.seed;Object.assign(m,model(v),{seed});question(m,v)},show:(v,m)=>!!m.answer},
  {text:m=>m.answer?(m.round===6?'Kết thúc lượt chơi. Bạn được '+num(m.score)+' trên 600 điểm. ':'')+
    'Mỗi câu tối đa 100 điểm. Trừ một điểm cho mỗi phần trăm sai lệch, làm tròn tới đơn vị. Điểm thấp nhất là 0.':
    'So sánh từng cạnh với mẫu, rồi nhân các số ước lượng. Một lượt có 6 câu.'}
]
// Mỗi mặt có hai vectơ cạnh. Sau khi trả lời, chia mặt theo đúng số hàng và cột.
function face(g,o,u,v,a,b,fill,grid){
  const p=(i,j)=>[o[0]+i*u[0]+j*v[0],o[1]+i*u[1]+j*v[1]]
  g.path([o,p(a,0),p(a,b),p(0,b)],{fill,color:C.ink,width:1.8,close:true})
  if(grid){
    for(let i=1;i<a;i++)g.line(...p(i,0),...p(i,b),{color:C.soft,width:1})
    for(let j=1;j<b;j++)g.line(...p(0,j),...p(a,j),{color:C.soft,width:1})
  }
}
function shape(g,x,y,scale,sides,grid){
  const [a,b,c]=sides,k=scale
  if(!b){
    g.line(x-a*k/2,y,x+a*k/2,y,{color:C.blue,width:6})
    for(let i=0;i<=a;i++)if(grid||!i||i===a)g.line(x+(i-a/2)*k,y-10,x+(i-a/2)*k,y+10,{color:C.ink})
  }else if(!c){
    face(g,[x-a*k/2,y-b*k/2],[k,0],[0,k],a,b,C.sky,grid)
  }else{
    const u=[.866*k,.5*k],v=[-.866*k,.5*k],z=[0,k]
    const top=[x-(a-b)*.433*k,y-((a+b)*.5+c)*k/2]
    face(g,top,u,v,a,b,C.sky,grid)
    face(g,[top[0]+u[0]*a,top[1]+u[1]*a],v,z,b,c,C.ground,grid)
    face(g,[top[0]+v[0]*b,top[1]+v[1]*b],u,z,a,c,C.faint,grid)
  }
}
function draw(g,m,v){
  const w=g.w,h=g.h,d=m.sides.length,[a,b,c]=m.sides,show=!!m.answer,n=count(m.sides)
  const center=(s,y,o)=>g.text(s,w/2,y,{align:'center',...o})
  g.text('Câu '+(m.round+(!show?1:0))+'/6   ·   '+modes[d],14,18,{bold:true,color:C.green})
  g.text(num(m.score)+' điểm',w-14,18,{align:'right',bold:true})
  center('Cần bao nhiêu '+pieces[d]+' nhỏ để ghép kín hình lớn?',49,{bold:true,size:16,max:w-24})
  const low=h-93,Y=(low+74)/2,span=low-83
  const W=c?.866*(a+b):a,H=c?(a+b)/2+c:b||1
  const scale=Math.min(w*.61/W,span/H,w*.17/(c?1.732:1))
  g.rect(12,72,w*.25,low-67,{fill:C.wash,r:10})
  const left=12+w*.125
  g.text('Mẫu',left,90,{align:'center',bold:true})
  shape(g,left,Y,scale,Array(d).fill(1),false)
  g.text('1 '+unit[d],left,low-12,{align:'center'})
  shape(g,w*.64,Y,scale,m.sides,show)
  if(show){
    const diff=m.answer-n,p=error(m.answer,n)
    const measure=d===1?'Độ dài '+n+' cm':m.sides.join(' × ')+' = '+n+' '+unit[d]
    center(measure+'     ·     Cần '+n+' '+pieces[d],h-67,{bold:true,size:16})
    center('Bạn đoán '+m.answer+'    ·    '+(diff?'Ước lượng '+(diff>0?'thừa ':'thiếu ')+Math.abs(diff)+' ('+num(Math.abs(p),1)+' %)':'Chính xác (0 %)'),h-40)
    center('+'+points(m.answer,n)+' điểm'+(m.round===6?'    ·    Tổng '+m.score+'/600':''),h-15,{color:C.green,bold:true})
  }else{
    center('Ước lượng của bạn',h-57,{color:C.soft})
    center(num(v[keys[d]])+' '+pieces[d],h-27,{bold:true,color:C.blue,size:21})
  }
}
own({slug:'estimation',version:'1.0.0',screens:[{name:'Ước lượng',controls,model,draw,part:59,
  keep:['seed','sides','round','score','answer'],changed(m,v,k){if(k==='mode'&&!m.answer)question(m,v)}
}]})
})()
