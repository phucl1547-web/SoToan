// What the themes bring along. The reading ruler and the spotlight are one frame that follows the pointer: plain surfaces
// around a clear middle, which the screen moves without drawing anything anew. The clock
// is in clock.js. Whatever is not switched on costs nothing: nobody listens, no clock ticks.
import {$,mode,theme} from './state.js'
import {hang} from './clock.js'
const has=k=>!!theme.gifts?.includes(k)
let lamp=null,frame=0,last=null,on=false
function light(){
  frame=0;const e=last,host=e?.target.closest?.('#stage,#slides'),kind=!host?'':mode==='laser'&&host.id==='stage'?has('spot')&&'spot':(mode==='pan'||host.id==='slides')&&has('rule')&&'rule'
  if(!kind){if(lamp)lamp.hidden=true;return}
  if(!lamp){lamp=document.createElement('div');lamp.id='lamp';lamp.setAttribute('aria-hidden','true');lamp.innerHTML='<div><i></i><i></i><i></i><i></i><b></b></div>';$('main').append(lamp)}
  const h=host.getBoundingClientRect(),m=$('main').getBoundingClientRect()
  lamp.hidden=false;lamp.className=kind;Object.assign(lamp.style,{left:h.left-m.left+'px',top:h.top-m.top+'px',width:h.width+'px',height:h.height+'px'})
  lamp.firstChild.style.transform=`translate(${kind==='spot'?Math.round(e.clientX-h.left):0}px,${Math.round(e.clientY-h.top)}px)`
}
const see=e=>{last=e;frame||=requestAnimationFrame(light)},gone=()=>{last=null;frame||=requestAnimationFrame(light)}
// Told after every change of the theme or its gifts
export function unpack(){
  const want=has('rule')||has('spot')
  if(want!==on){on=want;const f=want?'addEventListener':'removeEventListener';document[f]('pointermove',see,{passive:true});document.documentElement[f]('pointerleave',gone)}
  if(!want&&lamp){lamp.remove();lamp=null}
  hang(has('clock'))
}
