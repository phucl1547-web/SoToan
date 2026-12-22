// The strip of open books at the top, like the tabs of a browser
export function tabStrip(strip,{icon,escape,reorder,shut,rename,pulled}){
  let d=null,last=-1e9
  const ids=()=>[...strip.children].map(t=>t.dataset.id)
  strip.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.tab')
    if(d||!el||e.button||e.pointerType==='touch'||e.target.closest('.shut'))return
    d={id:e.pointerId,el,x:e.clientX}
  })
  // A tab slides along under the pointer, its neighbours step over it. Followed on the whole window, as a quick pull
  // has left the strip before it counts as one.
  window.addEventListener('pointermove',e=>{
    if(d?.id!==e.pointerId)return
    const {el}=d
    // Pulled down out of the strip it can be let go over the page
    const out=pulled&&e.clientY>strip.getBoundingClientRect().bottom+24
    if(d.on&&(out||d.out)){
      if(!d.out){d.out=document.createElement('div');d.out.id='carried';d.out.textContent=el.querySelector('.name span').textContent;document.body.append(d.out);el.style.transform='';el.classList.add('away')}
      if(out){d.out.style.translate=`${e.clientX}px ${e.clientY}px`;d.at=pulled.over(el.dataset.id,e.clientX,e.clientY);return}
      d.out.remove();d.out=null;el.classList.remove('away');pulled.over(null)
    }
    if(!d.on){if(Math.abs(e.clientX-d.x)<7)return;d.on=true;el.classList.add('moving');el.setPointerCapture(d.id)}
    for(;;){
      const mid=el.offsetLeft+e.clientX-d.x+el.offsetWidth/2,p=el.previousElementSibling,n=el.nextElementSibling,was=el.offsetLeft
      if(p&&mid<p.offsetLeft+p.offsetWidth/2)el.after(p)
      else if(n&&mid>n.offsetLeft+n.offsetWidth/2)el.before(n)
      else break
      d.x+=el.offsetLeft-was
    }
    const s=Math.max(-el.offsetLeft,Math.min(strip.scrollWidth-el.offsetLeft-el.offsetWidth,e.clientX-d.x))
    el.style.transform=`translateX(${s}px)`
  })
  const end=e=>{
    if(d?.id!==e.pointerId)return
    const {el,on,out,at}=d;d=null;if(!on)return
    el.style.transform='';el.classList.remove('moving');last=performance.now()
    if(!out)return reorder(ids(),el.dataset.id)
    // Let go outside the strip its place there does not change
    const id=el.dataset.id;out.remove();el.classList.remove('away');pulled.over(null);reorder(null);if(at&&e.type==='pointerup')pulled.drop(id,at)
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end)
  strip.addEventListener('click',e=>{if(performance.now()-last<80){e.stopPropagation();e.preventDefault()}},true)
  // The middle button closes a tab instead of starting to scroll
  strip.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()})
  strip.addEventListener('auxclick',e=>{const t=e.target.closest('.tab');if(e.button===1&&t)shut(t.dataset.id)})
  strip.addEventListener('dblclick',e=>{if(e.target.closest('.tab.on .name'))rename()})
  strip.addEventListener('wheel',e=>{strip.scrollLeft+=e.deltaY||e.deltaX},{passive:true})
  let was=null
  return (tabs,on,where=()=>'',beside=null)=>{
    const fresh=was&&was!==on;was=on
    strip.innerHTML=tabs.map(t=>`<div class="tab ${t.id===on?fresh?'on fresh':'on':t.id===beside?'aside':''} ${where(t.id)?beside&&(t.id===on||t.id===beside)?'pair live':'pair':''}" data-side="${where(t.id)}" data-id="${t.id}"><button class="name" data-c="tab-${t.id}" title="${escape(t.title)}
${where(t.id)?"Kéo hai nửa rời nhau để thôi chia đôi":"Kéo xuống trang để chia đôi màn hình"}" ${t.id===on?'aria-current="page"':''}>${icon(where(t.id)?'panel-'+where(t.id):t.board?'infinity':'book-open')}<span>${escape(t.title)}</span></button>${tabs.length>1?`<button class="shut" data-c="shut-${t.id}" title="Đóng tab" aria-label="Đóng tab ${escape(t.title)}">${icon('x')}</button>`:''}</div>`).join('')
    strip.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
}
