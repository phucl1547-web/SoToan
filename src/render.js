import {upright,lying} from './orient.js'
import {geometry,makeGeo,thickness,view} from './geo.js'
import {graph} from './math.js'
import {handles} from './smooth.js'
import {canvas,load,sharp,img,evict,loadPdfSharp} from './files.js'
import {each} from './runs.js'
import {points,pack} from './pack.js'
import {pattern,tips,tipSize,touches} from './figures.js'
import {covers} from './sketch.js'
import {graphite,shade} from './pencil.js'
import {lifted,strip} from './tape.js'
import {dark,base,tone,paint,surface,onGround,stain} from './ground.js'
export function textObj(text,x,y,size=26,color='#183750',bold=false){
  const c=canvas(2,2).getContext('2d');c.font=(bold?'600 ':'')+size+'px "Segoe UI",system-ui,sans-serif'
  const lines=text.split('\n')
  return {kind:'text',text,x,y,size,bold,color,w:Math.max(16,...lines.map(l=>c.measureText(l).width))+2,h:size*1.4*lines.length}
}
// How far apart the ruling is, in page units (a page is 1000 wide, like 210 mm). `rule` is a factor that a page
// may carry, so the size chosen stays when lines become squares
export const spacing=p=>(p.paper==='lines'?40:25)*(p.rule||1)
export const blank=(paper='dots',rule=1,lie=false)=>({paper,...lie?lying:upright,objs:[],...rule&&Math.abs(rule-1)>.002&&{rule}})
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
export const spin=([x,y],[u,v],a)=>{const c=Math.cos(a),s=Math.sin(a);return [u+(x-u)*c-(y-v)*s,v+(x-u)*s+(y-v)*c]}
const middle=o=>[o.x+o.w/2,o.y+o.h/2]
// The frame of a list of points is asked for again and again: by the eraser, the selection and every repair of the
// page. Points on a page are only ever replaced as a whole; the length and both ends tell a stroke still growing.
const boxes=new WeakMap()
function boxOf(p){
  const n=p.length,had=boxes.get(p);if(had&&had.n===n&&had.a===p[0]&&had.z===p[n-1])return had
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(let i=0;i<n;i++){const q=p[i],x=q[0],y=q[1];if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
  const box={n,a:p[0],z:p[n-1],l,t,r,b};boxes.set(p,box);return box
}
export function bounds(o){
  if(o.angle){
    const c=Math.abs(Math.cos(o.angle)),s=Math.abs(Math.sin(o.angle)),w=o.w*c+o.h*s,h=o.w*s+o.h*c
    return {x:o.x+(o.w-w)/2,y:o.y+(o.h-h)/2,w,h}
  }
  if(o.q||o.kind!=='stroke'&&o.kind!=='group')return o
  if(o.kind==='stroke'){const {l,t,r,b}=boxOf(o.pts);return {x:l,y:t,w:Math.max(r-l,1),h:Math.max(b-t,1)}}
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const q of o.items.map(bounds)){l=Math.min(l,q.x);r=Math.max(r,q.x+q.w);t=Math.min(t,q.y);b=Math.max(b,q.y+q.h)}
  return {x:l,y:t,w:Math.max(r-l,1),h:Math.max(b-t,1)}
}
// Put o where `from` (its earlier copy) was, scaled by k about (x0,y0), then moved by (dx,dy).
// Lines keep their width, so ink looks the same whatever was enlarged; `thick` scales it. Letters grow,
// and so does the highlighter, which has to cover them.
export function transform(o,from,dx,dy,k=1,x0=0,y0=0,thick=1){
  if(o.kind==='group'){o.items.forEach((q,i)=>transform(q,from.items[i],dx,dy,k,x0,y0,thick));return}
  const X=x=>x0+(x-x0)*k+dx,Y=y=>y0+(y-y0)*k+dy
  if(from.inkSource){
    const src=from.inkSource
    o.inkSource={...src,size:src.size*thick,pts:src.pts.map(([x,y,p])=>[X(x),Y(y),p])}
  }
  if(o.kind==='stroke'&&!o.q){o.pts=from.pts.map(([x,y,p])=>[X(x),Y(y),p]);o.size=from.size*(from.marker?k:thick)}
  else{
    o.x=X(from.x);o.y=Y(from.y);o.w=from.w*k;o.h=from.h*k
    if(from.size)o.size=from.size*(from.kind==='text'||from.marker?k:thick)
    else if(from.kind==='geo'&&(from.pen||k!==thick))o.pen=thickness(from)*thick
  }
}
// Turn a copy of `from` by angle a about (u,v). What is made of points is turned point by point;
// frames of text, pictures, graphs and round shapes keep an angle instead.
export function turn(o,from,a,u,v){
  if(o.kind==='group'){o.items.forEach((q,i)=>turn(q,from.items[i],a,u,v));return}
  const go=p=>spin(p,[u,v],a)
  if(o.kind==='stroke'){
    const pts=points(from).map(([x,y,p])=>[...go([x,y]),p])
    if(from.q){const {q,x,y,w,h,...rest}=from;Object.assign(o,pack({...rest,pts}))}
    else o.pts=pts
    if(from.inkSource)o.inkSource={...from.inkSource,pts:from.inkSource.pts.map(([x,y,p])=>[...go([x,y]),p])}
    return
  }
  const [cx,cy]=go(middle(from))
  if(o.kind==='geo'&&!from.solid&&from.pts.length>1){
    // The frame follows the corners and keeps its margin
    const at=from.pts.map(([x,y])=>[from.x+x*from.w,from.y+y*from.h]),box=p=>[0,1].flatMap(k=>[Math.min(...p.map(q=>q[k])),Math.max(...p.map(q=>q[k]))])
    const [l,r,t,b]=box(at),m=Math.max(0,Math.min(l-from.x,from.x+from.w-r,t-from.y,from.y+from.h-b)),p=at.map(go),[L,R,T,B]=box(p)
    if(!from.size)o.pen=thickness(from)
    o.x=L-m;o.y=T-m;o.w=Math.max(1,R-L+2*m);o.h=Math.max(1,B-T+2*m);o.pts=p.map(([x,y])=>[(x-o.x)/o.w,(y-o.y)/o.h]);return
  }
  o.x=cx-from.w/2;o.y=cy-from.h/2
  if(o.kind==='geo'&&from.solid&&from.type!=='sphere'){
    const rot=view(from),c=Math.cos(a),s=Math.sin(a);delete o.raw
    o.pts=from.pts.map(p=>{const [x,y,z]=rot.map(r=>r[0]*p[0]+r[1]*p[1]+r[2]*p[2]),X=x*c-y*s,Y=x*s+y*c;return [0,1,2].map(k=>rot[0][k]*X+rot[1][k]*Y+rot[2][k]*z)})
  }else if(o.type!=='circle'){
    o.angle=Math.atan2(Math.sin((from.angle||0)+a),Math.cos((from.angle||0)+a));if(Math.abs(o.angle)<1e-6)delete o.angle
  }
}
export function inFrame(o,x,y,pad=0){
  if(o.angle)[x,y]=spin([x,y],middle(o),-o.angle)
  return x>=o.x-pad&&y>=o.y-pad&&x<=o.x+o.w+pad&&y<=o.y+o.h+pad
}
export function hit(o,x,y,pad=7){
  // An open strip is only its edge: what it uncovers can be reached
  if(o.kind==='tape')return inFrame(o,x,y,pad)&&!(lifted(o)&&inFrame(o,x,y,-pad))
  if(o.angle){[x,y]=spin([x,y],middle(o),-o.angle);o={...o,angle:0}}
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
// Ink whose width changes along the way, as filled shapes: between two samples of the curve the outline runs
// straight from one width to the next. Every piece turns the same way round, so where they overlap nothing cancels.
function quill(c,o,p,from,end){
  const wide=i=>Math.max(.15,o.size*(p[i][2]||1)/2),dot=(x,y,r)=>{c.moveTo(x+r,y);c.arc(x,y,r,0,7)}
  c.beginPath();if(from===1)dot(p[0][0],p[0][1],wide(0))
  for(let i=from;i<Math.min(p.length,end);i++){
    const [a,b]=p[i-1],[u,v]=p[i],r=wide(i-1),s=wide(i),l=Math.hypot(u-a,v-b),h=o.smooth?handles(p,i,!!o.crisp):null
    const side=(x,y)=>{const d=Math.hypot(x,y);return d>1e-6?[-y/d,x/d]:null},whole=side(u-a,v-b)||[0,1]
    let x=a,y=b,q=r,m=h&&side(h[0]-a,h[1]-b)||whole,n=1
    if(h){
      // Short enough steps that the outside of a bend, which is the longer way round, still looks round
      const M=side(u-h[2],v-h[3])||whole,bend=Math.acos(Math.max(-1,Math.min(1,m[0]*M[0]+m[1]*M[1])))
      n=Math.min(20,Math.max(1,Math.ceil(l/3),Math.ceil(Math.sqrt(bend*(bend*Math.max(r,s)+l)*3))))
    }
    for(let k=1;k<=n;k++){
      const t=k/n,w=1-t,A=w*w*w,B=3*w*w*t,C=3*w*t*t,D=t*t*t
      const X=k===n?u:A*a+B*h[0]+C*h[2]+D*u,Y=k===n?v:A*b+B*h[1]+C*h[3]+D*v,Q=r+(s-r)*t
      const M=h&&side(w*w*(h[0]-a)+2*w*t*(h[2]-h[0])+t*t*(u-h[2]),w*w*(h[1]-b)+2*w*t*(h[3]-h[1])+t*t*(v-h[3]))||whole
      const g=X-x,j=Y-y;let e=m,f=M
      // In a bend tighter than the pen is wide the inner side would run backwards
      if((X-M[0]*Q-x+m[0]*q)*g+(Y-M[1]*Q-y+m[1]*q)*j<=0||(X+M[0]*Q-x-m[0]*q)*g+(Y+M[1]*Q-y-m[1]*q)*j<=0){e=f=side(g,j)||whole;dot(x,y,q);dot(X,Y,Q)}
      c.moveTo(x-e[0]*q,y-e[1]*q);c.lineTo(X-f[0]*Q,Y-f[1]*Q);c.lineTo(X+f[0]*Q,Y+f[1]*Q);c.lineTo(x+e[0]*q,y+e[1]*q);c.closePath()
      x=X;y=Y;q=Q;m=M
    }
    // One fill a piece: long paths take longer, and this way the ink looks the same while it is written
    dot(u,v,s);c.fill();c.beginPath()
  }
}
// How much wider an outline makes a stroke
export const rimmed=o=>o.rim?5:0
export function ink(c,o,start=0,end=Infinity,run=null,ease=0){
  if(o.q)o={...o,q:null,pts:points(o)}
  const p=o.pts,to=i=>o.smooth?c.bezierCurveTo(...handles(p,i,!!o.crisp),p[i][0],p[i][1]):c.lineTo(p[i][0],p[i][1])
  const dashes=pattern(o),from=Math.max(1,start)
  c.save();c.strokeStyle=c.fillStyle=o.marker?tone(o.color):o.bare?o.color:paint(c,o.color);c.lineCap='round';c.lineJoin='round'
  if(dashes){c.setLineDash(dashes);c.lineDashOffset=o.phase||0}
  // The outline goes below what is there, so a stroke drawn piece by piece never covers its own core
  if(o.rim)ink(c,{...o,rim:null,color:o.rim,size:o.size+rimmed(o),under:true},start,end,run,ease)
  if(o.under)c.globalCompositeOperation='destination-over'
  // Multiplying would leave nothing to see on a dark board
  // Highlights that merge keep the darker of the two where they meet, or the lighter one on a dark board, so going
  // over something again leaves it as it is, and ink below stays crisp. That needs the paper below: on a canvas of
  // its own (`loose`) such a stroke is only see-through. While it is written the browser does that (`flat`).
  if(o.merge&&!c.loose){c.strokeStyle=c.fillStyle=stain(o.color);c.globalCompositeOperation=dark()?'lighten':'darken'}
  else if(o.marker&&!c.flat){c.globalAlpha=.38;if(!dark())c.globalCompositeOperation='multiply'}
  if(o.lead!==undefined)graphite(c,o,p,from,end,to,tone(o.color),base())
  else if(p.length===1){c.beginPath();c.arc(p[0][0],p[0][1],o.size/2,0,7);c.fill()}
  else if(o.tip){
    const [a,b]=tips(c,o,p[0],p.at(-1))
    c.beginPath();c.lineWidth=o.size;c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()
  }else if(o.marker||o.line){
    c.beginPath();c.lineWidth=o.size;c.moveTo(p[from-1][0],p[from-1][1])
    for(let i=from;i<Math.min(p.length,end);i++)to(i)
    c.stroke()
  }else if(o.nib)quill(c,o,p,from,end)
  else{
    let open=0
    // A piece of a dashed stroke goes on where the erased part left off
    const period=dashes&&dashes.reduce((a,b)=>a+b)
    let at=dashes?(o.phase||0)+(run||measure(o,[0],from))[from-1]:0
    for(let i=from;i<Math.min(p.length,end);i++){
      const [x,y,s]=p[i-1],t=p[i][2]
      if(dashes){c.lineDashOffset=at%period;at+=span(o,i)}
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
// Put the pen in the frame of o
export function stand(c,o){
  c.translate(o.x,o.y)
  if(o.angle){c.translate(o.w/2,o.h/2);c.rotate(o.angle);c.translate(-o.w/2,-o.h/2)}
}
// Formulas are pictures in the ink they were made with
const dyed=new WeakMap()
function tinted(im,color){
  let d=dyed.get(im)
  if(d?.color!==color){
    const el=canvas(im.width,im.height),x=el.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,el.width,el.height)
    dyed.set(im,d={color,el})
  }
  return d.el
}
export function object(c,o,sel=false,picks=[]){
  if(o.kind==='group'){for(const q of o.items)object(c,q);return}
  if(o.kind==='stroke'){ink(c,o);return}
  c.save();stand(c,o)
  if(o.kind==='geo')geometry(c,o,sel,picks)
  if(o.kind==='graph')graph(c,o)
  if(o.kind==='tape')strip(c,o,!lifted(o))
  if(o.kind==='text'){
    c.fillStyle=paint(c,o.color);c.textBaseline='top';c.font=(o.bold?'600 ':'')+o.size+'px "Segoe UI",system-ui,sans-serif'
    o.text.split('\n').forEach((l,i)=>c.fillText(l,0,i*o.size*1.4))
  }
  if(o.img&&img(o.img))c.drawImage(o.kind==='formula'&&dark()?tinted(img(o.img),tone(o.color)):img(o.img),0,0,o.w,o.h)
  c.restore()
}
// The strips of a page lie above everything else. On the screen they are elements, see tape.js
export function strips(c,p,all=false){for(const o of p.objs)if(o.kind==='tape'&&(all||!lifted(o))){c.save();stand(c,o);strip(c,o,true);c.restore()}}
// How far an object may draw outside its frame: ink has width and curves bulge, figures carry names
// (the padding also covers the smallest mark, see region)
export const spill=o=>o.kind==='stroke'?o.size+rimmed(o)+Math.min(60,.1*Math.max(o.w||0,o.h||0))+(o.tip?tipSize(o):0):o.kind==='geo'?45+(o.size||0):8
export const frame=o=>{const m=spill(o),b=o.angle?bounds(o):o;return {x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m}}
export const meets=(o,a)=>{const m=spill(o)+(a.scale?2.5/a.scale:0);if(o.angle)o=bounds(o);return o.x-m<a.x+a.w&&o.x+o.w+m>a.x&&o.y-m<a.y+a.h&&o.y+o.h+m>a.y}
// The same for any object, also one that keeps its points unpacked and so has no frame of its own
export const framed=o=>o.kind==='stroke'&&!o.q?{...o,...bounds(o)}:o
// May a stroke of a page reach into an area? A curve bulges at most a quarter of the way between two points
function touchesArea(o,a){
  if(o.kind!=='stroke'||o.q)return meets(framed(o),a)
  const {l,t,r,b}=boxOf(o.pts),m=2*o.size+.36*Math.max(r-l,b-t)+(o.tip?tipSize(o):0)+2
  return l-m<a.x+a.w&&r+m>a.x&&t-m<a.y+a.h&&b+m>a.y
}
// An area that nothing of an object can leave: a curve stays between its points and handles. Close enough to
// repair only that part of the page, see repaint.js
const reaches=new WeakMap()
export function footprint(o){
  if(o.kind==='group')return o.items.map(footprint).reduce(joinAreas)
  if(o.kind!=='stroke')return cover(o)
  const key=o.q||o.pts,had=reaches.get(key);if(had&&had.x===o.x&&had.y===o.y&&had.w===o.w&&had.h===o.h&&had.size===o.size&&had.n===key.length)return had.area
  const p=points(o);let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,wide=1
  const add=(x,y)=>{if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
  p.forEach((q,i)=>{add(q[0],q[1]);if(q[2]>wide)wide=q[2];if(i&&o.smooth){const h=handles(p,i,!!o.crisp);add(h[0],h[1]);add(h[2],h[3])}})
  const m=o.size*wide*.75+2+(o.tip?tipSize(o)+o.size:0),area={x:l-m,y:t-m,w:r-l+2*m,h:b-t+2*m}
  reaches.set(key,{x:o.x,y:o.y,w:o.w,h:o.h,size:o.size,n:key.length,area});return area
}
export const joinAreas=(a,b)=>{const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y}}
export const cover=o=>frame(framed(o))
// From far away a stroke is a pixel wide, and one plain line through a few of its points looks the same
function distant(c,o,ratio){
  const {q,x,y,w,h}=o,k=q instanceof Uint16Array?1/65535:1,n=q.length,gap=1.5/ratio
  let sum=0,a=Infinity,b=Infinity
  c.save();c.strokeStyle=o.lead===undefined||dark()?tone(o.color):shade(o.color,o.lead*.7);c.lineCap=c.lineJoin='round';c.beginPath()
  for(let j=0;j<n;j+=3){
    const u=x+q[j]*k*w,v=y+q[j+1]*k*h;sum+=q[j+2]
    if(j&&j<n-3&&Math.abs(u-a)+Math.abs(v-b)<gap)continue
    c.lineTo(u,v);a=u;b=v
  }
  if(n===3)c.lineTo(a+.01,b)
  const dashes=pattern(o);if(dashes){c.setLineDash(dashes);c.lineDashOffset=o.phase||0}
  c.lineWidth=Math.max(o.size*sum*k*6/n,.8/ratio);c.stroke();c.restore()
}
// Paper ruling over any area; it thins out when zoomed away so it never turns grey
function ruling(c,p,{x,y,w,h,scale}){
  const {paper}=p;if(paper==='white')return
  const px=1/scale;let step=spacing(p);while(step*scale<14)step*=2
  const first=v=>Math.ceil((v-px)/step)*step
  if(paper==='dots'){
    c.fillStyle=dark()?'#ffffff3d':'#ccdadd'
    for(let X=first(x);X<x+w+px;X+=step)for(let Y=first(y);Y<y+h+px;Y+=step)c.fillRect(X-px,Y-px,2*px,2*px)
    return
  }
  c.strokeStyle=dark()?'#ffffff29':'#c7ddea';c.lineWidth=.85*px;c.beginPath()
  for(let Y=first(y);Y<y+h+px;Y+=step){c.moveTo(x-px,Y);c.lineTo(x+w+px,Y)}
  if(paper==='grid')for(let X=first(x);X<x+w+px;X+=step){c.moveTo(X,y-px);c.lineTo(X,y+h+px)}
  c.stroke()
}
// One area of an endless board, {x,y,w,h} at `ratio` device pixels a unit: only what lies in it is drawn
export const region=(c,p,a,skip=null)=>onGround(p.ground,()=>part(c,p,a,skip))
function part(c,p,a,skip){
  const hidden=new Set(skip?parts(skip):[])
  c.save();if(dark())surface(c,a);else{c.fillStyle='#ffffff';c.fillRect(a.x,a.y,a.w,a.h)}ruling(c,p,a)
  each(p,a,o=>{
    if(o.kind!=='tape'&&!hidden.has(o))piece(c,o,a)
  })
  c.restore()
}
// One object of a board as it looks from as far away as `a` is seen
function piece(c,o,a){
  if(!meets(o,a))return
  if(Math.max(o.w,o.h)*a.ratio<2){
    // Too small to see: leave a mark, so the overview still shows where things are
    const m=4.5/a.scale;c.fillStyle=tone(o.color);c.fillRect(o.x+(o.w-m)/2,o.y+(o.h-m)/2,m,m);return
  }
  if(o.q&&!o.marker&&!o.tip&&o.size*a.ratio<2)distant(c,o,a.ratio)
  else if(o.img&&!img(o.img)){c.save();stand(c,o);c.fillStyle=dark()?'#ffffff20':'#edf1f2';c.fillRect(0,0,o.w,o.h);c.restore()}
  else if(o.kind==='stroke')ink(c,o,0,Infinity,null,easing(a.ratio))
  else object(c,o)
}
// A selection of many things on a board, over what region draws of the rest and just like it: drawing thousands
// of strokes in full, seen or not, holds everything up
export function several(c,items,a){for(const o of items)piece(c,framed(o),a)}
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
export async function renderArea(p,a,scale,all=false){
  for(const o of p.objs)if(o.img&&meets(o,a))await load(o.img,o.w*scale)
  const el=canvas(a.w*scale,a.h*scale),c=el.getContext('2d')
  c.scale(scale,scale);c.translate(-a.x,-a.y);region(c,{...p,paper:'white'},{...a,ratio:scale,scale});strips(c,p,all);evict();return el
}
export const sheet=(c,p,skip=null,area=null)=>onGround(null,()=>leaf(c,p,skip,area))
function leaf(c,p,skip,area){
  const {paper,w,h}=p,hidden=new Set(skip?parts(skip):[])
  c.save();c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
  if(p.bg&&img(p.bg))c.drawImage(img(p.bg),0,0,w,h)
  const step=spacing(p)
  if(paper==='dots'){
    c.fillStyle='#ccdadd'
    for(let x=step;x<w;x+=step)for(let y=step;y<h;y+=step)c.fillRect(x-1,y-1,2,2)
  }else if(paper!=='white'){
    c.strokeStyle='#c7ddea';c.lineWidth=.85;c.beginPath()
    for(let y=paper==='lines'?step:step*1.6;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y)}
    if(paper==='grid')for(let x=step;x<w;x+=step){c.moveTo(x,0);c.lineTo(x,h)}
    c.stroke()
  }
  for(const o of p.objs)if(o.kind!=='tape'&&!hidden.has(o)&&(!area||touchesArea(o,area)))object(c,o)
  c.restore()
}
// `ratio`: how many pixels one unit of the page has on the screen. Without it pictures are read in full
export async function prepare(p,ratio=Infinity){
  if(p.bg)await load(p.bg,p.w*ratio)
  for(const o of p.objs)if(o.img)await load(o.img,o.w*ratio)
}
// Is any picture here that should be sharper for that?
export const coarse=(p,ratio)=>!!p.bg&&!!img(p.bg)&&!sharp(p.bg,p.w*ratio)||p.objs.some(o=>o.img&&img(o.img)&&!sharp(o.img,o.w*ratio))
export async function render(p,scale=Math.min(2,3200/p.h)){
  // The picture kept of a PDF page is made for the screen; what leaves the app is drawn anew from the PDF itself
  if(p.pdf&&p.num&&p.w*scale>1280)await loadPdfSharp(p,p.w*scale).catch(()=>{})
  await prepare(p)
  const el=canvas(p.w*scale,p.h*scale),c=el.getContext('2d')
  c.scale(scale,scale);sheet(c,p);strips(c,p);evict();return el
}
// What was written on a page of a PDF, as layers to lay over the original page from the bottom up. Highlights come
// first and by themselves, on white and only as large as they are: blended with the page, print shows through them
// as it does on screen. The rest is a see-through picture of the whole page.
export async function renderOverlay(p,scale=Math.min(2.4,3600/p.h)){
  for(const o of p.objs)if(o.img)await load(o.img)
  const list=p.objs.filter(o=>o.kind!=='tape'),layers=[]
  const layer=(area,blend)=>{const el=canvas(area.w*scale,area.h*scale),c=el.getContext('2d');c.scale(scale,scale);c.translate(-area.x,-area.y);layers.push({el,blend,area});return c}
  onGround(null,()=>{
    for(const merge of [false,true]){
      const marks=list.filter(o=>o.marker&&!!o.merge===merge),area=marks.length&&around(marks,p);if(!area)continue
      const c=layer(area,merge?'Darken':'Multiply');c.fillStyle='#ffffff';c.fillRect(area.x,area.y,area.w,area.h)
      for(const o of marks)ink(c,o)
    }
    if(p.objs.every(o=>o.marker))return
    const c=layer({x:0,y:0,w:p.w,h:p.h}),under=[]
    for(const o of list)if(!o.marker){object(c,o);under.push(framed(o))}else if(under.some(b=>meets(b,inked(o))))glaze(c,o,p,scale)
    strips(c,p)
  })
  evict();return layers
}
// The part of the page that holds these strokes, as wide as they are drawn
const inked=o=>{const b=bounds(o),m=o.size/2+2;return {x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m}}
function around(list,p){
  const all=list.map(inked),x=Math.max(0,Math.floor(Math.min(...all.map(b=>b.x)))),y=Math.max(0,Math.floor(Math.min(...all.map(b=>b.y))))
  const w=Math.min(p.w,Math.ceil(Math.max(...all.map(b=>b.x+b.w))))-x,h=Math.min(p.h,Math.ceil(Math.max(...all.map(b=>b.y+b.h))))-y
  return w>0&&h>0?{x,y,w,h}:null
}
// A highlight over what was drawn before it on a see-through layer colours only that, and nothing beside it
function glaze(c,o,p,scale){
  const a=around([o],p);if(!a)return
  const X=Math.floor(a.x*scale),Y=Math.floor(a.y*scale),W=Math.ceil(a.w*scale)+1,H=Math.ceil(a.h*scale)+1
  const shape=canvas(W,H),s=shape.getContext('2d');s.setTransform(scale,0,0,scale,-X,-Y);ink(s,{...o,merge:true})
  const mixed=canvas(W,H),m=mixed.getContext('2d');m.drawImage(shape,0,0)
  m.globalCompositeOperation='darken';m.drawImage(c.canvas,-X,-Y);m.globalCompositeOperation='destination-in';m.drawImage(shape,0,0)
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-atop';c.drawImage(mixed,X,Y);c.restore()
}
