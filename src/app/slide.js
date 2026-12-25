// The board while it moves. To draw the window anew for every frame takes the graphics chip longer than a frame lasts when
// another program needs it too. So the picture that is there already is pushed along as it is, and what comes into view
// lies beside it on tiles, each drawn once. When the board rests, or anything is about to change on it, `land` puts all of it
// together at its place, pixel for pixel, and whatever draws on the board finds it as it always is.
import {region} from '../render.js'
import {base,board,onPaper,paper,pg,put,ratio,scale,shown,view,zoom} from './state.js'
import {setting} from './canvas.js'
const side=512,few=6,spare=[],holder=Object.assign(document.createElement('div'),{className:'slid'})
let now=null,timer=0
export const sliding=()=>!!now
const fresh=()=>{const el=document.createElement('canvas');el.width=el.height=side;el.getContext('2d').fillRect(0,0,1,1);return el}
// The first tiles are made in quiet moments, one at a time, until it returns false
export const stock=()=>board()&&!now&&spare.length<few&&!!spare.push(fresh())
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
  for(const [k,q] of now.tiles)if(q.i<a-1||q.i>e||q.j<b-1||q.j>f){q.el.remove();now.tiles.delete(k);if(spare.length<24)spare.push(q.el)}
  push(dx,dy,1);clearTimeout(timer);timer=setTimeout(land,170);return true
}
// Everything at its place again
export function land(){
  if(!now)return
  if(!shown||!board())return leave()
  const {dx,dy,k,at,tiles}=now,c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.drawImage(base,dx,dy,base.width*k,base.height*k);c.globalCompositeOperation='source-over'
  for(const {el,i,j} of tiles.values()){const l=i*side*k+dx,t=j*side*k+dy,s=side*k;if(l<base.width&&t<base.height&&l+s>0&&t+s>0)c.drawImage(el,l,t,s,s)}
  leave();if(at)put.shown=at
  if(onPaper&&shown.zoom===zoom)onPaper.key=setting(pg())
}
// Without a use for the picture
export function leave(){
  if(!now)return
  clearTimeout(timer);for(const {el} of now.tiles.values()){el.remove();if(spare.length<24)spare.push(el)}
  now=null;base.style.transform=holder.style.transform=base.style.willChange=holder.style.willChange=base.style.transformOrigin=holder.style.transformOrigin=''
}
