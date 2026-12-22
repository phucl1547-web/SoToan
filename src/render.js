import {geometry,makeGeo} from './geo.js'
import {graph} from './math.js'
import {handles} from './smooth.js'
import {canvas,load,img,evict} from './files.js'
import {points} from './pack.js'
import {pattern,tips,tipSize,touches} from './figures.js'
import {covers} from './sketch.js'
export function textObj(text,x,y,size=26,color='#183750',bold=false){
  const c=canvas(2,2).getContext('2d');c.font=(bold?'600 ':'')+size+'px "Segoe UI",system-ui,sans-serif'
  const lines=text.split('\n')
  return {kind:'text',text,x,y,size,bold,color,w:Math.max(16,...lines.map(l=>c.measureText(l).width))+2,h:size*1.4*lines.length}
}
export const blank=(paper='dots')=>({paper,w:1000,h:1294,objs:[]})
export function samples(){
  const p=blank('dots'),q=blank('white')
  const a=makeGeo('pyr4',95,205,405)
  a.yaw=.34;a.pitch=-.41;a.labels=true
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
// Several objects selected together act as one: {kind:'group',items}. A group is never stored in a page.
export const parts=o=>o.kind==='group'?o.items:[o]
export function bounds(o){
  if(o.q||o.kind!=='stroke'&&o.kind!=='group')return o
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  if(o.kind==='group')for(const q of o.items.map(bounds)){l=Math.min(l,q.x);r=Math.max(r,q.x+q.w);t=Math.min(t,q.y);b=Math.max(b,q.y+q.h)}
  else   for(const [x,y] of o.pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return {x:l,y:t,w:Math.max(r-l,1),h:Math.max(b-t,1)}
}
// Put o where `from` (its earlier copy) was, scaled by k about (x0,y0), then moved by (dx,dy)
export function transform(o,from,dx,dy,k=1,x0=0,y0=0){
  if(o.kind==='group'){o.items.forEach((q,i)=>transform(q,from.items[i],dx,dy,k,x0,y0));return}
  const X=x=>x0+(x-x0)*k+dx,Y=y=>y0+(y-y0)*k+dy
  if(o.kind==='stroke'&&!o.q){o.pts=from.pts.map(([x,y,p])=>[X(x),Y(y),p]);o.size=from.size*k}
  else{
    o.x=X(from.x);o.y=Y(from.y);o.w=from.w*k;o.h=from.h*k
    if(from.size)o.size=from.size*k
    if(from.pen)o.pen=from.pen*k
  }
}
export function hit(o,x,y,pad=7){
  const b=bounds(o)
  if(x<b.x-pad||y<b.y-pad||x>b.x+b.w+pad||y>b.y+b.h+pad)return false
  if(o.kind==='geo'&&o.size)return touches(o,x,y,pad)
  if(o.type==='sketch')return covers(o,x,y,pad)
  if(o.kind!=='stroke')return true
  const p=points(o)
  return p.some(([a,b],i)=>{
    const [u,v]=p[i-1]||[a,b],dx=u-a,dy=v-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(x-a-t*dx,y-b-t*dy)<=pad+o.size/2
  })
}
// Dashes are drawn piece by piece as the width changes, so each piece must know how far along it starts
function span({pts:p,smooth,crisp},i){
  const [a,b]=p[i-1],[x,y]=p[i],chord=Math.hypot(x-a,y-b)
  if(!smooth)return chord
  const [q,r,s,t]=handles(p,i,!!crisp)
  return (chord+Math.hypot(q-a,r-b)+Math.hypot(s-q,t-r)+Math.hypot(x-s,y-t))/2
}
// Extend run, the distance from the start of the stroke to each point, to cover the first n points
export function measure(o,run,n){for(let i=run.length;i<n;i++)run.push(run[i-1]+span(o,i));return run}
// `ease` lets neighbouring pieces whose widths differ by less than that share one path, which is much faster
export function ink(c,o,start=0,end=Infinity,run=null,ease=0){
  if(o.q)o={...o,q:null,pts:points(o)}
  const p=o.pts,to=i=>o.smooth?c.bezierCurveTo(...handles(p,i,!!o.crisp),p[i][0],p[i][1]):c.lineTo(p[i][0],p[i][1])
  const dashes=pattern(o),from=Math.max(1,start)
  c.save();c.strokeStyle=c.fillStyle=o.color;c.lineCap='round';c.lineJoin='round'
  if(dashes)c.setLineDash(dashes)
  if(o.marker){c.globalAlpha=.38;c.globalCompositeOperation='multiply'}
  if(p.length===1){c.beginPath();c.arc(p[0][0],p[0][1],o.size/2,0,7);c.fill()}
  else if(o.tip){
    const [a,b]=tips(c,o,p[0],p.at(-1))
    c.beginPath();c.lineWidth=o.size;c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
  }else if(o.marker||o.line){
    c.beginPath();c.lineWidth=o.size;c.moveTo(p[0][0],p[0][1])
    for(let i=1;i<p.length;i++)to(i)
    c.stroke()
  }else{
    let open=0
    let at=dashes?(run||measure(o,[0],from))[from-1]:0
    for(let i=from;i<Math.min(p.length,end);i++){
      const [x,y,s]=p[i-1],t=p[i][2]
      if(dashes){c.lineDashOffset=at%dashes.reduce((a,b)=>a+b);at+=span(o,i)}
      const width=o.size*((s+t)*.5||1)
      if(open&&Math.abs(width-open)<ease){to(i);continue}
      if(open)c.stroke()
      c.beginPath();c.lineWidth=width;c.moveTo(x,y);to(i)
      if(ease&&!dashes)open=width;else c.stroke()
    }
    if(open)c.stroke()
  }
  c.restore()
}
export function object(c,o,sel=false,picks=[]){
  if(o.kind==='group'){for(const q of o.items)object(c,q);return}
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
// How far an object may draw outside its frame: ink has width and curves bulge, figures carry names
// (the padding also covers the smallest mark, see region)
export const spill=o=>o.kind==='stroke'?o.size+Math.min(60,.1*Math.max(o.w||0,o.h||0))+(o.tip?tipSize(o):0):o.kind==='geo'?45+(o.size||0):8
export const frame=o=>{const m=spill(o);return {x:o.x-m,y:o.y-m,w:o.w+2*m,h:o.h+2*m}}
export const meets=(o,a)=>{const m=spill(o)+(a.scale?2.5/a.scale:0);return o.x-m<a.x+a.w&&o.x+o.w+m>a.x&&o.y-m<a.y+a.h&&o.y+o.h+m>a.y}
// From far away a stroke is a pixel wide, and one plain line through a few of its points looks the same
function distant(c,o,ratio){
  const {q,x,y,w,h}=o,k=q instanceof Uint16Array?1/65535:1,n=q.length,gap=1.5/ratio
  let sum=0,a=Infinity,b=Infinity
  c.save();c.strokeStyle=o.color;c.lineCap=c.lineJoin='round';c.beginPath()
  for(let j=0;j<n;j+=3){
    const u=x+q[j]*k*w,v=y+q[j+1]*k*h;sum+=q[j+2]
    if(j&&j<n-3&&Math.abs(u-a)+Math.abs(v-b)<gap)continue
    c.lineTo(u,v);a=u;b=v
  }
  if(n===3)c.lineTo(a+.01,b)
  const dashes=pattern(o);if(dashes)c.setLineDash(dashes)
  c.lineWidth=Math.max(o.size*sum*k*6/n,.8/ratio);c.stroke();c.restore()
}
// Paper ruling over any area; it thins out when zoomed away so it never turns grey
function ruling(c,paper,{x,y,w,h,scale}){
  if(paper==='white')return
  const px=1/scale;let step=paper==='lines'?40:25;while(step*scale<14)step*=2
  const first=v=>Math.ceil((v-px)/step)*step
  if(paper==='dots'){
    c.fillStyle='#ccdadd'
    for(let X=first(x);X<x+w+px;X+=step)for(let Y=first(y);Y<y+h+px;Y+=step)c.fillRect(X-px,Y-px,2*px,2*px)
    return
  }
  c.strokeStyle='#c7ddea';c.lineWidth=.85*px;c.beginPath()
  for(let Y=first(y);Y<y+h+px;Y+=step){c.moveTo(x-px,Y);c.lineTo(x+w+px,Y)}
  if(paper==='grid')for(let X=first(x);X<x+w+px;X+=step){c.moveTo(X,y-px);c.lineTo(X,y+h+px)}
  c.stroke()
}
// One area of an endless board, {x,y,w,h} at `ratio` device pixels a unit: only what lies in it is drawn
export function region(c,p,a,skip=null){
  const hidden=new Set(skip?parts(skip):[])
  c.save();c.fillStyle='#ffffff';c.fillRect(a.x,a.y,a.w,a.h);ruling(c,p.paper,a)
  for(const o of p.objs){
    if(!meets(o,a)||hidden.has(o))continue
    if(Math.max(o.w,o.h)*a.ratio<2){
      // Too small to see: leave a mark, so the overview still shows where things are
      const m=4.5/a.scale;c.fillStyle=o.color;c.fillRect(o.x+(o.w-m)/2,o.y+(o.h-m)/2,m,m);continue
    }
    if(o.q&&!o.marker&&!o.tip&&o.size*a.ratio<2)distant(c,o,a.ratio)
    else if(o.img&&!img(o.img)){c.fillStyle='#edf1f2';c.fillRect(o.x,o.y,o.w,o.h)}
    else if(o.kind==='stroke')ink(c,o,0,Infinity,null,easing(a.ratio))
    else object(c,o)
  }
  c.restore()
}
export const easing=ratio=>.15/ratio
// All that is drawn on a board, and the square tiles of it that are not empty
export function extent(p,margin=30){
  const b=bounds({kind:'group',items:p.objs.map(frame)})
  return {x:b.x-margin,y:b.y-margin,w:b.w+2*margin,h:b.h+2*margin}
}
export function tiles(p,a,size=1000){
  const out=[]
  for(let y=a.y;y<a.y+a.h;y+=size)for(let x=a.x;x<a.x+a.w;x+=size){
    const t={x,y,w:Math.min(size,a.x+a.w-x),h:Math.min(size,a.y+a.h-y)}
    if(p.objs.some(o=>meets(o,t)))out.push(t)
  }
  return out
}
export async function renderArea(p,a,scale){
  for(const o of p.objs)if(o.img&&meets(o,a))await load(o.img,o.w*scale)
  const el=canvas(a.w*scale,a.h*scale),c=el.getContext('2d')
  c.scale(scale,scale);c.translate(-a.x,-a.y);region(c,{...p,paper:'white'},{...a,ratio:scale,scale});evict();return el
}
export function sheet(c,p,skip=null){
  const {paper,w,h}=p,hidden=new Set(skip?parts(skip):[])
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
  for(const o of p.objs)if(!hidden.has(o))object(c,o)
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
