import {geometry,makeGeo} from './geo.js'
import {graph} from './math.js'
import {handles} from './smooth.js'
import {canvas,load,img,evict} from './files.js'
export function textObj(text,x,y,size=26,color='#183750',bold=false){
  const c=canvas(2,2).getContext('2d');c.font=(bold?'600 ':'')+size+'px "Segoe UI",system-ui,sans-serif'
  const lines=text.split('\n')
  return {kind:'text',text,x,y,size,bold,color,w:Math.max(16,...lines.map(l=>c.measureText(l).width))+2,h:size*1.4*lines.length}
}
export const blank=(paper='dots')=>({paper,w:1000,h:1294,objs:[]})
export function samples(){
  const p=blank('dots'),q=blank('white')
  const a=makeGeo('pyr4',95,205,405)
  a.yaw=.34;a.pitch=-.41
  a.aux=[{mode:'mid',ids:[4,0],name:'M'},{mode:'mid',ids:[4,1],name:'N'},{mode:'join',ids:[5,6]}]
  p.objs=[textObj('01     /     HÌNH HỌC KHÔNG GIAN',78,56,17,'#087664',true),
    textObj('Đường trung bình trong hình chóp',76,93,40,'#182f41',true),
    textObj('Cho hình chóp S.ABCD. Gọi M, N lần lượt là trung điểm của SA và SB.',78,165,23),
    a,textObj('Bài toán',570,291,24,'#097664',true),
    textObj('Chứng minh MN ∥ (ABCD).\nTính MN khi AB = 8 cm.',570,336,23),
    textObj('Gợi ý',570,445,22,'#cc5f43',true),textObj('Xét tam giác SAB.',570,487,23),
    textObj('Lời giải',78,654,25,'#097664',true)]
  q.objs=[textObj('02     /     ĐỒ THỊ',78,56,17,'#087664',true),textObj('Giao điểm của hai đồ thị',76,93,40,'#182f41',true),textObj('Tìm tọa độ các điểm chung của parabol và đường thẳng.',78,165,23),
    {kind:'graph',expr:'x^2 - 2x - 3; x + 1',range:7,x:116,y:227,w:766,h:590,color:'#2965bc'},textObj('Lời giải',78,865,25,'#097664',true)]
  return [p,q]
}
export function bounds(o){
  if(o.kind!=='stroke')return o
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of o.pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return {x:l,y:t,w:Math.max(r-l,1),h:Math.max(b-t,1)}
}
export function move(o,dx,dy){
  if(o.kind==='stroke')for(const p of o.pts){p[0]+=dx;p[1]+=dy}
  else{o.x+=dx;o.y+=dy}
}
export function hit(o,x,y,pad=7){
  const b=bounds(o)
  if(x<b.x-pad||y<b.y-pad||x>b.x+b.w+pad||y>b.y+b.h+pad)return false
  if(o.kind!=='stroke')return true
  return o.pts.some(([a,b],i)=>{
    const [u,v]=o.pts[i-1]||[a,b],dx=u-a,dy=v-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(x-a-t*dx,y-b-t*dy)<=pad+o.size/2
  })
}
export function ink(c,o,start=0,end=Infinity){
  const p=o.pts,to=i=>o.smooth?c.bezierCurveTo(...handles(p,i,!!o.crisp),p[i][0],p[i][1]):c.lineTo(p[i][0],p[i][1])
  c.save();c.strokeStyle=c.fillStyle=o.color;c.lineCap='round';c.lineJoin='round'
  if(o.marker){c.globalAlpha=.38;c.globalCompositeOperation='multiply'}
  if(p.length===1){c.beginPath();c.arc(p[0][0],p[0][1],o.size/2,0,7);c.fill()}
  else if(o.marker||o.line){
    c.beginPath();c.lineWidth=o.size;c.moveTo(p[0][0],p[0][1])
    for(let i=1;i<p.length;i++)to(i)
    c.stroke()
  }else{
    for(let i=Math.max(1,start);i<Math.min(p.length,end);i++){
      const [x,y,s]=p[i-1],t=p[i][2]
      c.beginPath();c.lineWidth=o.size*((s+t)*.5||1);c.moveTo(x,y);to(i);c.stroke()
    }
  }
  c.restore()
}
export function object(c,o,sel=false,picks=[]){
  if(o.kind==='stroke'){ink(c,o);return}
  c.save();c.translate(o.x,o.y)
  if(o.kind==='geo')geometry(c,o,sel,picks)
  if(o.kind==='graph')graph(c,o)
  if(o.kind==='text'){
    c.fillStyle=o.color;c.textBaseline='top';c.font=(o.bold?'600 ':'')+o.size+'px "Segoe UI",system-ui,sans-serif'
    o.text.split('\n').forEach((l,i)=>c.fillText(l,0,i*o.size*1.4))
  }
  if(o.img&&img(o.img))c.drawImage(img(o.img),0,0,o.w,o.h)
  c.restore()
}
export function sheet(c,p,skip=null){
  const {paper,w,h}=p
  c.save();c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
  if(p.bg&&img(p.bg))c.drawImage(img(p.bg),0,0,w,h)
  if(paper==='dots'){
    c.fillStyle='#ccdadd'
    for(let x=25;x<w;x+=25)for(let y=25;y<h;y+=25)c.fillRect(x-1,y-1,2,2)
  }else if(paper!=='white'){
    c.strokeStyle='#c7ddea';c.lineWidth=.85;c.beginPath()
    for(let y=40;y<h;y+=paper==='lines'?40:25){c.moveTo(0,y);c.lineTo(w,y)}
    if(paper==='grid')for(let x=25;x<w;x+=25){c.moveTo(x,0);c.lineTo(x,h)}
    c.stroke()
  }
  for(const o of p.objs)if(o!==skip)object(c,o)
  c.restore()
}
export async function prepare(p){
  for(const id of [p.bg,...p.objs.map(o=>o.img)].filter(Boolean))await load(id)
}
export async function render(p,scale=Math.min(2,3200/p.h)){
  await prepare(p)
  const el=canvas(p.w*scale,p.h*scale),c=el.getContext('2d')
  c.scale(scale,scale);sheet(c,p);evict();return el
}
