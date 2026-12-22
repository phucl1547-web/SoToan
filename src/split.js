// Two notebooks side by side. The second half is the app itself in a frame (`?pane=id`), so both halves can be
// written in at once, each with its own pages and undo steps. This window keeps the tabs and decides which book is
// where: a book is never open in both. The halves speak in small messages.
const key='so-toan-split'
export const pane=new URLSearchParams(location.search).get('pane')
export const saved=()=>{try{const s=JSON.parse(localStorage.getItem(key));return typeof s?.id==='string'?{id:s.id,main:s.main,side:s.side==='left'?'left':'right',part:s.part>=.25&&s.part<=.75?s.part:.5}:null}catch{return null}}
// The half in the frame speaks to the window round it
export function guestLine(on){
  addEventListener('message',e=>{if(e.source===parent&&e.data?.pane)on(e.data)})
  return m=>parent.postMessage({pane:true,...m},'*')
}
export function splitter(desk,{calm,said,changed}){
  const bar=desk.querySelector('#divide'),zone=desk.querySelector('#zone')
  let frame=null,id=null,main=null,side='right',part=.5,active=false,waiting=new Map(),chain=Promise.resolve()
  const save=(now=main)=>{main=now;try{id?localStorage.setItem(key,JSON.stringify({id,main,side,part})):localStorage.removeItem(key)}catch{}}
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
    desk.classList.toggle('two',!!frame);desk.dataset.side=side;desk.style.setProperty('--part',(side==='left'?part:1-part)*100+'%');bar.hidden=!frame
  }
  // One thing after another, however quickly they are asked for
  const inTurn=fn=>chain=chain.catch(()=>{}).then(fn)
  const open=(book,where=side)=>inTurn(async()=>{
    if(!frame){
      side=where;frame=document.createElement('iframe');frame.id='pane';frame.title='Nửa màn hình thứ hai'
      const ready=ask(null,'opened',20000);frame.src=location.pathname.split('/').pop()+'?pane='+encodeURIComponent(book);id=book;desk.append(frame);seat();changed()
      if(!calm())frame.animate([{translate:side==='left'?'-60px 0':'60px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:320,easing:'cubic-bezier(.2,1,.3,1)'})
      const got=await ready.catch(()=>null);if(got!==book){drop();throw Error('Không mở được sổ ở nửa bên kia')}
    }else if(book!==id){
      const was=id;id=book;changed()
      const got=await ask({open:book},'opened').catch(()=>null);if(got!==book){id=was;changed();throw Error('Chưa đổi được sổ ở nửa bên kia')}
    }
    save();changed()
  })
  function drop(){frame?.remove();frame=null;id=null;active=false;save();seat();changed()}
  // Everything there is written to the disk first
  const close=()=>inTurn(async()=>{
    if(!frame)return
    if(!await ask({release:true},'released').catch(()=>false))throw Error('Nửa bên kia chưa lưu xong, hãy thử lại')
    drop()
  })
  const flip=()=>{side=side==='left'?'right':'left';part=1-part;save();seat();changed()}
  // ---- The line between them
  let held=null,due=0
  bar.addEventListener('pointerdown',e=>{if(e.button)return;held=e.pointerId;bar.setPointerCapture(held);desk.classList.add('dividing')})
  bar.addEventListener('pointermove',e=>{
    if(e.pointerId!==held)return
    const r=desk.getBoundingClientRect(),v=(e.clientX-r.left)/r.width,least=Math.max(.25,300/r.width);part=Math.min(1-least,Math.max(least,Math.abs(v-.5)<.015?.5:v))
    due||=requestAnimationFrame(()=>{due=0;seat()})
  })
  for(const t of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(t,()=>{if(held===null)return;held=null;desk.classList.remove('dividing');save()})
  bar.addEventListener('dblclick',()=>{part=.5;save();seat()})
  bar.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();e.stopPropagation();part=Math.min(.75,Math.max(.25,part+d));save();seat()}})
  // ---- Where a tab would open
  function aim(x,y){
    const r=desk.getBoundingClientRect();if(y<r.top+4||y>r.bottom||x<r.left||x>r.right){zone.hidden=true;return null}
    const at=(x-r.left)/r.width<(frame?part:.5)?'left':'right';return at
  }
  function show(at){
    const fresh=zone.hidden;zone.hidden=!at;if(!at)return
    const p=frame?part:.5;zone.style.left=at==='left'?0:p*100+'%';zone.style.width=(at==='left'?p:1-p)*100+'%'
    if(fresh&&!calm())zone.animate([{opacity:0,scale:.94},{opacity:1,scale:1}],{duration:200,easing:'cubic-bezier(.2,1,.3,1)'})
  }
  return {open,close,flip,tell,aim,show,save,get on(){return !!frame},get id(){return id},get side(){return side},get active(){return active&&!!frame},
    set active(v){active=v},focus(){frame?.contentWindow.focus()},recall(s){side=s.side;part=s.part}}
}
