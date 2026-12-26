// Two books side by side, and what the two halves tell each other
import * as F from '../files.js'
import {recall as recallFloat} from '../float.js'
import {clean as cleanLab} from '../labs/cards.js'
import {still as calm} from '../motion.js'
import {blank} from '../render.js'
import {appKey,recallApp} from '../setup.js'
import {guestLine,keepPairs,pane,splitter} from '../split.js'
import {recall,wear} from '../theme.js'
import {unpack} from './gifts.js'
import {$,board,book,busy,covered,fast,gesture,idx,mode,modes,neat,neatLevel,pairs,penPreferences,prefsKey,put,rev,saved,selected,stage,tabs,theme,turning,wanted,
  zoom} from './state.js'
import {close,said,status,toast} from './panels.js'
import {allKept,dirty} from './history.js'
import {magnify,resize,sorter} from './leaves.js'
import {comeTo,fresh,goTab,placeOf,rooms,showTabs} from './books.js'
import {cursor,letGo,setMode} from './tool.js'
import {float,hang,highlight,lightLeaves,simple,tuck,view2} from './simple.js'
import {controls} from './controls.js'
import {shelfEl,wearGround} from './library.js'
import {reader} from './reading.js'
import {job,openFiles} from './opening.js'
import {lab,putLab} from './lab.js'
import {command} from './commands.js'
import {lowLatency} from './writing.js'
import {neatly} from './auto-beautify.js'
import {endGesture} from './selecting.js'
import {theirHand} from './hand.js'
// ---- Two books side by side, see split.js
export const halves=pane?{on:false,id:null,active:false,kept:async()=>({ok:true,still:true}),tell(){},close(){},fold(){},show(){},aim(){}}:splitter($('#desk'),{calm,moved(){noted()},pushed:gone=>pushed(gone).catch(sorry),changed(){if(!book)return;noted();/* what stays on the screen is what opens next time */if(!halves.on)F.touch(book).catch(console.error);if(book.slides)reader.mount(book);showTabs();view2();lit()},said:heard})
export const pairOf=id=>pairs.find(p=>p.main===id||p.id===id)
export function noted(){
  if(pane)return
  const p=halves.on&&pairOf(book.id);if(p){p.side=halves.side;p.part=halves.part}
  keepPairs(pairs,p?p.main:null)
}
// The book in the frame must be let go before this window may open it
export async function dissolve(p){if(halves.id===p.id)await halves.close();put.pairs=pairs.filter(q=>q!==p);showTabs()}
export async function bringBack(p,id=p.main){
  await goTab(p.main);if(book.id!==p.main)return
  const at=!halves.on&&!board()&&tabs.find(t=>t.id===p.main)?.at
  rooms.delete(p.id);await halves.open(p.id,p.side,p.part);halves.tell({tools:tooling()})
  // It was laid out for the whole window first, where a page is wider and may not reach as far
  if(at&&book.id===p.main&&at.zoom===zoom&&idx===at.i){resize();comeTo(at)}
  // Something else was chosen in the meantime
  if(pairOf(book.id)!==p)return halves.fold()
  if(id===p.id){halves.active=true;halves.tell({active:true});halves.focus();lit()}
}
export const sorry=e=>{console.error(e);toast(e.message,4500)}
// The bar stands in the half that is being used. The tools in it are the same for both.
export function lit(){
  const away=pane?!awakeHere:halves.active;document.body.classList.toggle('elsewhere',away);if(away)float.set(false);else{if(simple()&&book){float.seat();highlight(true)}}
  if(!pane){status(said,halves.active?theirStatus:'');lightLeaves()}
}
export let awakeHere=false,theirStatus='',theirGround='',deaf=false
function wakeHere(){
  if(pane){if(!awakeHere){awakeHere=true;tell({active:true});lit()}}
  else if(halves.active){halves.active=false;halves.tell({active:false});lit()}
}
export const tell=pane?guestLine(async m=>{
  if(m.tools)take(m.tools)
  if('active' in m){awakeHere=m.active;if(!m.active&&gesture?.type!=='ink'&&selected)letGo();lit()}
  if(m.title){book.title=m.title;dirty(false)}
  if(m.face!==undefined&&board())wearGround(m.face)
  if(m.open){if(!tabs.some(t=>t.id===m.open))tabs.push({id:m.open,at:placeOf(m.open)});try{await goTab(m.open)}catch(e){sorry(e)}put.tabs=tabs.filter(t=>t.id===book.id);tell({opened:book.id})}
  if(m.do)command(m.do).catch(sorry)
  if(m.put)job(()=>putLab(m.put),m.said||'')
  if(m.zoom)zoomHere(m.zoom)
  if('hand' in m)theirHand(m.hand)
  if(m.pinch)pinchHere(...m.pinch)
  if(m.release){if(gesture)endGesture();tell({released:await allKept()})}
  if(m.keep){const at=rev,was=saved===rev,ok=await allKept();tell({kept:{ok,still:was&&rev===at}})}
}):m=>halves.tell(m)
function heard(m){
  if(m.tools)take(m.tools)
  if(m.active){halves.active=true;close();if(selected)letGo();lit()}
  if(m.status){theirStatus=m.status;status(said,theirStatus)}
  if(m.step)step(m.step,halves.id)
  if(m.nth)nthTab(m.nth)
  if(m.zoom)zoomKey(m.zoom,true)
  if('hand' in m)theirHand(m.hand)
  if('tuck' in m)tuck(m.tuck)
  if(m.files)openFiles(m.files)
  if('ground' in m){theirGround=m.ground;hang()}
  if(m.half){put.theirHalf=m.half;lightLeaves()}
  if(m.lab){const l=cleanLab(m.lab);if(l)lab.show(l).catch(sorry)}
  if(m.do)command(m.do,m.do==='openTab'||m.do==='library'?$('#openTab'):null).catch(sorry)
}
// Zoom keys are about what lies below the pointer, as the wheel is: the PDF, this half or the other one. The window with
// the tabs decides, for only it sees both halves. With the pointer over neither it is the half that is being used.
export function zoomKey(k,theirs=halves.active){
  if(halves.on&&($('#pane').matches(':hover')||theirs&&!$('#desk>main').matches(':hover')))halves.tell({zoom:k});else zoomHere(k)
}
function zoomHere(k){
  if(!gesture&&!busy&&!covered()&&shelfEl.hidden)command(reader.over()?{plus:'refIn',minus:'refOut',fit:'refFit'}[k]:k).catch(sorry)
}
function pinchHere(x,y,k){
  const el=document.elementFromPoint(x,y);if(!el||gesture||busy||covered()||!shelfEl.hidden)return
  if(el.closest('#reference'))reader.grow(k,x,y);else if(stage.contains(el))magnify(zoom*k,x,y)
}
// The same pens, colours and looks in both halves
// They are sent along, because what one half has just stored may not have reached the other
const common=[prefsKey,'so-toan:theme:v1','so-toan:simple:v1',appKey],tooling=()=>({mode,kept:common.map(k=>localStorage.getItem(k))})
export function share(){if(!deaf&&(pane||halves.on))tell({tools:tooling()})}
function take({mode:m,kept}){
  const quick=fast,tidy=neat+neatLevel;deaf=true
  try{
    common.forEach((k,i)=>{if(typeof kept?.[i]==='string')localStorage.setItem(k,kept[i])})
    ;({color:put.color,marker:put.marker,size:put.size,nibSize:put.nibSize,flair:put.flair,leadColor:put.leadColor,leadSize:put.leadSize,lead:put.lead,sound:put.sound,volume:put.volume,amp:put.amp,hand:put.hand,writer:put.writer,broad:put.broad,penOnly:put.penOnly,pressure:put.pressure,straight:put.straight,foresee:put.foresee,catching:put.catching,scratch:put.scratch,tapping:put.tapping,dialing:put.dialing,zoomDial:put.zoomDial,waveBack:put.waveBack,penAfter:put.penAfter,merging:put.merging,silky:put.silky,strength:put.strength,steady:put.steady,fast:put.fast,style:put.style,lineStyle:put.lineStyle,figure:put.figure,rubber:put.rubber,wipe:put.wipe,neat:put.neat,neatLevel:put.neatLevel}=penPreferences())
    put.app=recallApp();put.theme=recall();wear(theme);unpack();const {on,...at}=recallFloat();Object.assign(float.at,at)
    if(fast!==quick)lowLatency()
    if(neat+neatLevel!==tidy)neatly()
    hang()
    const known=modes.includes(m)||m==='space'&&!!book&&!board()
    // In the middle of a stroke the tool stays; it changes once that is done, see catchUp
    if(!book||gesture){if(gesture&&known)put.theirTool=m;else if(known)put.mode=m;return}
    if(known&&m!==mode)setMode(m);else{controls();cursor()}
    float.seat()
  }finally{queueMicrotask(()=>deaf=false)}
}
// Show a book: where it is already, or in the half that is being used
export async function reach(id){
  const p=pairOf(id)
  if(halves.on&&id===halves.id){halves.active=true;halves.tell({active:true});halves.focus();return lit()}
  if(halves.on&&id===book.id)return wakeHere()
  if(!p)return goTab(id)
  if(innerWidth>=640)return bringBack(p,id)
  // Too narrow for both
  if(id===halves.id)await halves.close()
  return goTab(id)
}
// The same as pressing that tab
export function nthTab(n){const t=tabs[n-1];if(t&&!gesture&&!sorter.busy())command('tab-'+t.id).catch(sorry)}
export function step(by,from=turning?wanted:book.id){
  const i=tabs.findIndex(t=>t.id===from),n=tabs.length;if(n>1)command('tab-'+tabs[(i+by+n)%n].id).catch(sorry)
}
export const roomForTwo=()=>innerWidth>=640||void toast('Cửa sổ hơi hẹp để chia đôi, hãy kéo rộng ra',3000)
export async function beside(id,side){
  if(!roomForTwo())return
  for(const q of [pairOf(id),pairOf(book.id)])if(q)await dissolve(q)
  const p={main:book.id,id,side,part:.5};pairs.push(p);rooms.delete(id)
  try{await halves.open(id,side,.5)}catch(e){put.pairs=pairs.filter(q=>q!==p);showTabs();throw e}
  halves.tell({tools:tooling()});if(pairOf(book.id)!==p)halves.fold()
}
// Another book takes the place of one of the two
async function replace(id,at){
  const p=pairOf(book.id),q=pairOf(id);if(q)await dissolve(q)
  if(at===halves.side){const was=p.id;p.id=id;rooms.delete(id);try{await halves.open(id)}catch(e){p.id=was;throw e}}
  else{p.main=id;wakeHere();await goTab(id)}
  showTabs()
}
// The only open book was dragged to a half: beside it comes the one read last, or a new one if there is no other
async function company(side){
  if(!roomForTwo())return
  let b=(await F.books()).find(b=>b.id!==book.id);const old=!!b
  if(!old)await F.save(b=fresh('Sổ mới',[blank()]))
  if(!tabs.some(t=>t.id===b.id))tabs.push({id:b.id,title:b.title,board:b.board})
  await beside(b.id,side);toast((old?'Đã mở bên cạnh: ':'Đã tạo sổ mới bên cạnh: ')+b.title,3400)
}
// What letting go of a tab over a half would do, if anything
export function dropping(id,at){
  if(!halves.on){
    if(id!==book.id)return ()=>beside(id,at)
    const i=tabs.findIndex(t=>t.id===id),near=[...tabs.slice(i+1),...tabs.slice(0,i).reverse()],other=near.find(t=>!pairOf(t.id))||near[0],away=at==='left'?'right':'left';return other?()=>beside(other.id,away):()=>company(away)
  }
  if(id===halves.id||id===book.id)return (id===halves.id)===(at!==halves.side)&&(async()=>halves.flip())
  return ()=>replace(id,at)
}
// The line pushed all the way to an edge closes the half that it was pushed over
export async function pushed(gone){
  const p=pairOf(book.id);if(!p)return
  const left=gone===halves.side?null:p.id;await dissolve(p);if(left)await goTab(left)
}

// What this module waits for
export function listen(){
  document.addEventListener('pointerdown',e=>{if(pane||halves.on&&e.target.closest('main')){window.focus();wakeHere()}},true)
}
