// The shelf: every notebook on the machine as a book, some of them in folders. It only shows things and reports
// what was asked for; main.js does the work.
import {draw,wearOf,clean} from './covers.js'
const ago=at=>{const d=Math.floor((Date.now()-at)/864e5);return d<1?'Hôm nay':d<2?'Hôm qua':d<30?d+' ngày trước':d<365?Math.floor(d/30)+' tháng trước':Math.floor(d/365)+' năm trước'}
// Written without its marks a name is found too: “dao ham” finds “Đạo hàm”
export const plainly=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase()
export const look=(b,thumb)=>{const cover=clean(b.cover,b.id,b.pdf?'pdf':'');return {...cover,id:b.id,title:b.title,board:b.board,wear:wearOf(cover,b.made||b.at),thumb}}
// Covers with chalk or leather take a while to draw. Each is kept, so the shelf is there at once the next time
const drawn=new Map()
function cover(el,w,h,{thumb,...o}){
  const key=JSON.stringify([w,h,globalThis.devicePixelRatio,o,Math.round(o.wear*50)],(k,v)=>k==='wear'?undefined:v),had=drawn.get(key)
  if(had&&had.thumb===thumb){
    drawn.delete(key);drawn.set(key,had);el.width=had.el.width;el.height=had.el.height;el.style.width=w+'px';el.style.height=h+'px';el.getContext('2d').drawImage(had.el,0,0);return
  }
  draw(el,w,h,{thumb,...o});const copy=document.createElement('canvas');copy.width=el.width;copy.height=el.height;copy.getContext('2d').drawImage(el,0,0)
  drawn.delete(key);drawn.set(key,{el:copy,thumb});if(drawn.size>90)drawn.delete(drawn.keys().next().value)
}
export function shelfView(root,{icon,escape,update,ready,picture,open,move,go,resume=()=>'',above=()=>''}){
  let books=[],folders=[],gone=[],inside=null,sought='',d=null,last=-1e9
  const pictures=new Map()
  const more=(id,name)=>`<button class="more" data-c="bk-menu-${id}" title="Tùy chọn" aria-label="Tùy chọn cho ${escape(name)}">${icon('ellipsis')}</button>`
  const book=b=>`<div class="item book" data-id="${b.id}"><button class="face" title="${escape(b.title)}" aria-label="Mở ${escape(b.title)}"><canvas></canvas></button><div class="tag"><b>${escape(b.title)}</b><small>${b.board?'Bảng vô hạn':b.n+' trang'}${b.pdf?' · PDF':''} · ${ago(b.at)}</small></div>${more(b.id,b.title)}</div>`
  const folder=f=>{const n=books.filter(b=>b.folder===f.id);return `<div class="item folder" data-folder="${f.id}"><button class="face" title="${escape(f.title)}" aria-label="Mở thư mục ${escape(f.title)}"><i class="back"></i>${n.slice(0,3).map(b=>`<canvas data-of="${b.id}"></canvas>`).join('')}<i class="front">${icon('folder')}</i></button><div class="tag"><b>${escape(f.title)}</b><small>${n.length?n.length+' quyển':'Trống'}</small></div>${more(f.id,f.title)}</div>`}
  // Pictures of first pages have to be read and drawn: two at a time, and none for a shelf that is gone meanwhile
  const waiting=[];let busy=0
  function fetchNext(){
    while(busy<2&&waiting.length){
      const [el,b,w,h]=waiting.shift();if(!el.isConnected)continue
      if(pictures.has(b.id)){cover(el,w,h,look(b,pictures.get(b.id)));continue}
      busy++;picture(b).catch(e=>{console.warn(e);return null}).then(im=>{
        busy--;if(im)pictures.set(b.id,im)
        if(im&&el.isConnected)cover(el,w,h,look(b,im));fetchNext()
      })
    }
  }
  function paint(el,b,w,h){
    cover(el,w,h,look(b,pictures.get(b.id)))
    if(!b.board&&look(b).style==='page'&&!pictures.has(b.id)){waiting.push([el,b,w,h]);fetchNext()}
  }
  // Covers out of sight are painted when they come near
  let watch=null,round=0
  function paintAll(all){
    watch?.disconnect();waiting.length=0;const jobs=new Map(all.map(([el,...rest])=>[el,rest])),low=root.getBoundingClientRect().bottom+200
    watch=new IntersectionObserver(seen=>{for(const e of seen)if(e.isIntersecting){watch.unobserve(e.target);paint(e.target,...jobs.get(e.target))}},{root:root.querySelector('.boards'),rootMargin:'500px 0px'})
    const near=all.map(([el])=>{const r=el.getBoundingClientRect();return r.bottom>-200&&r.top<low})
    // A few at a time, so that the shelf slides in without a stop
    const first=all.filter(([el],i)=>near[i]||void watch.observe(el)),mine=++round
    const go=()=>{const t=performance.now();while(first.length&&performance.now()-t<5){const [el,...rest]=first.shift();if(el.isConnected)paint(el,...rest)}if(first.length)requestAnimationFrame(()=>{if(mine===round)go()})}
    go()
  }
  // With only a few books there is nothing to search
  const many=()=>books.length>7
  function show(all,some,past){
    if(all){books=all;folders=some;gone=past||[]}
    if(!many())sought=''
    if(!folders.some(f=>f.id===inside))inside=null
    const f=folders.find(f=>f.id===inside),here=books.filter(b=>inside?b.folder===inside:!folders.some(f=>f.id===b.folder)),top=root.querySelector('.boards')?.scrollTop||0
    root.innerHTML=`<div class="crumbs">${f?`<button class="home" data-home title="Về giá sách">${icon('chevron-left')}<span>Giá sách</span></button><h1>${escape(f.title)}</h1>`:'<h1>Giá sách</h1>'}<small>${here.length} quyển</small>${many()?`<label class="seek">${icon('search')}<input type="search" placeholder="Tìm sổ" aria-label="Tìm sổ" value="${escape(sought)}" autocomplete="off" spellcheck="false"></label>`:''}
      <div class="acts">${gone.length&&!f?`<button data-c="bk-gone" title="Đã xóa gần đây" aria-label="Đã xóa gần đây">${icon('trash-2')}</button>`:''}<button data-c="bk-new" class="primary">${icon('book-plus')}<span>Sổ mới</span></button><button data-c="bk-board">${icon('infinity')}<span>Bảng vô hạn</span></button>${f?'':`<button data-c="bk-folder">${icon('folder-plus')}<span>Thư mục</span></button>`}<button data-c="bk-import">${icon('file-up')}<span>Thêm PDF, tệp sổ</span></button><button data-c="setup" title="Cài đặt" aria-label="Cài đặt">${icon('settings')}</button><button data-c="bk-close" class="resume" title="Mở lại các tab và chỗ đang viết" aria-label="Tiếp tục">${icon('book-open')}<span><b>Tiếp tục</b><small>${escape(resume())}</small></span></button></div></div>${f?'':above()}
      <div class="boards"><div class="grid2"></div></div>`
    fill(here,f);root.querySelector('.boards').scrollTop=all?top:0
  }
  // The books alone, so that the search keeps what is being typed
  function fill(here,f){
    const words=plainly(sought).split(/\s+/).filter(Boolean),found=words.length?books.filter(b=>{const t=plainly(b.title);return words.every(w=>t.includes(w))}):null
    root.querySelector('.crumbs>small').textContent=(found||here).length+' quyển'
    root.querySelector('.grid2').innerHTML=found?found.map(book).join('')||'<p class="none">Không có quyển nào tên như vậy</p>'
      :`${inside?'':folders.map(folder).join('')}${here.map(book).join('')}<div class="item add"><button class="face" data-c="bk-new" aria-label="Tạo sổ mới">${icon('plus')}</button><div class="tag"><b>${here.length?'Sổ mới':f?'Thư mục còn trống':'Tạo quyển đầu tiên'}</b></div></div>`
    update();const by=new Map(books.map(b=>[b.id,b]))
    paintAll([...[...root.querySelectorAll('.book')].map(el=>[el.querySelector('canvas'),by.get(el.dataset.id),132,176]),
      ...[...root.querySelectorAll('[data-of]')].map(el=>[el,by.get(el.dataset.of),74,99])])
  }
  root.addEventListener('click',e=>{
    if(performance.now()-last<80){e.stopPropagation();e.preventDefault();return}
    if(e.target.closest('[data-home]'))return enter(null)
    if(e.target.closest('[data-c]'))return
    const el=e.target.closest('.item');if(!el||!e.target.closest('.face'))return
    if(el.dataset.folder)enter(el.dataset.folder);else if(el.dataset.id)open(el.dataset.id)
  },true)
  root.addEventListener('input',e=>{
    if(!e.target.closest('.seek'))return
    sought=e.target.value;const f=folders.find(f=>f.id===inside);fill(books.filter(b=>inside?b.folder===inside:!folders.some(f=>f.id===b.folder)),f);root.querySelector('.boards').scrollTop=0
  })
  root.addEventListener('keydown',e=>{
    if(!e.target.closest('.seek'))return
    if(e.key==='Escape'&&sought){e.preventDefault();e.stopPropagation();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(e.key==='Enter'&&sought&&!e.isComposing){const el=root.querySelector('.book');if(el){sought='';open(el.dataset.id)}}
  })
  function enter(id){inside=id;sought='';show();go?.(id)}
  // A book is dragged onto a folder, or onto the way back to the shelf. Fingers scroll and use the menu instead
  root.addEventListener('pointerdown',e=>{
    // Only the click that ends a drag is no click. This is the start of another one
    if(!d)last=-1e9
    const el=e.target.closest('.book');if(d||!el||e.button||e.pointerType==='touch'||e.target.closest('.more')||!ready())return
    d={id:e.pointerId,el,x:e.clientX,y:e.clientY}
  })
  root.addEventListener('pointermove',e=>{
    if(d?.id!==e.pointerId)return
    if(!d.ghost){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return
      root.setPointerCapture(d.id);const c=d.el.querySelector('canvas'),r=c.getBoundingClientRect(),g=d.ghost=document.createElement('canvas')
      g.width=c.width;g.height=c.height;g.getContext('2d').drawImage(c,0,0);Object.assign(g.style,{width:r.width+'px',height:r.height+'px'});g.className='flying';d.dx=r.left-d.x;d.dy=r.top-d.y
      document.body.append(g);d.el.classList.add('gone');root.classList.add('moving')
    }
    d.ghost.style.transform=`translate(${e.clientX+d.dx}px,${e.clientY+d.dy}px) rotate(3deg) scale(.86)`
    const to=document.elementsFromPoint(e.clientX,e.clientY).map(q=>q.closest?.('[data-folder],[data-home]')).find(Boolean)
    if(to!==d.to){d.to?.classList.remove('over');to?.classList.add('over');d.to=to}
  })
  const end=e=>{
    if(d?.id!==e.pointerId)return
    const {el,ghost,to}=d;d=null;if(!ghost)return
    last=performance.now();ghost.remove();el.classList.remove('gone');root.classList.remove('moving');to?.classList.remove('over')
    if(e.type==='pointerup'&&to)move(el.dataset.id,to.dataset.folder||null)
  }
  for(const t of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(t,end)
  return {show,enter,seek(){const i=root.querySelector('.seek input');i?.focus();i?.select()},get gone(){return gone},get inside(){return inside},forget:id=>pictures.delete(id),find:id=>books.find(b=>b.id===id)||folders.find(f=>f.id===id),get folders(){return folders}}
}
