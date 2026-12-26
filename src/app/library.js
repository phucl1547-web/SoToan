// The shelf, covers and new books
import {calendar} from './days.js'
import {ages,clean,draw as drawCover,dyes,spines,styles,wearOf} from '../covers.js'
import * as F from '../files.js'
import {appear} from '../motion.js'
import {blank,extent,prepare,renderArea,sheet,strips as shut} from '../render.js'
import {shelfView} from '../shelf.js'
import {slates,woods} from '../slate.js'
import {$,all,board,book,btn,busy,covered,dialog,escape,gesture,ico,mac,papers,pg,put,tabs,title,update} from './state.js'
import {close,modal,popup,teach,toast} from './panels.js'
import {dirty,flush,record} from './history.js'
import {draw} from './canvas.js'
import {keepCamera} from './camera.js'
import {dissolve,halves,pairOf,reach} from './pair.js'
import {fresh,resume,rooms,showTabs,switchBook} from './books.js'
import {cursor} from './tool.js'
import {controls,faces,sizes} from './controls.js'
import {job,pick} from './opening.js'
import {dress} from './start.js'
import {lab} from './lab.js'
// ---- The shelf
export const shelfEl=$('#shelf')
// What lies under the shelf: the book or the two that were in use, and how many tabs are open
function workspace(){
  if(!book)return ''
  const p=pairOf(book.id),name=id=>tabs.find(t=>t.id===id)?.title||'',names=p?(p.side==='left'?[p.id,p.main]:[p.main,p.id]).map(name).join(' | '):book.title
  return names+(tabs.length>1?` · ${tabs.length} tab`:'')
}
export const shelf=shelfView(shelfEl,{icon:ico,escape,update,ready:()=>!busy&&!covered(),picture:firstPage,resume:workspace,above:calendar,
  open:id=>job(async()=>{await reach(id);closeShelf()},''),
  move:(id,folder)=>arrange(()=>F.mark(id,{folder}),folder?'Đã chuyển vào '+shelf.find(folder).title:'Đã đưa ra giá sách')})
