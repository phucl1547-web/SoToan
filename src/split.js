// Two notebooks side by side. The second half is the app itself in a frame (`?pane=id`), so both halves can be
// written in at once, each with its own pages and undo steps. This window keeps the tabs and decides which book is
// where: a book is never open in both. The halves speak in small messages.
const key='so-toan-split'
// WebKit gives a frame opened from a file a storage of its own, in which there are no notebooks. There the page is
// written into an empty frame, which belongs to this window, instead of being opened again.
const apart=!/Chrom(e|ium)\//.test(navigator.userAgent),page=apart?'<!doctype html>'+document.documentElement.outerHTML.replace(/<script[^>]* src="main[^>]*><\/script>/,''):''
const given=()=>{try{return window.frameElement?.dataset.pane}catch{return null}}
export const pane=new URLSearchParams(location.search).get('pane')||given()||null
// Two books that stand side by side are a pair: which one this window has (`main`), which one is in the frame, on
// what side that is and how wide. `shown` tells whether the last one read was beside its partner.
export function recallPairs(){
  try{
    const s=JSON.parse(localStorage.getItem(key)),seen=new Set(),pairs=[]
    for(const p of Array.isArray(s?.pairs)?s.pairs:s?.id?[s]:[]){
      if(typeof p?.id!=='string'||typeof p.main!=='string'||p.id===p.main||seen.has(p.id)||seen.has(p.main))continue
      seen.add(p.id).add(p.main);pairs.push({main:p.main,id:p.id,side:p.side==='left'?'left':'right',part:p.part>=.25&&p.part<=.75?p.part:.5})
    }
    return {pairs,shown:typeof s?.shown==='string'?s.shown:s?.id?s.main:null}
  }catch{return {pairs:[],shown:null}}
}
export const keepPairs=(pairs,shown)=>{try{pairs.length?localStorage.setItem(key,JSON.stringify({pairs,shown})):localStorage.removeItem(key)}catch{}}
// The half in the frame speaks to the window round it
export function guestLine(on){
  addEventListener('message',e=>{if(e.source===parent&&e.data?.pane)on(e.data)})
  return m=>parent.postMessage({pane:true,...m},'*')
}
export function splitter(desk,{calm,said,changed,moved,pushed}){
  const bar=desk.querySelector('#divide'),zone=desk.querySelector('#zone')
  // Folded away the frame keeps its book, with its undo steps, and is only out of sight
  let folded=false,frame=null,id=null,side='right',part=.5,active=false,waiting=new Map(),chain=Promise.resolve()
  const on=()=>!!frame&&!folded
  const tell=m=>frame?.contentWindow?.postMessage({pane:true,...m},'*')
  // Ask for something and wait until the other half says that it is done
  const ask=(m,answer,ms=9000)=>new Promise((ok,no)=>{
    const t=setTimeout(()=>{waiting.delete(answer);no(Error('Nửa bên kia không trả lời'))},ms)
    waiting.set(answer,v=>{clearTimeout(t);waiting.delete(answer);ok(v)});if(m)tell(m)
  })
  addEventListener('message',e=>{
    if(!frame||e.source!==frame.contentWindow||!e.data?.pane)return
    for(const [k,ok] of [...waiting])if(k in e.data)ok(e.data[k])
    said(e.data)
  })
  function seat(){
    desk.classList.toggle('two',on());desk.classList.toggle('folded',folded);desk.dataset.side=side;desk.style.setProperty('--part',(side==='left'?part:1-part)*100+'%');bar.hidden=!on()
  }
  // One thing after another, however quickly they are asked for
  const inTurn=fn=>chain=chain.catch(()=>{}).then(fn)
  const open=(book,where=side,share=part)=>inTurn(async()=>{
    const slide=()=>calm()||frame.animate([{translate:side==='left'?'-60px 0':'60px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:320,easing:'cubic-bezier(.2,1,.3,1)'})
    if(!frame){
      side=where;part=share;folded=false;frame=document.createElement('iframe');frame.id='pane';frame.title='Nửa màn hình thứ hai'
      const ready=ask(null,'opened',20000);if(apart)frame.dataset.pane=book;else frame.src=location.pathname.split('/').pop()+'?pane='+encodeURIComponent(book)
      // Its width first: a page written into it is laid out at once, and finds its place for that width
      id=book;seat();desk.append(frame);if(apart){const d=frame.contentDocument;d.open();d.write(page);d.close()}
      seat();changed();slide()
      const got=await ready.catch(()=>null);if(got!==book){drop();throw Error('Không mở được sổ ở nửa bên kia')}
    }else{
      const was={id,folded,side,part};side=where;part=share;folded=false;id=book
      if(book!==was.id)frame.style.opacity=0
      seat();changed()
      if(book!==was.id){
        const got=await ask({open:book},'opened').catch(()=>null);frame.style.opacity=''
        if(got!==book){({id,folded,side,part}=was);seat();changed();throw Error('Chưa đổi được sổ ở nửa bên kia')}
      }
      if(was.folded||book!==was.id)slide()
    }
    changed()
  })
  function fold(){if(!on())return;tell({active:false});folded=true;active=false;seat();changed()}
  function drop(){frame?.remove();frame=null;id=null;active=folded=false;seat();changed()}
  // Everything there is written to the disk first
  const close=()=>inTurn(async()=>{
    if(!frame)return
    if(!await ask({release:true},'released').catch(()=>false))throw Error('Nửa bên kia chưa lưu xong, hãy thử lại')
    drop()
  })
  // Is everything there on the disk? `still`: it already was, and nothing was changed since. Without an answer it is not.
  const kept=()=>inTurn(()=>frame?ask({keep:true},'kept').catch(()=>null):{ok:true,still:true})
  const flip=()=>{side=side==='left'?'right':'left';part=1-part;seat();changed()}
  // ---- The line between them
  let held=null,due=0,gone=''
  bar.addEventListener('pointerdown',e=>{if(e.button)return;held=e.pointerId;bar.setPointerCapture(held);desk.classList.add('dividing')})
  bar.addEventListener('pointermove',e=>{
    if(e.pointerId!==held)return
    const r=desk.getBoundingClientRect(),v=(e.clientX-r.left)/r.width,least=Math.max(.25,300/r.width);gone=v<.1?'left':v>.9?'right':'';desk.dataset.gone=gone;part=Math.min(1-least,Math.max(least,Math.abs(v-.5)<.015?.5:v))
    due||=requestAnimationFrame(()=>{due=0;seat()})
  })
  for(const t of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(t,()=>{if(held===null)return;const over=t==='pointerup'&&gone;held=null;gone=desk.dataset.gone='';desk.classList.remove('dividing');over?pushed(over):moved()})
  bar.addEventListener('dblclick',()=>{part=.5;seat();moved()})
  bar.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();e.stopPropagation();part=Math.min(.75,Math.max(.25,part+d));seat();moved()}})
  // ---- Where a tab would open
  function aim(x,y){
    const r=desk.getBoundingClientRect();if(y<r.top+4||y>r.bottom||x<r.left||x>r.right){zone.hidden=true;return null}
    const at=(x-r.left)/r.width<(on()?part:.5)?'left':'right';return at
  }
  function show(at){
    const fresh=zone.hidden;zone.hidden=!at;if(!at)return
    const p=on()?part:.5;zone.style.left=at==='left'?0:p*100+'%';zone.style.width=(at==='left'?p:1-p)*100+'%'
    if(fresh&&!calm())zone.animate([{opacity:0,scale:.94},{opacity:1,scale:1}],{duration:200,easing:'cubic-bezier(.2,1,.3,1)'})
  }
  return {open,close,kept,fold,flip,tell,aim,show,get on(){return on()},get id(){return id},get side(){return side},get part(){return part},get active(){return active&&on()},
    set active(v){active=v},focus(){frame?.contentWindow.focus()}}
}
