// Saving, undo and redo
import * as F from '../files.js'
import {runs} from '../runs.js'
import {bounds,meets} from '../render.js'
import {$,all,board,book,busy,future,gesture,history,idx,leaves,list,pg,put,rev,saveTimer,saved,saving,stage,stirred,thumbTimer,title,token,touched,
  turning} from './state.js'
import {hint,status,toast} from './panels.js'
import {draw} from './canvas.js'
import {centre,keepCamera,mini,visible} from './camera.js'
import {have,loaded,pinNear,settle,show,thumb} from './leaves.js'
import {halves} from './pair.js'
import {controls} from './controls.js'
import {reader} from './reading.js'
export function dirty(page=true,drawn=page){
  if(page&&book)touched.add(pg())
  if(drawn)mini.change()
  if(saved===rev)unsaved=performance.now()
  put.rev++;status('Đang lưu…')
  clearTimeout(saveTimer);put.saveTimer=setTimeout(calmFlush,340)
}
// Copying a large book takes a moment, so wait until the pen is up
// and, if it takes long enough to be felt, for a rest between two strokes, though never for long
let unsaved=0
function calmFlush(){
  const now=performance.now()
  if(gesture&&gesture.type!=='pan')put.saveTimer=setTimeout(calmFlush,150)
  else if(F.effort.last>3&&now-stirred<260&&now-unsaved<2600)put.saveTimer=setTimeout(calmFlush,90)
  else flush()
}
export async function flush(){
  clearTimeout(saveTimer)
  if(saving)return saving.then(ok=>ok&&saved<rev?flush():ok)
  if(saved===rev)return true
  const v=rev,which=touched;put.touched=new Set()
  put.saving=F.save(book,which).then(()=>{put.saved=v;if(saved===rev)status('✓  Đã lưu trên máy');settle();return true}).catch(e=>{
    console.error(e);for(const p of which)touched.add(p)
    status('Chưa lưu');toast('Không lưu được trên máy. Hãy xuất tệp .sotoan để giữ bài.',6500);return false
  }).finally(()=>put.saving=null)
  return saving
}
// Everything of this window on the disk: true only when that is known. Work that is under way may finish first, but a pen
// that is down is not lifted for anyone
export async function allKept(){
  for(const from=performance.now();(busy||turning)&&performance.now()-from<6000;)await new Promise(ok=>setTimeout(ok,25))
  if(busy||turning||gesture)return false
  if(book&&board()&&keepCamera())dirty()
  return !book||await flush()&&rev===saved&&!gesture
}
// The same for both halves, before the window goes away for good. A half that is folded away or still opening counts as
// well, and one that does not answer has not saved. What changed while the other half was writing is looked at again.
export async function readyToQuit(){
  title.blur()
  for(let i=0;i<4;i++){
    const at=rev,[mine,theirs]=await Promise.all([allKept(),halves.kept()])
    if(!mine||!theirs?.ok)return false
    if(rev===at&&rev===saved&&theirs.still)return true
  }
  return false
}
// What a step of undo keeps of a page: what lies on it, in the stretches of runs.js. Those in which nothing changed are the
// very same ones from step to step, and so is a whole page, so ninety steps take little more room than one
const packed=p=>{const {objs,...q}=p;return {...q,runs:p.away?[]:objs.length>400?runs(p).map(r=>r.objs):[[...objs]]}}
const opened=q=>{const {runs,...p}=q;return {...p,objs:q.away?F.nothing:runs.flat()}}
function unchanged(q,p){
  const a=Object.keys(p),b=Object.keys(q);if(a.length!==b.length||a.some(k=>k!=='objs'&&p[k]!==q[k]))return false
  if(p.away)return true
  let i=0;for(const r of q.runs)for(const o of r)if(o!==p.objs[i++])return false
  return i===p.objs.length
}
function snapshot(){
  const last=(history.at(-1)||future.at(-1))?.pages||[],byKey=new Map(last.map(q=>[q.key,q]))
  return {slides:book.slides,reader:book.reader,idx,pages:book.pages.map((p,i)=>{const q=p.key?byKey.get(p.key):last[i];return q&&unchanged(q,p)?q:packed(p)})}
}
export function record(){
  put.happened++;history.push(snapshot());if(history.length>90)history.shift()
  put.future=[];historyUI()
}
export function historyUI(){
  // Its button would undo something else by now
  if($('#toast button'))$('#toast').hidden=true
  for(const el of all('[data-c=undo]'))el.disabled=!history.length
  for(const el of all('[data-c=redo]'))el.disabled=!future.length
}
export function historyStep(back){
  const a=back?history:future,b=back?future:history
  if(!a.length)return
  put.happened++;b.push(snapshot());const kept=a.pop(),prev={...kept,pages:kept.pages.map(opened)}
  const was=board()&&list()
  if(onlyInk(prev)&&(was||inSight(idx))){
    pg().objs=[...prev.pages[idx].objs];put.doomed=put.aimed=null;put.selected=null;put.construction='';put.picks=[];put.glide=0;hint('')
    if(!was)pinNear()
    historyUI();controls();draw();dirty();if(!was)thumbSoon()
    if(was)findChange(was);else if(!loaded(pg()))have(token)
    return
  }
  // What was away then may have been fetched since. It is as it was, or it would have been noted as a step.
  const here=new Map(book.pages.filter(p=>p.key&&!p.away).map(p=>[p.key,p]))
  for(const p of prev.pages){const now=p.away&&here.get(p.key);if(now){p.objs=[...now.objs];delete p.away}}
  book.pages=prev.pages;book.index=prev.idx;put.doomed=put.aimed=null
  if(book.slides!==prev.slides){
    if(prev.slides){book.slides=prev.slides;book.reader=prev.reader}
    else{delete book.slides;delete book.reader}
    reader.mount(book)
  }
  if(was){
    show(0);historyUI();dirty()
    findChange(was);return
  }
  // Go to the change only when its page is out of sight
  show(prev.idx,!inSight(prev.idx));historyUI();dirty()
}
function inSight(i){const s=stage.getBoundingClientRect(),r=leaves[i]?.el.getBoundingClientRect();return !!r&&r.bottom>=s.top+90&&r.top<=s.bottom-90}
// On a board, go to where something came or went if that is out of sight
function findChange(was){
  // Most of it is the same from both ends
  const is=list();let a=0,b=was.length,c=is.length;while(a<b&&a<c&&was[a]===is[a])a++;while(b>a&&c>a&&was[b-1]===is[c-1]){b--;c--}
  const gone=was.slice(a,b),came=is.slice(a,c),old=new Set(gone),now=new Set(came),diff=[...gone.filter(o=>!now.has(o)),...came.filter(o=>!old.has(o))]
  if(diff.length&&!diff.some(o=>meets(o,visible())))centre(bounds({kind:'group',items:diff}))
}
// Is what lies on this page all that differs? Then pages, tabs and canvases can stay as they are
function onlyInk(prev){
  if(prev.idx!==idx||prev.slides!==book.slides||prev.pages.length!==book.pages.length)return false
  const aside=new Set(['objs','away','pics','cam','key'])
  return prev.pages.every((q,i)=>{
    const p=book.pages[i]
    if(q.key&&q.key!==p.key||[...Object.keys(p),...Object.keys(q)].some(k=>!aside.has(k)&&p[k]!==q[k]))return false
    if(i===idx)return !p.away&&!q.away
    return !!q.away||!p.away&&p.objs.length===q.objs.length&&p.objs.every((o,j)=>o===q.objs[j])
  })
}
// The small pictures of pages follow once the pen has been up for a moment, and never while it writes
const behind=new Set()
export function thumbSoon(){behind.add(pg());clearTimeout(thumbTimer);put.thumbTimer=setTimeout(thumbNow,180)}
function thumbNow(){
  if(gesture&&gesture.type!=='pan')return void(put.thumbTimer=setTimeout(thumbNow,120))
  const all=[...behind];behind.clear();for(const p of all)thumb(book.pages.indexOf(p))
}
export function changed(){if(!board())pinNear();draw();dirty();thumbSoon()}

// What this module waits for
export function listen(){
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
  window.onbeforeunload=e=>{if(rev!==saved){flush();e.preventDefault();e.returnValue=true}}
}
