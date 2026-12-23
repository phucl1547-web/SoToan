import {handles} from './smooth.js'
import {pane} from './split.js'

// One layer over the whole window draws the stroke that is being written, whichever half it is in. The window that
// holds the tabs is the host: it alone speaks to the app, numbers the strokes, knows which half each belongs to and
// turns places in the frame of the second half into places in the window. That half asks its host for everything.
const key='so-toan:metal:v1'
const covers='#float .strip,#float .flare,#dock,#zoom,#tabs .lid,aside,#pop,#toast,#tip,#divide,#divider,#reference,#wheel,dialog[open]'
function createHost(){
  const bridge=window.webkit?.messageHandlers?.metalInk,desk=document.querySelector('#desk'),frame=()=>document.querySelector('#pane')
  let serial=0,available=!!bridge,enabled=available,bad=0,owner=null
  // Strokes the layer still shows: id -> {source, done}. `done` is there once the pen is up
  const shown=new Map()
  try{enabled=available&&localStorage.getItem(key)!=='off'}catch{}
  // Only this window and the frame that stands beside it now may draw
  const known=source=>source===window||!!source&&source===frame()?.contentWindow&&!desk.classList.contains('folded')
  const corner=source=>{if(source===window)return null;const r=frame().getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}
  const clear=id=>{shown.delete(id);if(owner?.id===id)owner=null;bridge.postMessage({id,clear:true}).catch(()=>{})}
  const settle=source=>{for(const s of [...shown.values()])if(s.done&&(!source||s.source===source))s.done()}
  const told=()=>{for(const w of [window,frame()?.contentWindow])try{w?.inkChanged?.()}catch{}}
  // The halves were moved, resized, swapped, folded or closed: nothing may stay where the paper was
  if(available)new MutationObserver(()=>{
    settle()
    for(const [id,s] of [...shown])if(!known(s.source))clear(id)
    if(owner)owner.source.inkMoved?.()
  }).observe(desk,{childList:true,attributes:true,attributeFilter:['class','style','data-side']})
  // The tabs make way for a pen that comes near, and what they covered is seen again even if the pen rests
  if(available)for(const t of ['transitionrun','transitionend'])document.addEventListener(t,e=>{if(owner&&e.target.closest?.(covers+',#tabs')){coversMoved();owner.source.inkMoved?.()}})
  // What the app reports about a stroke it could not draw. After several in a row it is left alone until the next start
  const trouble=(ids,final)=>{
    const lost=[...shown].filter(([id])=>!ids||ids.includes(id));if(final||++bad>=4)enabled=available=false
    for(const [id,s] of lost){shown.delete(id);if(owner?.id===id)owner=null;try{s.source.inkLost?.(id)}catch{}}
    if(!available){told();window.inkOff?.()}
  }
  window.inkTrouble=trouble
  // The force of a drawing tablet, which WebKit reports as a mouse: [ms since the press, force]. null for a real mouse
  let force=null
  window.nativeTip=p=>{force=p<0?null:{from:null,list:[[0,p]]}}
  // Drags straight from AppKit go to the half that owns the stroke, in its own coordinates
  window.nativeDrag=(id,samples)=>{
    if(samples.at(-1)?.pressure>=0){
      force??={from:null,list:[]};for(const s of samples)force.list.push([s.ms,s.pressure]);if(force.list.length>400)force.list.splice(0,200)
    }
    if(!id||owner?.id!==id||!known(owner.source))return
    const c=corner(owner.source);owner.source.penDrag?.(id,c?samples.map(s=>({...s,x:s.x-c[0],y:s.y-c[1]})):samples)
  }
  return {
    // The force at the time of an event. The clock of the half that was pressed counts from its own start
    force(e){
      if(!force||e.pointerType==='touch')return null
      const l=force.list;if(e.type==='pointerdown')force.from=e.timeStamp;force.from??=e.timeStamp-l.at(-1)[0]
      const t=e.timeStamp-force.from+1;let i=l.length-1;while(i>0&&l[i][0]>t)i--;return l[i][1]
    },
    can:()=>available,on:()=>enabled,settle,
    toggle(){if(!available)return;enabled=!enabled;try{localStorage.setItem(key,enabled?'on':'off')}catch{}told()},
    begin(source){if(!enabled||!known(source))return 0;owner={id:++serial,source};shown.set(serial,{source,done:null});return serial},
    // `v` places the points of the stroke in its own half, `clip` and `holes` say where it may be seen there
    draw(source,id,m){
      if(!shown.has(id)||shown.get(id).source!==source||!known(source))return Promise.resolve('gone')
      let {v,clip,holes}=m;const c=corner(source)
      if(c){
        const [x,y]=c;v=[v[0],v[1],v[2]+x,v[3]+y];holes=[...holes.map(h=>[h[0]+x,h[1]+y,h[2]+x,h[3]+y,h[4],h[5]]),...above(document)]
        clip=[Math.max(c[0],clip[0]+x),Math.max(c[1],clip[1]+y),Math.min(c[2],clip[2]+x),Math.min(c[3],clip[3]+y)]
      }
      holes=holes.filter(h=>h[0]<clip[2]&&h[2]>clip[0]&&h[1]<clip[3]&&h[3]>clip[1]).slice(0,16)
      const k=devicePixelRatio
      return bridge.postMessage({...m,id,v:v.map(a=>a*k),clip:clip.map(a=>a*k),holes:holes.flat().map(a=>a*k)}).then(ok=>{
        if(ok===true){bad=0;return 'ok'}
        if(shown.has(id))trouble([id],ok===false);return 'gone'
      },()=>{if(shown.has(id))trouble([id],false);return 'gone'})
    },
    // The finished stroke stays up until the page shows it too. It does not follow the paper, so it goes before that moves
    lift(source,id){
      const s=shown.get(id);if(!s)return;if(owner?.id===id)owner=null
      let timer=setTimeout(()=>s.done(),80)
      s.done=()=>{if(timer){clearTimeout(timer);timer=0;clear(id)}}
      source.requestAnimationFrame(()=>source.requestAnimationFrame(s.done))
    },
    clear(source,id){if(shown.get(id)?.source===source)clear(id)}
  }
}
// What lies over the paper: [left, top, right, bottom, radius of the upper corners, of the lower ones]. Asked for again only now and then, or when told
let found=[],asked=-1e9
export function coversMoved(){asked=-1e9}
function above(doc){
  const w=doc.defaultView;if(w!==window)return []
  const now=performance.now();if(now-asked<100)return found
  asked=now;return found=[...doc.querySelectorAll(covers)].filter(el=>el.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(el=>{
    const r=el.getBoundingClientRect(),css=getComputedStyle(el),round=v=>Math.min(parseFloat(v)||0,r.width/2,r.height/2)
    return [r.left,r.top,r.right,r.bottom,round(css.borderTopRightRadius),round(css.borderBottomRightRadius)]
  }).filter(h=>h[2]>h[0]&&h[3]>h[1])
}
const none={force:()=>null,can:()=>false,on:()=>false,settle(){},toggle(){},begin:()=>0,draw:()=>Promise.resolve('gone'),lift(){},clear(){}}
const host=pane?(()=>{try{return parent.inkHost}catch{}})()||none:window.inkHost=createHost()

window.tabletForce=e=>host.force(e)
export const useMetal=()=>host.on()
export const canUseMetal=()=>host.can()
export const toggleRenderer=()=>host.toggle()
export const settleMetal=()=>host.settle(window)
export function beginMetal(g,e){
  const id=host.begin(window)
  if(id)g.metal={id,start:0,origin:e.timeStamp,native:e.isTrusted&&e.pointerType!=='touch',pen:e.pointerType==='pen'}
  return !!id
}
// A stable prefix stays in the native view. Replace only the tail that can still
// change, including the cubic immediately before it and any predicted points.
export function updateMetal(g,p,live,stage,view,ratio,actual=p.length){
  const m=g.metal,o=g.obj
  if(!m||!p.length)return
  const parts=[],start=Math.min(m.start,Math.max(0,p.length-2))
  if(p.length===1){
    const [x,y]=p[0]
    parts.push(x,y,x,y,x,y,x,y,o.size/2)
  }else for(let i=start+1;i<p.length;i++){
    const [x,y,a]=p[i-1],[u,v,b]=p[i]
    const h=o.smooth?handles(p,i,!!o.crisp):[(2*x+u)/3,(2*y+v)/3,(x+2*u)/3,(y+2*v)/3]
    parts.push(x,y,...h,u,v,o.size*((a+b)*.5||1)/2)
  }
  m.start=Math.max(0,(o.smooth?g.done:actual)-2)
  const r=live.getBoundingClientRect(),s=stage.getBoundingClientRect()
  const dx=r.width*ratio/live.width,dy=r.height*ratio/live.height
  host.draw(window,m.id,{start,parts,native:m.native,pen:m.pen,color:parseInt(o.color.slice(1),16),
    v:[dx,dy,r.x-view.x*dx,r.y-view.y*dy],holes:above(document),
    clip:[Math.max(r.left,s.left),Math.max(r.top,s.top),Math.min(r.right,s.right),Math.min(r.bottom,s.bottom)]})
}
export function finishMetal(g,commit=false){
  if(!g.metal)return
  const {id}=g.metal
  g.metal=null
  commit?host.lift(window,id):host.clear(window,id)
}
