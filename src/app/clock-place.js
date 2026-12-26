// Where the clock stands: in a corner of the paper, clear of every bar. It can be pulled away and falls into the corner
// that is closest, or be sent there with the arrow keys.
import {$,all,dock,stage} from './state.js'
import {still as calm} from '../motion.js'
import {simple} from './simple.js'
export const corners={tl:'Góc trên trái',tr:'Góc trên phải',bl:'Góc dưới trái',br:'Góc dưới phải'}
const gap=16
let pull=null,last=-1e9,frame=0,later=0,stop=null
function room(){
  const e=document.body.classList.contains('readOnly')?$('#slides'):simple()?$('#writing'):stage,b=e.getBoundingClientRect()
  return {left:b.left,top:b.top,right:b.left+(e.clientWidth||b.width),bottom:b.top+(e.clientHeight||b.height)}
}
function bars(r){
  const read=document.body.classList.contains('readOnly'),aside=document.body.dataset.lab==='side'
  // A simulation that was put away waits in a corner too
  const list=all('#lab[data-as=tucked]'+(read?'':simple()?',#float .strip,#mini,#tabs .lid':',#zoom,#mini')).filter(e=>e.offsetWidth&&e.offsetHeight).map(e=>e.getBoundingClientRect())
  // The panel of the tool changes with every tool. The clock keeps clear of the widest, so as not to jump
  if(!read&&!simple()&&dock.offsetWidth){
    const s=document.body.style,h=dock.offsetParent.getBoundingClientRect(),l=h.left+(aside?0:parseFloat(s.getPropertyValue('--free-l'))||0),e=h.right-(aside?0:parseFloat(s.getPropertyValue('--free-r'))||0),mid=(l+e)/2,half=Math.min(350,(e-l)/2)
    list.push({left:mid-half,right:mid+half,top:r.bottom-70,bottom:r.bottom,width:half*2,height:70})
  }
  return list
}
// Moved along the edge past what lies there: down or up from a lying bar, inwards from a standing one
function place(at,w,h){
  const r=room(),up=at[0]==='t',before=at[1]==='l',list=bars(r);let x=before?r.left+gap:r.right-gap-w,y=up?r.top+gap:r.bottom-gap-h
  for(let i=0;i<6;i++){
    const q=list.find(q=>x<q.right+6&&x+w>q.left-6&&y<q.bottom+6&&y+h>q.top-6);if(!q)break
    if(q.height>q.width)x=before?q.right+10:q.left-10-w;else y=up?q.bottom+10:q.top-10-h
  }
  return {x:Math.round(Math.max(r.left+4,Math.min(r.right-w-4,x))),y:Math.round(Math.max(r.top+4,Math.min(r.bottom-h-4,y)))}
}
export function seat(at,glide=false){
  const el=$('#clock'),home=el?.offsetParent;if(!home||pull?.on)return
  const from=el.getBoundingClientRect(),a=home.getBoundingClientRect(),to=place(at,el.offsetWidth,el.offsetHeight)
  el.dataset.at=at;el.style.transform='';el.style.left=to.x-a.left+'px';el.style.top=to.y-a.top+'px'
  const dx=from.left-to.x,dy=from.top-to.y
  if(glide&&!calm()&&Math.hypot(dx,dy)>1)el.animate([{translate:`${dx}px ${dy}px`},{translate:'0 0'}],{duration:380,easing:'cubic-bezier(.25,1.25,.4,1)'})
}
// Follows the bars and the window for as long as there is a clock
export function watch(el,where,settle){
  stop?.();stop=null;pull=null;if(!el)return
  const off=new AbortController(),o={signal:off.signal},spot=$('#clockSpot')
  // Once now, and once more when a bar that glides has come to rest
  const again=()=>{frame||=requestAnimationFrame(()=>{frame=0;seat(where())});clearTimeout(later);later=setTimeout(()=>seat(where()),540)}
  const sizes=new ResizeObserver(again),changes=new MutationObserver(again)
  for(const e of [stage,$('#slides'),$('#zoom'),el])if(e)sizes.observe(e)
  changes.observe(document.body,{attributeFilter:['class','data-lab','data-labside']});changes.observe($('#float'),{attributeFilter:['data-side','data-spot']});changes.observe($('#mini'),{attributeFilter:['hidden']})
  stop=()=>{off.abort();sizes.disconnect();changes.disconnect();cancelAnimationFrame(frame);frame=0;clearTimeout(later)}
  const nearest=(x,y)=>{const r=room();return (y<(r.top+r.bottom)/2?'t':'b')+(x<(r.left+r.right)/2?'l':'r')}
  el.addEventListener('pointerdown',e=>{if(!e.button&&!pull)pull={id:e.pointerId,x:e.clientX,y:e.clientY}},o)
  addEventListener('pointermove',e=>{
    if(pull?.id!==e.pointerId)return
    const dx=e.clientX-pull.x,dy=e.clientY-pull.y
    if(!pull.on){if(Math.hypot(dx,dy)<8)return;pull.on=true;$('#pop').hidden=true;try{el.setPointerCapture(e.pointerId)}catch{}el.classList.add('moving');spot.hidden=false}
    el.style.transform=`translate(${dx}px,${dy}px)`
    const at=nearest(e.clientX,e.clientY);if(at===pull.at)return
    pull.at=at;const w=el.offsetWidth,h=el.offsetHeight,to=place(at,w,h),a=el.offsetParent.getBoundingClientRect()
    Object.assign(spot.style,{left:to.x-a.left+'px',top:to.y-a.top+'px',width:w+'px',height:h+'px',borderRadius:getComputedStyle(el).borderRadius})
  },o)
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{
    if(pull?.id!==e.pointerId)return
    const p=pull;pull=null;if(!p.on)return
    last=performance.now();spot.hidden=true;el.classList.remove('moving');settle(t==='pointerup'?p.at:where())
  },o)
  el.addEventListener('click',e=>{if(performance.now()-last<80){e.stopPropagation();e.preventDefault()}},{...o,capture:true})
  el.addEventListener('keydown',e=>{
    const at=where(),to={ArrowLeft:at[0]+'l',ArrowRight:at[0]+'r',ArrowUp:'t'+at[1],ArrowDown:'b'+at[1]}[e.key];if(!to)return
    e.preventDefault();e.stopPropagation();settle(to)
  },o)
}
