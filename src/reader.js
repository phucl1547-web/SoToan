import {blob,canvas,encode,renderPdfPage,renderPdfClip,searchPdf} from './files.js'

// The reader owns the PDF view. Navigation uses slide indices, never the current order
// of notebook pages: a slide can have multiple pages of working, or none after a deletion.
export function createReader({btn,update,dirty,toast,canEdit,goNote,putClip,allowed,changed,mac}){
  const $=s=>document.querySelector(s),pane=$('#reference'),slides=$('#slides'),bar=$('#readerBar')
  const searchBar=$('#searchBar'),grip=$('#divider'),clipBar=$('#clipBar'),body=document.body
  const stacked=matchMedia('(max-width:740px)')
  let book,state,items=[],target=0,selecting=false,clip=null,drag=null,resizing=null
  let gen=0,sharpTimer=0,hits=[],hitAt=-1,searchTimer=0,searchRevision=0
  const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
  const button=k=>bar.querySelector('[data-c="'+k+'"]')
  const index=()=>book.pages[book.index]?.slide
  // Never while two notebooks stand side by side
  const active=()=>!!state&&state.open&&allowed()
  const paint=()=>{
    const i=state.index
    $('#slideNumber').value=i
    button('refPrev').disabled=!i;button('refNext').disabled=i===items.length-1
    const sync=button('refSync')
    sync.classList.toggle('on',state.linkedScroll)
    sync.setAttribute('aria-pressed',state.linkedScroll)
    sync.title=state.linkedScroll?'Tắt đồng bộ để cuộn riêng':'Bật đồng bộ trang PDF và ghi chú'
    button('refCut').classList.toggle('on',selecting)
    button('refSearch')?.classList.toggle('on',!searchBar.hidden)
    button('refWide').classList.toggle('on',body.classList.contains('readOnly'))
    button('refFit').firstElementChild.textContent=Math.round(state.zoom*100)+'%'
    button('refAdd').hidden=book.pages.some(p=>p.slide===i)
    slides.querySelector('.active')?.classList.remove('active')
    items[i].classList.add('active')
  }
  function ratio(n){
    state.ratio=limit(Math.round(n),25,70)
    pane.style.flexBasis=state.ratio+'%'
    grip.setAttribute('aria-valuenow',state.ratio)
    grip.setAttribute('aria-orientation',stacked.matches?'horizontal':'vertical')
  }
  function align(){
    if(!active())return
    const el=items[state.index]
    slides.scrollTop=el.offsetTop-14
    target=slides.scrollTop
  }
  function choose(i,fromNote=false,scroll=true){
    if(!active()||!items[i])return
    if(state.index!==i){state.index=i;paint();dirty()}
    if(scroll)align()
    if(!fromNote&&state.linkedScroll&&index()!==i&&canEdit())goNote(i)
  }
  function follow(){
    if(!active())return
    if(state.linkedScroll&&index()!==state.index)choose(index(),true)
    paint()
  }
  // Ignore scroll events caused by our own jumps, including the clamped last page.
  slides.onscroll=()=>{
    if(!active()||Math.abs(slides.scrollTop-target)<1||drag||resizing)return
    target=slides.scrollTop
    const y=target+Math.min(110,slides.clientHeight*.28)
    const at=items.findLastIndex(el=>el.offsetTop<=y)
    if(at>=0&&state.index!==at)choose(at,false,false)
    if(state.zoom>1.25)sharpenSoon()
  }
  // Re-render visible PDF slides directly from the original vector PDF when zoomed in
  function sharpenSoon(){
    clearTimeout(sharpTimer)
    sharpTimer=setTimeout(sharpenVisible,150)
  }
  async function sharpenVisible(){
    if(!active()||state.zoom<=1.25)return
    const seq=gen,box=slides.getBoundingClientRect()
    for(const el of items){
      if(seq!==gen||!active())return
      if(!el.near||!el.pdf||!el.num)continue
      const r=el.getBoundingClientRect()
      if(r.bottom<box.top-200||r.top>box.bottom+200)continue
      const want=Math.min(3600,Math.ceil(el.clientWidth*devicePixelRatio))
      if(want<=1280||el.sharpW>=want*.88||el.sharpening)continue
      el.sharpening=true
      try{
        const b=await renderPdfPage(el.pdf,el.num,want,'image/jpeg',.91)
        if(seq!==gen||!el.near||!el.isConnected)continue
        const img=el.firstChild,next=URL.createObjectURL(b),old=img.src
        img.src=next;el.sharpW=want
        if(old)img.decode().catch(()=>{}).finally(()=>URL.revokeObjectURL(old))
      }catch(e){console.warn(e)}
      finally{el.sharpening=false}
    }
  }
  // Only the slides near the view are held in memory
  const near=new IntersectionObserver(entries=>{for(const e of entries){
    const el=e.target,img=el.firstChild,bg=el.bg;el.near=e.isIntersecting
    if(!el.near){
      if(img.src&&clip?.el!==el){URL.revokeObjectURL(img.src);img.removeAttribute('src');el.sharpW=0}
    }else if(!img.src){
      blob(bg).then(b=>{
        if(el.near&&el.isConnected&&!img.src){
          img.src=URL.createObjectURL(b)
          if(active()&&state.zoom>1.25&&el.pdf)sharpenSoon()
        }
      }).catch(()=>toast('Không mở được một trang PDF',4000))
    }
  }},{root:slides,rootMargin:'250% 0px'})
  // Enough trailing room to put even a landscape last slide at the top.
  const tail=()=>slides.style.setProperty('--tail',Math.max(0,slides.clientHeight-items.at(-1).offsetHeight-30)+'px')
  // The PDF is enlarged on its own: the notebook beside it has a size of its own too
  const least=.4,most=5
  function size(){slides.style.setProperty('--zoom',state.zoom);slides.classList.toggle('large',state.zoom>1.001);tail()}
  function enlarge(v,cx,cy){
    if(!active())return
    const r=slides.getBoundingClientRect();cx??=r.left+slides.clientWidth/2;cy??=r.top+slides.clientHeight/2
    // What lies below the pointer, or between the fingers, stays there
    const el=items.find(el=>el.getBoundingClientRect().bottom+8>cy)||items.at(-1),a=el.getBoundingClientRect()
    const x=limit((cx-a.left)/a.width,0,1),y=limit((cy-a.top)/a.height,0,1),dx=cx-a.left-x*a.width,dy=cy-a.top-y*a.height
    state.zoom=limit(v,least,most);size()
    const b=el.getBoundingClientRect();shift(b.left+x*b.width+dx-cx,b.top+y*b.height+dy-cy);paint();dirty()
    if(state.zoom>1.25)sharpenSoon()
  }
  // Moving it by hand is no reason to follow in the notebook
  function shift(dx,dy){slides.scrollLeft+=dx;slides.scrollTop+=dy;target=slides.scrollTop}
  // Without this the browser would enlarge the whole window
  pane.addEventListener('wheel',e=>{
    if(!(mac?e.metaKey||e.ctrlKey:e.ctrlKey))return
    e.preventDefault();if(drag||resizing!==null&&resizing!==undefined)return
    const k=Math.exp(-e.deltaY*(mac&&e.ctrlKey?.01:.002)),inside=slides.contains(e.target);enlarge(state.zoom*k,...inside?[e.clientX,e.clientY]:[])
  },{passive:false})
  let spread=null
  const fingers=e=>{const [a,b,more]=[...e.touches].filter(t=>slides.contains(t.target));return b&&!more?{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(20,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}:null}
  slides.addEventListener('touchstart',e=>{spread=selecting?null:fingers(e);if(spread&&e.cancelable)e.preventDefault()},{passive:false})
  slides.addEventListener('touchmove',e=>{
    const now=spread&&fingers(e);if(!now)return
    if(e.cancelable)e.preventDefault()
    enlarge(state.zoom*now.d/spread.d,spread.x,spread.y);shift(spread.x-now.x,spread.y-now.y);spread=now
  },{passive:false})
  slides.ontouchend=slides.ontouchcancel=e=>{spread=fingers(e)}
  // The mouse takes hold of the PDF, since an enlarged page is wider than its frame
  let held=null
  slides.addEventListener('pointerdown',e=>{if(!selecting&&e.pointerType==='mouse'&&e.button===0&&e.target.closest('.slide'))held={id:e.pointerId,x:e.clientX,y:e.clientY}})
  slides.addEventListener('pointermove',e=>{
    if(held?.id!==e.pointerId)return
    if(!(e.buttons&1)){held=null;slides.classList.remove('held');return}
    const dx=held.x-e.clientX,dy=held.y-e.clientY
    if(!held.moved){if(Math.hypot(dx,dy)<5)return;held.moved=true;slides.setPointerCapture(e.pointerId);slides.classList.add('held')}
    slides.scrollLeft+=dx;slides.scrollTop+=dy;held.x=e.clientX;held.y=e.clientY
  })
  for(const t of ['pointerup','pointercancel'])slides.addEventListener(t,()=>{held=null;slides.classList.remove('held')})
  let previousWidth=0
  new ResizeObserver(()=>{
    if(!active())return
    ratio(state.ratio)
    tail()
    if(slides.clientWidth!==previousWidth){align();if(state.zoom>1.25)sharpenSoon()}
    previousWidth=slides.clientWidth
  }).observe(slides)

  // ---- Built-in text search over the original PDF
  function closeSearch(){
    const was=!searchBar.hidden
    searchRevision++;clearTimeout(searchTimer);searchBar.hidden=true;searchBar.replaceChildren();hits=[];hitAt=-1
    // Also called while the pane is being set up, when there is no bar to paint yet
    if(was&&active()&&items.length)paint()
  }
  function updateHits(pending=false){
    const el=$('#pdfHits');if(!el)return
    el.textContent=pending?'Đang tìm…':!$('#pdfQuery')?.value.trim()?'':hits.length?`${hitAt+1} / ${hits.length}`:'Không thấy'
    el.title=hits[hitAt]?.snippet||''
    const prev=searchBar.querySelector('[data-c=refHitPrev]'),next=searchBar.querySelector('[data-c=refHitNext]')
    if(prev)prev.disabled=hits.length<2;if(next)next.disabled=hits.length<2
  }
  async function runSearch(){
    clearTimeout(searchTimer)
    const q=$('#pdfQuery')?.value.trim()||'',seq=++searchRevision
    const stale=()=>seq!==searchRevision||searchBar.hidden
    if(!q){hits=[];hitAt=-1;updateHits();return}
    const first=book.slides.find(s=>s.pdf)
    if(!first)return
    const found=await searchPdf(first.pdf,q,book.slides.map(s=>s.num),stale).catch(()=>[])
    if(stale())return
    hits=found;hitAt=found.length?0:-1
    updateHits()
    if(hitAt>=0)choose(hits[hitAt].index)
  }
  function stepHit(by){
    if(!hits.length)return
    hitAt=(hitAt+by+hits.length)%hits.length
    updateHits();choose(hits[hitAt].index)
  }
  function openSearch(){
    if(!book?.slides?.some(s=>s.pdf))return toast('Tệp PDF cũ chưa lưu lớp văn bản để tìm kiếm')
    if(!searchBar.hidden){$('#pdfQuery')?.focus();$('#pdfQuery')?.select();return}
    searchBar.hidden=false
    searchBar.innerHTML='<input id="pdfQuery" type="search" placeholder="Tìm chữ trong PDF…" aria-label="Tìm chữ trong PDF"><small id="pdfHits"></small>'
      +btn('refHitPrev','chevron-left','Kết quả trước')+btn('refHitNext','chevron-right','Kết quả sau')+btn('refSearchClose','x','Đóng tìm kiếm')
    update();paint()
    const input=$('#pdfQuery')
    input.oninput=()=>{
      searchRevision++;clearTimeout(searchTimer);hits=[];hitAt=-1
      updateHits(!!input.value.trim())
      if(input.value.trim())searchTimer=setTimeout(runSearch,180)
    }
    input.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();hits.length?stepHit(e.shiftKey?-1:1):runSearch()}
      else if(e.key==='Escape'){e.preventDefault();closeSearch()}
    }
    input.focus()
  }

  function mount(b){
    gen++;clearTimeout(sharpTimer);cancel();closeSearch()
    near.disconnect();for(const item of items)if(item.firstChild.src)URL.revokeObjectURL(item.firstChild.src)
    items=[];previousWidth=0;slides.replaceChildren();bar.replaceChildren()
    book=b;state=b.slides&&b.reader;resizing=null
    // The old sync flag was on by default. Only an explicit opt-in links the two panes.
    if(state&&'sync' in state){delete state.sync;state.linkedScroll=false}
    body.classList.toggle('reading',active());body.classList.remove('readOnly','showPages')
    pane.hidden=grip.hidden=!active()
    if(!active())return changed()
    if(state.linkedScroll&&Number.isInteger(index()))state.index=index()
    ratio(state.ratio);if(!(state.zoom>=least&&state.zoom<=most))state.zoom=1
    const searchable=b.slides.some(s=>s.pdf)
    bar.innerHTML=btn('refPrev','chevron-left','Trang PDF trước')+
      '<select id="slideNumber" aria-label="Trang PDF">'+b.slides.map((_,i)=>'<option value="'+i+'">'+(i+1)+' / '+b.slides.length+'</option>').join('')+'</select>'+
      btn('refNext','chevron-right','Trang PDF sau')+'<span class="sized">'+btn('refOut','minus','Thu nhỏ PDF')+btn('refFit','','100%',true)+btn('refIn','plus','Phóng to PDF')+'</span>'+btn('refAdd','notebook-pen','Thêm ghi chú cho trang này')+
      (searchable?btn('refSearch','search','Tìm trong PDF (Ctrl + F)'):'')+
      btn('refSync','link-2','Đồng bộ',true)+btn('refCut','scissors','Cắt vùng',true)+
      btn('refWide','maximize-2','Ẩn hoặc hiện vùng viết')+btn('refClose','x','Ẩn PDF')
    $('#slideNumber').onchange=e=>{choose(+e.target.value);e.target.blur()}
    items=b.slides.map(({w,h,bg,pdf,num},i)=>{
      const el=document.createElement('div'),img=new Image()
      el.className='slide';el.style.aspectRatio=w+'/'+h
      img.draggable=false;img.alt='Trang PDF '+(i+1)
      el.bg=bg;el.pdf=pdf;el.num=num;el.sharpW=0;el.append(img)
      el.onclick=()=>{if(!selecting&&canEdit())choose(i,false,false)}
      el.onpointerdown=e=>start(e,el)
      return el
    })
    slides.replaceChildren(...items);items.forEach(el=>near.observe(el));button('refFit').title='Vừa khung PDF';size();paint();update();align();changed()
    if(state.zoom>1.25)sharpenSoon()
  }
  grip.onpointerdown=e=>{
    if(e.button||!canEdit())return
    resizing=e.pointerId;grip.setPointerCapture(e.pointerId)
  }
  grip.onpointermove=e=>{
    if(e.pointerId!==resizing)return
    const r=grip.parentElement.getBoundingClientRect()
    ratio(100*(stacked.matches?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width))
  }
  grip.onlostpointercapture=()=>{if(resizing!==null){resizing=null;dirty()}}
  grip.onkeydown=e=>{
    const d={ArrowLeft:-3,ArrowUp:-3,ArrowRight:3,ArrowDown:3}[e.key]
    if(d){e.preventDefault();ratio(state.ratio+d);dirty()}
  }
  grip.ondblclick=()=>{ratio(45);dirty()}

  // Rectangles stay in image coordinates across resize and different screen densities.
  function cancel(){
    drag?.ghost?.remove();drag=null;clip?.box.remove();clip=null;selecting=false
    slides.classList.remove('cutting');clipBar.hidden=true
    button('refCut')?.classList.remove('on')
  }
  function cut(){
    cancel();selecting=true;slides.classList.add('cutting')
    clipBar.hidden=false;clipBar.querySelector('span').textContent='Kéo khoanh vùng trên PDF'
    $('#clipBar .primary').hidden=true;paint()
  }
  function start(e,el){
    if(!selecting||e.button||drag||!canEdit())return
    e.preventDefault()
    slides.setPointerCapture(e.pointerId)
    if(e.target===clip?.box){
      const ghost=document.createElement('div')
      ghost.className='clipGhost';ghost.style.backgroundImage='url("'+el.firstChild.src+'")'
      const k=Math.min(1,180/clip.box.offsetWidth,130/clip.box.offsetHeight)
      Object.assign(ghost.style,{width:clip.box.offsetWidth*k+'px',height:clip.box.offsetHeight*k+'px',
        backgroundSize:el.offsetWidth*k+'px '+el.offsetHeight*k+'px',backgroundPosition:-clip.x*el.offsetWidth*k+'px '+(-clip.y*el.offsetHeight*k)+'px'})
      document.body.append(ghost);drag={id:e.pointerId,ghost}
    }else{
      clip?.box.remove()
      const box=document.createElement('div');box.className='clipBox';el.append(box)
      clip={box,el};drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
    move(e)
  }
  function move(e){
    if(drag?.id!==e.pointerId)return
    if(drag.ghost){
      drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';return
    }
    const r=clip.el.getBoundingClientRect(),X=x=>limit((x-r.x)/r.width,0,1),Y=y=>limit((y-r.y)/r.height,0,1)
    const x=Math.min(X(drag.x),X(e.clientX)),y=Math.min(Y(drag.y),Y(e.clientY))
    const w=Math.abs(X(drag.x)-X(e.clientX)),h=Math.abs(Y(drag.y)-Y(e.clientY))
    Object.assign(clip,{x,y,w,h})
    Object.assign(clip.box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
  }
  slides.onpointermove=move
  slides.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    move(e)
    const {ghost}=drag;drag=null
    if(ghost){
      ghost.remove()
      const leaf=document.elementFromPoint(e.clientX,e.clientY)?.closest('.leaf')?.leaf
      if(leaf)insert(leaf,e.clientX,e.clientY)
      else toast('Thả vùng đã cắt lên trang viết hoặc nhấn Chèn')
    }else{
      if(clip.box.offsetWidth<5||clip.box.offsetHeight<5)return cut()
      clipBar.querySelector('span').textContent='Kéo vùng đã chọn sang trang viết'
      $('#clipBar .primary').hidden=false
    }
  }
  slides.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancel()}
  function insert(leaf,cx,cy){
    if(!clip||!canEdit())return
    const {el,x,y,w,h}=clip,img=el.firstChild
    if(!el.pdf&&!img.naturalWidth)return toast('Chờ trang PDF hiện xong rồi thử lại')
    cancel();body.classList.remove('readOnly')
    if(el.pdf&&el.num){
      putClip(()=>renderPdfClip(el.pdf,el.num,{x,y,w,h}),leaf,cx,cy)
      return
    }
    const W=img.naturalWidth,H=img.naturalHeight,c=canvas(Math.max(1,w*W),Math.max(1,h*H))
    c.getContext('2d').drawImage(img,x*W,y*H,w*W,h*H,0,0,c.width,c.height)
    putClip(()=>encode(c),leaf,cx,cy)
  }
  function action(id){
    if(!active())return
    switch(id){
      case 'refPrev':case 'refNext':choose(state.index+(id==='refNext'?1:-1));break
      case 'refAdd':goNote(state.index,true);break
      case 'refIn':enlarge(state.zoom*1.2);break
      case 'refOut':enlarge(state.zoom/1.2);break
      case 'refFit':enlarge(1);break
      case 'refSearch':searchBar.hidden?openSearch():closeSearch();break
      case 'refHitPrev':stepHit(-1);break
      case 'refHitNext':stepHit(1);break
      case 'refSearchClose':closeSearch();break
      case 'refSync':state.linkedScroll=!state.linkedScroll;follow();dirty();toast(state.linkedScroll?'Đồng bộ theo trang ghi chú':'Cuộn hai bên độc lập');break
      case 'refWide':body.classList.toggle('readOnly');paint();break
      case 'refCut':selecting?cancel():cut();break
      case 'insertClip':insert();break
      case 'cancelClip':cancel();break
    }
  }
  function escape(){
    if(!searchBar.hidden){closeSearch();return true}
    if(selecting){cancel();return true}
    if(body.classList.contains('readOnly')){action('refWide');return true}
    return false
  }
  // Which side the keys are about: the one under the pointer
  const over=()=>active()&&(body.classList.contains('readOnly')||pane.matches(':hover'))
  return {mount,active,action,follow,escape,over}
}
