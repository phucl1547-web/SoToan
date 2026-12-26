// Files that are opened or dropped, and the clipboard
import * as F from '../files.js'
import {pack} from '../pack.js'
import {blank,bounds,parts,transform} from '../render.js'
import {keepApp} from '../setup.js'
import {pane} from '../split.js'
import {$,all,app,board,book,busy,clamp,color,covered,dialog,escape,gesture,ico,idx,lately,paper,pg,put,scale,selected,stage,title,touched,update,
  view,writer} from './state.js'
import {close,modal,toast} from './panels.js'
import {dirty,historyUI} from './history.js'
import {activate,bring,centreAcross,leafAt,show} from './leaves.js'
import {halves,reach,share,sorry,tell} from './pair.js'
import {fresh,insert,place,showTabs,switchBook} from './books.js'
import {setMode} from './tool.js'
import {reloadShelf,shelf,shelfEl} from './library.js'
import {attachPdf,fromPdf,putBeside,reader,toSide} from './reading.js'
import {command} from './commands.js'
const carriesFiles=e=>[...e.dataTransfer?.types||[]].includes('Files')
const besideHere=e=>!pane&&!halves.on&&book&&!book.slides&&shelfEl.hidden&&!covered()&&!e.target.closest?.('#tabs')&&!book.pages.some(p=>p.bg)
export function pick(accept,several=false){
  const input=$('#file');input.value='';input.accept=accept;input.multiple=several;input.click()
}
export async function job(fn,say='Đã xong'){
  if(busy)return
  put.busy=true;close()
  try{await fn();if(say)toast(say,1200)}
  catch(e){console.error(e);toast(e.name==='PasswordException'?'Hãy mở khóa PDF trước khi nhập.':e.message||'Không mở được tệp',5000)}
  finally{put.busy=false}
}
// Several files open in a tab each. One that fails does not stop the others
export function openFiles(files){
  job(async()=>{
    const failed=[],asked={};let why,some=false
    for(const [i,file] of files.entries())try{if(await openFile(file,files.length>1?`${i+1}/${files.length} · `:'',asked)!==false)some=true}catch(e){console.error(e);why=e;failed.push(file.name)}
    if(files.length===1&&why)throw why
    if(failed.length)throw Error('Không mở được: '+failed.join(', '))
    if(some)toast('Đã xong',1200)
  },'')
}
// While the shelf is open, files are put there without opening them
async function receive(b,extra){
  const props={...b.shelf,...extra};delete b.shelf
  if(toSide)return putBeside(b,props)
  if(shelfEl.hidden)await switchBook(b)
  else{await F.save(b);props.folder=shelf.inside}
  await F.mark(b.id,props);await reloadShelf()
}
// A PDF is opened to be read, in a tab without paper and pens, or as a book to write on its pages
function askWay(name){
  return new Promise(done=>{
    let way=null
    modal('Mở PDF','<p class="about">“'+escape(name)+'”</p><div class="ways"><button type="button" data-way="read">'+ico('book-open')+'<b>Chỉ đọc</b><small>Mở ngay, nhẹ máy. Có mục lục và liên kết</small></button><button type="button" data-way="write">'+ico('notebook-pen')+'<b>Viết lên PDF</b><small>Mỗi trang PDF thành một trang vở</small></button></div><label class="check-row"><input type="checkbox" id="always"> Luôn mở như vậy (đổi lại trong Cài đặt)</label>',()=>{},'Mở')
    dialog.className='asking';update()
    for(const b of all('.ways button'))b.onclick=()=>{way=b.dataset.way;if($('#always').checked){put.app={...app,pdf:way};keepApp(app);share()}dialog.close()}
    dialog.addEventListener('close',()=>done(way),{once:true});$('.ways button').focus()
  })
}
const titled=name=>name.replace(/\.pdf$/i,'').slice(0,72)
async function openToRead(file,which){
  toast(which+'Đang mở PDF…',0)
  const got=await F.openForReading(file,(i,n)=>toast(`${which}Đang mở PDF · ${i}/${n}`,0)).finally(()=>$('#toast').hidden=true)
  await receive({...fresh(titled(file.name),[blank()]),slides:got.slides,reader:{open:true,only:true,linkedScroll:false,index:0,ratio:45,zoom:1},origin:got.origin},{pdf:true})
}
// The other way round: the PDF this book was made from, to read, in a tab of its own at the same page. What is written stays here
export async function readPdf(){
  const p=pg().pdf?pg():book.pages.find(p=>p.pdf),id=book.id,num=p.num||1,old=(await F.books()).find(b=>b.reads===id)
  const turn=()=>{const i=book.slides?.findIndex(s=>s.from===num);if(i>=0&&book.reader.index!==i){book.reader.index=i;reader.mount(book);dirty(false)}}
  if(old){await reach(old.id);if(book.id===old.id)turn();return}
  const title=book.title,name=book.origin?.name||title+'.pdf',got=await F.openForReading(new File([await F.blob(p.pdf)],name),()=>{})
  await receive({...fresh(title.slice(0,64)+' · Đọc',[blank()]),slides:got.slides,reader:{open:true,only:true,writes:id,linkedScroll:false,index:clamp(num-1,0,got.slides.length-1),ratio:45,zoom:1},origin:got.origin},{pdf:true,reads:id})
}
// The PDF that was only read becomes a book with its pages to write on, under the same name and in the same tab
export async function writeOnPdf(at){
  // It has a book already
  const own=book.reader.writes;if(own&&(await F.books()).some(b=>b.id===own)){const num=book.slides[at].from;await reach(own);const i=book.id===own?book.pages.findIndex(p=>p.from===num):-1;if(i>=0)await show(i);return}
  const target=book,s=book.slides[at],file=new File([await F.blob(s.pdf)],book.origin?.name||book.title+'.pdf')
  const got=await fromPdf(file,'',null,s.pdf);if(!got||book!==target)return
  $('#toast').hidden=true;put.history=[];put.future=[];const lock=book.reader.upright;delete book.slides;delete book.reader;if(lock)book.upright=true
  book.pages=got.pages;book.origin=got.origin;for(const p of got.pages)touched.add(p)
  reader.mount(book);const i=got.pages.findIndex(p=>p.from>=s.from);historyUI();const shown=show(i<0?0:i);centreAcross();await shown;setMode(writer);dirty();showTabs();toast('Giờ bạn có thể viết lên PDF này',2500)
}
export async function openFile(file,which,asked={}){
  if(file.size>360e6)throw Error('Tệp quá lớn')
  if(/\.sotoan$/i.test(file.name))return receive(await F.restore(file))
  if(!/\.pdf$/i.test(file.name)){if(!shelfEl.hidden)throw Error('Chỉ thêm được PDF hoặc tệp .sotoan vào giá sách');if(reader.only)throw Error('PDF này chỉ để đọc. Nhấn Viết lên PDF trước khi chèn ảnh');return insertImage(file)}
  const way=asked.way||=app.pdf==='ask'?await askWay(file.name):app.pdf;if(!way)return false
  if(way==='read')return openToRead(file,which)
  const got=await fromPdf(file,which);if(!got)return false
  await receive({...fresh(file.name.slice(0,-4),got.pages),origin:got.origin},{pdf:true});if(shelfEl.hidden)setMode(writer)
}
async function insertImage(file){
  await bring(pg());const img=F.add(file),im=await F.load(img)
  let k=Math.min(670/im.width,pg().h*.7/im.height,1)
  place({kind:'image',img,color,w:k*im.width,h:k*im.height})
}
// Copy, cut and paste what is selected, also into another book or the other half. Pasted, it lies where the pointer is, or in
// the middle if that is not over the paper; pasted there once more, a little further down
const clip='application/x-sotoan',typing=()=>document.activeElement?.matches('input,textarea,select')
const canClip=()=>!!selected&&!busy&&!gesture&&!covered()&&shelfEl.hidden&&!typing()
let pastedAt=null
async function pasteObjects(text){
  const s=stage.getBoundingClientRect(),over=lately&&stage.contains(document.elementFromPoint(lately.x,lately.y)),at=over?[lately.x,lately.y]:[s.left+s.width/2,s.top+s.height*.43]
  // The page that lies there gets it
  if(!board()){const l=leafAt(at[1]);if(l&&l.i!==idx)activate(l.i)}
  await bring(pg());const items=await F.fromText(text,book),o=items.length>1?{kind:'group',items}:items[0],b=bounds(o),q=paper.getBoundingClientRect()
  pastedAt=pastedAt&&pastedAt.p===pg()&&pastedAt.at.every((v,i)=>v===at[i])?{...pastedAt,n:pastedAt.n+1}:{p:pg(),at,n:0}
  const off=pastedAt.n*22/scale;let x=(at[0]-q.left)/scale+off,y=(at[1]-q.top)/scale+off,k=1
  if(board()){x+=view.x;y+=view.y}
  else{
    // All of it on the page, smaller if it comes from a board and is larger than that
    k=Math.min(1,(pg().w-12)/b.w,(pg().h-12)/b.h);const w=b.w*k/2,h=b.h*k/2;x=clamp(x,w+6,pg().w-w-6);y=clamp(y,h+6,pg().h-h-6)
  }
  transform(o,structuredClone(o),x-b.x-b.w/2*k,y-b.y-b.h/2*k,k,b.x,b.y,k)
  const ready=board()?parts(o).map(v=>v.kind==='stroke'?pack(v):v):parts(o)
  insert(ready.length>1?{kind:'group',items:ready}:ready[0])
}
// What concerns the tabs and the shelf is done by the window that has them
export const ours=/^(open|tab|shut|cat)-|^(lab|calc|openTab|splitView|swapSides|shelf|new|newBoard|import|rename|setup|settings|theme|dress|steady|force)$/
export const whileReading=/^(open|tab|shut|bk|clock)-|^(clock|openTab|reopen|new|newBoard|shelf|theme|setup|plain|dress|force|sound|rename|help|settings|steady|melt|grow|mini|ahead|session|days|pressure|touch|straight|scratch|merging|penAfter|waveBack|zoomDial|dialing|tapping|catch|predict|fast|smooth|neat|import|backup|pan)$/

