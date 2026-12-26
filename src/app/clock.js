// The clock counts one stretch of work, and the break after it. Unless that is switched off the app shows nothing but the
// paper and the tools meanwhile, over the whole screen, until the time is over or it is left with Esc. When the time is up
// nothing is taken away: the line can be finished, and what comes next is chosen on a card. Where the clock stands is in
// clock-place.js.
import {$,app,btn,clamp,gesture,ico,setupEl,sound,volume} from './state.js'
import {tick} from '../sound.js'
import {pane} from '../split.js'
import {close,popup,teach,toast} from './panels.js'
import {add,dayOf,read,streak} from './days.js'
import {corners,seat,watch} from './clock-place.js'
import {hush} from './hush.js'
const key='so-toan:clock:v1',faces={ring:'Vòng',digits:'Số',dial:'Đĩa',plain:'Tối giản'},lengths=[15,25,45,60]
const look={face:'ring',at:'br',seconds:false,hush:false,length:25}
try{
  const s=JSON.parse(localStorage.getItem(key))||{}
  if(Object.hasOwn(faces,s.face))look.face=s.face;if(Object.hasOwn(corners,s.at))look.at=s.at;look.seconds=s.seconds===true;look.hush=s.hush===true;if(s.length>=5&&s.length<=120)look.length=Math.round(s.length)
}catch{}
const keep=()=>{try{localStorage.setItem(key,JSON.stringify(look))}catch{}}
// phase: '' nothing, work, rest. `done` is what has just come to its end, until something else is chosen
let phase='',done='',length=0,end=0,left=0,timer=0,asked=0,screened=false
export const studying=()=>document.body.classList.contains('session')
const remains=()=>done?0:!phase?look.length*6e4:end?Math.max(0,end-Date.now()):left
const two=n=>String(n).padStart(2,'0'),written=ms=>{const s=Math.ceil(ms/1000);return look.seconds?`${Math.floor(s/60)}:${two(s%60)}`:String(Math.ceil(ms/6e4))}
const today=()=>{const all=read(),n=streak(all);return `Hôm nay ${all[dayOf()]?.m||0} phút`+(n>1?` · ${n} ngày liền`:'')}
// ---- How it looks: one drawing for the clock itself and for the small ones to choose from
const round='<circle class="track" cx="32" cy="32" r="28"/><circle class="arc" cx="32" cy="32" r="28" pathLength="100"/>'
const disc='<circle class="plate" cx="32" cy="32" r="31"/><circle class="ticks" cx="32" cy="32" r="27.5" pathLength="60"/><circle class="arc" cx="32" cy="32" r="11.5" pathLength="60"/><line class="hand" x1="32" y1="32" x2="32" y2="9"/><circle class="knob" cx="32" cy="32" r="2.6"/>'
const drawing=f=>(f==='ring'||f==='dial'?`<svg class="works" viewBox="0 0 64 64" aria-hidden="true">${f==='ring'?round:disc}</svg>`:'')+(f==='dial'?'':'<span><b></b><small>phút</small></span>')+(f==='digits'?'<em><i></i></em>':'')
function paint(el,f,ms,whole,text){
  const part=whole?clamp(ms/whole,0,1):0
  if(f==='ring')el.querySelector('.arc').style.strokeDasharray=`${(part*100).toFixed(2)} 200`
  // Like a kitchen timer: the whole disc is an hour
  if(f==='dial'){el.querySelector('.arc').style.strokeDasharray=`${Math.min(60,ms/6e4).toFixed(2)} 120`;el.querySelector('.hand').style.transform=`rotate(${-6*(Math.ceil(ms/1000)%60)}deg)`}
  if(f==='digits')el.querySelector('i').style.width=(part*100).toFixed(1)+'%'
  if(f!=='dial'){const b=el.querySelector('b');if(b.textContent!==text)b.textContent=text}
}
export function face(){
  const el=$('#clock');if(!el)return
  const ms=remains(),min=Math.ceil(ms/6e4),was=el.className
  if(el.dataset.face!==look.face){el.dataset.face=look.face;el.innerHTML=drawing(look.face)}
  el.className=[phase||'idle',done&&'done',phase&&!end&&!done&&'held',look.seconds&&'exact',el.classList.contains('melted')&&'melted'].filter(Boolean).join(' ')
  paint(el,look.face,done?length*6e4:ms,(phase?length:look.length)*6e4,done?'Xong':written(ms))
  const say=done?'Hết giờ':!phase?'Đồng hồ tập trung':(phase==='rest'?`Nghỉ, còn ${min} phút`:`Còn ${min} phút`)+(end?'':', đang dừng');if(el.title!==say)el.title=el.ariaLabel=say
  const big=$('#pop .left');if(big&&!done){const t=written(ms);if(big.textContent!==t)big.textContent=t}
  if(was!==el.className||!el.style.left)seat(look.at)
}
// ---- The whole screen. The Mac app fills it by itself, as there Esc must stay a key of the app. A browser is asked to leave it to us
function fill(on){
  if(globalThis.sotoanMac?.fill)return sotoanMac.fill(on)
  if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().then(()=>{screened=true;return navigator.keyboard?.lock?.(['Escape'])}).catch(()=>{})
  else if(!on&&screened){screened=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
}
function curtain(on){
  if(on===studying()||on&&!app.session)return
  document.body.classList.toggle('session',on);fill(on);hush(on&&look.hush);if(on)teach('session','Chỉ còn trang giấy cho tới hết giờ. Nhấn Esc hai lần để thoát sớm',5200)
}
// ---- Counting
function beat(){
  clearTimeout(timer);face();if(!end)return
  const ms=end-Date.now();if(ms<=0)return finish()
  timer=setTimeout(beat,look.seconds?(ms%1000||1000)+4:Math.min(ms,ms%6e4||6e4,10000)+4)
}
function start(kind,min){
  if(phase==='work'&&!done)add(length-remains()/6e4,false)
  phase=kind;done='';length=clamp(Math.round(min)||25,1,120);left=0;end=Date.now()+length*6e4;asked=0;close();curtain(kind==='work');beat()
}
function finish(){
  if(phase==='work')add(length,true)
  done=phase;end=left=0;face();if(sound)tick(volume/100,3,true);card()
}
// Shown once the pen is up, so that it never comes under a stroke
function card(){
  if(!done)return
  if(gesture)return void setTimeout(card,350)
  const el=$('#clock');if(!$('#shelf').hidden||!setupEl.hidden||!el?.getClientRects().length){toast(done==='work'?`Xong ${length} phút. Đứng dậy, nghỉ mắt một chút nhé`:'Hết giờ nghỉ',8000);return quit()}
  popup(el,panel())
}
// Back to how it was, with nothing counted
function quit(){clearTimeout(timer);phase=done='';end=left=0;asked=0;curtain(false);face()}
export function over(){
  const min=phase==='work'&&!done?length-remains()/6e4:0;if(min>=1)add(min,false)
  quit();return Math.round(min)
}
// Leaving early takes Esc twice, as it is pressed for many things
export function leave(){
  if(done)return quit()
  if(Date.now()-asked<3500){const min=over();return toast(min?`Đã thoát phiên học. Đã tính ${min} phút`:'Đã thoát phiên học',2200)}
  asked=Date.now();toast('Đang trong phiên học. Nhấn Esc lần nữa để thoát',3400)
}
export const stay=()=>done?quit():toast('Đang trong phiên học. Nhấn Esc hai lần để thoát',2600)
// ---- Its panel
const pause=()=>length>=45?10:5
function panel(){
  if(done)return `<div class="timer"><div class="big"><b>${done==='work'?`Xong ${length} phút`:'Hết giờ nghỉ'}</b><small>${today()}</small></div>`
    +(done==='work'?`<button data-c="clock-rest" class="primary">${ico('coffee')}<span>Nghỉ ${pause()} phút</span></button><button data-c="clock-again">${ico('play')}<span>Học tiếp ${look.length} phút</span></button>`:`<button data-c="clock-again" class="primary">${ico('play')}<span>Học tiếp ${look.length} phút</span></button>`)
    +`<button data-c="clock-quit">${ico('check')}<span>Dừng ở đây</span></button></div>`
  const until=new Date(Date.now()+remains()),hour=`${until.getHours()}:${two(until.getMinutes())}`,choose=(id,on,name,inner)=>`<button data-c="clock-${id}" class="${on?'on':''}" title="${name}" aria-label="${name}" aria-pressed="${!!on}">${inner}</button>`
  const top=phase?`<div class="big"><b class="left">${written(remains())}</b><small>${end?`${phase==='rest'?'Nghỉ tới':'Xong lúc'} ${hour}`:'Đang dừng'}</small></div><div class="row">${btn('clock-go',end?'pause':'play',end?'Tạm dừng':'Tiếp tục',true)}${btn('clock-longer','plus','5 phút',true)}${btn('clock-over','x','Dừng',true)}</div>`
    :`<div class="big"><div class="step">${btn('clock-less','minus','Bớt 5 phút')}<b>${look.length}<small>phút</small></b>${btn('clock-more','plus','Thêm 5 phút')}</div><small>${today()}</small></div><div class="seg">${lengths.map(n=>choose('len-'+n,n===look.length,`${n} phút`,n)).join('')}</div><button data-c="clock-start" class="primary">${ico('play')}<span>Bắt đầu, xong lúc ${hour}</span></button>`
  return `<div class="timer">${top}<hr><div class="clocks">${Object.entries(faces).map(([k,n])=>choose('face-'+k,k===look.face,n,`<i class="sample work" data-face="${k}">${drawing(k)}</i><span>${n}</span>`)).join('')}</div>
    <div class="where"><span>Góc màn hình<small>Hoặc kéo đồng hồ tới góc khác</small></span><div class="spots">${Object.entries(corners).map(([k,n])=>choose('at-'+k,k===look.at,n,'')).join('')}</div></div>
    <button data-c="clock-seconds" class="onoff" role="switch" aria-checked="${look.seconds}"><span>Hiện giây</span><i></i></button>
    <button data-c="clock-hush" class="onoff" role="switch" aria-checked="${look.hush}"><span>Ẩn các thanh trong phiên<small>Đưa chuột hoặc bút lại gần thì hiện ra</small></span><i></i></button></div>`
}
function show(el){
  popup(el,panel())
  for(const s of document.querySelectorAll('#pop .sample'))paint(s,s.dataset.face,25*6e4,40*6e4,'25')
}
// These leave the panel open, to change several things in one go
export const lasting=/^clock-(less|more|longer|go|len-.*|face-.*|seconds|hush)$/
export function clock(what,el){
  const [act,v]=what.split('-'),set=o=>{Object.assign(look,o);keep();beat();show()}
  if(!what)return show(el||$('#clock'))
  if(act==='start')return start('work',look.length)
  if(act==='again')return start('work',look.length)
  if(act==='rest')return start('rest',pause())
  if(act==='quit')return quit()
  if(act==='over'){const min=over();if(min)toast(`Đã tính ${min} phút`,2200);return}
  if(act==='go'){if(end){left=remains();end=0}else if(phase&&left){end=Date.now()+left;left=0}beat();return show()}
  if(act==='longer'){if(phase&&!done&&length<=175){length+=5;if(end)end+=3e5;else left+=3e5}beat();return show()}
  if(act==='less'||act==='more')return set({length:clamp((act==='more'?Math.floor(look.length/5)+1:Math.ceil(look.length/5)-1)*5,5,120)})
  if(act==='len'&&lengths.includes(+v))return set({length:+v})
  if(act==='face'&&Object.hasOwn(faces,v))return set({face:v})
  if(act==='seconds')return set({seconds:!look.seconds})
  if(act==='hush'){set({hush:!look.hush});return hush(studying()&&look.hush)}
  if(act==='at')return settle(v)
}
function settle(at){if(Object.hasOwn(corners,at)){look.at=at;keep()}seat(look.at,true)}
export function hang(on){
  const el=$('#clock')
  if(on&&!pane){if(!el){$('main').insertAdjacentHTML('beforeend','<button id="clock" data-c="clock"></button><div id="clockSpot" hidden></div>');watch($('#clock'),()=>look.at,settle);face()}}
  else if(el){over();watch(null);el.remove();$('#clockSpot')?.remove()}
}
export function listen(){
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&screened){screened=false;if(studying())over()}})
  // The same in the Mac app, with the green button of the window for example: without tabs and buttons nobody finds the way on
  document.addEventListener('sotoan-unfilled',()=>{if(studying())over()})
  // What was done until the app is closed counts as well
  addEventListener('pagehide',()=>{if(phase==='work'&&!done){add(length-remains()/6e4,false);phase='';end=left=0}})
}
