// During a session the bars can wait out of sight until the pointer comes near them. Only their opacity changes, so the
// paper never moves, and nothing is measured or changed while something is being written.
import {$,all,dock,gesture} from './state.js'
import {halves} from './pair.js'
import {simple} from './simple.js'
const from=64,till=110,rest=450,later=new Map
let off=null,rects=[],read=-1e9
const bars=()=>all('header,#readerBar,#zoom,#float,#dock')
// A menu, an open panel of a tool, a bar that is being moved or one that is used with the keyboard stays
const held=el=>gesture||!$('#pop').hidden||$('#float').classList.contains('moving')||simple()&&dock.offsetWidth||el.querySelector(':focus-visible')
function hide(el){
  clearTimeout(later.get(el));later.set(el,setTimeout(()=>{if(held(el))return hide(el);later.delete(el);el.classList.remove('near')},rest))
}
function look(e){
  if(gesture)return
  if(e.timeStamp-read>400){read=e.timeStamp;rects=bars().map(el=>[el,(el.id==='float'?el.firstElementChild:el).getBoundingClientRect()])}
  for(const [el,r] of rects){
    const seen=el.classList.contains('near'),m=seen?till:from
    if(r.width&&e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m){clearTimeout(later.get(el));later.delete(el);if(!seen)el.classList.add('near')}
    else if(seen&&!later.has(el))hide(el)
  }
}
export function hush(on){
  on=on&&!halves.active;if(on===!!off)return
  if(!on){off.abort();off=null;for(const t of later.values())clearTimeout(t);later.clear();document.body.classList.remove('hush');for(const el of bars())el.classList.remove('near');return}
  off=new AbortController();read=-1e9;const o={signal:off.signal,passive:true,capture:true}
  for(const el of bars()){el.classList.add('near');hide(el)}
  document.body.classList.add('hush');addEventListener('pointermove',look,o);addEventListener('pointerdown',look,o)
}
