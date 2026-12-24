import {blob,canvas,encode} from './files.js'

// The reader owns the PDF view. Navigation uses slide indices, never the current order
// of notebook pages: a slide can have multiple pages of working, or none after a deletion.
export function createReader({btn,update,dirty,toast,canEdit,goNote,putClip,putText,allowed,changed,mac}){
  const $=s=>document.querySelector(s),pane=$('#reference'),slides=$('#slides'),bar=$('#readerBar')
  const grip=$('#divider'),clipBar=$('#clipBar'),body=document.body
  const stacked=matchMedia('(max-width:740px)')
  let book,state,items=[],target=0,selecting=false,clip=null,drag=null,resizing=null
  const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
  const button=k=>bar.querySelector('[data-c="'+k+'"]')
  // An endless board has no pages that could follow those of the PDF
  const endless=()=>!!book.pages[0].board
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
    button('refWide').classList.toggle('on',body.classList.contains('readOnly'))
    button('refFit').firstElementChild.textContent=Math.round(state.zoom*100)+'%'
    button('refAdd').hidden=endless()||book.pages.some(p=>p.slide===i)
    sync.hidden=endless()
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
    target=slides.scrollTop;keep()
  }
  // Where on its page the PDF is being read, so that it is there again after another tab, another start of the app or
  // a different width, as the notebook beside it is
  let kept
  function keep(){
    const el=items[state.index],at={x:slides.scrollLeft/(slides.scrollWidth||1),y:(slides.scrollTop-el.offsetTop+14)/(el.offsetHeight||1)},was=state.at
    if(!slides.clientHeight||was&&Math.abs(was.x-at.x)+Math.abs(was.y-at.y)<.001)return
    state.at=at;clearTimeout(kept);const b=book;kept=setTimeout(()=>{if(b===book)dirty()},600)
  }
  function stay(){
    if(!active())return
    if(!state.at)return align()
    const el=items[state.index];slides.scrollLeft=state.at.x*slides.scrollWidth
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
    keep()
  }
  // Only the slides near the view are held in memory
  const near=new IntersectionObserver(entries=>{for(const e of entries){
    const el=e.target,img=el.firstChild,bg=el.bg;el.near=e.isIntersecting
    if(!el.near){if(img.src&&clip?.el!==el){URL.revokeObjectURL(img.src);img.removeAttribute('src')}}
    else if(!img.src)blob(bg).then(b=>{if(el.near&&el.isConnected&&!img.src)img.src=URL.createObjectURL(b)}).catch(()=>toast('Không mở được một trang PDF',4000))
  }},{root:slides,rootMargin:'250% 0px'})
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
    state.zoom=limit(v,least,most);size()
    const b=el.getBoundingClientRect();shift(Math.round(b.left+x*b.width+dx-cx),Math.round(b.top+y*b.height+dy-cy));paint();dirty()
    spot={el,x,y,dx,dy,cx,cy,left:slides.scrollLeft,top:slides.scrollTop}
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
    enlarge(state.zoom*now.d/spread.d,spread.x,spread.y);shift(spread.x-now.x,spread.y-now.y);spread=now
  },{passive:false})
  slides.ontouchend=slides.ontouchcancel=e=>{spread=fingers(e)}
  // Dragging the reference never enters the notebook's writing tools. Keep capture
  // on the slide so a tap still selects it and crossing the divider can't start ink.
  let held=null,moved=false
  // WebKit scrolls by whole pixels and drops the rest, which is therefore added to the next step
  function haul(e){
    const x=slides.scrollLeft+held.x-e.clientX+held.dx,y=slides.scrollTop+held.y-e.clientY+held.dy,u=Math.round(x),v=Math.round(y)
    slides.scrollLeft=u;slides.scrollTop=v;Object.assign(held,{x:e.clientX,y:e.clientY,dx:x-u,dy:y-v});keep()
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
  let previousWidth=0
  new ResizeObserver(()=>{
    if(!active())return
    ratio(state.ratio)
    tail()
    if(slides.clientWidth!==previousWidth)stay()
    previousWidth=slides.clientWidth
  }).observe(slides)
  function mount(b){
    cancel()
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
    bar.innerHTML=btn('refPrev','chevron-left','Trang PDF trước')+
      '<select id="slideNumber" aria-label="Trang PDF">'+b.slides.map((s,i)=>'<option value="'+i+'">'+(i+1)+' / '+b.slides.length+(s.from&&s.from!==i+1?' · tr. '+s.from:'')+'</option>').join('')+'</select>'+
      btn('refNext','chevron-right','Trang PDF sau')+'<span class="sized">'+btn('refOut','minus','Thu nhỏ PDF')+btn('refFit','','100%',true)+btn('refIn','plus','Phóng to PDF')+'</span>'+btn('refAdd','notebook-pen','Thêm ghi chú cho trang này')+
      btn('refSync','link-2','Đồng bộ',true)+btn('refCut','scissors','Cắt vùng',true)+
      btn('refWide','maximize-2','Ẩn hoặc hiện vùng viết')+btn('refClose','x','Ẩn PDF')
    $('#slideNumber').onchange=e=>{choose(+e.target.value);e.target.blur()}
    items=b.slides.map(({w,h,bg},i)=>{
      const el=document.createElement('div'),img=new Image()
      el.className='slide';el.style.aspectRatio=w+'/'+h
      img.draggable=false;img.alt='Trang PDF '+(i+1)
      el.bg=bg;el.append(img)
      el.onclick=()=>{if(!selecting&&!moved&&canEdit())choose(i,false,false)}
      el.onpointerdown=e=>start(e,el)
      return el
    })
    slides.replaceChildren(...items);items.forEach(el=>near.observe(el));button('refFit').title='Vừa khung PDF';size();paint();update();stay();changed()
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
      const under=document.elementFromPoint(e.clientX,e.clientY),leaf=under?.closest('.leaf')?.leaf||under?.closest('.board #stage')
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
    if(!img.naturalWidth)return toast('Chờ trang PDF hiện xong rồi thử lại')
    const W=img.naturalWidth,H=img.naturalHeight,c=canvas(Math.max(1,w*W),Math.max(1,h*H))
    c.getContext('2d').drawImage(img,x*W,y*H,w*W,h*H,0,0,c.width,c.height)
    if(words&&putText){
      // Until the words are there the region stays, and with it the way to take it as a picture
      const was=clip;return putText(c,leaf,cx,cy,()=>{if(clip===was)cancel();body.classList.remove('readOnly')})
    }
    cancel();body.classList.remove('readOnly')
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
      case 'refSync':state.linkedScroll=!state.linkedScroll;follow();dirty();toast(state.linkedScroll?'Đồng bộ theo trang ghi chú':'Cuộn hai bên độc lập');break
      case 'refWide':body.classList.toggle('readOnly');paint();break
      case 'refCut':selecting?cancel():cut();break
      case 'insertClip':insert();break
      case 'clipText':words=!words;asText();break
      case 'cancelClip':cancel();break
    }
  }
  function escape(){
    if(selecting){cancel();return true}
    if(body.classList.contains('readOnly')){action('refWide');return true}
    return false
  }
  // Which side the keys are about: the one under the pointer
  const over=()=>active()&&(body.classList.contains('readOnly')||pane.matches(':hover'))
  const grow=(k,x,y)=>enlarge(state.zoom*k,x,y)
  // The zoom at which all of this page can be seen
  const whole=()=>state.zoom*(slides.clientHeight-28)/items[state.index].offsetHeight
  return {mount,active,action,follow,escape,over,grow,release,whole,to:enlarge,range:[least,most],get zoom(){return state.zoom},get cutting(){return selecting}}
}
