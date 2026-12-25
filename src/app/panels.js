// Short messages, menus and dialogs
import {appear,unfold} from '../motion.js'
import {pane} from '../split.js'
import {$,all,busy,clamp,dialog,dock,pop,put,submit,toastTimer,update} from './state.js'
import {halves,tell} from './pair.js'
import {float,simple} from './simple.js'
import {shelfEl} from './library.js'
// `undo` offers to take back the last step in the book, or is the command that takes back something else
export function toast(s,ms=2600,undo=false){const t=$('#toast');t.hidden=false;t.textContent=s;if(undo)t.insertAdjacentHTML('beforeend',`<button data-c="${undo===true?'restore':undo}">Hoàn tác</button>`);clearTimeout(toastTimer);if(ms)put.toastTimer=setTimeout(()=>t.hidden=true,ms)}
// How large the paper is, wherever that is written
export function sized(s){for(const b of all('[data-c=fit]'))b.textContent=s}
// How something is used is told the first times only
const toldKey='so-toan:told:v1'
export function teach(key,msg,ms,times=2){
  let all={};try{all=JSON.parse(localStorage.getItem(toldKey))||{}}catch{}
  if((all[key]||0)>=times)return
  all[key]=(all[key]||0)+1;try{localStorage.setItem(toldKey,JSON.stringify(all))}catch{}
  toast(msg,ms)
}
export function hint(msg){$('#tip').textContent=msg;$('#tip').hidden=!msg}
export function status(s,theirs){
  $('#title').dataset.state=/✓/.test(s)?'saved':/^Đang/.test(s)?'saving':'open'
  if(pane)tell({status:s})
  if(!theirs)said=s;$('#status').textContent=pane||!halves.active?said:theirs||said
}
export let said=''
export function close(){pop.hidden=true}
// Where the open menu hangs, for menus that lead to one another
let hung=null
export function popup(el,html){
  const again=!pop.hidden,y=pop.scrollTop,shown=e=>!!e?.getClientRects().length
  if(!el||pop.contains(el))el=hung
  // The bar may have been drawn anew since
  if(el&&!el.isConnected&&el.dataset.c)el=$(`#dock [data-c="${el.dataset.c}"]`)||$(`#float [data-c="${el.dataset.c}"]`)
  // In the simple view most buttons are out of sight: open beside the floating bar instead
  if(!shown(el))el=simple()?$('#float [data-c=more]'):[$('#dock [data-c=settings]'),$('#openTab')].find(shown)||el||document.body
  hung=el
  // What was said before must not lie over the menu
  if(!busy&&!$('#toast button'))$('#toast').hidden=true
  pop.innerHTML=html;pop.hidden=false;pop.dataset.look=simple()?float.at.look:'';update();sized($('[data-c=fit]').textContent)
  // One panel at a time. Closing one that is closed would only lay out the bar anew
  if(float.open&&el.closest('#float'))float.set(false)
  const side=hangUp(el)
  if(again)pop.scrollTop=y;else unfold(pop,side)
}
// The menu goes next to the bar its button is in, on the side where it covers no other bar, and takes the height that is free there
function hangUp(el){
  const gap=8,edge=7,b=el.getBoundingClientRect(),shelved=!shelfEl.hidden,panel=!simple()||document.body.classList.contains('props')||document.body.classList.contains('chosen')
  const bars=shelved?[]:[...all('#float .strip'),...panel?[dock]:[],$('#zoom'),...all(simple()?'#tabs .lid':'#tabs'),$('header')].filter(e=>e?.getClientRects().length&&e.offsetWidth&&e.offsetHeight)
  const own=bars.find(e=>e.contains(el)),o=(own||el).getBoundingClientRect()
  const rest=bars.filter(e=>e!==own&&!(own?.id==='tabs'&&e.matches('header'))).map(e=>e.getBoundingClientRect())
  pop.style.maxHeight='none'
  const w=pop.offsetWidth,h=pop.offsetHeight,cx=b.left+b.width/2,cy=b.top+b.height/2,low=cy>innerHeight/2
  const away={left:'right',right:'left',top:'below',bottom:'above'}[float.at.side],first=simple()&&el.closest('#float,#dock:not(.by)')?away:low?'above':'below'
  const sides=[first,...['below','above','right','left'].filter(s=>s!==first)]
  const tries=sides.map((side,i)=>{
    const across=side==='left'||side==='right'
    const x=clamp(side==='right'?o.right+gap:side==='left'?o.left-gap-w:cx-w/2,edge,Math.max(edge,innerWidth-w-edge))
    let top=side==='below'?o.bottom+gap:edge,bottom=side==='above'?o.top-gap:innerHeight-edge
    // Lying bars above and below narrow the room
    for(const q of rest)if(q.width>q.height&&q.right>x&&q.left<x+w){
      if(q.bottom<innerHeight*.3)top=Math.max(top,q.bottom+gap);else if(q.top>innerHeight*.7&&q.height<90)bottom=Math.min(bottom,q.top-gap)
    }
    const height=Math.min(h,Math.max(0,bottom-top)),y=across?clamp(cy-height/2,top,Math.max(top,bottom-height)):side==='below'?top:bottom-height
    const over=[o,...rest].reduce((n,q)=>n+Math.max(0,Math.min(x+w,q.right)-Math.max(x,q.left))*Math.max(0,Math.min(y+height,q.bottom)-Math.max(y,q.top)),0)
    return {side,x,y,height,cost:over*2+(h-height)*w*(height<180?4:1)+i*200}
  })
  const at=tries.reduce((a,b)=>b.cost<a.cost?b:a)
  Object.assign(pop.style,{left:at.x+'px',top:at.y+'px',maxHeight:Math.max(120,at.height)+'px'})
  return at.side
}
export function modal(name,html,fn,label='Chèn'){
  close();dialog.className='';$('h2').textContent=name;$('#body').innerHTML=html;$('#ok').textContent=label;$('#error').textContent='';put.submit=fn;dialog.showModal();appear(dialog)
  $('#body input, #body textarea')?.focus()
}

// What this module waits for
export function listen(){
  $('#cancel').onclick=()=>dialog.close()
  $('#form').onsubmit=async e=>{
    e.preventDefault();$('#ok').disabled=true
    try{await submit();dialog.close()}catch(err){$('#error').textContent=err.message}
    finally{$('#ok').disabled=false}
  }
}
