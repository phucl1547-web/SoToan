// The clock counts one stretch of work. Unless that is switched off the app shows nothing but the paper and the tools
// meanwhile, over the whole screen: no tabs, no lists, no other notebooks, until the time is over or it is left with Esc.
import {$,app,btn,clamp,sound,volume} from './state.js'
import {tick} from '../sound.js'
import {pane} from '../split.js'
import {popup,toast} from './panels.js'
import {add} from './days.js'
let length=25,end=0,left=0,timer=0,asked=0,screened=false
export const studying=()=>document.body.classList.contains('session')
const spent=()=>(length*6e4-(end?Math.max(0,end-Date.now()):left||length*6e4))/6e4
export function face(){
  const el=$('#clock');if(!el)return
  const rest=end?Math.max(0,end-Date.now()):left||length*6e4,min=Math.ceil(rest/6e4)
  el.style.setProperty('--gone',(1-rest/(length*6e4)).toFixed(3));el.classList.toggle('going',!!end);el.querySelector('span').textContent=min;el.title=el.ariaLabel=end?`Còn ${min} phút`:'Đồng hồ tập trung'
}
// The Mac app fills the screen by itself, as there Esc must stay a key of the app. A browser is asked to leave it to us
function fill(on){
  if(globalThis.sotoanMac?.fill)return sotoanMac.fill(on)
  if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().then(()=>{screened=true;return navigator.keyboard?.lock?.(['Escape'])}).catch(()=>{})
  else if(!on&&screened){screened=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
}
function curtain(on){
  if(on===studying()||on&&!app.session)return
  document.body.classList.toggle('session',on);fill(on)
}
function beat(){
  clearTimeout(timer);face();if(!end)return
  const rest=end-Date.now()
  if(rest<=0)return over(true)
  timer=setTimeout(beat,Math.min(rest,10000))
}
export function over(done=false){
  clearTimeout(timer);const min=done?length:spent();if(end||left)add(min,done)
  end=left=0;face();curtain(false)
  if(done){if(sound)tick(volume/100,3,true);toast(`Xong ${length} phút. Đứng dậy, nghỉ mắt một chút nhé`,8000)}
}
// Leaving early takes Esc twice, as it is pressed for many things
export function leave(){
  if(Date.now()-asked<3500){asked=0;over();return toast('Đã thoát phiên học',1800)}
  asked=Date.now();toast('Đang trong phiên học. Nhấn Esc lần nữa để thoát',3400)
}
export const stay=()=>toast('Đang trong phiên học. Nhấn Esc hai lần để thoát',2600)
export function clock(what,el){
  if(what==='go'){if(end){left=end-Date.now();end=0}else{end=Date.now()+(left||length*6e4);curtain(true)}}
  else if(what==='over')return over()
  else if(what){if(end||left)over();length=clamp(+what||25,1,120);end=Date.now()+length*6e4;curtain(true)}
  else return popup(el,'<div class="row">'+btn('clock-go',end?'minus':'check',end?'Tạm dừng':left?'Tiếp tục':'Bắt đầu',true)+(end||left?btn('clock-over','x','Dừng hẳn',true):'')+'</div>'+(end||left?'':'<div class="row">'+[15,25,45,60].map(n=>btn('clock-'+n,'',`${n} phút`,true,n===length)).join('')+'</div>'))
  beat()
}
export function hang(on){
  const el=$('#clock')
  if(on&&!pane){if(!el){$('#writing').insertAdjacentHTML('beforeend','<button id="clock" data-c="clock"><span></span></button>');face()}}
  else if(el){if(end||left)over();el.remove()}
}
export function listen(){
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&screened){screened=false;if(studying())over()}})
  // What was done until the app is closed counts as well
  addEventListener('pagehide',()=>{if(end||left){add(spent(),false);end=left=0}})
}
