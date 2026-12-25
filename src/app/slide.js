// The board while it moves. To draw the window anew for every frame takes the graphics chip longer than a frame lasts when
// another program needs it too. So the picture that is there already is pushed along as it is, and what comes into view
// lies beside it on tiles, each drawn once. When the board rests, or anything is about to change on it, `land` puts all of it
// together at its place, pixel for pixel, and whatever draws on the board finds it as it always is.
import {region} from '../render.js'
import {app,base,board,onPaper,paper,pg,put,ratio,scale,shown,view,zoom} from './state.js'
import {setting} from './canvas.js'
const side=512,few=6,wide=2,spare=[],holder=Object.assign(document.createElement('div'),{className:'slid'})
let now=null,timer=0,again=0,calm=null
export const sliding=()=>!!now
const fresh=()=>{const el=document.createElement('canvas');el.width=el.height=side;el.getContext('2d').fillRect(0,0,1,1);return el}
// The first tiles are made in quiet moments, one at a time, until it returns false
export const stock=()=>board()&&!now&&spare.length<few&&!!spare.push(fresh())
const putBy=el=>{if(spare.length<(app.ahead?64:24))spare.push(el);else el.width=el.height=0}
// Those of a long movement are given back when it is over
export function freeTiles(){if(!now)for(const el of spare.splice(few))el.width=el.height=0}
function fill(key,i,j){
  const el=spare.pop()||fresh(),c=el.getContext('2d'),r=ratio,x=now.x+i*side/r,y=now.y+j*side/r,d=devicePixelRatio
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,side,side);c.save();c.setTransform(r,0,0,r,-x*r,-y*r);region(c,pg(),{x,y,w:side/r,h:side/r,ratio:r,scale});c.restore()
  el.style.cssText=`left:${i*side/d}px;top:${j*side/d}px;width:${side/d}px;height:${side/d}px`
  now.tiles.set(key,{el,i,j});holder.append(el)
}
function begin(){
  if(now)return
  now={x:shown.x,y:shown.y,dx:0,dy:0,k:1,at:null,tiles:new Map()};if(holder.parentNode!==paper)paper.insertBefore(holder,base)
  for(const e of [base,holder])Object.assign(e.style,{willChange:'transform',transformOrigin:'0 0'})
}
function push(dx,dy,k){
  Object.assign(now,{dx,dy,k,at:{...view,zoom}});base.style.transform=holder.style.transform=`translate(${dx/devicePixelRatio}px,${dy/devicePixelRatio}px)`+(k===1?'':` scale(${k})`)
}
// While zooming the picture is only made larger or smaller, k times. It is drawn sharply when the size stays
export function stretch(dx,dy,k){begin();clearTimeout(timer);push(dx,dy,k)}
// Push the picture to where the view is, dx and dy in device pixels. False if it is too far to go
export function slide(dx,dy){
  const W=base.width,H=base.height
  begin();if(now.k!==1)return false
  const u=dx-now.dx,v=dy-now.dy;if(Math.abs(u)>W/2||Math.abs(v)>H/2)return false
  const t=performance.now(),a=Math.floor(-dx/side),b=Math.floor(-dy/side),e=Math.ceil((W-dx)/side),f=Math.ceil((H-dy)/side)
  const need=(i,j)=>!(i>=0&&j>=0&&(i+1)*side<=W&&(j+1)*side<=H)&&!now.tiles.has(i+','+j)
  for(let j=b;j<f;j++)for(let i=a;i<e;i++)if(need(i,j))fill(i+','+j,i,j)
  // With the time that is left, one that is about to come
  const ahead=[];if(u)for(let j=b;j<f;j++)ahead.push([u<0?e:a-1,j]);if(v)for(let i=a;i<e;i++)ahead.push([i,v<0?f:b-1])
  for(const [i,j] of ahead){if(performance.now()-t>3)break;if(need(i,j)){fill(i+','+j,i,j);break}}
  // What was left behind is given up once it is a quarter of a tile out of sight, so that a hand that wavers draws nothing twice
  const far=app.ahead?wide*side:side,slack=app.ahead?far:side/4,l=u<0?slack:far,r=u>0?slack:far,o=v<0?slack:far,n=v>0?slack:far
  for(const [k,q] of now.tiles){const x=q.i*side+dx,y=q.j*side+dy;if(x+side<=-l||x>=W+r||y+side<=-o||y>=H+n){q.el.remove();now.tiles.delete(k);putBy(q.el)}}
  push(dx,dy,1);clearTimeout(timer);timer=setTimeout(land,170);return true
}
// If it is wished for in the settings: while the board rests, what lies round the window is drawn as well, one tile at a
// time in quiet moments, so that a quick movement finds it there. That takes some 100 MB more
export function readyRound(still){
  calm=still;if(!app.ahead||now||!board()||!shown||!onPaper||!still())return
  const W=base.width,H=base.height,todo=[];begin()
  for(let j=-wide;j<Math.ceil(H/side)+wide;j++)for(let i=-wide;i<Math.ceil(W/side)+wide;i++)if(!(i>=0&&j>=0&&(i+1)*side<=W&&(j+1)*side<=H))todo.push([i,j])
  const mid=([i,j])=>Math.max(-i*side,(i+1)*side-W,-j*side,(j+1)*side-H);todo.sort((a,b)=>mid(a)-mid(b))
  const mine=now,later=f=>window.requestIdleCallback?requestIdleCallback(f):setTimeout(f,30)
  later(function next(){
    if(now!==mine||now.at||!still()||!todo.length)return
    const [i,j]=todo.shift();if(!now.tiles.has(i+','+j))fill(i+','+j,i,j);later(next)
  })
}
// Everything at its place again
export function land(){
  if(!now)return
  if(!shown||!board())return leave()
  const {dx,dy,k,at,tiles}=now;if(!at)return leave()
  const c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.drawImage(base,dx,dy,base.width*k,base.height*k);c.globalCompositeOperation='source-over'
  for(const {el,i,j} of tiles.values()){const l=i*side*k+dx,t=j*side*k+dy,s=side*k;if(l<base.width&&t<base.height&&l+s>0&&t+s>0)c.drawImage(el,l,t,s,s)}
  leave();if(at)put.shown=at
  if(onPaper&&shown.zoom===zoom)onPaper.key=setting(pg())
}
// Without a use for the picture
export function leave(){
  if(!now)return
  clearTimeout(timer);for(const {el} of now.tiles.values()){el.remove();putBy(el)}
  // The board was drawn anew while nobody moved: what was prepared round it no longer holds
  if(app.ahead&&calm&&!now.at){clearTimeout(again);again=setTimeout(()=>readyRound(calm),700)}
  now=null;base.style.transform=holder.style.transform=base.style.willChange=holder.style.willChange=base.style.transformOrigin=holder.style.transformOrigin=''
}
