// Open books, one tab each, and changing their contents
import * as F from '../files.js'
import {parts,spin,transform} from '../render.js'
import {hold as unsettle} from '../runs.js'
import {pane} from '../split.js'
import {tabStrip} from '../tabs.js'
import * as tape from '../tape.js'
import {$,board,book,busy,camTimer,clamp,clickPos,escape,future,gesture,history,holding,ico,idx,keys,laidBy,leaves,list,mode,pairs,paper,pg,put,rev,
  saved,scale,seat,selected,stage,tabs,title,update,view,wanted,writer,zoom} from './state.js'
import {status,toast} from './panels.js'
import {changed,dirty,flush,historyUI,record} from './history.js'
import {farthest,keepCamera,leastPage} from './camera.js'
import {centreAcross,holdPage,shed,show} from './leaves.js'
import {bringBack,dissolve,dropping,halves,noted,pairOf,reach,sorry} from './pair.js'
import {cursor,setMode} from './tool.js'
import {closeShelf} from './library.js'
import {reader} from './reading.js'
import {command} from './commands.js'
import {douse,glows} from './writing.js'
import {endGesture} from './selecting.js'
import {born} from './erasing.js'
import {bars,dress} from './start.js'
export function resume(){closeShelf();if(laidBy&&!halves.on)bookInPlace();put.laidBy=false}
export async function bookInPlace(){const p=pairOf(book.id);if(p&&innerWidth>=640)await bringBack(p).catch(sorry)}
// ---- Open books, one tab each
export const tabsKey='so-toan-tabs'
// The books used last stay in memory with their undo steps. The others are read from the disk again.
// In the second half none do: the other half may change them in the meantime.
export const rooms=new Map(),awake=pane?0:3
const strip=tabStrip($('#strip'),{icon:ico,escape,rename,
  reorder(ids,moved){
    if(!ids)return showTabs()
    tabs.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
    // Within the shared tab the sides change places
    const p=pairOf(moved),i=p&&ids.indexOf(p.id),j=p&&ids.indexOf(p.main)
    if(p&&Math.abs(i-j)===1&&(i<j)!==(p.side==='left')){if(halves.on&&halves.id===p.id)return halves.flip();p.side=p.side==='left'?'right':'left';p.part=1-p.part}
    // Pulled apart they are two books again
    if(p&&Math.abs(i-j)>1)return void dissolve(p).catch(sorry)
    showTabs(moved)
  },
  pulled:{over(id,x,y){const at=id&&halves.aim(x,y);halves.show(at&&dropping(id,at)?at:null);return at},drop:(id,at)=>{const go=dropping(id,at);if(go&&!busy&&!gesture)go().catch(sorry)}},shut:id=>command('shut-'+id)})
