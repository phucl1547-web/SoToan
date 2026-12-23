// Strips that hide an answer until they are tapped: for teaching step by step and for testing oneself.
// In the book a strip is a frame with a colour and nothing more. On the screen it is an element above the ink of
// its page, so opening one draws nothing again, however much is written there.
// Which strips are open is never saved: whenever a book is opened, its answers are covered.
let bare=false,other=new WeakSet()
export const lifted=o=>bare!==other.has(o)
export const lift=(o,on=!lifted(o))=>{if(on!==bare)other.add(o);else other.delete(o)}
export const liftAll=on=>{bare=on;other=new WeakSet()}
// Drawn like this in files, in the list of pages and while it is selected
export function strip(c,o,shut){
  c.beginPath();c.roundRect(0,0,o.w,o.h,Math.min(4,o.w/2,o.h/2))
  if(shut){c.fillStyle=o.color;c.fill();c.setLineDash([]);c.strokeStyle='#0000001f'}
  else{c.setLineDash([5,4]);c.strokeStyle='#7d9a93'}
  c.lineWidth=1;c.stroke()
}
// Put the strips of a page over its host, the leaf it lies on or the canvases of a board
const seats=new WeakMap()
export function lay(host,p,skip=[]){
  const on=p.objs.filter(o=>o.kind==='tape'&&!skip.includes(o));let at=seats.get(host)
  if(!on.length){if(at){at.box.remove();seats.delete(host)}return on}
  if(!at){seats.set(host,at={box:document.createElement('div'),els:new Map()});at.box.className='tapes';host.append(at.box)}
  const now=new Set(on),u=p.board?v=>v+'px':(v,all)=>v/all*100+'%'
  for(const [o,el] of at.els)if(!now.has(o)){el.remove();at.els.delete(o)}
  for(const o of on){
    let el=at.els.get(o);if(!el)at.els.set(o,el=document.createElement('div'))
    const key=[o.x,o.y,o.w,o.h,o.angle,o.color,p.w,p.h].join()
    if(el.key!==key){
      el.key=key;Object.assign(el.style,{left:u(o.x,p.w),top:u(o.y,p.h),width:u(o.w,p.w),height:u(o.h,p.h),rotate:(o.angle||0)+'rad'});el.style.setProperty('--tape',o.color)
    }
    el.className=lifted(o)?'tape up':'tape';if(!el.parentNode)at.box.append(el)
  }
  return on
}
// The camera of a board moved: one change for all strips
export function glue(host,x,y,z){
  const b=seats.get(host)?.box;if(!b)return
  b.style.transform=`scale(${z}) translate(${-x}px,${-y}px)`;b.style.setProperty('--z',z)
}
