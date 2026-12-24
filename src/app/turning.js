// Sheets on their side
import * as F from '../files.js'
import {turned,wide} from '../orient.js'
import {bounds,spill,transform} from '../render.js'
import {book,btn,ico,idx,pg,seat,stage} from './state.js'
import {toast} from './panels.js'
import {dirty,record} from './history.js'
import {show} from './leaves.js'
import {born} from './erasing.js'
// ---- Sheets on their side
export function sheetChoice(p){
  if(p.bg)return ''
  const lie=wide(p)
  return `<strong>Khổ giấy</strong><div class="seg sheets">${[['','rectangle-vertical','Dọc'],['1','rectangle-horizontal','Ngang']].map(([k,i,name])=>`<button data-lie="${k}" class="${!!k===lie?'on':''}" aria-pressed="${!!k===lie}">${ico(i)}<span>${name}</span></button>`).join('')}</div>`
    +turnBook()
}
// The whole notebook at once, always in sight: to lie if any page stands, to stand if any lies
export function turnBook(){
  const own=book.pages.filter(q=>!q.bg);if(own.length<2)return ''
  return (own.some(q=>!wide(q))?btn('lieAll','rectangle-horizontal','Xoay ngang cả sổ',true):'')+(own.some(wide)?btn('standAll','rectangle-vertical','Xoay dọc cả sổ',true):'')
}
const inkFrame=o=>{const b=bounds(o),m=spill(o);return {x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m}}
// Turn this page or all pages. Those of a PDF keep their shape
export async function turnPages(lie,every=false){
  const b=book,todo=(every?b.pages:[pg()]).filter(p=>!p.bg&&wide(p)!==lie);if(!todo.length)return
  // Far pages of a long notebook are only looked at if all fits. Ink that changes has to be here, for Undo
  const made=new Map(),inked=[]
  for(const p of todo){
    if(p.away){const q=await F.peek(b,p),t=turned(q,lie,inkFrame,transform);if(t.objs===q.objs){made.set(p,{...p,w:t.w,h:t.h});continue}await F.fill(b,[p])}
    const t=turned(p,lie,inkFrame,transform);made.set(p,t)
    if(t.objs!==p.objs){inked.push(p);t.objs.forEach((o,i)=>{if(born.has(p.objs[i]))born.set(o,born.get(p.objs[i]))})}
  }
  for(let gone;(gone=inked.filter(p=>p.away)).length;)await F.fill(b,gone)
  if(b!==book)return
  const less=[...made].some(([p,t])=>(t.shrunk||1)<(p.shrunk||1)-.004),s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect(),at=(s.top-a.top)/a.height
  record();b.pages.forEach((p,i)=>{const t=made.get(p);if(t)b.pages[i]=t})
  const shown=show(idx,false),c=seat.el.getBoundingClientRect()
  // The same part of the page stays at the top
  stage.scrollBy(0,c.top-(at>0?s.top-at*c.height:a.top));dirty();await shown
  toast((every?`Đã xoay ${lie?'ngang':'dọc'} ${made.size} trang`:`Đã xoay ${lie?'ngang':'dọc'} trang ${idx+1}`)+(less?', bài thu nhỏ lại cho vừa khổ':''),3800,true)
}