export function showTabs(anchor=book.id){
  // Two notebooks side by side share one tab, in the order in which they stand
  if(pane)return
  put.pairs=pairs.filter(p=>[p.id,p.main].every(id=>tabs.some(t=>t.id===id)))
  for(const p of pairs){
    const g=tabs.find(t=>t.id===p.id),me=tabs.find(t=>t.id===p.main),[stay,move]=anchor===g.id?[g,me]:[me,g];put.tabs=tabs.filter(t=>t!==move);const i=tabs.indexOf(stay);tabs.splice((move===g)===(p.side==='left')?i:i+1,0,move)
  }
  noted()
  strip(tabs,book.id,id=>{const p=pairOf(id);return !p?'':id===p.id?p.side:p.side==='left'?'right':'left'},halves.on?halves.id:null);update()
  try{localStorage.setItem(tabsKey,JSON.stringify(tabs.map(t=>t.id)))}catch{}
}
// The name is typed right on the tab
export function rename(){
  const tab=$('.tab.on');tab.scrollIntoView({block:'nearest',inline:'nearest'});const r=tab.getBoundingClientRect()
  Object.assign(title.style,{left:r.left+28+'px',top:r.top+3+'px',width:Math.max(110,r.width-58)+'px'})
  title.value=book.title;title.hidden=false;title.focus();title.select()
}
// Where a notebook is being read, relative to its page. A board keeps that itself. It is written down too, so that the
// tabs come back as they were when the app is opened again, in both halves.
const placesKey='so-toan-places',places=()=>{try{return JSON.parse(localStorage.getItem(placesKey))||{}}catch{return {}}}
export function placeOf(id){
  const a=places()[id];return a&&Number.isInteger(a.i)&&a.i>=0&&[a.zoom,a.x,a.y].every(Number.isFinite)?{...a,zoom:clamp(a.zoom,leastPage,4)}:null
}
let placing
export function placeSoon(){clearTimeout(placing);placing=setTimeout(keepPlace,400)}
function keepPlace(){
  clearTimeout(placing);const t=tabs.find(t=>t.id===book?.id),s=stage.getBoundingClientRect(),a=seat?.el.getBoundingClientRect();if(!t)return
  t.at=board()||!a?.width||!s.width?null:{i:idx,zoom,x:(s.left-a.left)/a.width,y:(s.top-a.top)/a.height}
  const all=places();delete all[t.id];if(t.at)all[t.id]=t.at
  try{localStorage.setItem(placesKey,JSON.stringify(Object.fromEntries(Object.entries(all).slice(-60))))}catch{}
}
export function comeTo(at){
  if(leaves[at.i]&&seat!==leaves[at.i])return
  const s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect();stage.scrollBy(Math.round(a.left-s.left+at.x*a.width),Math.round(a.top-s.top+at.y*a.height))
}
// Remember what is on screen, relative to the page being read
function park(){
  keepPlace()
  rooms.set(book.id,{book,history,future})
  for(const id of rooms.keys()){if(rooms.size<=awake)break;rooms.delete(id)}
}
// Clicks can come faster than books open: only the last one counts
export function goTab(id){
  put.wanted=id
  // With nothing to wait for, a plain try/finally would end before the assignment and block every later switch
  return put.turning||=(async()=>{while(wanted!==book.id){const id=wanted;await switchBook(rooms.get(id)?.book||await F.read(id),true)}})().finally(()=>put.turning=null)
}
let shutBefore=false
// The tab that was closed last comes back
let shutTabs=[]
export async function reopen(){
  const all=await F.books();let id
  while((id=shutTabs.pop())&&(tabs.some(t=>t.id===id)||!all.some(b=>b.id===id)));
  if(id)await reach(id);else toast('Không có tab nào vừa đóng',1800)
}
export async function closeTab(id){
  const i=tabs.findIndex(t=>t.id===id),p=pairOf(id);if(i<0||tabs.length<2)return
  const next=p?p.id===id?p.main:p.id:(tabs[i+1]||tabs[i-1]).id;if(p)await dissolve(p)
  // Its partner stays, or its neighbour comes
  if(id===book.id)await reach(next)
  if(id===book.id)return
  put.tabs=tabs.filter(t=>t.id!==id);rooms.delete(id);shutTabs=[...shutTabs.filter(q=>q!==id),id].slice(-20);showTabs()
  if(!shutBefore)toast('Đã đóng tab. Sổ vẫn còn trên máy. Mở lại: '+keys('Ctrl + Shift + T'),3500);shutBefore=true
}
export async function switchBook(b,stored=false){
  if(!b)throw Error('Không tìm thấy sổ này trên máy')
  await F.initAssets(b)
  // Something may still be written while this waits, so go only when all of it is on the disk
  while(book){
    if(board()&&keepCamera())dirty()
    if(!await flush())throw Error('Hãy tải bản sao trước khi chuyển sổ')
    if(gesture)endGesture()
    if(rev===saved){park();break}
  }
  // A book that does not belong beside the one in the frame is shown alone
  if(halves.on&&pairOf(b.id)?.id!==halves.id)halves.fold()
  const room=rooms.get(b.id);rooms.delete(b.id)
  let tab=tabs.find(t=>t.id===b.id);if(!tab)tabs.push(tab={id:b.id})
  put.touched=new Set();put.book=b;tab.title=b.title;tab.board=!!b.pages[0].board;put.doomed=put.aimed=null;holdPage(false);showTabs()
  glows.forEach(douse);put.whole=null;for(const l of leaves)shed(l)
  tape.liftAll(false);tape.lay(paper,{objs:[]})
  const at=tab.board?null:tab.at
  title.value=b.title;put.history=room?.history||[];put.future=room?.future||[];historyUI();put.zoom=at?.zoom||1
  put.idx=clamp(at?.i??b.index??0,0,b.pages.length-1);put.view={x:0,y:0};put.shown=null;clearTimeout(camTimer)
  if(board()&&Array.isArray(pg().cam)&&pg().cam.length===3&&pg().cam.every(Number.isFinite)){const [x,y,z]=pg().cam;put.view={x,y};put.zoom=clamp(z,farthest,8)}
  if(board()&&mode==='space')put.mode=writer
  document.body.classList.toggle('board',board());dress();bars();cursor();reader.mount(book)
  const shownAll=show(idx,!at)
  if(!at&&!board())centreAcross()
  if(at)comeTo(at)
  await shownAll
  if(stored&&!room)F.tidy(b).catch(console.error)
  // A long notebook from before is written page by page once
  if(stored&&(b.split||b.pages.length<=20)){await F.touch(b);if(rev===saved)status('✓  Đã lưu trên máy')}else{dirty();await flush()}
}
export function fresh(name,pages){return {id:F.uid(),title:name,pages,index:0}}
export function insert(o){
  record();list().push(...parts(o));setMode(selected?holding():'select',o);changed()
}
export function place(o,old){
  let b=paper.getBoundingClientRect(),s=stage.getBoundingClientRect()
  let [x,y]=clickPos||[(s.left+s.width/2-b.left)/scale,(s.top+s.height*.43-b.top)/scale]
  put.clickPos=null
  if(old){
    record();list()[list().indexOf(old)]=o;o.x=old.x;o.y=old.y
    if(old.angle){
      // The corner where the text starts stays in place
      const [u,v]=spin([old.x,old.y],[old.x+old.w/2,old.y+old.h/2],old.angle),[p,q]=spin([o.w/2,o.h/2],[0,0],old.angle)
      o.angle=old.angle;o.x=u+p-o.w/2;o.y=v+q-o.h/2
    }
    setMode(holding(),o);changed();return
  }
  if(board()){
    // New things appear at the same size on screen at any zoom
    transform(o,{...o},0,0,1/scale,0,0,1/scale);o.x=x+view.x-o.w/2;o.y=y+view.y-o.h/2;return insert(o)
  }
  o.x=clamp(x-o.w/2,6,pg().w-o.w-6);o.y=clamp(y-o.h/2,6,pg().h-o.h-6);insert(o)
}
export function editable(){
  record()
  const at=new Map(list().map((o,i)=>[o,i])),old=parts(selected)
  put.selected=structuredClone(selected);unsettle(parts(selected));parts(selected).forEach((o,i)=>{list()[at.get(old[i])]=o;if(born.has(old[i]))born.set(o,born.get(old[i]));if(o.kind==='tape')tape.lift(o,tape.lifted(old[i]))})
  return selected
}

// What this module waits for
export function listen(){
  addEventListener('pagehide',keepPlace)
  stage.addEventListener('scroll',placeSoon,{passive:true})
}
