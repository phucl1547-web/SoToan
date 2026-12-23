import {handles} from './smooth.js'

const dock=document.querySelector('#dock'),zoomControl=document.querySelector('#zoom')
const bridge=window.webkit?.messageHandlers?.metalInk
const key='so-toan:metal:v1'
let serial=0,available=!!bridge,enabled=available
try{enabled=available&&localStorage.getItem(key)!=='off'}catch{}
export const useMetal=()=>enabled
export const canUseMetal=()=>available
export function toggleRenderer(){
  if(!available)return
  enabled=!enabled
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
}
const rect=el=>{
  if(!el||!el.getClientRects().length)return [0,0,0,0]
  const r=el.getBoundingClientRect()
  return [r.left,r.top,r.right,r.bottom]
}
export function beginMetal(g,e){
  g.metal={id:++serial,start:0,origin:e.timeStamp,native:e.isTrusted&&e.pointerType!=='touch',pen:e.pointerType==='pen'}
}
// A stable prefix stays in the native view. Replace only the tail that can still
// change, including the cubic immediately before it and any predicted points.
export function updateMetal(g,p,live,stage,view,ratio,actual=p.length){
  const m=g.metal,o=g.obj
  if(!m||!p.length)return
  const parts=[],start=Math.min(m.start,Math.max(0,p.length-2))
  if(p.length===1){
    const [x,y]=p[0]
    parts.push(x,y,x,y,x,y,x,y,o.size/2)
  }else for(let i=start+1;i<p.length;i++){
    const [x,y,a]=p[i-1],[u,v,b]=p[i]
    const h=o.smooth?handles(p,i,!!o.crisp):[(2*x+u)/3,(2*y+v)/3,(x+2*u)/3,(y+2*v)/3]
    parts.push(x,y,...h,u,v,o.size*((a+b)*.5||1)/2)
  }
  m.start=Math.max(0,(o.smooth?g.done:actual)-2)
  const r=live.getBoundingClientRect(),s=stage.getBoundingClientRect()
  const dx=r.width*ratio/live.width,dy=r.height*ratio/live.height
  const v=[dx,dy,r.x-view.x*dx,r.y-view.y*dy,
    Math.max(r.left,s.left),Math.max(r.top,s.top),Math.min(r.right,s.right),Math.min(r.bottom,s.bottom),
    ...rect(dock),...rect(zoomControl)].map(x=>x*devicePixelRatio)
  const fail=()=>{if(g.metal===m)window.inkUnavailable()}
  bridge.postMessage({id:m.id,v,start,parts,native:m.native,pen:m.pen,color:parseInt(o.color.slice(1),16)}).then(ok=>{if(!ok)fail()},fail)
}
// The finished stroke stays up for a moment. It does not follow the paper, so it goes
// before the paper is moved.
let drying=null
export function settleMetal(){drying?.()}
export function finishMetal(g,commit=false){
  if(!g.metal)return
  const {id}=g.metal
  g.metal=null
  const clear=()=>bridge.postMessage({id,clear:true}).catch(()=>{})
  if(!commit){clear();return}
  // Give WebKit one paint to show the permanent stroke. A late clear cannot
  // hide the next stroke, because the native side checks the stroke ID.
  const done=()=>{if(drying===done)drying=null;if(timer){clearTimeout(timer);timer=0;clear()}}
  let timer=setTimeout(done,80)
  drying=done
  requestAnimationFrame(()=>requestAnimationFrame(done))
}
export function disableMetal(){
  enabled=available=false
}
