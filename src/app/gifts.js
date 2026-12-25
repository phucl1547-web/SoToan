// What the themes bring along. The reading ruler and the spotlight are one frame that follows the pointer: plain surfaces
// around a clear middle, which the screen moves without drawing anything anew. The clock counts one stretch of work.
// Whatever is not switched on costs nothing: nobody listens, no clock ticks.
import {$,btn,clamp,mode,sound,theme,volume} from './state.js'
import {tick} from '../sound.js'
import {pane} from '../split.js'
import {popup,toast} from './panels.js'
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
// ---- The clock
let length=25,end=0,left=0,timer=0
const face=()=>{
  const el=$('#clock');if(!el)return
  const rest=end?Math.max(0,end-Date.now()):left||length*6e4,min=Math.ceil(rest/6e4)
  el.style.setProperty('--gone',(1-rest/(length*6e4)).toFixed(3));el.classList.toggle('going',!!end);el.querySelector('span').textContent=min;el.title=el.ariaLabel=end?`Còn ${min} phút`:'Đồng hồ tập trung'
}
function beat(){
  clearTimeout(timer);face();if(!end)return
  const rest=end-Date.now()
  if(rest<=0){end=left=0;face();if(sound)tick(volume/100,3,true);toast(`Hết ${length} phút. Nghỉ mắt một chút nhé`,8000);return}
  timer=setTimeout(beat,Math.min(rest,10000))
}
export function clock(what,el){
  if(what==='go'){if(end){left=end-Date.now();end=0}else end=Date.now()+(left||length*6e4)}
  else if(what==='over'){end=left=0}
  else if(what){length=clamp(+what||25,1,120);left=0;end=Date.now()+length*6e4}
  else return popup(el,'<div class="row">'+btn('clock-go',end?'minus':'check',end?'Tạm dừng':left?'Tiếp tục':'Bắt đầu',true)+(end||left?btn('clock-over','x','Dừng hẳn',true):'')+'</div><div class="row">'+[15,25,45,60].map(n=>btn('clock-'+n,'',`${n} phút`,true,n===length)).join('')+'</div>')
  beat()
}
// Told after every change of the theme or its gifts
export function unpack(){
  const want=has('rule')||has('spot')
  if(want!==on){on=want;const f=want?'addEventListener':'removeEventListener';document[f]('pointermove',see,{passive:true});document.documentElement[f]('pointerleave',gone)}
  if(!want&&lamp){lamp.remove();lamp=null}
  const el=$('#clock')
  if(has('clock')&&!pane){if(!el){$('#writing').insertAdjacentHTML('beforeend','<button id="clock" data-c="clock"><span></span></button>');face()}}
  else if(el){el.remove();clearTimeout(timer);end=left=0}
}