// What this module waits for
export function listen(){
  document.addEventListener('dragover',e=>{
    if(!carriesFiles(e))return
    // Otherwise the browser would leave the app to show the file
    e.preventDefault();const pdf=[...e.dataTransfer.items].length===1&&[...e.dataTransfer.items][0].type==='application/pdf';halves.show(pdf&&besideHere(e)?'left':null)
  })
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)halves.show(null)})
  document.addEventListener('drop',e=>{
    if(!carriesFiles(e))return
    e.preventDefault();halves.show(null);const files=[...e.dataTransfer.files];if(!files.length||busy||covered()||gesture)return
    if(files.length===1&&/\.pdf$/i.test(files[0].name)&&besideHere(e))return void job(()=>attachPdf(files[0]),'')
    if(pane&&!files.every(f=>f.type.startsWith('image/')))return tell({files})
    openFiles(files)
  })
  $('#file').onchange=e=>{
    const files=[...e.target.files];if(files.length)openFiles(files)
  }
  for(const k of ['copy','cut']){
    // The menu of the Mac app asks first whether there is anything to copy
    document.addEventListener('before'+k,e=>{if(canClip())e.preventDefault()})
    document.addEventListener(k,e=>{
      if(!canClip())return
      e.preventDefault();pastedAt=null;const objs=parts(selected),words=objs.map(o=>o.kind==='text'?o.text:o.kind==='formula'||o.kind==='graph'?o.expr:'').filter(Boolean)
      e.clipboardData.setData(clip,F.toText(objs));if(words.length)e.clipboardData.setData('text/plain',words.join('\n'))
      // A picture that is not saved yet could not be found by the other half
      F.keep(objs.map(o=>o.img).filter(Boolean)).catch(console.error)
      if(k==='cut')command('remove').catch(sorry);else toast('Đã sao chép',1200)
    })
  }
  document.addEventListener('beforepaste',e=>{if(!typing())e.preventDefault()})
  document.onpaste=e=>{
    if(busy||covered()||!shelfEl.hidden||reader.only||document.activeElement===title||typing())return
    const mine=e.clipboardData.getData(clip);if(mine){e.preventDefault();if(!gesture)job(()=>pasteObjects(mine),'');return}
    const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
    if(file){e.preventDefault();job(()=>insertImage(file))}
  }
}
