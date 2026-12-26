// Handwriting is adjusted here only on explicit request, outside the live pen path. For what happens by itself after
// writing see auto-beautify.js; both keep the strokes as they were written in `inkSource`.
import {handwritten,prepareWriting} from '../beautify.js'
import {base} from '../ground.js'
import {pack,points} from '../pack.js'
import {bounds,ink,parts} from '../render.js'
import {$,all,dialog,list,pg,put,selected,submit} from './state.js'
import {changed,record} from './history.js'
import {modal,toast} from './panels.js'
import {controls} from './controls.js'

const initial={amount:70,width:100,baseline:true,slant:true,size:true,spacing:true,smooth:true}
let preferences=initial
const options=[['baseline','Thẳng dòng'],['slant','Bớt nghiêng'],['size','Đều cỡ chữ'],['spacing','Đều khoảng cách'],['smooth','Mượt nét']]
export const source=o=>o.inkSource||{pts:points(o),size:o.size,...o.smooth!==undefined&&{smooth:o.smooth},...o.crisp!==undefined&&{crisp:o.crisp}}
export function original(o){
  const {q,x,y,w,h,inkSource,smooth,crisp,...pen}=o
  return {...pen,...source(o)}
}

// Replace just the selected ink in its old stacking order. Keep the selection, including
// any non-ink objects, and make the entire operation one undo step.
function replace(replacements){
  if(!replacements.size)return
  const swap=o=>replacements.get(o)||o
  record()
  pg().objs=list().map(swap)
  put.selected=selected.kind==='group'?{kind:'group',items:selected.items.map(swap)}:swap(selected)
  controls();changed()
}
export function restoreWriting(){
  if(!selected)return
  const changes=new Map()
  for(const o of parts(selected))if(o.inkSource){
    const raw=original(o)
    changes.set(o,o.q?pack(raw):raw)
  }
  replace(changes)
  if(changes.size)toast('Đã khôi phục nét gốc')
}

function preview(canvas,before,after,showOriginal){
  // Same field of view before and after, including the original paper's chalk colours.
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const row of [before,after])for(const o of row){
    const a=bounds(o),pad=o.size
    l=Math.min(l,a.x-pad);t=Math.min(t,a.y-pad);r=Math.max(r,a.x+a.w+pad);b=Math.max(b,a.y+a.h+pad)
  }
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1)
  if(w<32||h<32)return
  const k=Math.min((w-28)/(r-l),(h-24)/(b-t))
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  const c=canvas.getContext('2d')
  c.scale(d,d);c.fillStyle=base()||'#fff';c.fillRect(0,0,w,h)
  c.translate(w/2,h/2);c.scale(k,k);c.translate(-(l+r)/2,-(t+b)/2)
  for(const o of showOriginal?before:after)ink(c,o)
}

export function polishWriting(){
  if(!selected)return
  const owner=selected,page=pg(),pens=parts(owner).filter(handwritten)
  if(!pens.length)return
  const raw=pens.map(original),fit=prepareWriting(raw.map(o=>o.pts))
  const range=(key,title,min,max)=>`<label class="tune"><span>${title}</span><output id="v-${key}"></output><input type="range" id="hand-${key}" min="${min}" max="${max}" step="5"></label>`
  const html=`<div id="handwriting">
    <div class="compare"><button type="button" id="showRaw" aria-pressed="false">Nét gốc</button><button type="button" id="showResult" aria-pressed="true">Sau khi chỉnh</button></div>
    <canvas id="handPreview" aria-label="Xem trước chữ viết tay"></canvas>
    ${range('amount','Mức làm đẹp',0,100)}${range('width','Độ dày nét',50,175)}
    <div class="adjustments">${options.map(([key,title])=>`<label><input type="checkbox" id="hand-${key}">${title}</label>`).join('')}</div>
    <div class="handFoot"><small>Chỉ chỉnh nét bút trong vùng chọn. Bạn có thể khôi phục nét gốc.</small><button type="button" id="handReset">Mặc định</button></div>
  </div>`
  let cfg={...preferences},showOriginal=false,pending=0,after
  const result=()=>{
    const next=fit({...cfg,amount:cfg.amount/100})
    return raw.map((o,i)=>({...o,pts:next[i],size:o.size*(cfg.width/100),...cfg.amount&&cfg.smooth&&next[i]!==o.pts&&{smooth:true,crisp:true}}))
  }
  function apply(){
    if(selected!==owner||pg()!==page)throw Error('Phần đã chọn vừa thay đổi. Hãy chọn lại')
    const changes=new Map()
    for(const [i,o] of (after||result()).entries()){
      const pen=pens[i],s=raw[i]
      const same=o.size===s.size&&o.smooth===s.smooth&&o.crisp===s.crisp&&o.pts.every(([x,y],j)=>x===s.pts[j][0]&&y===s.pts[j][1])
      if(same&&!pen.inkSource)continue
      if(!same)o.inkSource=source(pen)
      changes.set(pen,pen.q?pack(o):o)
    }
    replace(changes);preferences=cfg
    if(changes.size)toast('Đã chỉnh chữ viết tay',2600,true)
  }
  modal('Giữ nét của tôi',html,apply,'Áp dụng')
  dialog.className='polish'
  const canvas=$('#handPreview'),inner=$('#handwriting')
  const compare=show=>{
    showOriginal=show
    $('#showRaw').setAttribute('aria-pressed',String(show))
    $('#showResult').setAttribute('aria-pressed',String(!show))
  }
  function draw(){
    pending=0
    if(!dialog.open||!canvas.isConnected)return
    after??=result()
    preview(canvas,raw,after,showOriginal)
  }
  function refresh(){
    compare(false);after=null
    for(const k of ['amount','width'])$('#v-'+k).textContent=cfg[k]+'%'
    pending||=requestAnimationFrame(draw)
  }
  function reset(){
    for(const input of all('#handwriting input')){
      const key=input.id.slice(5)
      if(input.type==='checkbox')input.checked=cfg[key];else input.value=cfg[key]
    }
    refresh()
  }
  inner.oninput=e=>{
    const el=e.target
    if(el.tagName!=='INPUT')return
    cfg[el.id.slice(5)]=el.type==='checkbox'?el.checked:+el.value
    refresh()
  }
  $('#handReset').onclick=()=>{cfg={...initial};reset()}
  $('#showRaw').onclick=()=>{compare(true);pending||=requestAnimationFrame(draw)}
  $('#showResult').onclick=()=>{compare(false);pending||=requestAnimationFrame(draw)}
  const resize=new ResizeObserver(()=>{pending||=requestAnimationFrame(draw)})
  dialog.addEventListener('close',()=>{
    resize.disconnect();cancelAnimationFrame(pending)
    if(submit===apply)put.submit=null
    inner.remove()
  },{once:true})
  reset();resize.observe(canvas)
}
