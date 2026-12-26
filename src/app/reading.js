// PDFs beside the notes or by themselves
import * as F from '../files.js'
import {wide} from '../orient.js'
import {choosePages} from '../pdfpick.js'
import {createReader} from '../reader.js'
import {readPiece,reads} from '../readtext.js'
import {blank} from '../render.js'
import {pane} from '../split.js'
import {$,board,book,btn,busy,clamp,color,covered,escape,gesture,ico,idx,keys,leaves,mac,pg,pop,put,readingText,scale,seat,stage,tabs,update,writer} from './state.js'
import {modal,popup,toast} from './panels.js'
import {dirty,record} from './history.js'
import {activate,show,sorter} from './leaves.js'
import {beside,halves,pairOf,pushed,reach,roomForTwo,sorry} from './pair.js'
import {fresh,place,switchBook} from './books.js'
import {setMode} from './tool.js'
import {float,simple} from './simple.js'
import {shelfEl} from './library.js'
import {offerText} from './inserts.js'
import {job,openFile,writeOnPdf} from './opening.js'
import {lab} from './lab.js'
// PDF and writing have independent geometry. The slide number travels with the note
// through duplication, sorting, continuation pages, Undo and .sotoan backups.
export const reader=createReader({mac,btn,update,dirty:()=>dirty(false),toast,allowed:()=>!pane&&!halves.on,changed(){splitButton();if(simple()&&book&&seat)float.seat()},toNotebook:i=>job(()=>writeOnPdf(i),''),
  copyClip:make=>job(async()=>{
    // Made while it is being copied, as some browsers only allow that right after a press
    await navigator.clipboard.write([new ClipboardItem({'image/png':make()})]);toast('Đã sao chép. Nhấn '+keys('Ctrl + V')+' trong sổ để dán',3500)
  },''),canEdit:()=>!busy&&!gesture&&!covered()&&!sorter.busy()&&shelfEl.hidden,
  goNote(i,create){
    let n=book.pages.findIndex(p=>p.slide===i)
    if(n===-1){
      if(!create)return
      n=book.pages.findIndex(p=>p.slide>i)
      if(n<0)n=book.pages.length
      record();book.pages.splice(n,0,{...blank('dots',1,wide(pg())),slide:i})
    }
    show(n);dirty()
  },
  // Which page a point is about: the one below it, or else the nearest. A board is one
  pageAt(x,y){
    if(board())return stage
    const far=l=>{const r=l.el.getBoundingClientRect();return Math.max(r.top-y,y-r.bottom,0)+Math.max(r.left-x,x-r.right,0)}
    return leaves.reduce((a,l)=>far(l)<far(a)?l:a)
  },
  // The same as words, where there is something to read them with
  putText:reads()?async(piece,leaf,cx,cy,taken,copy)=>{
    if(readingText)return
    const flat=board(),b=book,p=flat?pg():(leaf||seat).p,r=(flat?stage:(leaf||seat).el).getBoundingClientRect(),W=flat?r.width:p.w,H=flat?r.height:p.h,s=flat?scale:r.width/p.w,at=leaf?[(cx-r.x)/s,(cy-r.y)/s]:null
    put.readingText=true;const slow=setTimeout(()=>toast('Đang đọc chữ…',0),250);let got
    try{got=await readPiece(piece,Math.min(W*.68/piece.width,H*.68/piece.height,1))}catch(e){got=e}
    clearTimeout(slow);put.readingText=false;$('#toast').hidden=true
    if(book!==b||!b.pages.includes(p)||flat&&pg()!==p||gesture||covered()||busy)return
    if(offerText(got,'Không đọc được chữ nào trong vùng này. Bỏ chọn Thành chữ để chèn ảnh',copy?'Sao chép':'Chèn chữ',t=>{
      if(copy){navigator.clipboard.writeText(t.text).then(()=>toast('Đã sao chép chữ',1800)).catch(sorry);return}
      if(!flat){const l=leaves.find(l=>l.p===p);if(!l)throw Error('Trang này không còn trong sổ');activate(l.i)}
      put.clickPos=at;place(t)
    }))taken()
  }:null,
  putClip(encode,leaf,cx,cy){
    if(board()){
      // A board has no pages: the piece goes where it was let go, at a size that suits what is in view
      const r=stage.getBoundingClientRect(),at=leaf?[(cx-r.x)/scale,(cy-r.y)/scale]:null
      return job(async()=>{
        const img=F.add(await encode()),im=await F.load(img),k=Math.min(r.width*.68/im.width,r.height*.68/im.height,1)
        put.clickPos=at;place({kind:'image',img,color,w:k*im.width,h:k*im.height})
      },'')
    }
    const target=leaf||seat
    const r=target.el.getBoundingClientRect(),p=target.p
    const at=leaf?[(cx-r.x)*p.w/r.width,(cy-r.y)*p.h/r.height]:null
    job(async()=>{
      const img=F.add(await encode()),im=await F.load(img)
      const k=Math.min(p.w*.68/im.width,p.h*.68/im.height,1)
      activate(target.i);put.clickPos=at
      place({kind:'image',img,color,w:k*im.width,h:k*im.height})
    },'')
  }
})
export const notePage=p=>({...blank(p.paper,(p.rule||1)/(p.shrunk||1),wide(p)),...Number.isInteger(p.slide)&&{slide:p.slide}})
const slideOf=({w,h,bg,from,pdf,num})=>({w,h,bg,...from&&{from},...pdf&&{pdf,num}})
export function attach(b,slides){
  b.slides=slides.map(slideOf)
  b.reader={open:true,linkedScroll:false,index:clamp(b.index,0,slides.length-1),ratio:45}
  // A board is one endless sheet, so no page of it belongs to a page of the PDF
  if(b.pages[0]?.board)return
  while(b.pages.length<slides.length)b.pages.push(blank('dots',1,!!b.pages.length&&wide(b.pages.at(-1))))
  b.pages.forEach((p,i)=>p.slide=Math.min(i,slides.length-1))
}
// The tab strip stays available in both layouts, including when the other pane has focus.
export function splitButton(){
  if(pane)return
  if(lab.open)lab.arrange()
  const b=$('#splitView'),on=halves.on||reader.active()&&!reader.only
  const label=halves.on?'Tách hai sổ':on?'Ẩn PDF':'Chia đôi màn hình'
  b.classList.toggle('on',on)
  b.setAttribute('aria-pressed',on)
  b.setAttribute('aria-label',label)
  b.setAttribute('aria-keyshortcuts',(mac?'Meta':'Control')+'+\\')
  b.title=label+' ('+keys('Ctrl + \\')+')'
  b.querySelector('span').textContent=on?label:'Chia đôi'
  const s=$('#swapSides');s.hidden=!on;s.title='Đổi hai bên ('+(mac?'⇧ ⌘ \\':'Ctrl + Shift + \\')+')'
}
// What is on the left goes to the right and the other way round: two notebooks, or a PDF and what is written beside it
export function swapSides(){
  if(halves.on)halves.flip()
  else if(reader.active()&&!reader.only)reader.flip()
}
export function chooseBesidePdf(){
  const input=document.createElement('input'),target=book
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{
    const file=input.files[0]
    if(file&&book===target&&!halves.on&&!book.slides)job(()=>attachPdf(file),'')
  }
  input.click()
}
// A new tab beside the PDF that is being read. What comes from a file goes there too, see receive
export let toSide=false
export async function putBeside(b,props){
  await F.save(b);if(props)await F.mark(b.id,props)
  tabs.push({id:b.id,title:b.title,board:b.board});await beside(b.id,'right')
}
export const newBeside=endless=>job(()=>putBeside(fresh(endless?'Bảng vô hạn':'Sổ mới',[endless?{...blank(),board:true}:blank()])),'')
export function pdfBeside(){
  const input=document.createElement('input'),target=book.id
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{const f=input.files[0];if(f&&book.id===target&&!halves.on)job(async()=>{toSide=true;try{await openFile(f,'')}finally{toSide=false}},'')}
  input.click()
}
export function quickSplit(){
  if(halves.on){
    // Keep the book currently in use and return both tabs to the strip.
    return pushed(halves.active?(halves.side==='left'?'right':'left'):halves.side)
  }
  if(book.slides&&!reader.only||book.pages.some(p=>p.bg))return toggleReading()
  // Never take a book away from an existing pair just to fill the other half.
  const other=tabs.filter(t=>t.id!==book.id&&!pairOf(t.id))
  // Beside a PDF that is only read comes another tab. With none free, one is made
  if(reader.only){
    if(!roomForTwo())return
    if(!other.length){
      popup($('#splitView'),'<strong>Tạo tab mới bên cạnh</strong>'+btn('sideNew','book-plus','Sổ mới',true)+btn('sideBoard','infinity','Bảng vô hạn',true)+btn('sidePdf','file-text','PDF khác…',true))
      return pop.querySelector('button').focus({preventScroll:true})
    }
  }
  if(innerWidth<640||!other.length)return chooseBesidePdf()
  // Beside a board one usually wants a PDF, so there the choice is always given
  if(other.length===1&&!board()&&!reader.only)return beside(other[0].id,'right')
  const list=other.map(t=>'<button class="book" data-c="beside-'+escape(t.id)+'">'+ico(t.board?'infinity':'book-open')+'<span>'+escape(t.title)+'</span></button>').join('')
  popup($('#splitView'),`<strong>Chọn ${reader.only?'tab':'sổ'} bên phải</strong>`+list+(reader.only?'':'<hr>'+btn('besidePdf','file-text','Mở PDF bên cạnh',true)))
  pop.querySelector('button').focus({preventScroll:true})
}
// What a book has to do with a PDF: notes of its own for it, or the one it was written beside
const moreItem=()=>book.slides||book.pages.some(p=>p.bg)?btn('morePdf','file-plus','Thêm trang từ PDF…',true):''
export const hasPdf=()=>!!book&&!pane&&book.pages.some(p=>p.pdf)
export const readItem=()=>hasPdf()?btn('readPdf','book-open','Đọc PDF',true):''
export const notesItem=()=>readItem()+moreItem()+(pane||halves.on||reader.active()||!book.slides&&!book.pages.some(p=>p.bg)?'':btn('reading','notebook-pen',book.slides?'Hiện PDF đi kèm':'Sổ ghi chú cho PDF này',true))
export function toggleReading(){
  if(reader.only)return
  if(book.slides){
    book.reader.open=!book.reader.open;reader.mount(book);dirty();return
  }
  const pdf=book.pages.filter(p=>p.bg)
  if(pdf.length)return job(async()=>{
    const source=book.id,existing=(await F.books()).find(b=>b.source===source)
    const n=Math.max(0,pdf.indexOf(pg()))
    if(existing){
      const slide=pg().bg,from=pg().from
      await reach(existing.id);if(book.id!==existing.id)return
      if(book.reader){
        if(!book.reader.open){book.reader.open=true;reader.mount(book);dirty()}
        // Pages may have been added on either side since
        const same=from?book.slides.findIndex(s=>s.from===from):-1,i=same<0?existing.originals?.indexOf(slide)??-1:same
        const to=book.pages.findIndex(p=>p.slide===(i<0?n:i))
        if(to!==-1){await show(to);dirty()}
      }
    }else{
      const b=fresh(book.title.slice(0,62)+' · Ghi chú',[])
      // Every book owns its assets: deleting the original must not break the notes.
      b.index=n
      attach(b,pdf);if(book.origin)b.origin={...book.origin}
      const own=new Map(),copy=async id=>{if(!own.has(id))own.set(id,F.add(await F.blob(id)));return own.get(id)}
      for(const s of b.slides){s.bg=await copy(s.bg);if(s.pdf)s.pdf=await copy(s.pdf)}
      await switchBook(b);await F.mark(b.id,{source,originals:pdf.map(p=>p.bg)})
      toast('Đã tạo sổ ghi chú riêng cho PDF này')
    }
    setMode(writer)
  },'')
}
// The pages of a PDF, all of them or, from a long one, those that are asked for. Null if none are wanted after all.
// `have` are the numbers of those that are here already, when more are to join them
const lengthy=100
export async function fromPdf(file,which,have=null,known){
  if(file.size>360e6)throw Error('Tệp quá lớn')
  toast(which+'Đang đọc PDF…',0)
  const pdf=await F.openPdf(file)
  try{
    if(have){
      const o=book.origin
      if(o&&o.print!==pdf.origin.print)throw Error('Đây là một PDF khác. Hãy chọn lại “'+o.name+'”.')
      if(have.size>=pdf.n)throw Error('Mọi trang của PDF này đã có trong sổ')
    }
    let list=Array.from({length:pdf.n},(_,i)=>i+1)
    if(have||pdf.n>lengthy){
      const contents=await pdf.chapters();$('#toast').hidden=true
      list=await choosePages(modal,{name:file.name.replace(/\.pdf$/i,''),n:pdf.n,contents,have:have||new Set(),room:F.most-(have?Math.max(book.pages.length,book.slides?.length||0):0),more:!!have})
      if(!list)return null
    }
    return {origin:pdf.origin,pages:await pdf.pages(list,(i,n)=>toast(`${which}Đang nhập PDF · trang ${i}/${n}`,0),known)}
  }catch(e){$('#toast').hidden=true;throw e}
  finally{await pdf.close()}
}
export function chooseMore(){
  const input=document.createElement('input'),target=book
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{const file=input.files[0];if(file&&book===target)job(()=>morePages(file),'')}
  input.click()
}
// More pages of the PDF this book was made from, or that lies beside it. They go where they belong in the PDF
async function morePages(file){
  const all=book.slides||book.pages.filter(p=>p.bg),got=await fromPdf(file,'',new Set(all.map(s=>s.from).filter(Boolean)),all.find(s=>s.pdf)?.pdf)
  if(!got)return
  record();const now=pg()
  const place=(list,q)=>{const i=list.findIndex(s=>s.from>q.from);list.splice(i<0?list.length:i,0,q)}
  if(book.slides){
    const was=book.slides,next=[...was],reading=was[book.reader.index];for(const q of got.pages)place(next,slideOf(q))
    // The notes stay with their pages, and each new page gets one to write on
    book.slides=next;book.reader={...book.reader,index:next.indexOf(reading)}
    if(!board()){
      const at=was.map(s=>next.indexOf(s));for(const p of book.pages)if(Number.isInteger(p.slide))p.slide=at[p.slide]
      next.forEach((s,i)=>{if(was.includes(s))return;const k=book.pages.findIndex(p=>p.slide>i);book.pages.splice(k<0?book.pages.length:k,0,{...blank('dots',1,wide(now)),slide:i})})
    }
    book.index=Math.max(0,book.pages.indexOf(now));reader.mount(book)
  }else for(const q of got.pages)place(book.pages,q)
  book.origin=got.origin;await show(Math.max(0,book.pages.indexOf(now)));dirty()
  toast(`Đã thêm ${got.pages.length} trang`,4000,true)
}
// A PDF let go over the page is read beside it. Over the tabs it opens as a book, as other files do anywhere.
export async function attachPdf(f){
  const got=await fromPdf(f,'');if(!got)return
  record();attach(book,got.pages);book.origin=got.origin;reader.mount(book);await show(idx);dirty()
  toast(board()?'Đã đặt PDF cạnh bảng':'Đã đặt PDF cạnh trang viết',3000,true)
}
