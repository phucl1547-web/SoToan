// Bookmarks
import * as F from '../files.js'
import {still as calm} from '../motion.js'
import {$,all,board,book,btn,clamp,escape,gesture,ico,idx,leaves,mode,paper,pg,put,scale,selected,stage,update,view,zoom} from './state.js'
import {close,modal,popup,toast} from './panels.js'
import {dirty,record} from './history.js'
import {camera,farthest} from './camera.js'
import {show} from './leaves.js'
import {adjustable,float,lidded,simple} from './simple.js'
import {homing} from './hand.js'
// ---- Bookmarks: a ribbon on a page of a notebook, or a flag on a board that remembers the view. Going back to a
// flag puts it in the upper left corner again.
const inkset=['#dc473e','#ef961e','#2060cf','#087664','#904ac4','#33424d']
const markList=()=>board()?pg().marks||[]:book.pages.flatMap((p,i)=>p.mark?[{...p.mark,i}]:[])
const markName=m=>m.name||(board()?'Vị trí':`Trang ${m.i+1}`)
// Clear of the floating bar, if that stands in this corner
function corner(){const {side,spot}=float.at,away=simple()&&spot==='start';return [away&&side==='left'?90:24,(away&&side==='top'?96:24)+lidded()]}
export function writeMark(id,change){
  record()
  if(board()){const now=(pg().marks||[]).flatMap(m=>m.id===id?change?[{...m,...change}]:[]:[m]);if(now.length)pg().marks=now;else delete pg().marks}
  else{const p=book.pages.find(p=>p.mark?.id===id);if(p){if(change)p.mark={...p.mark,...change};else delete p.mark}}
  flags(true);dirty()
}
function addMark(){
  const all=markList(),m={id:F.uid(),name:'',color:inkset[all.length%inkset.length]};record()
  if(board()){const [a,b]=corner();Object.assign(m,{name:'Vị trí '+(all.length+1),x:view.x+a/scale,y:view.y+b/scale,z:zoom});pg().marks=[...all,m]}else pg().mark=m
  flags(true,m.id);dirty();return m
}
export function toggleMark(){
  if(!board()&&pg().mark){writeMark(pg().mark.id,null);toast('Đã bỏ dấu trang',1500)}
  else{const m=addMark();toast(board()?'Đã đánh dấu “'+m.name+'”':'Đã đánh dấu trang '+(idx+1),1800)}
}
export function goMark(id){
  const m=markList().find(m=>m.id===id);if(!m)return
  if(board()){const z=clamp(m.z,farthest,8),[a,b]=corner();fly(m.x-a/z,m.y-b/z,z)}
  else{
    const far=Math.abs(m.i-idx),s=stage.getBoundingClientRect(),top=leaves[m.i].el.getBoundingClientRect().top-s.top-parseFloat(getComputedStyle($('#spacer')).paddingTop)
    // Near pages glide into view, far ones would rush past empty
    if(far<4&&!calm())stage.scrollBy({top,behavior:'smooth'});else show(m.i)
    dirty()
  }
}
export const marksButton=()=>all('#float [data-c=marks],#zoom [data-c=marks],#float [data-c=more]').find(b=>b.getClientRects().length)
// Back to the place where the board began, at full size
export function goHome(){if(board())fly(0,0,1)}
export function markMenu(el){
  const all=markList(),here=!board()&&pg().mark
  popup(el,`<strong>${board()?'Dấu vị trí':'Dấu trang'}</strong>`+btn('mk-toggle',board()?'map-pin-plus':here?'bookmark':'bookmark-plus',board()?'Đánh dấu chỗ đang xem':here?'Bỏ dấu trang này':'Đánh dấu trang này',true,!!here)+(all.length?'<hr>':`<small class="none">${board()?'Dấu nhớ cả vị trí lẫn mức thu phóng.':'Chưa có trang nào được đánh dấu.'}</small>`)
    +all.map(m=>`<div class="mk"><button data-c="mk-go-${m.id}">${ico(board()?'map-pin':'bookmark')}<span>${escape(markName(m))}</span>${board()||!m.name?'':`<small>tr. ${m.i+1}</small>`}</button><button data-c="mk-edit-${m.id}" title="Sửa dấu" aria-label="Sửa ${escape(markName(m))}">${ico('pen-line')}</button><button data-c="mk-drop-${m.id}" title="Xóa dấu" aria-label="Xóa ${escape(markName(m))}">${ico('trash-2')}</button></div>`).join(''))
  all.forEach((m,i)=>$(`#pop .mk:nth-of-type(${i+1})`).style.setProperty('--ink',m.color))
}
export function editMark(id){
  const m=markList().find(m=>m.id===id);if(!m)return
  let col=m.color
  modal(board()?'Sửa dấu vị trí':'Sửa dấu trang',`<label>Tên</label><input id="name" maxlength="60" value="${escape(m.name)}" placeholder="${escape(markName(m))}"><label>Màu</label><div class="dyes">${inkset.map(v=>`<button type="button" data-ink="${v}" class="${v===col?'on':''}" style="background:${v}" aria-label="Màu ${v}"></button>`).join('')}</div>${board()?'<label><input type="checkbox" id="again"> Dời dấu tới chỗ đang xem</label>':''}`,()=>{
    const [a,b]=corner();writeMark(id,{name:$('#name').value.trim()||(board()?m.name:''),color:col,...$('#again')?.checked&&{x:view.x+a/scale,y:view.y+b/scale,z:zoom}})},'Lưu')
  for(const b of all('[data-ink]'))b.onclick=()=>{col=b.dataset.ink;for(const q of all('[data-ink]'))q.classList.toggle('on',q===b)}
}
// Ribbons on the pages and in the list of pages, flags on a board
let planted=null
export function flags(again,fresh){
  if(!board()){
    if(planted){for(const f of all('#paper .flag'))f.remove();planted=null}
    for(const l of leaves){
      let r=l.el.querySelector(':scope>.ribbon');const m=l.p.mark
      if(!m){r?.remove();continue}
      if(!r){r=document.createElement('button');r.className='ribbon';l.el.append(r)}
      r.dataset.c='mk-edit-'+m.id;r.title=m.name||'Dấu trang';r.setAttribute('aria-label','Dấu trang: '+(m.name||`trang ${l.i+1}`));r.style.setProperty('--ink',m.color);r.classList.toggle('fresh',m.id===fresh)
    }
    for(const b of all('#pages button')){const m=book.pages[+b.dataset.c.slice(1)]?.mark;b.classList.toggle('marked',!!m);if(m)b.style.setProperty('--ink',m.color)}
    return
  }
  const list=pg().marks
  if(!list?.length){
    if(planted){for(const f of all('#paper .flag'))f.remove();planted=null}
    return
  }
  if(again||planted!==list){
    for(const f of all('#paper .flag'))f.remove()
    for(const m of list){const f=document.createElement('button');f.className='flag'+(m.id===fresh?' fresh':'');f.dataset.c='mk-edit-'+m.id;f.title=markName(m);f.setAttribute('aria-label','Dấu vị trí: '+markName(m));f.style.setProperty('--ink',m.color);f.innerHTML=ico('map-pin')+`<span>${escape(markName(m))}</span>`;paper.append(f)}
    planted=list;update()
  }
  ;[...all('#paper .flag')].forEach((f,i)=>{
    const x=(list[i].x-view.x)*scale,y=(list[i].y-view.y)*scale
    f.style.transform=`translate(${x}px,${y}px)`;f.hidden=x<-260||y<-10||x>stage.clientWidth+20||y>stage.clientHeight+40
  })
}
// Travel over the board: out far enough to see both ends, then in again
export function fly(x,y,z,done=()=>{}){
  if(calm()){camera(x,y,z);return done()}
  const w=stage.clientWidth,h=stage.clientHeight,from={x:view.x+w/2/zoom,y:view.y+h/2/zoom,z:zoom},to={x:x+w/2/z,y:y+h/2/z,z},far=Math.hypot((to.x-from.x)/w,(to.y-from.y)/h),dip=Math.min(1,.9/(far*Math.min(from.z,to.z)||1e-9)),ms=Math.min(950,380+150*Math.log2(1+far*Math.min(from.z,to.z))),run=flight.now={},t0=performance.now();put.glide=0
  requestAnimationFrame(function step(t){
    if(flight.now!==run||gesture&&!homing)return done()
    const k=clamp((t-t0)/ms,0,1),e=k<.5?4*k**3:1-(2-2*k)**3/2
    if(k>=1){flight.now=null;camera(x,y,z);return done()}
    const q=Math.exp(Math.log(from.z)*(1-e)+Math.log(to.z)*e+Math.log(dip)*Math.sin(Math.PI*k)*(dip<1?1:0)),cx=from.x+(to.x-from.x)*e,cy=from.y+(to.y-from.y)*e
    camera(cx-w/2/q,cy-h/2/q,q);requestAnimationFrame(step)
  })
}
export const flight={now:null}

// What this module waits for
export function listen(){
  // A press on the tool in the hand opens its panel
  $('#float').addEventListener('click',e=>{
    const b=e.target.closest('[data-c]');if(!b)return
    if(b.dataset.c===mode&&adjustable(mode)&&!selected){e.stopPropagation();close();float.set(!float.open,true)}
    else if(float.open&&!/^(undo|redo)$/.test(b.dataset.c))float.set(false)
  })
  document.addEventListener('pointerdown',e=>{if(simple()&&float.open&&!e.target.closest('#float,#dock,#pop,dialog'))float.set(false)},true)
}
