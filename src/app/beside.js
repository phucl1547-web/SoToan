// What can be done with a selection stands next to it, not at the tools. While the selection or the paper under it moves,
// the bar steps aside, and comes back beside it when all is still.
import {$,all,board,dock,gesture,list,paper,scale,selected,stage,view} from './state.js'
import {bounds,parts} from '../render.js'
import {besideOf} from '../place.js'
import {simple} from './simple.js'
import {trimDock} from './controls.js'
let was='',timer=0
function onScreen(){
  const r=(board()?stage:paper).getBoundingClientRect()
  return b=>{const left=r.left+(b.x-view.x)*scale,top=r.top+(b.y-view.y)*scale;return {left,top,right:left+b.w*scale,bottom:top+b.h*scale}}
}
const where=()=>onScreen()(bounds(selected))
// What else is written close enough to be covered
function around(o,w,h){
  const at=onScreen(),mine=new Set(parts(selected)),near=[]
  for(const q of list()){if(mine.has(q))continue;const b=at(bounds(q));if(b.right>o.left-w&&b.left<o.right+w&&b.bottom>o.top-h-50&&b.top<o.bottom+h+30)near.push(b)}
  return near
}
const same=o=>[o.left,o.top,o.right,o.bottom].map(Math.round).join()
const still=()=>{clearTimeout(timer);timer=0;dock.classList.remove('away')}
// Puts the bar in its place; false when nothing is selected, so that it goes where the tools want it
export function stand(){
  const on=!!selected
  if(!was&&on)dock.classList.remove('melted')
  if(dock.classList.contains('by')!==on){dock.classList.toggle('by',on);if(!on){dock.style.left=dock.style.top='';still()}}
  if(!on){was='';return false}
  const w=dock.offsetWidth,h=dock.offsetHeight,home=dock.offsetParent;if(!w||!home)return true
  const o=where(),s=$('#writing').getBoundingClientRect(),a=home.getBoundingClientRect(),room=simple()?{left:s.left,right:s.right,top:s.top+44,bottom:s.bottom}:stage.getBoundingClientRect()
  const bars=all('#float .strip,#zoom,#mini').filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect()),at=besideOf(o,w,h,room,bars,around(o,w,h))
  was=same(o);dock.dataset.by=at.side;dock.style.left=Math.round(at.x-a.left)+'px';dock.style.top=Math.round(at.y-a.top)+'px'
  return true
}
// Called whenever the selection is drawn again
export function follow(){
  if(!selected||!was)return
  if(!timer&&gesture?.turn===undefined&&same(where())===was)return
  dock.classList.add('away');clearTimeout(timer);timer=setTimeout(settle,130)
}
function settle(){
  if(gesture&&selected){timer=setTimeout(settle,130);return}
  still();if(!simple())trimDock();else stand()
}
export function listen(){stage.addEventListener('scroll',follow,{passive:true})}
