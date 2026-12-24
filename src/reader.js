import {blob,canvas,encode,giveUp,pageAt as picture,renderPdfClip,searchPdf,contentsOf,linksOf,closePdfs} from './files.js'

// The reader owns the PDF view. Navigation uses slide indices, never the current order
// of notebook pages: a slide can have multiple pages of working, or none after a deletion.
export function createReader({btn,update,dirty,toast,copyClip,toNotebook,canEdit,goNote,putClip,putText,pageAt,allowed,changed,mac}){
  const $=s=>document.querySelector(s),pane=$('#reference'),slides=$('#slides'),bar=$('#readerBar')
  const searchBar=$('#searchBar'),grip=$('#divider'),clipBar=$('#clipBar'),body=document.body
  const stacked=matchMedia('(max-width:740px)')
  let book,state,items=[],target=0,selecting=false,clip=null,drag=null,resizing=null
  let gen=0,sharpTimer=0,hits=[],hitAt=-1,searchTimer=0,searchRevision=0
  const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
  const button=k=>bar.querySelector('[data-c="'+k+'"]')
  // An endless board has no pages that could follow those of the PDF
  const endless=()=>!!book.pages[0].board
  const index=()=>book.pages[book.index]?.slide
  // Never while two notebooks stand side by side
  const active=()=>!!state&&state.open&&(!!state.only||allowed())
  // A PDF in a tab of its own, only to be read: there is no paper beside it and no pen
  const only=()=>!!state?.only&&active()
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
    button('refAdd').hidden=only()||endless()||book.pages.some(p=>p.slide===i)
    sync.hidden=only()||endless();button('refWide').hidden=button('refClose').hidden=only()
    const lock=button('refLock');lock.classList.toggle('on',!!state.upright);lock.setAttribute('aria-pressed',!!state.upright);slides.classList.toggle('upright',!!state.upright)
    button('refBack').hidden=!trail.length;button('refContents')?.classList.toggle('on',!index_.hidden);mark()
    slides.querySelector('.active')?.classList.remove('active')
    items[i].classList.add('active')
  }
  function ratio(n){
    state.ratio=limit(Math.round(n),25,70)
    pane.style.flexBasis=state.ratio+'%'
    grip.setAttribute('aria-valuenow',state.ratio)
    grip.setAttribute('aria-orientation',stacked.matches?'horizontal':'vertical')
  }
  const right=()=>state?.side==='right'
  function flip(){
    if(!active()||!canEdit())return
    if(right())delete state.side;else state.side='right'
    body.classList.toggle('pdfRight',right());dirty();changed()
  }
  function align(){
    if(!active())return
    const el=items[state.index]
    slides.scrollTop=el.offsetTop-14
    target=slides.scrollTop;keep()
  }
  // Where on its page the PDF is being read, so that it is there again after another tab, another start of the app or
  // a different width, as the notebook beside it is
  // `c` is how far the page is from the middle, in widths of the page. Books of before have only x, a part of the whole width
  let kept,previousWidth=0
  const middle=()=>(slides.scrollWidth-slides.clientWidth)/2,fits=()=>items[0].offsetWidth<=slides.clientWidth
  function keep(){
    const el=items[state.index],at={x:0,c:(slides.scrollLeft-middle())/(items[0].offsetWidth||1),y:(slides.scrollTop-el.offsetTop+14)/(el.offsetHeight||1)},was=state.at
    // With another width the browser has moved the page by itself; stay() puts it right in a moment
    if(!slides.clientHeight||slides.clientWidth!==previousWidth||was&&Math.abs((was.c??9)-at.c)+Math.abs(was.y-at.y)<.001)return
    state.at=at;clearTimeout(kept);const b=book;kept=setTimeout(()=>{if(b===book)dirty()},600)
  }
  function stay(){
    if(!active())return
    const el=items[state.index],w=el.offsetWidth,at=state.at
    slides.scrollLeft=middle()+(at?.c??(at&&!fits()?at.x*(w+32)/w-(w-slides.clientWidth)/2/w:0))*w
    if(!at)return align()
    slides.scrollTop=el.offsetTop-14+state.at.y*el.offsetHeight;target=slides.scrollTop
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
    if(!active()||drag||resizing)return
    if(Math.abs(slides.scrollTop-target)<1)return keep()
    target=slides.scrollTop
    const y=target+Math.min(110,slides.clientHeight*.28)
    // Slides are stacked in document order. Find the last top at or above y.
    let lo=0,hi=items.length
    while(lo<hi){
      const mid=(lo+hi)>>>1
      if(items[mid].offsetTop<=y)lo=mid+1
      else hi=mid
    }
    const at=lo-1
    if(at>=0&&state.index!==at)choose(at,false,false)
    keep();paced()
  }
  // Each page near the view has a picture just as wide as it is seen. While pages rush by, those that have none yet get a
  // light one, quickly; once it is calm all of them are made as sharp as the screen.
  const close=new Set()
  let working=0,pace=0,wasTop=0,wasAt=0,way=1
  const rushing=()=>pace>2.2&&performance.now()-wasAt<130
  function paced(){
    const t=performance.now(),dt=t-wasAt;if(dt>0)pace=dt>200?0:pace*.6+.4*Math.abs(slides.scrollTop-wasTop)/dt
    if(slides.scrollTop!==wasTop)way=slides.scrollTop>wasTop?1:-1
    wasTop=slides.scrollTop;wasAt=t;sharpenSoon();feed()
  }
  function sharpenSoon(){clearTimeout(sharpTimer);sharpTimer=setTimeout(feed,140)}
  function feed(){
    if(!active()||working>=2||!close.size)return
    const box=slides.getBoundingClientRect(),mid=box.top+box.height/2,fast=rushing();let next=null,least=Infinity,px=0
    for(const el of close){
      if(el.busy||el.broken)continue
      const r=el.getBoundingClientRect();if(!r.width)continue
      // Two views ahead in the direction it moves, and less than one behind
      const seen=r.bottom>box.top&&r.top<box.bottom,ahead=way>0?r.top-box.bottom:box.top-r.bottom,behind=way>0?box.top-r.bottom:r.top-box.bottom
      if(ahead>box.height*2||behind>box.height*.8){if(behind>box.height*1.2&&el.got&&clip?.el!==el)empty(el);continue}
      const full=Math.min(3600,Math.max(1,Math.round(r.width*devicePixelRatio))),want=fast?Math.round(full*.45):seen?full:Math.min(full,1500)
      if(fast?el.got:el.got>=want*.98&&el.got<=full*1.5)continue
      // First what is in sight and empty, then what is about to come
      const far=Math.abs((r.top+r.bottom)/2-mid)+(el.got?box.height*(seen?1:4):0)+(!seen&&behind>0?box.height*2:0);if(far<least){least=far;next=el;px=want}
    }
    if(!next)return
    const el=next,seq=gen;el.busy=true;working++
    picture(el,px,el.natural).then(({c,natural})=>{
      if(seq!==gen||!el.near){giveUp(c);return}
      el.natural=natural;el.got=px;const was=el.firstChild;was.replaceWith(c);giveUp(was);links(el)
    }).catch(e=>{if(seq!==gen)return;console.warn(e);el.broken=true;toast('Không mở được một trang PDF',4000)}).finally(()=>{el.busy=false;working--;feed()})
    feed()
  }
  function empty(el){const c=el.firstChild;if(c.width){c.replaceWith(document.createElement('canvas'));el.firstChild.width=0;giveUp(c)}el.got=0}
  const near=new IntersectionObserver(entries=>{
    for(const {target:el,isIntersecting} of entries){
      el.near=isIntersecting;if(isIntersecting)close.add(el);else{close.delete(el);if(clip?.el!==el)empty(el)}
    }
    feed()
  },{root:slides,rootMargin:'200% 0px'})
  // What a page refers to can be pressed: the contents, a figure, an address
  async function links(el){
    if(el.linked||!el.pdf||rushing())return
    el.linked=true;const seq=gen
    try{
      const all=await linksOf(el.pdf,el.num);if(seq!==gen||!all.length)return
      const box=document.createElement('div');box.className='links'
      for(const l of all){
        const b=document.createElement('button');b.className='pdfLink';b.to=l;b.title=l.url||'Tới trang '+(items.findIndex(q=>q.num===l.num)+1||l.num)
        b.setAttribute('aria-label',b.title);Object.assign(b.style,{left:l.x*100+'%',top:l.y*100+'%',width:l.w*100+'%',height:l.h*100+'%'});box.append(b)
      }
      el.append(box)
    }catch(e){el.linked=false;console.warn(e)}
  }
  let trail=[]
  function open(to){
    if(to.url)return void window.open(to.url,'_blank','noopener')
    const i=items.findIndex(el=>el.num===to.num);if(i<0)return toast('Trang này không có trong phần PDF đã mở')
    trail.push({x:slides.scrollLeft,y:slides.scrollTop/slides.scrollHeight});if(trail.length>50)trail.shift()
    choose(i,false,false);land(items[i].offsetTop+(to.at||0)*items[i].offsetHeight-(to.at?40:14))
  }
  function land(y){slides.scrollTop=y;target=slides.scrollTop;keep();paint();sharpenSoon()}
  function back(){const q=trail.pop();if(!q)return;slides.scrollLeft=q.x;slides.scrollTop=q.y*slides.scrollHeight;target=NaN;slides.onscroll();paint()}
  // ---- The contents of the PDF, in a list at the left
  const index_=document.createElement('nav');index_.id='contents';index_.hidden=true;index_.setAttribute('aria-label','Mục lục');pane.append(index_)
  let lines=[]
  async function showContents(on){
    if(!on){index_.hidden=true;pane.classList.remove('listed');if(state.contents){delete state.contents;dirty()}return paint()}
    const seq=gen,first=items.find(el=>el.pdf);if(!first)return toast('Tệp PDF này chưa lưu mục lục')
    const all=await contentsOf(first.pdf).catch(e=>{console.warn(e);return []});if(seq!==gen||!active())return
    if(!all.length){delete state.contents;return toast('PDF này không có mục lục')}
    index_.replaceChildren(...all.map(c=>{const b=document.createElement('button');b.textContent=c.title;b.title=c.title;b.style.paddingLeft=10+c.level*14+'px';b.disabled=!c.num;b.onclick=()=>open({num:c.num,at:c.y});b.i=items.findIndex(el=>el.num===c.num);return b}))
    lines=[...index_.children].filter(b=>b.i>=0);index_.hidden=false;pane.classList.add('listed');index_.style.top=slides.offsetTop+'px';if(!state.contents){state.contents=true;dirty()}paint()
  }
  // The part that is being read
  function mark(){
    if(index_.hidden)return
    const now=lines.filter(b=>b.i<=state.index).at(-1),was=index_.querySelector('.on');if(now===was)return
    was?.classList.remove('on');now?.classList.add('on');now?.scrollIntoView({block:'nearest'})
  }
  // Enough trailing room to put even a landscape last slide at the top.
  const tail=()=>slides.style.setProperty('--tail',Math.max(0,slides.clientHeight-items.at(-1).offsetHeight-30)+'px')
  // The PDF is enlarged on its own: the notebook beside it has a size of its own too
  const least=.4,most=5
  let spot=null
  function size(){slides.style.setProperty('--zoom',state.zoom);tail()}
  function enlarge(v,cx,cy){
    if(!active())return
    const r=slides.getBoundingClientRect();cx??=r.left+slides.clientWidth/2;cy??=r.top+slides.clientHeight/2
    // What lies below the pointer, or between the fingers, stays there
    // from one step to the next, as WebKit scrolls by whole pixels only and that would add up
    const same=spot&&spot.cx===cx&&spot.cy===cy&&spot.left===slides.scrollLeft&&spot.top===slides.scrollTop&&items.includes(spot.el)
    const el=same?spot.el:items.find(el=>el.getBoundingClientRect().bottom+8>cy)||items.at(-1),a=el.getBoundingClientRect()
    const x=same?spot.x:limit((cx-a.left)/a.width,0,1),y=same?spot.y:limit((cy-a.top)/a.height,0,1),dx=same?spot.dx:cx-a.left-x*a.width,dy=same?spot.dy:cy-a.top-y*a.height
    const centred=Math.abs(slides.scrollLeft-middle())<2||!fits()
    state.zoom=limit(v,least,most);size()
    const b=el.getBoundingClientRect();shift(Math.round(b.left+x*b.width+dx-cx),Math.round(b.top+y*b.height+dy-cy))
    // A page in the middle stays there, and one that fits again goes back to it
    if(centred&&fits()){slides.scrollLeft=middle();keep()}
    paint();dirty();sharpenSoon()
    const c=el.getBoundingClientRect();spot={el,x:limit((cx-c.left)/c.width,0,1),y,dx:cx-c.left-limit((cx-c.left)/c.width,0,1)*c.width,dy,cx,cy,left:slides.scrollLeft,top:slides.scrollTop}
  }
  // Moving it by hand is no reason to follow in the notebook
  function shift(dx,dy){slides.scrollLeft+=dx;slides.scrollTop+=dy;target=slides.scrollTop;keep()}
  // Without this the browser would enlarge the whole window
  pane.addEventListener('wheel',e=>{
    if(!(mac?e.metaKey||e.ctrlKey:e.ctrlKey))return
    e.preventDefault();if(drag||resizing!==null&&resizing!==undefined)return
    const k=Math.exp(-e.deltaY*(mac&&e.ctrlKey?.01:.002)),inside=slides.contains(e.target);enlarge(state.zoom*k,...inside?[e.clientX,e.clientY]:[])
  },{passive:false})
  let spread=null
  const fingers=e=>{const [a,b,more]=[...e.touches].filter(t=>slides.contains(t.target));return b&&!more?{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(20,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}:null}
  slides.addEventListener('touchstart',e=>{spread=selecting?null:fingers(e);if(spread){release();moved=true;if(e.cancelable)e.preventDefault()}},{passive:false})
  slides.addEventListener('touchmove',e=>{
    const now=spread&&fingers(e);if(!now)return
    if(e.cancelable)e.preventDefault()
    enlarge(state.zoom*now.d/spread.d,spread.x,spread.y);shift(state.upright?0:spread.x-now.x,spread.y-now.y);spread=now
  },{passive:false})
  slides.ontouchend=slides.ontouchcancel=e=>{spread=fingers(e)}
  // Dragging the reference never enters the notebook's writing tools. Keep capture
  // on the slide so a tap still selects it and crossing the divider can't start ink.
  let held=null,moved=false
  // WebKit scrolls by whole pixels and drops the rest, which is therefore added to the next step
  function haul(e){
    const x=slides.scrollLeft+held.x-e.clientX+held.dx,y=slides.scrollTop+held.y-e.clientY+held.dy,u=Math.round(x),v=Math.round(y)
    if(!state.upright)slides.scrollLeft=u
    slides.scrollTop=v;Object.assign(held,{x:e.clientX,y:e.clientY,dx:x-u,dy:y-v});keep()
  }
  function release(){
    held=null
    slides.classList.remove('held')
  }
  slides.addEventListener('pointerdown',e=>{
    if(selecting||e.button!==0||!active())return
    if(e.pointerType==='touch'&&held?.touch){release();return}
    if(held||spread)return
    const el=e.target.closest('.slide')||slides
    if(el===slides&&e.clientX>=slides.getBoundingClientRect().left+slides.clientWidth)return
    moved=false
    held={id:e.pointerId,touch:e.pointerType==='touch',x:e.clientX,y:e.clientY,dx:0,dy:0}
    el.setPointerCapture(e.pointerId)
  })
  slides.addEventListener('pointermove',e=>{
    if(held?.id!==e.pointerId)return
    if(spread||!(e.buttons&1)){release();return}
    const dx=held.x-e.clientX,dy=held.y-e.clientY
    if(!moved){
      if(Math.hypot(dx,dy)<4)return
      moved=true;slides.classList.add('held')
    }
    haul(e)
  })
  for(const t of ['pointerup','pointercancel','lostpointercapture'])slides.addEventListener(t,e=>{
    if(held?.id!==e.pointerId)return
    // The last movement may only come with letting go
    if(t==='pointerup'&&moved)haul(e)
    release()
  })
  new ResizeObserver(()=>{
    if(!active())return
    ratio(state.ratio)
    tail()
    if(slides.clientWidth!==previousWidth){previousWidth=slides.clientWidth;stay();sharpenSoon()}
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
    near.disconnect();for(const el of items)empty(el)
    close.clear();trail=[];index_.hidden=true;index_.replaceChildren();lines=[];pane.classList.remove('listed');pace=0
    // All that was read of a PDF is given back when it is hidden or its tab is left
    closePdfs(b.slides&&b.reader?.open?b.slides.slice(0,1).map(s=>s.pdf):b.pages.map(p=>p.pdf))
    items=[];previousWidth=0;slides.replaceChildren();bar.replaceChildren()
    book=b;state=b.slides&&b.reader;resizing=null
    // The old sync flag was on by default. Only an explicit opt-in links the two panes.
    if(state&&'sync' in state){delete state.sync;state.linkedScroll=false}
    body.classList.toggle('reading',active());body.classList.toggle('pdfRight',active()&&right());body.classList.toggle('readOnly',only());body.classList.toggle('readTab',only());body.classList.remove('showPages')
    pane.hidden=grip.hidden=!active()
    if(!active())return changed()
    if(state.linkedScroll&&Number.isInteger(index()))state.index=index()
    ratio(state.ratio);if(!(state.zoom>=least&&state.zoom<=most))state.zoom=1
    const searchable=b.slides.some(s=>s.pdf)
    bar.innerHTML=(searchable?btn('refContents','table-of-contents','Mục lục'):'')+btn('refBack','undo-2','Về chỗ vừa đọc')+btn('refPrev','chevron-left','Trang PDF trước')+
      '<select id="slideNumber" aria-label="Trang PDF">'+b.slides.map((s,i)=>'<option value="'+i+'">'+(i+1)+' / '+b.slides.length+(s.from&&s.from!==i+1?' · tr. '+s.from:'')+'</option>').join('')+'</select>'+
      btn('refNext','chevron-right','Trang PDF sau')+'<span class="sized">'+btn('refOut','minus','Thu nhỏ PDF')+btn('refFit','','100%',true)+btn('refIn','plus','Phóng to PDF')+'</span>'+btn('refAdd','notebook-pen','Thêm ghi chú cho trang này')+
      (searchable?btn('refSearch','search','Tìm trong PDF (Ctrl + F)'):'')+
      btn('refSync','link-2','Đồng bộ',true)+btn('refCut','scissors','Cắt vùng',true)+
      btn('refLock','move-vertical','Khóa cuộn ngang, chỉ lên xuống')+(only()?btn('refWrite','notebook-pen','Viết lên PDF',true):'')+btn('refWide','maximize-2','Ẩn hoặc hiện vùng viết')+btn('refClose','x','Ẩn PDF')
    $('#slideNumber').onchange=e=>{choose(+e.target.value);e.target.blur()}
    items=b.slides.map(({w,h,bg,pdf,num},i)=>{
      const el=document.createElement('div'),img=document.createElement('canvas')
      el.className='slide';el.style.aspectRatio=w+'/'+h
      img.width=img.height=0;el.setAttribute('aria-label','Trang PDF '+(i+1))
      el.bg=bg;el.pdf=pdf;el.num=num;el.got=el.natural=0;el.append(img)
      el.onclick=e=>{
        // The press was taken by the page, so that it can be moved from here as well
        const link=!selecting&&!moved&&(e.target.closest?.('.pdfLink')||document.elementsFromPoint(e.clientX,e.clientY).find(q=>q.className==='pdfLink'))
        if(link&&canEdit())return open(link.to)
        if(!selecting&&!moved&&canEdit())choose(i,false,false)}
      el.onpointerdown=e=>start(e,el)
      return el
    })
    slides.replaceChildren(...items);items.forEach(el=>near.observe(el));button('refFit').title='Vừa khung PDF';size();paint();update();stay();changed();sharpenSoon();if(state.contents)showContents(true)
  }
  grip.onpointerdown=e=>{
    if(e.button||!canEdit())return
    resizing=e.pointerId;grip.setPointerCapture(e.pointerId)
  }
  grip.onpointermove=e=>{
    if(e.pointerId!==resizing)return
    const r=grip.parentElement.getBoundingClientRect()
    const k=stacked.matches?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width;ratio(100*(right()?1-k:k))
  }
  grip.onlostpointercapture=()=>{if(resizing!==null){resizing=null;dirty()}}
  grip.onkeydown=e=>{
    const d={ArrowLeft:-3,ArrowUp:-3,ArrowRight:3,ArrowDown:3}[e.key]
    if(d){e.preventDefault();ratio(state.ratio+(right()?-d:d));dirty()}
  }
  grip.ondblclick=()=>{ratio(45);dirty()}

  // Rectangles stay in image coordinates across resize and different screen densities.
  function cancel(){
    release();spread=null;moved=false
    drag?.ghost?.remove();drag=null;clip?.box.remove();clip=null;selecting=false
    slides.classList.remove('cutting');clipBar.hidden=true
    button('refCut')?.classList.remove('on')
  }
  // Taken over as a picture, or as the words in it where they can be read
  let words=false
  function asText(){
    const b=clipBar.querySelector('[data-c=clipText]');b.hidden=!putText;if(!putText)return
    b.innerHTML=`<i data-i="${words?'check':'type'}"></i><span>Thành chữ</span>`;b.classList.toggle('on',words);b.setAttribute('aria-pressed',words);update()
  }
  function cut(){
    cancel();selecting=true;slides.classList.add('cutting');asText()
    clipBar.hidden=false;clipBar.querySelector('span').textContent='Kéo khoanh vùng trên PDF'
    $('#clipBar .primary').hidden=true;$('#clipBar .primary').textContent=only()?'Sao chép':'Chèn';paint()
  }
  const chosen=()=>{
    clipBar.querySelector('span').textContent=only()?'Sao chép để dán vào sổ':'Kéo vùng đã chọn sang trang viết'
    $('#clipBar .primary').hidden=false
  }
  // The frame itself or right beside it: a hand that takes hold of it need not be exact
  const holds=e=>{if(!clip)return false;const r=clip.box.getBoundingClientRect(),m=e.pointerType==='touch'?20:12;return e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m}
  function start(e,el){
    if(!selecting||e.button||drag)return
    e.preventDefault()
    if(holds(e)){
      const ghost=document.createElement('div'),from=clip.el
      ghost.className='clipGhost'
      const k=Math.min(1,180/clip.box.offsetWidth,130/clip.box.offsetHeight)
      const gw=clip.box.offsetWidth*k,gh=clip.box.offsetHeight*k,seen=canvas(Math.max(1,gw*devicePixelRatio),Math.max(1,gh*devicePixelRatio)),page=from.firstChild
      if(page.width)seen.getContext('2d').drawImage(page,clip.x*page.width,clip.y*page.height,clip.w*page.width,clip.h*page.height,0,0,seen.width,seen.height)
      Object.assign(ghost.style,{width:gw+'px',height:gh+'px',overflow:'hidden'});seen.style.cssText='width:100%;height:100%;display:block';ghost.append(seen)
      document.body.append(ghost);drag={id:e.pointerId,ghost}
    // Another region takes the place of this one only once it is drawn: a mere tap leaves everything as it is
    }else drag={id:e.pointerId,x:e.clientX,y:e.clientY,el,was:clip}
    slides.setPointerCapture(e.pointerId);move(e)
  }
  function move(e){
    if(drag?.id!==e.pointerId)return
    if(drag.ghost){
      drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';return
    }
    if(!drag.drawn){
      if(Math.abs(e.clientX-drag.x)<6&&Math.abs(e.clientY-drag.y)<6)return
      const box=document.createElement('div');box.className='clipBox';drag.el.append(box)
      drag.was?.box.remove();drag.drawn=true;clip={box,el:drag.el}
    }
    const r=clip.el.getBoundingClientRect(),X=x=>limit((x-r.x)/r.width,0,1),Y=y=>limit((y-r.y)/r.height,0,1)
    const x=Math.min(X(drag.x),X(e.clientX)),y=Math.min(Y(drag.y),Y(e.clientY))
    const w=Math.abs(X(drag.x)-X(e.clientX)),h=Math.abs(Y(drag.y)-Y(e.clientY))
    Object.assign(clip,{x,y,w,h})
    Object.assign(clip.box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
  }
  // The region is there, or if it came to nothing the one before
  function drawn({drawn,was}){
    if(!drawn)return
    if(clip.box.offsetWidth>=5&&clip.box.offsetHeight>=5)return chosen()
    clip.box.remove();clip=was
    if(was)was.el.append(was.box);else cut()
  }
  slides.onpointermove=move
  slides.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    move(e)
    const now=drag;drag=null
    if(!now.ghost)return drawn(now)
    now.ghost.remove()
    // Anywhere over the notes counts, also beside the paper, between two pages or on a toolbar
    const r=$('#stage').getBoundingClientRect(),x=e.clientX,y=e.clientY
    if(only())return
    if(body.classList.contains('readOnly')||x<r.left||x>r.right||y<r.top||y>r.bottom)return toast('Thả vùng đã cắt lên trang viết hoặc nhấn Chèn')
    insert(pageAt(x,y),x,y)
  }
  // The drag was taken away: what was cut out stays, to be taken again
  slides.onlostpointercapture=e=>{if(drag?.id!==e.pointerId)return;const now=drag;drag=null;now.ghost?now.ghost.remove():drawn(now)}
  function insert(leaf,cx,cy,tries=0){
    if(!clip)return
    // Still at work on something else: it goes in as soon as that is done
    if(!canEdit()){const was=clip;if(tries<60)setTimeout(()=>{if(clip===was&&!drag)insert(leaf,cx,cy,tries+1)},80);else toast('Ứng dụng đang bận. Hãy thử lại');return}
    const {el,x,y,w,h}=clip
    // Cut from the stored picture, not from the one on the screen, which is only as large as it is seen
    const piece=async()=>{
      const im=el.bg?await createImageBitmap(await blob(el.bg)):(await picture(el,2400)).c,c=canvas(Math.max(1,w*im.width),Math.max(1,h*im.height))
      c.getContext('2d').drawImage(im,x*im.width,y*im.height,w*im.width,h*im.height,0,0,c.width,c.height);im.close?.();return c
    }
    if(words&&putText){
      // Until the words are there the region stays, and with it the way to take it as a picture
      const was=clip;return void piece().then(c=>{if(clip===was)putText(c,leaf,cx,cy,()=>{if(clip===was)cancel();if(!only())body.classList.remove('readOnly')},only())}).catch(e=>toast(e.message,4000))
    }
    cancel()
    // Sharper from the PDF itself, where the book has it
    const taken=()=>el.pdf&&el.num?renderPdfClip(el.pdf,el.num,{x,y,w,h}).catch(async e=>{console.warn(e);return encode(await piece())}):piece().then(encode)
    if(only())return copyClip(taken)
    body.classList.remove('readOnly');putClip(taken,leaf,cx,cy)
  }
  function action(id){
    if(!active())return
    switch(id){
      case 'refPrev':case 'refNext':choose(state.index+(id==='refNext'?1:-1));break
      case 'refAdd':goNote(state.index,true);break
      case 'refIn':enlarge(state.zoom*1.2);break
      case 'refOut':enlarge(state.zoom/1.2);break
      case 'refFit':enlarge(1);slides.scrollLeft=middle();keep();break
      case 'refSearch':searchBar.hidden?openSearch():closeSearch();break
      case 'refHitPrev':stepHit(-1);break
      case 'refHitNext':stepHit(1);break
      case 'refSearchClose':closeSearch();break
      case 'refSync':state.linkedScroll=!state.linkedScroll;follow();dirty();toast(state.linkedScroll?'Đồng bộ theo trang ghi chú':'Cuộn hai bên độc lập');break
      case 'refContents':showContents(index_.hidden);break
      case 'refBack':back();break
      case 'refLock':if(state.upright)delete state.upright;else state.upright=true;paint();dirty();toast(state.upright?'PDF chỉ cuộn lên xuống':'PDF cuộn được mọi hướng');break
      case 'refWrite':if(only())toNotebook(state.index);break
      case 'refWide':if(!only())body.classList.toggle('readOnly');paint();break
      case 'refCut':selecting?cancel():cut();break
      case 'insertClip':insert();break
      case 'clipText':words=!words;asText();break
      case 'cancelClip':cancel();break
    }
  }
  function escape(){
    if(!searchBar.hidden){closeSearch();return true}
    if(selecting){cancel();return true}
    if(!only()&&body.classList.contains('readOnly')){action('refWide');return true}
    return false
  }
  // Which side the keys are about: the one under the pointer
  const over=()=>active()&&(body.classList.contains('readOnly')||pane.matches(':hover'))
  const grow=(k,x,y)=>enlarge(state.zoom*k,x,y)
  // The zoom at which all of this page can be seen
  const whole=()=>state.zoom*(slides.clientHeight-28)/items[state.index].offsetHeight
  // Is this spot of the window on the PDF, and may a hand there move it?
  const covers=(x,y)=>{if(!active())return false;const r=pane.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
  const push=(dx,dy)=>{if(!selecting&&!held&&!spread){if(!state.upright)slides.scrollLeft+=dx;slides.scrollTop+=dy;keep()}}
  return {mount,flip,covers,push,active,action,follow,escape,over,grow,release,whole,to:enlarge,range:[least,most],get only(){return only()},get zoom(){return state.zoom},get cutting(){return selecting}}
}
