// The toolbar of the simple view: a rounded strip that floats over the paper. It is dragged to any side of the
// window and snaps there to the start, the middle or the end; on the left and right it stands upright. A small tab
// beside the tool in use opens what can be chosen for it.
import {grind} from './gear.js'
const key='so-toan:simple:v1',sides=['top','bottom','left','right'],spots=['start','middle','end']
export const looks={glass:'Kính lỏng',solid:'Đặc',case:'Hộp bút'},stuffs={canvas:'Vải bố',denim:'Denim',leather:'Da',tin:'Hộp thiếc'},heights={small:['Nhỏ',36],medium:['Vừa',42],large:['Lớn',50]}
export const dyes=['#2f6b5e','#2f5d93','#8a4f9e','#c04a63','#cf6a34','#d6a53a','#5b4636','#3a434b']
// The tools the bar may hold, in the order they stand in, by group
export const kits=[['pan','select'],['pen','marker','erase','line','space','laser','tape'],['shapes','graph','formula','text','img','marks','upright','clearPage']]
const usual=['pan','select','pen','marker','erase','line','marks','upright']
export function recall(){
  const at={on:false,side:'left',spot:'middle',look:'glass',clear:70,size:'medium',stuff:'canvas',dye:dyes[0],tools:usual}
  try{const s=JSON.parse(localStorage.getItem(key));at.on=s?.on===true;if(sides.includes(s?.side))at.side=s.side;if(spots.includes(s?.spot))at.spot=s.spot
    for(const [k,all] of [['look',looks],['stuff',stuffs],['size',heights]])if(Object.hasOwn(all,s?.[k]))at[k]=s[k]
    if(s?.clear>=0&&s.clear<=100)at.clear=s.clear;if(/^#[a-f0-9]{6}$/i.test(s?.dye))at.dye=s.dye
    if(Array.isArray(s?.tools))at.tools=kits.flat().filter(t=>s.tools.includes(t)||t==='marks'&&!s.marks||t==='upright'&&!s.upright)}catch{}
  return at
}
export function floatBar(root,panel,room,{lifted,placed,avoid,at}){
  const calm=matchMedia('(prefers-reduced-motion:reduce)'),bar=root.querySelector('.strip'),tab=root.querySelector('.flare'),ghost=root.nextElementSibling
  let open=false,pinned=false,timer=0,d=null,last=-1e9
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({...at,marks:true,upright:true}))}catch{}}
  const upright=()=>at.side==='left'||at.side==='right'
  const dock=(el,{side,spot})=>{el.dataset.side=side;el.dataset.spot=spot}
  const active=()=>bar.querySelector('.on')
  // Keep the tab and the panel beside the tool they belong to
  function seat(){
    dock(root,at);root.dataset.look=at.look;root.dataset.stuff=at.stuff;panel.dataset.look=at.look
    root.style.setProperty('--tool',heights[at.size][1]+'px');root.style.setProperty('--ratio',heights[at.size][1]/42*.88);root.style.setProperty('--case',at.dye);root.style.setProperty('--clear',at.clear/100)
    // Pens stick out of the case, unless the window is too small and the bar has to scroll
    bar.classList.remove('tight');bar.classList.toggle('tight',upright()?root.offsetHeight>room.clientHeight-62:root.offsetWidth>room.clientWidth-20)
    if(at.look==='glass')pane()
    const m=room.getBoundingClientRect(),b=bar.getBoundingClientRect(),q=(active()||bar).getBoundingClientRect()
    if(!b.width)return
    const x=q.left+q.width/2,y=q.top+q.height/2,mid=upright()?Math.min(b.bottom-22,Math.max(b.top+22,y))-b.top:Math.min(b.right-22,Math.max(b.left+22,x))-b.left
    tab.style.setProperty('--mid',mid+'px')
    if(getComputedStyle(panel).display==='none')return
    const w=panel.offsetWidth,h=panel.offsetHeight;if(at.look==='glass')grind('lens2',w,h,{radius:20,rim:20,bend:42,frost:9})
    const gap=at.look==='case'?32:20,fit=(v,l,r)=>Math.max(l,Math.min(r,v))
    let u=x-w/2,v=y-h/2
    if(at.side==='left')u=b.right+gap;else if(at.side==='right')u=b.left-gap-w;else if(at.side==='top')v=b.bottom+gap;else v=b.top-gap-h
    // What is selected should stay in view, so step aside along the bar if the panel would lie on it
    const o=avoid?.()
    if(o){
      const over=(x,y)=>Math.max(0,Math.min(x+w,o.right)-Math.max(x,o.left))*Math.max(0,Math.min(y+h,o.bottom)-Math.max(y,o.top))
      const tries=upright()?[[u,v],[u,m.top+50],[u,m.bottom-h-8]]:[[u,v],[m.left+8,v],[m.right-w-8,v]]
      ;[u,v]=tries.map(([x,y])=>[fit(x,m.left+8,m.right-w-8),fit(y,m.top+50,m.bottom-h-8)]).reduce((a,b)=>over(...b)<over(...a)*.7?b:a)
    }
    panel.style.left=fit(u,m.left+8,m.right-w-8)-m.left+'px';panel.style.top=fit(v,m.top+50,m.bottom-h-8)-m.top+'px'
  }
  // The filter is fitted to the size of the bar
  let cut=''
  function pane(){
    const w=bar.offsetWidth,h=bar.offsetHeight,frost=(1-at.clear/100)*8+.3,now=[w,h,frost].join();if(!w||now===cut)return
    cut=now;const half=Math.min(w,h)/2;grind('lens',w,h,{radius:Math.min(half,30),rim:Math.min(half,22),bend:40,frost})
  }
  function set(v,pin=false){clearTimeout(timer);open=v;pinned=v&&pin;document.body.classList.toggle('props',open);seat()}
  // Pointing at the tab is enough to look; a press in the panel keeps it open until the paper is touched
  const stay=()=>clearTimeout(timer),leave=e=>{if(open&&!pinned&&e.pointerType!=='touch'){clearTimeout(timer);timer=setTimeout(()=>{if(!pinned)set(false)},420)}}
  tab.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!d&&!open)set(true);else stay()})
  tab.addEventListener('click',()=>set(!(open&&pinned),true))
  for(const el of [root,panel]){el.addEventListener('pointerenter',stay);el.addEventListener('pointerleave',leave)}
  panel.addEventListener('pointerdown',()=>{if(open)pinned=true})
  // ---- Dragging
  function nearest(x,y){
    const m=room.getBoundingClientRect(),u=(x-m.left)/m.width,v=(y-m.top)/m.height
    const side=[['left',(x-m.left)],['right',m.right-x],['top',y-m.top],['bottom',m.bottom-y]].sort((a,b)=>a[1]-b[1])[0][0],t=side==='left'||side==='right'?v:u
    return {side,spot:t<.33?'start':t>.67?'end':'middle'}
  }
  function move(to,from){
    // From where it is now to its new place
    const a=from||root.getBoundingClientRect();Object.assign(at,to);root.style.transform='';save();seat();placed?.()
    const b=root.getBoundingClientRect(),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2
    if(Math.hypot(dx,dy)>1)root.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:calm.matches?0:420,easing:'cubic-bezier(.25,1.35,.4,1)',composite:'add'})
  }
  // Followed on the whole window: a quick pull has left the bar before it counts as one
  bar.addEventListener('pointerdown',e=>{if(!d&&!e.button)d={id:e.pointerId,x:e.clientX,y:e.clientY,grip:!!e.target.closest('.grip')}})
  window.addEventListener('pointermove',e=>{
    if(d?.id!==e.pointerId)return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.on){
      if(Math.hypot(dx,dy)<(d.grip?4:12))return
      d.on=true;try{bar.setPointerCapture(d.id)}catch{}set(false);lifted?.();d.w=bar.offsetWidth;d.h=bar.offsetHeight;d.was=upright();root.classList.add('moving');ghost.hidden=false
    }
    root.style.transform=`translate(${dx}px,${dy}px)`
    d.to=nearest(e.clientX,e.clientY);dock(ghost,d.to)
    const same=d.was===(d.to.side==='left'||d.to.side==='right');ghost.style.width=(same?d.w:d.h)+'px';ghost.style.height=(same?d.h:d.w)+'px'
  })
  const end=e=>{
    if(d?.id!==e.pointerId)return
    const {on,to}=d;d=null;if(!on)return
    const from=root.getBoundingClientRect();last=performance.now();root.classList.remove('moving');ghost.hidden=true
    move(e.type==='pointerup'?to:{side:at.side,spot:at.spot},from)
  }
  for(const t of ['pointerup','pointercancel'])window.addEventListener(t,end)
  root.addEventListener('click',e=>{if(performance.now()-last<80){e.stopPropagation();e.preventDefault()}},true)
  // The arrow keys move it too, once its handle has the focus
  bar.addEventListener('keydown',e=>{
    const side={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'top',ArrowDown:'bottom'}[e.key];if(!side||!e.target.closest('.grip'))return
    e.preventDefault();e.stopPropagation()
    const along=upright()?{top:-1,bottom:1}[side]:{left:-1,right:1}[side],i=spots.indexOf(at.spot)+(along||0)
    move(along&&spots[i]?{spot:spots[i]}:{side,spot:'middle'});bar.querySelector('.grip').focus()
  })
  return {at,save,seat,set,get open(){return open},get busy(){return !!d?.on}}
}