export const reloadShelf=async()=>{if(!shelfEl.hidden)shelf.show(...await F.shelfItems())}
async function arrange(change,say){await change();await reloadShelf();if(say)toast(say,1800)}
export async function openShelf(){
  if(gesture)return
  if(board()&&keepCamera())dirty()
  // What was said about the paper has nothing to say here
  if(!$('#toast button'))$('#toast').hidden=true
  await flush();shelf.forget(book.id);shelfEl.hidden=false;document.body.classList.add('shelved');if(lab.open)lab.arrange();appear(shelfEl,null,'rise')
  // It opens where it was left, at the shelf or in a folder
  await reloadShelf()
}
export function closeShelf(){close();shelfEl.hidden=true;shelfEl.innerHTML='';document.body.classList.remove('shelved');if(lab.open)lab.arrange()}
// A small picture of the first page, kept until the book is opened again
async function firstPage(b){
  let src=b.id!==book.id&&b.thumb?.at===b.at?b.thumb.src:null
  if(!src){
    const full=b.id===book.id?book:rooms.get(b.id)?.book||await F.read(b.id);if(!full)return null
    const p=await F.peek(full,full.pages[0]);let c
    if(full.reader?.only){c=(await F.pageAt(full.slides[0],520)).c;if(full.id!==book.id)F.closePdfs(book.slides?.map(s=>s.pdf)||book.pages.map(p=>p.pdf))}
    else if(p.board){const a=p.objs.length?extent(p):{x:0,y:0,w:900,h:1200};c=await renderArea(p,a,260/a.w,true)}
    else{await prepare(p);c=F.canvas(260,260*p.h/p.w);const x=c.getContext('2d');x.scale(260/p.w,260/p.w);sheet(x,p);shut(x,p,true);F.evict()}
    src=c.toDataURL('image/jpeg',.82);if(b.id!==book.id)await F.mark(b.id,{thumb:{src,at:b.at}})
  }
  const im=document.createElement('img');im.src=src;await im.decode();return im
}
// A board is written on in the colour it has on the shelf
const groundOf=slate=>slate==='white'?'':slate
export function wearGround(g){
  const p=pg();if((p.ground||'')===g)return
  record();if(g)p.ground=g;else delete p.ground
  dress();draw();cursor();controls();dirty()
}
async function groundTo(id,g){
  if(id===book.id)return wearGround(g)
  if(id===halves.id)return halves.tell({face:g})
  const p=rooms.get(id)?.book?.pages[0];if(p){if(g)p.ground=g;else delete p.ground}
  await F.setGround(id,g)
}
// Choosing how a book looks. `get` gives the choice, `title` may follow an input
function maker(cover,{id,title,thumb=null,made=Date.now(),board=false}){
  let v={...cover},picked=false
  const age=`<label for="age">Vết thời gian</label><select id="age">${Object.entries(ages).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`,dye=board?'frame':'color'
  const seg=(name,all)=>`<div class="seg">${Object.entries(all).map(([k,n])=>`<button type="button" data-${name}="${k}">${n}</button>`).join('')}</div>`
  return {html:board?`<div class="maker"><canvas id="cover"></canvas><div><label>Hình bảng trên giá sách</label><div class="kinds slates">${Object.entries(slates).map(([k,{name}])=>`<button type="button" data-slate="${k}"><canvas></canvas>${name}</button>`).join('')}</div>
    <label>Màu khung</label><div class="dyes">${woods.map(k=>`<button type="button" data-dye="${k}" style="background:${k}" aria-label="Khung màu ${k}"></button>`).join('')}<input type="color" id="dye" title="Màu khác"></div>${age}</div></div>`
    :`<div class="maker"><canvas id="cover"></canvas><div><label>Kiểu bìa</label><div class="kinds">${Object.entries(styles).map(([k,n])=>`<button type="button" data-kind="${k}" title="${n}" aria-label="${n}"><canvas></canvas></button>`).join('')}</div>
    <label>Màu bìa</label><div class="dyes">${dyes.map(k=>`<button type="button" data-dye="${k}" style="background:${k}" aria-label="Màu ${k}"></button>`).join('')}<input type="color" id="dye" title="Màu khác"></div>
    <label>Gáy sổ</label>${seg('spine',spines)}${age}</div></div>`,
  wire(){
    const paint=()=>{
      const o={...v,id,thumb,board,wear:wearOf(v,made)},now=board?v.frame||slates[v.slate].frame:v.color;drawCover($('#cover'),150,200,{...o,title:title()})
      for(const b of all('[data-kind]')){b.classList.toggle('on',b.dataset.kind===v.style);drawCover(b.firstChild,42,56,{...o,style:b.dataset.kind,title:'',wear:0})}
      for(const b of all('[data-dye]'))b.classList.toggle('on',b.dataset.dye===now);for(const b of all('[data-spine]'))b.classList.toggle('on',b.dataset.spine===v.spine)
      for(const b of all('[data-slate]')){b.classList.toggle('on',b.dataset.slate===v.slate);drawCover(b.firstChild,66,84,{...o,slate:b.dataset.slate,small:true,wear:0})}
      $('#dye').value=now;$('#age').value=v.age
    }
    const on=(k,q)=>{v={...v,[k]:q};paint()}
    for(const b of all('[data-kind]'))b.onclick=()=>on('style',b.dataset.kind);for(const b of all('[data-dye]'))b.onclick=()=>on(dye,b.dataset.dye);for(const b of all('[data-slate]'))b.onclick=()=>{picked=true;on('slate',b.dataset.slate);if($('#face'))$('#face').value=groundOf(v.slate)}
    for(const b of all('[data-spine]'))b.onclick=()=>on('spine',b.dataset.spine);$('#dye').oninput=e=>on(dye,e.target.value);$('#age').onchange=e=>on('age',e.target.value)
    paint();return paint
  },get:()=>v,picked:()=>picked}
}
export function newBook(endless){
  const here=shelfEl.hidden?null:shelf.inside,name=endless?'Bảng vô hạn':'Sổ mới',id=F.uid(),typed=()=>$('#name')?.value.trim()||name
  const m=maker(clean(endless?{slate:'white'}:null,id),{id,title:typed,board:endless})
  modal(endless?'Tạo bảng vô hạn':'Tạo sổ mới',`<label>${endless?'Tên bảng':'Tên sổ'}</label><input maxlength="72" id="name" placeholder="${endless?'Bảng của tôi':'Sổ Toán của tôi'}"><div class="two${endless?'':' three'}"><div><label>${endless?'Nền':'Kiểu giấy'}</label><select id="paperType">${Object.keys(papers).map(t=>`<option value="${t}">${papers[t]}</option>`).join('')}</select></div>
    <div><label>Cỡ kẻ</label><select id="ruleSize">${Object.entries(sizes).map(([k,[n]])=>`<option value="${k}" ${k==='medium'?'selected':''}>${n}</option>`).join('')}</select></div>${endless?'':'<div><label for="lie">Khổ giấy</label><select id="lie"><option value="">Dọc</option><option value="1">Ngang</option></select></div>'}</div>${endless?`<label for="face">Mặt bảng</label><select id="face">${Object.entries(faces).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`:''}`+m.html,async()=>{
    const p=blank($('#paperType').value,sizes[$('#ruleSize').value][1],!!$('#lie')?.value),ground=$('#face')?.value,b={...fresh(typed(),[endless?{...p,board:true,...ground&&{ground}}:p]),id}
    await switchBook(b);await F.mark(id,{cover:m.get(),folder:here});closeShelf()
    if(endless)teach('board','Lăn chuột, dùng bàn tay hoặc ngón tay để đi mọi hướng. Ctrl + lăn để thu phóng.'.replace('Ctrl',mac?'⌘':'Ctrl'),5000)
  },endless?'Tạo bảng':'Tạo sổ')
  dialog.className='wide';$('#name').oninput=m.wire()
}
async function renameBook(id,name){
  if(id===book.id){book.title=title.value=name;dirty();await flush()}
  else if(id===halves.id)halves.tell({title:name});else{const b=rooms.get(id)?.book;if(b)b.title=name;await F.retitle(id,name)}
  const t=tabs.find(t=>t.id===id);if(t){t.title=name;showTabs()}
}
async function discard(id){
  const p=pairOf(id);if(p)await dissolve(p)
  if(id===book.id){
    const next=tabs.find(t=>t.id!==id)?.id||(await F.books()).find(b=>b.id!==id)?.id
    if(next)await reach(next);else await switchBook(fresh('Sổ mới',[blank()]))
    if(id===book.id)throw Error('Chưa chuyển được sang sổ khác, hãy thử lại')
  }
  put.tabs=tabs.filter(t=>t.id!==id);rooms.delete(id);showTabs();await F.mark(id,{gone:Date.now()})
}
async function takeBack(id){await F.mark(id,{gone:undefined});await reloadShelf()}
// What was deleted in the last month
function goneBooks(){
  modal('Đã xóa gần đây',`<p>Sổ đã xóa được giữ lại ${F.kept} ngày rồi mới xóa hẳn khỏi máy.</p><ul class="goneList"></ul>`,()=>{},'Xong')
  const list=$('#body .goneList')
  const fill=()=>{
    list.innerHTML=shelf.gone.map(b=>`<li data-id="${b.id}"><div><b>${escape(b.title)}</b><small>${b.board?'Bảng vô hạn':b.n+' trang'} · Còn ${F.daysLeft(b)} ngày</small></div><button type="button" data-back>Khôi phục</button><button type="button" data-wipe class="danger">Xóa hẳn</button></li>`).join('')||'<li class="none">Không có sổ nào</li>'
  }
  list.onclick=async e=>{
    const b=e.target.closest('button'),id=b?.closest('li').dataset.id;if(!id||list.dataset.busy)return
    // For good only at the second press
    if(b.matches('[data-wipe]')&&!b.dataset.sure){for(const q of list.querySelectorAll('[data-sure]')){delete q.dataset.sure;q.textContent='Xóa hẳn'}b.dataset.sure=1;b.textContent='Nhấn lần nữa';return}
    list.dataset.busy=1
    try{if(b.matches('[data-back]'))await takeBack(id);else{await F.remove(id);await reloadShelf()}fill()}
    catch(err){$('#error').textContent=err.message}finally{delete list.dataset.busy}
  }
  fill()
}
export async function shelfCommand(what){
  const [,act,id='']=/^([a-z]+)-?(.*)$/.exec(what),it=id&&shelf.find(id),spot=()=>shelfEl.querySelector(`[data-c="bk-menu-${id}"]`)
  if(act==='new'||act==='board')return newBook(act==='board')
  if(act==='import')return pick('.pdf,.sotoan',true)
  if(act==='close')return resume()
  if(act==='gone')return goneBooks()
  if(act==='back')return job(async()=>{await takeBack(id);toast('Đã khôi phục sổ',1800)},'')
  if(act==='folder'){
    modal('Tạo thư mục','<label>Tên thư mục</label><input maxlength="60" id="name" placeholder="Hình học lớp 11">',async()=>{
      const f=await F.addFolder($('#name').value.trim()||'Thư mục mới');if(id)await F.mark(id,{folder:f.id});await reloadShelf()},'Tạo');return
  }
  if(act==='into'){const book=id.slice(0,36),folder=id.slice(37)||null;return arrange(()=>F.mark(book,{folder}),folder?'Đã chuyển vào '+shelf.find(folder).title:'Đã đưa ra giá sách')}
  if(!it)return
  const dir=it.kind==='folder'
  if(act==='menu')popup(spot(),dir?btn('bk-name-'+id,'pen-line','Đổi tên thư mục',true)+btn('bk-drop-'+id,'ungroup','Bỏ thư mục',true)
    :btn('bk-cover-'+id,'brush',it.board?'Trang trí bảng':'Trang trí bìa',true)+btn('bk-name-'+id,'pen-line','Đổi tên',true)+btn('bk-move-'+id,'folder-input','Chuyển vào thư mục',true)+'<hr>'+btn('bk-drop-'+id,'trash-2','Xóa sổ',true))
  else if(act==='move')popup(spot(),'<strong>Chuyển vào</strong>'+(it.folder?btn(`bk-into-${id}-`,'library','Giá sách',true):'')+shelf.folders.filter(f=>f.id!==it.folder).map(f=>btn(`bk-into-${id}-${f.id}`,'folder',escape(f.title),true)).join('')+btn('bk-folder-'+id,'folder-plus','Thư mục mới…',true))
  else if(act==='name'){
    modal(dir?'Đổi tên thư mục':'Đổi tên sổ',`<label>Tên</label><input maxlength="72" id="name" value="${escape(it.title)}">`,async()=>{
      const v=$('#name').value.trim();if(!v)throw Error('Hãy nhập tên');await (dir?F.mark(id,{title:v}):renameBook(id,v));await reloadShelf()},'Lưu');$('#name').select()
  }else if(act==='cover'){
    const v=clean(it.cover,id,it.pdf?'pdf':''),m=maker(v,{id,title:()=>it.title,made:it.made||it.at,board:it.board,thumb:await firstPage(it).catch(()=>null)})
    modal(it.board?'Trang trí bảng':'Trang trí bìa',m.html,async()=>{await F.mark(id,{cover:m.get()});if(m.picked())await groundTo(id,groundOf(m.get().slate));await reloadShelf()},'Lưu');dialog.className='wide';m.wire()
  }else if(act==='drop'){
    if(dir)return arrange(()=>F.dropFolder(id),'Đã bỏ thư mục, các sổ trở về giá sách')
    return job(async()=>{await discard(id);await reloadShelf();toast('Đã xóa “'+it.title+'”',7000,'bk-back-'+id)},'')
  }
}
