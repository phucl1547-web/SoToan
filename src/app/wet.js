// The stroke that is being written lies on small canvases of its own, set like tiles where the pen goes.
// A canvas as large as the window has to be shown anew in full after every movement of the pen, with everything that lies
// over it, and that takes the graphics chip so long that frames are lost as soon as another program needs it too, such as
// a call that shares the screen. A tile is small, and only the one below the pen changes.
import {base,paper,ratio,view} from './state.js'
const side=768,tiles=new Map(),spare=[]
// They are cut off where the page ends: on a smaller page they would otherwise make it longer to scroll
const box=Object.assign(document.createElement('div'),{className:'wets'})
let fits='',k=1,stroke=0,rest=0
// Are the tiles still those of the canvases of the page? Their size in the window changes with the zoom
export function wetStart(){
  stroke++;clearTimeout(rest);rest=setTimeout(putAway,4000)
  const css=parseFloat(base.style.width)||base.getBoundingClientRect().width,now=[base.width,base.height,css].join()
  if(now!==fits){putAway();fits=now;k=css/base.width}
}
function putAway(){
  for(const [key,t] of tiles)if(!t.inked||!fits||t.stroke<stroke){t.el.remove();tiles.delete(key);if(spare.length<6)spare.push(t.el)}
}
export function freeWet(){for(const el of spare.splice(0))el.width=el.height=0}
function tile(i,j){
  const key=i+','+j;let t=tiles.get(key)
  if(!t){
    const el=spare.pop()||document.createElement('canvas'),x=i*side,y=j*side,w=Math.min(side,base.width-x),h=Math.min(side,base.height-y);el.width=w;el.height=h;el.className='wet'
    el.style.cssText=`left:${x*k}px;top:${y*k}px;width:${w*k}px;height:${h*k}px`
    const c=el.getContext('2d');c.loose=true;t={el,c,x,y,w,h,inked:false};tiles.set(key,t);if(box.parentNode!==paper)paper.append(box);box.append(el)
  }
  t.stroke=stroke;return t
}
// `draw` is called for every tile that the box l, t, r, b in units of the page touches, with a canvas on which the page has
// its place. With `anew` the box is emptied first, in whole pixels, so that no soft seam is left, and nothing is drawn outside.
// A highlight lets the page through. The browser sees to that, with `blend` or with `veil`, so that its pieces may overlap.
export function onWet([l,t,r,b],draw,anew=false,blend='',veil=''){
  const x=Math.max(0,Math.floor((l-view.x)*ratio)),y=Math.max(0,Math.floor((t-view.y)*ratio)),u=Math.min(base.width,Math.ceil((r-view.x)*ratio)),v=Math.min(base.height,Math.ceil((b-view.y)*ratio))
  for(let j=Math.floor(y/side);j*side<v;j++)for(let i=Math.floor(x/side);i*side<u;i++){
    if(anew&&!tiles.has(i+','+j))continue
    const q=tile(i,j),c=q.c;q.inked=true;if(q.el.style.mixBlendMode!==blend)q.el.style.mixBlendMode=blend;if(q.el.style.opacity!==veil)q.el.style.opacity=veil
    c.loose=!blend;c.flat=!!veil;c.save()
    if(anew){c.setTransform(1,0,0,1,-q.x,-q.y);c.clearRect(x,y,u-x,v-y);c.beginPath();c.rect(x,y,u-x,v-y);c.clip()}
    c.setTransform(ratio,0,0,ratio,-view.x*ratio-q.x,-view.y*ratio-q.y);draw(c);c.restore()
  }
}
export function dryUp(){
  for(const t of tiles.values())if(t.inked){t.inked=false;t.c.setTransform(1,0,0,1,0,0);t.c.clearRect(0,0,t.w,t.h)}
}
