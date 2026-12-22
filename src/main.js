import {createIcons,ChevronDown,Plus,X,BookOpen,BookPlus,PanelLeft,MousePointer2,Hand,PenTool,Highlighter,Eraser,Slash,Shapes,ChartSpline,Sigma,Type,ImagePlus,Undo2,Redo2,FileUp,Download,Maximize2,Minimize2,Check,CheckCheck,Copy,Trash2,Minus,MoveDiagonal,Scan,FileText,FileDown,Image,Rotate3D,Move,PenLine,ArrowUp,ArrowDown,Grid2x2,Ellipsis,SquareDashedMousePointer,Dot,Lightbulb,Focus,Pen,FolderOpen,Magnet,Settings2,MousePointerClick,Triangle,Pointer,BookMarked,ChevronLeft,ChevronRight,Layers,Eye,EyeOff,FlipHorizontal2,NotebookPen,LassoSelect,Ungroup,Scissors,CircleDashed,Menu,Infinity as Endless} from 'lucide'
import * as F from './files.js'
import {geometry,makeGeo,mesh,movePoint,thickness,shapes,is3,commands} from './geo.js'
import {graph,curves} from './math.js'
import {predict} from './predict.js'
import {smooth} from './smooth.js'
import {widths,lift} from './nib.js'
import {stabilizer,stabilize,spread,averaging,preprocessors,ranges,recommended,restore,active} from './stabilizer.js'
import {bounds,parts,transform,turn,spin,hit,object,sheet,render,prepare,ink,measure,blank,samples,textObj,region,cover,meets,extent,tiles,renderArea,easing,spill} from './render.js'
import {pack,points} from './pack.js'
import {palette,ends,icon,makeFigure,shortest} from './figures.js'
import {enclosed,nearly} from './lasso.js'
import {reorder} from './reorder.js'
import {tabStrip} from './tabs.js'
import {pointer,ring} from './cursors.js'
import {rub,crossings,stretch as between,struck,scratched,union} from './eraser.js'
import {linesOf,edgeAt,without,slider,slide,fit} from './sketch.js'
import {plain,solid,targets,snap,pieces,gather,assemble} from './join.js'
const icons={ChevronDown,Plus,X,BookOpen,BookPlus,PanelLeft,MousePointer2,Hand,PenTool,Highlighter,Eraser,Slash,Shapes,ChartSpline,Sigma,Type,ImagePlus,Undo2,Redo2,FileUp,Download,Maximize2,Minimize2,Check,CheckCheck,Copy,Trash2,Minus,MoveDiagonal,Scan,FileText,FileDown,Image,Rotate3D,Move,PenLine,ArrowUp,ArrowDown,Grid2x2,Ellipsis,SquareDashedMousePointer,Dot,Lightbulb,Focus,Pen,FolderOpen,Magnet,Settings2,MousePointerClick,Triangle,Pointer,BookMarked,ChevronLeft,ChevronRight,Layers,Eye,EyeOff,FlipHorizontal2,NotebookPen,LassoSelect,Ungroup,Scissors,CircleDashed,Menu,Infinity:Endless}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const update=()=>createIcons({icons,nameAttr:'data-i'})
const ico=n=>n?`<i data-i="${n}"></i>`:''
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,ic,name,show=false,on=false)=>`<button data-c="${id}" title="${name}" aria-label="${name}" class="${on?'on':''}">${ico(ic)}${show?'<span>'+name+'</span>':''}</button>`
const sep='<div class="sep"></div>', row=a=>a.map(v=>btn(...v)).join('')
const stage=$('#stage'),paper=$('#paper'),base=$('#sheet'),dock=$('#dock'),pop=$('#pop'),dialog=$('dialog'),title=$('#title input')
let live=$('#live')
const colors=['#183750','#2060cf','#dc473e','#087664','#904ac4','#ef961e']
const tools=[['select','lasso-select','Chọn'],['pan','hand','Di chuyển'],['pen','pen','Bút'],['fountain','pen-tool','Bút máy'],['marker','highlighter','Tô sáng'],['erase','eraser','Tẩy'],['line','slash','Đường và hình'],['shapes','shapes','Hình học'],['graph','chart-spline','Đồ thị'],['formula','sigma','Công thức'],['text','type','Chữ'],['img','image-plus','Ảnh'],['laser','mouse-pointer-click','Laser']]
const modes=tools.map(t=>t[0]),papers={dots:'Chấm',grid:'Ô vuông',lines:'Kẻ ngang',white:'Trắng'}
let book,idx=0,mode='pen'
// Mac keyboards use Command where Windows uses Ctrl
const mac=/Mac/.test(navigator.platform),mod=e=>e.ctrlKey||mac&&e.metaKey
const keys=s=>mac?s.replaceAll('Ctrl + Z / Y','⌘ Z / ⇧ ⌘ Z').replaceAll('Ctrl + ','⌘ '):s
const strokeStyles={solid:['Nét liền',''],dash:['Nét đứt','4.5 6'],dot:['Nét chấm','.1 5.9'],dashdot:['Nét gạch chấm','6 4.6 .1 4.6']}
const styleRow=v=>Object.entries(strokeStyles).map(([k,[n,d]])=>`<button data-c="style-${k}" title="${n}" aria-label="${n}" class="${v===k?'on':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M3 12h18" stroke-width="2.8" stroke-dasharray="${d}"/></svg></button>`).join('')
// Three ways to erase, and what the eraser may touch
const rubbers={whole:['eraser','Cả nét'],part:['circle-dashed','Từng phần'],trim:['scissors','Tới giao điểm']}
const limits={all:'Mọi nét',color:'Chỉ một màu',marker:'Chỉ nét tô sáng',recent:'Nét viết 30 giây qua'}
const prefsKey='so-toan:pen:v1'
// The two pens for writing. The last one used is what other tools return to
const writes=m=>m==='pen'||m==='fountain'
function penPreferences(){
  const defaults={color:colors[0],marker:'#ffda40',size:3,broad:23,nibSize:4,flair:70,writer:'pen',penOnly:true,pressure:true,straight:true,foresee:true,catching:true,scratch:true,silky:true,strength:60,fast:false,style:'solid',lineStyle:'solid',figure:'line',rubber:'whole',wipe:12,steady:restore()}
  try{
    const saved=JSON.parse(localStorage.getItem(prefsKey))
    if(saved){
      for(const [k,v] of Object.entries(defaults)){
        if(typeof v==='boolean'&&typeof saved[k]==='boolean')defaults[k]=saved[k]
      }
      for(const k of ['color','marker'])if(typeof saved[k]==='string'&&/^#[a-f0-9]{6}$/i.test(saved[k]))defaults[k]=saved[k]
      for(const [k,min,max] of [['size',1,14],['nibSize',1,14],['flair',0,100],['broad',8,60],['strength',1,100],['wipe',4,40]]){
        if(Number.isFinite(saved[k])&&saved[k]>=min&&saved[k]<=max)defaults[k]=saved[k]
      }
      for(const k of ['style','lineStyle'])if(Object.hasOwn(strokeStyles,saved[k]))defaults[k]=saved[k]
      if(Object.hasOwn(palette,saved.figure)&&!/^(text|line-.*)$/.test(saved.figure))defaults.figure=saved.figure
      if(writes(saved.writer))defaults.writer=saved.writer
      if(Object.hasOwn(rubbers,saved.rubber))defaults.rubber=saved.rubber
      defaults.steady=restore(saved.steady)
    }
  }catch{}
  return defaults
}
let {color,marker,size,nibSize,flair,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe}=penPreferences()
function savePen(){
  try{localStorage.setItem(prefsKey,JSON.stringify({color,marker,size,nibSize,flair,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe}))}
  catch{toast('Không lưu được cài đặt bút cho lần mở sau.')}
}
mode=writer
let selected=null,construction='',picks=[],rotate=false,zoom=1,scale=1,ratio=1,gesture,history=[],future=[],rev=0,saved=0,saving=null,saveTimer,toastTimer,thumbTimer,submit,token=0,busy=false,clickPos=null
const pg=()=>book.pages[idx], list=()=>pg().objs, board=()=>!!book?.pages[idx]?.board
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
function toast(s,ms=2600,undo=false){const t=$('#toast');t.hidden=false;t.textContent=s;if(undo)t.insertAdjacentHTML('beforeend','<button data-c="restore">Hoàn tác</button>');clearTimeout(toastTimer);if(ms)toastTimer=setTimeout(()=>t.hidden=true,ms)}
function hint(msg){$('#tip').textContent=msg;$('#tip').hidden=!msg}
function status(s){$('#status').textContent=s}
function close(){pop.hidden=true}
function popup(el,html){
  pop.innerHTML=html;pop.hidden=false;update()
  const b=el.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight
  pop.style.left=clamp(b.left+(b.width-w)/2,7,innerWidth-w-7)+'px'
  pop.style.top=clamp(b.top>innerHeight/2?b.top-h-7:b.bottom+7,6,innerHeight-h-7)+'px'
}
function modal(name,html,fn,label='Chèn'){
  close();$('h2').textContent=name;$('#body').innerHTML=html;$('#ok').textContent=label;$('#error').textContent='';submit=fn;dialog.showModal()
  $('#body input, #body textarea')?.focus()
}
$('#cancel').onclick=()=>dialog.close()
$('#form').onsubmit=async e=>{
  e.preventDefault();$('#ok').disabled=true
  try{await submit();dialog.close()}catch(err){$('#error').textContent=err.message}
  finally{$('#ok').disabled=false}
}
function dirty(){
  rev++;status('Đang lưu…')
  clearTimeout(saveTimer);saveTimer=setTimeout(calmFlush,340)
}
// Copying a large book takes a moment, so wait until the pen is up
function calmFlush(){if(gesture&&gesture.type!=='pan')saveTimer=setTimeout(calmFlush,150);else flush()}
async function flush(){
  clearTimeout(saveTimer)
  if(saving)return saving.then(ok=>ok&&saved<rev?flush():ok)
  if(saved===rev)return true
  const v=rev
  saving=F.save(book).then(()=>{saved=v;if(saved===rev)status('✓  Đã lưu trên máy');return true}).catch(()=>{
    status('Chưa lưu');toast('Không lưu được trên máy. Hãy xuất tệp .sotoan để giữ bài.',6500);return false
  }).finally(()=>saving=null)
  return saving
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
window.onbeforeunload=e=>{if(rev!==saved){flush();e.preventDefault();e.returnValue=true}}
function snapshot(){return {pages:book.pages.map(p=>({...p,objs:[...p.objs]})),idx}}
function record(){
  history.push(snapshot());if(history.length>90)history.shift()
  future=[];historyUI()
}
function historyUI(){
  // Its button would undo something else by now
  if($('#toast button'))$('#toast').hidden=true
  $('[data-c=undo]').disabled=!history.length;$('[data-c=redo]').disabled=!future.length
}
function historyStep(back){
  const a=back?history:future,b=back?future:history
  if(!a.length)return
  b.push(snapshot());let prev=a.pop()
  const was=board()&&list()
  book.pages=prev.pages;doomed=aimed=null
  if(was){
    show(0);historyUI();dirty()
    const old=new Set(was),now=new Set(list()),diff=[...was.filter(o=>!now.has(o)),...list().filter(o=>!old.has(o))]
    if(diff.length&&!diff.some(o=>meets(o,visible())))centre(bounds({kind:'group',items:diff}))
    return
  }
  // Go to the change only when its page is out of sight
  const s=stage.getBoundingClientRect(),r=leaves[prev.idx]?.el.getBoundingClientRect()
  show(prev.idx,!r||r.bottom<s.top+90||r.top>s.bottom-90);historyUI();dirty()
}
function thumbSoon(){clearTimeout(thumbTimer);const i=idx;thumbTimer=setTimeout(()=>{thumbTimer=0;thumb(i)},180)}
function changed(){if(!board())pinNear();draw();dirty();thumbSoon()}
// The browser may show a desynchronized canvas without waiting for the rest of the page
function ctx(el){let c=el.getContext('2d',{desynchronized:fast&&el===live});aim(c);return c}
const aim=c=>c.setTransform(ratio,0,0,ratio,-view.x*ratio,-view.y*ratio)
function draw(){
  if(!book)return
  if(board()){
    cancelAnimationFrame(pending);clearTimeout(crisp);pending=0;blurry=false
    const t=performance.now();paint(0,0,base.width,base.height);cost=performance.now()-t
    shown={...view,zoom};overlay();fetchView();return
  }
  sheet(ctx(base),pg(),selected);whole=!selected&&loaded(pg())?pg():null
  overlay()
}
// Corners of a small shape are too close together to grab one by one
const roomy=o=>construction||!o.size||o.kind!=='geo'||o.pts.length<2||shortest(o)*scale>36
// Where the selection is resized (lower right) and turned (upper right). Near the edge of the paper
// they move inwards, or they could not be reached.
function handlesOf(b){
  const a=board()?visible():{x:0,y:0,w:pg().w,h:pg().h},r=11/scale,seen=b.x<a.x+a.w&&b.x+b.w>a.x&&b.y<a.y+a.h&&b.y+b.h>a.y
  const keep=([x,y])=>seen?[clamp(x,a.x+r,a.x+a.w-r),clamp(y,a.y+r,a.y+a.h-r)]:[x,y]
  return [keep([b.x+b.w+4,b.y+b.h+4]),keep([b.x+b.w+4+11/scale,b.y-4-11/scale])]
}
function overlay(){
  const c=ctx(live);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,live.width,live.height);aim(c)
  if(selected){
    const o=selected,pic=gesture?.pic,turning=gesture?.turn!==undefined,b=bounds(turning?gesture.original:o)
    // While something is turned its frame turns along; so does the picture of a group
    c.save()
    const lean=()=>{const [u,v]=gesture.pivot;c.translate(u,v);c.rotate(gesture.turn);c.translate(-u,-v)}
    if(turning&&pic)lean()
    if(pic){
      // While a group is dragged, move one picture of it instead of drawing every stroke again
      const a=bounds(gesture.original),k=b.w/a.w,m=pic.margin*k
      c.drawImage(pic,b.x-m,b.y-m,pic.width/pic.fine*k,pic.height/pic.fine*k)
    }else if(gesture?.type==='resize'&&o.kind==='group'){for(const q of o.items)if(q.kind==='stroke')ink(c,q,0,Infinity,null,easing(ratio));else object(c,q)}
    else object(c,o,!roomy(o)?0:board()?Math.max(1,1/scale):1,picks)
    if(turning&&!pic)lean()
    c.save();c.lineWidth=1.4/scale;c.strokeStyle='#0c8e7e';c.setLineDash([6/scale,4/scale])
    c.strokeRect(b.x-4,b.y-4,b.w+8,b.h+8);c.setLineDash([])
    const [[x,y],[u,v]]=handlesOf(b)
    c.beginPath();c.arc(x,y,7/scale,0,7);c.fillStyle='white';c.fill();c.stroke()
    c.translate(u,v);c.scale(1/scale,1/scale);c.beginPath();c.arc(0,0,10,0,7);c.fill();c.stroke()
    c.beginPath();c.arc(0,0,5,-.6,4.1);c.stroke();c.beginPath();c.moveTo(6.9,-5.2);c.lineTo(5.9,.4);c.lineTo(1.4,-3);c.closePath();c.fillStyle='#0c8e7e';c.fill()
    c.restore();c.restore()
  }
  if(doomed){
    // What a tap would take away
    c.save();c.lineCap=c.lineJoin='round';c.beginPath();for(const p of doomed.path)c.lineTo(...p)
    c.strokeStyle='#ffffffc0';c.lineWidth=doomed.size+5/scale;c.stroke();c.strokeStyle='#e5484d';c.lineWidth=doomed.size+1/scale;c.setLineDash([7/scale,6/scale]);c.stroke();c.restore()
  }
  if(gesture?.type==='erase'&&rubber==='part'&&gesture.pointer!=='mouse'){
    c.save();c.beginPath();c.arc(gesture.x,gesture.y,wipe/scale,0,7);c.fillStyle='#ffffff80';c.fill();c.lineWidth=1.5/scale;c.strokeStyle='#0c8e7e';c.stroke();c.restore()
  }
  if(gesture?.type==='lasso'&&gesture.loop.length>1){
    c.save();c.beginPath();for(const p of gesture.loop)c.lineTo(...p)
    c.fillStyle='#0c8e7e14';c.fill();c.lineWidth=1.8/scale;c.strokeStyle='#0c8e7e';c.lineJoin=c.lineCap='round';c.setLineDash([6/scale,5/scale]);c.stroke();c.restore()
  }
}
// An endless board has no pages. Its canvases are only as large as the window, whatever the size of the
// board, and a camera moves over the paper: `view` is the point in the top left corner.
let view={x:0,y:0},shown=null,pending=0,crisp=0,blurry=false,cost=0,fetching=false,camTimer
const farthest=.003
const visible=()=>({x:view.x,y:view.y,w:base.width/ratio,h:base.height/ratio})
function camera(x,y,z=zoom){
  zoom=scale=z;ratio=z*devicePixelRatio
  // Whole device pixels, so a moved picture stays exact
  view={x:Math.round(x*ratio)/ratio,y:Math.round(y*ratio)/ratio}
  $('[data-c=fit]').textContent=(zoom<.1?String(+(zoom*100).toFixed(1)).replace('.',','):Math.round(zoom*100))+'%'
  pending||=requestAnimationFrame(travel)
  clearTimeout(camTimer);camTimer=setTimeout(()=>{if(board()&&keepCamera())dirty()},900)
}
function keepCamera(){
  const now=[view.x,view.y,zoom],moved=String(now)!==String(pg().cam)
  pg().cam=now;return moved
}
const centre=b=>camera(b.x+b.w/2-stage.clientWidth/2/zoom,b.y+b.h/2-stage.clientHeight/2/zoom)
// Draw a rectangle of the canvas, given in device pixels
function paint(x,y,w,h){
  if(w<=0||h<=0)return
  const c=ctx(base);c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();aim(c)
  region(c,pg(),{x:view.x+x/ratio,y:view.y+y/ratio,w:w/ratio,h:h/ratio,ratio,scale},selected);c.restore()
}
const patch=o=>mend(cover(o))
// Draw one area of the paper again
function mend(a){
  if(!board()){
    const c=ctx(base),x=Math.floor(a.x*ratio),y=Math.floor(a.y*ratio),w=Math.ceil((a.x+a.w)*ratio)-x,h=Math.ceil((a.y+a.h)*ratio)-y
    c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();aim(c);sheet(c,pg(),selected,{x:x/ratio,y:y/ratio,w:w/ratio,h:h/ratio});c.restore();return
  }
  if(pending)travel()
  if(blurry)return
  const x=Math.max(0,Math.floor((a.x-view.x)*ratio)),y=Math.max(0,Math.floor((a.y-view.y)*ratio))
  paint(x,y,Math.min(base.width,Math.ceil((a.x+a.w-view.x)*ratio))-x,Math.min(base.height,Math.ceil((a.y+a.h-view.y)*ratio))-y)
}
// After the camera moved: shift the picture and draw only the strips that came into view
function travel(){
  cancelAnimationFrame(pending);pending=0
  const W=base.width,H=base.height
  if(!board()||!shown||!W||!H)return
  for(const q of glows)seatGlow(q)
  const k=zoom/shown.zoom,dx=Math.round((shown.x-view.x)*ratio),dy=Math.round((shown.y-view.y)*ratio)
  const near=Math.abs(dx)<W&&Math.abs(dy)<H
  if(k===1?!near:cost<8)return draw()
  const c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy'
  c.drawImage(base,dx,dy,W*k,H*k);c.globalCompositeOperation='source-over'
  if(k===1){
    paint(dx>0?0:W+dx,0,Math.abs(dx),H);paint(0,dy>0?0:H+dy,W,Math.abs(dy))
  }else blurry=true
  // While zooming over a lot of ink, stretch the last picture and redraw it once the fingers rest
  if(blurry){clearTimeout(crisp);crisp=setTimeout(draw,90)}
  shown={...view,zoom};overlay();if(!blurry)fetchView()
}
// Decode the pictures in view, one at a time and no larger than shown, and let go of the others
async function fetchView(){
  if(fetching)return
  fetching=true
  try{
    while(board()){
      const a=visible(),near=list().filter(o=>o.img&&meets(o,a)),size=o=>2**Math.ceil(Math.log2(Math.max(64,o.w*ratio)))
      F.pin([{objs:near}]);if(!busy)F.evict(4)
      const o=near.find(o=>!F.sharp(o.img,size(o)))
      if(!o)break
      await F.load(o.img,size(o))
      if(board()&&list().includes(o)){patch(o);if(selected&&!gesture)overlay()}
    }
  }catch(e){console.error(e)}finally{fetching=false}
}
function overview(){
  if(!list().length)return camera(0,0,1)
  const a=extent(pg(),0)
  const z=Math.min((stage.clientWidth-50)/a.w,(stage.clientHeight-150)/a.h)
  // Too far apart to show at once: go to what was added last
  if(z<farthest){zoom=1;return centre(list().at(-1))}
  // A little higher than the middle, clear of the toolbar
  zoom=Math.min(1,z);centre({...a,y:a.y+30/zoom})
}
// Move the view by a distance on the screen
function scrollView(dx,dy){if(board())camera(view.x+dx/scale,view.y+dy/scale);else stage.scrollBy(dx,dy)}
// Pages lie one below the other. Each has a leaf; the one being edited holds #paper (the seat), the
// others near the view show a still picture, and those far away hold nothing.
let leaves=[],seat=null,whole=null,painting=false,looking=0,indexTimer
const pageWidth=()=>Math.round(Math.min(1070,stage.clientWidth-40)*zoom)
const ratioOf=p=>Math.min(3,Math.max(1,pageWidth()/p.w*devicePixelRatio),4800/p.h,4800/p.w)
const loaded=p=>[p.bg,...p.objs.map(o=>o.img)].filter(Boolean).every(F.img)
const pinNear=()=>F.pin([pg(),...leaves.filter(l=>l.near).map(l=>l.p)])
const nearby=new IntersectionObserver(entries=>{
  for(const e of entries){
    const l=e.target.leaf;l.near=e.isIntersecting
    if(!l.near&&l.still){l.still.remove();l.still=l.drawn=null}
  }
  if(book&&!board()){pinNear();refresh()}
},{root:stage,rootMargin:'70% 0px'})
function syncLeaves(){
  for(const q of glows)if(!book.pages.includes(q.p))douse(q)
  const now=new Set(book.pages),had=new Map(leaves.map(l=>[l.p,l])),spare=leaves.filter(l=>!now.has(l.p)),end=$('#append')
  leaves=book.pages.map((p,i)=>{
    let l=had.get(p)
    if(!l){
      l=spare.shift()
      if(l)l.drawn=null
      else{l={el:document.createElement('div')};l.el.className='leaf';l.el.leaf=l;nearby.observe(l.el)}
      l.p=p;l.el.style.aspectRatio=p.w+'/'+p.h
    }
    l.i=i;return l
  })
  for(const l of spare){nearby.unobserve(l.el);if(l===seat){seat=null;paper.remove()}l.el.remove()}
  leaves.forEach((l,i)=>{const at=$('#spacer').children[i];if(at!==l.el)$('#spacer').insertBefore(l.el,at||end)})
}
function still(l,w,h){
  if(!l.still){l.still=document.createElement('canvas');l.el.prepend(l.still)}
  l.still.width=w;l.still.height=h;return l.still.getContext('2d')
}
// Leave a still picture behind before the editing canvases move to another page
function stash(){
  if(!seat)return
  if(selected&&seat.p===pg()){selected=null;draw()}
  if(seat.p!==whole||!seat.near){seat.drawn=null;return}
  still(seat,base.width,base.height).drawImage(base,0,0);seat.drawn=seat.p;seat.ratio=ratio
}
function refresh(ms=0){if(!painting){painting=true;setTimeout(paintNext,ms)}}
async function paintNext(){
  // Never compete with the pen
  if(gesture&&gesture.type!=='pan'){setTimeout(paintNext,120);return}
  const l=leaves.filter(l=>l.near&&l!==seat&&(l.drawn!==l.p||Math.abs(l.ratio-ratioOf(l.p))>.01)).sort((a,b)=>Math.abs(a.i-idx)-Math.abs(b.i-idx))[0]
  if(!l){painting=false;return}
  const p=l.p
  await prepare(p).catch(console.error)
  if(l.p===p&&l.near&&l!==seat){
    const r=ratioOf(p),c=still(l,Math.ceil(p.w*r),Math.ceil(p.h*r))
    c.scale(r,r);sheet(c,p);l.drawn=p;l.ratio=r;F.evict()
  }
  requestAnimationFrame(paintNext)
}
function layout(){
  if(board()){
    const d=devicePixelRatio
    if(paper.parentNode!==stage)stage.append(paper)
    for(const c of [base,live]){
      c.width=Math.round(stage.clientWidth*d);c.height=Math.round(stage.clientHeight*d)
      c.style.width=c.width/d+'px';c.style.height=c.height/d+'px'
    }
    camera(view.x,view.y);draw();return
  }
  const p=pg(),w=pageWidth(),l=leaves[idx]
  scale=w/p.w;ratio=ratioOf(p)
  $('#spacer').style.setProperty('--w',w+'px')
  if(seat!==l){l.el.append(paper);seat=l}
  for(const c of [base,live]){c.width=Math.ceil(p.w*ratio);c.height=Math.ceil(p.h*ratio);c.style.width=c.style.height=''}
  $('[data-c=fit]').textContent=Math.round(zoom*100)+'%'
  if(!selected&&l.drawn===p&&l.still.width===base.width&&l.still.height===base.height){
    const c=ctx(base);c.setTransform(1,0,0,1,0,0);c.drawImage(l.still,0,0);whole=p;overlay()
  }else draw()
  l.drawn=null;refresh(120)
}
const leafAt=y=>leaves.find(l=>l.el.getBoundingClientRect().bottom+9>y)||leaves.at(-1)
// Change the layout but keep the same spot of the same page under (cx,cy)
function anchored(change,cx,cy){
  const s=stage.getBoundingClientRect();cx??=s.left+s.width/2;cy??=s.top+s.height/2
  const l=leafAt(cy),a=l.el.getBoundingClientRect(),x=(cx-a.left)/(a.width||1),y=(cy-a.top)/(a.height||1)
  change()
  const b=l.el.getBoundingClientRect();stage.scrollBy(b.left+x*b.width-cx,b.top+y*b.height-cy)
}
function resize(){if(board())layout();else if(book&&seat)anchored(layout)}
function magnify(v,cx,cy){
  if(board()){
    const r=stage.getBoundingClientRect(),dx=(cx??r.left+r.width/2)-r.left,dy=(cy??r.top+r.height/2)-r.top,z=clamp(v,farthest,8)
    camera(view.x+dx/zoom-dx/z,view.y+dy/zoom-dy/z,z);return
  }
  anchored(()=>{zoom=clamp(v,.35,4);layout()},cx,cy)}
function current(){
  for(const el of all('#pages button.on'))el.classList.remove('on')
  const el=$('#pg'+idx)?.parentElement;el?.classList.add('on');el?.scrollIntoView({block:'nearest'})
}
// Edit another page without moving the view
function activate(i){
  if(i===idx||!leaves[i])return
  const seq=++token,had=selected||construction
  if(thumbTimer){clearTimeout(thumbTimer);thumbTimer=0;thumb(idx)}
  close();stash()
  idx=book.index=i;selected=null;construction='';picks=[];rotate=false
  if(had){hint('');controls()}
  pinNear();layout();current()
  if(!loaded(pg()))prepare(pg()).then(()=>{if(seq===token)draw()})
  clearTimeout(indexTimer);indexTimer=setTimeout(dirty,700)
}
// The page in the middle of the view becomes the current one while scrolling
function look(){
  looking=0
  if(!book||!seat||busy||dialog.open||sorter.busy()||gesture&&gesture.type!=='pan')return
  const s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect()
  if(a.top>=s.top-1&&a.bottom<=s.bottom+1)return
  if((selected||construction)&&a.bottom>s.top+40&&a.top<s.bottom-40)return
  activate(leafAt(s.top+s.height/2).i)
}
stage.onscroll=()=>{looking||=requestAnimationFrame(look)}
function thumb(i){
  let t=$('#pg'+i),p=book.pages[i];if(!t||!p)return
  const paint=()=>{if(book.pages[i]!==p)return;t.width=260;t.height=260*p.h/p.w
    const c=t.getContext('2d');c.scale(260/p.w,260/p.w);sheet(c,p);F.evict()}
  if(p.bg&&!F.img(p.bg)||p.objs.some(o=>o.img&&!F.img(o.img)))prepare(p).then(paint)
  else paint()
}
// Pictures far out of sight are let go
const watcher=new IntersectionObserver(entries=>{for(const e of entries){
  const t=e.target;if(!t.isConnected)continue
  if(e.isIntersecting)thumb(+t.dataset.idx);else if(t.width>130){const h=Math.round(130*t.height/t.width);t.width=130;t.height=h}
}},{root:$('#pages'),rootMargin:'300px 0px'})
function pages(){
  const bar=$('#pages'),had=new Map([...bar.children].map(b=>[b.page,b]))
  $('#count').textContent=book.pages.length;watcher.disconnect()
  if(board()){bar.replaceChildren();return}
  // A page keeps its picture when it moves
  bar.replaceChildren(...book.pages.map((p,i)=>{
    let b=had.get(p)
    if(!b){b=document.createElement('button');b.page=p;b.innerHTML=`<canvas width="130" height="${Math.round(130*p.h/p.w)}"></canvas><span></span>`}
    const [t,n]=b.children;b.dataset.c='p'+i;b.classList.toggle('on',i===idx);t.id='pg'+i;t.dataset.idx=i;n.textContent=i+1
    b.title=keys('Kéo để xếp lại. Kéo ra ngoài hoặc nhấn Delete để xóa.');return b
  }))
  $('#pages').innerHTML=book.pages.map((p,i)=>`<button data-c="p${i}" class="${i===idx?'on':''}"><canvas id="pg${i}" data-idx="${i}" width="130" height="${Math.round(130*p.h/p.w)}"></canvas>${i+1}</button>`).join('')
  all('#pages canvas').forEach(t=>watcher.observe(t))
  $('#pg'+idx).parentElement.scrollIntoView({block:'nearest'})
}
// After a click in the list of pages, Delete is about that page, until something else is touched
let held=false
function holdPage(v){held=v&&!document.body.classList.contains('closed');$('#pages').classList.toggle('held',held)}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside'))holdPage(false)},true)
// Add, move or remove pages while the page being read stays where it is on screen
function rearrange(change){
  const p=pg(),top=seat.el.getBoundingClientRect().top,y=$('#pages').scrollTop
  record();change(book.pages);if(!book.pages.length)book.pages.push(blank(p.paper))
  const to=book.pages.indexOf(p)
  if(to<0)show(idx)
  else{show(to,false);stage.scrollBy(0,seat.el.getBoundingClientRect().top-top)}
  $('#pages').scrollTop=y;if(to<0)current();dirty()
}
function removePage(i){
  const p=book.pages[i];if(!p)return
  if(book.pages.length===1&&!p.objs.length&&!p.bg)return toast('Sổ cần ít nhất một trang')
  rearrange(all=>all.splice(i,1));history.at(-1).idx=i
  toast('Đã xóa trang '+(i+1),6500,true)
}
const sorter=reorder($('#pages'),$('aside'),{label:'Thả để xóa',ready:()=>!busy&&!gesture&&!dialog.open,
  lifted(){close();holdPage(false)},move(a,b){rearrange(all=>all.splice(b,0,...all.splice(a,1)))},remove:removePage})
async function show(i,reset=true){
  const seq=++token
  stash();clearTimeout(indexTimer);glide=0
  idx=clamp(i,0,book.pages.length-1);book.index=idx;selected=null;construction='';picks=[];hint('')
  if(board()){
    for(const l of leaves){nearby.unobserve(l.el);l.el.remove()}
    leaves=[];seat=whole=null;keepCamera();pages();controls();layout();return
  }
  syncLeaves();pinNear();pages();controls();layout()
  if(reset){
    const top=leaves[idx].el.getBoundingClientRect().top-stage.getBoundingClientRect().top
    stage.scrollBy(0,top-parseFloat(getComputedStyle($('#spacer')).paddingTop))
  }
  await prepare(pg());if(seq===token)draw()
}
// ---- Open books, one tab each
const tabsKey='so-toan-tabs'
let tabs=[],wanted=null,turning=null
// The books used last stay in memory with their undo steps. The others are read from the disk again.
const rooms=new Map(),awake=3
const strip=tabStrip($('#strip'),{icon:ico,escape,rename,
  reorder(ids){tabs.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));showTabs()},shut:id=>command('shut-'+id)})
function showTabs(){
  strip(tabs,book.id);update()
  try{localStorage.setItem(tabsKey,JSON.stringify(tabs.map(t=>t.id)))}catch{}
}
// The name is typed right on the tab
function rename(){
  const tab=$('.tab.on');tab.scrollIntoView({block:'nearest',inline:'nearest'});const r=tab.getBoundingClientRect()
  Object.assign(title.style,{left:r.left+28+'px',top:r.top+3+'px',width:Math.max(110,r.width-58)+'px'})
  title.value=book.title;title.hidden=false;title.focus();title.select()
}
// Remember what is on screen, relative to the page being read
function park(){
  const t=tabs.find(t=>t.id===book.id),s=stage.getBoundingClientRect(),a=seat?.el.getBoundingClientRect()
  if(t)t.at=board()||!a?.width?null:{i:idx,zoom,x:(s.left-a.left)/a.width,y:(s.top-a.top)/a.height}
  rooms.set(book.id,{book,history,future})
  for(const id of rooms.keys()){if(rooms.size<=awake)break;rooms.delete(id)}
}
// Clicks can come faster than books open: only the last one counts
function goTab(id){
  wanted=id
  // With nothing to wait for, a plain try/finally would end before the assignment and block every later switch
  return turning||=(async()=>{while(wanted!==book.id){const id=wanted;await switchBook(rooms.get(id)?.book||await F.read(id),true)}})().finally(()=>turning=null)
}
let shutBefore=false
async function closeTab(id){
  const i=tabs.findIndex(t=>t.id===id);if(i<0||tabs.length<2)return
  if(id===book.id)await goTab((tabs[i+1]||tabs[i-1]).id)
  if(id===book.id)return
  tabs=tabs.filter(t=>t.id!==id);rooms.delete(id);showTabs()
  if(!shutBefore)toast('Đã đóng tab. Sổ vẫn còn trên máy, mở lại từ nút +',3500);shutBefore=true
}
async function switchBook(b,stored=false){
  if(!b)throw Error('Không tìm thấy sổ này trên máy')
  await F.initAssets(b)
  // Something may still be written while this waits, so go only when all of it is on the disk
  while(book){
    if(board()&&keepCamera())dirty()
    if(!await flush())throw Error('Hãy tải bản sao trước khi chuyển sổ')
    if(gesture)endGesture()
    if(rev===saved){park();break}
  }
  const room=rooms.get(b.id);rooms.delete(b.id)
  let tab=tabs.find(t=>t.id===b.id);if(!tab)tabs.push(tab={id:b.id})
  book=b;tab.title=b.title;tab.board=!!b.pages[0].board;doomed=aimed=null;holdPage(false);showTabs()
  glows.forEach(douse);whole=null;for(const l of leaves){l.still?.remove();l.still=l.drawn=null}
  const at=tab.board?null:tab.at
  title.value=b.title;history=room?.history||[];future=room?.future||[];historyUI();zoom=at?.zoom||1
  idx=clamp(at?.i??b.index??0,0,b.pages.length-1);view={x:0,y:0};shown=null;clearTimeout(camTimer)
  if(board()&&Array.isArray(pg().cam)&&pg().cam.length===3&&pg().cam.every(Number.isFinite)){const [x,y,z]=pg().cam;view={x,y};zoom=clamp(z,farthest,8)}
  document.body.classList.toggle('board',board());bars()
  const shownAll=show(idx,!at)
  if(at){const s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect();stage.scrollBy(a.left-s.left+at.x*a.width,a.top-s.top+at.y*a.height)}
  await shownAll
  if(stored){await F.touch(b);if(rev===saved)status('✓  Đã lưu trên máy')}else{dirty();await flush()}
}
function fresh(name,pages){return {id:F.uid(),title:name,pages,index:0}}
function insert(o){
  record();list().push(...parts(o));setMode('select',o);changed()
}
function place(o,old){
  let b=paper.getBoundingClientRect(),s=stage.getBoundingClientRect()
  let [x,y]=clickPos||[(s.left+s.width/2-b.left)/scale,(s.top+s.height*.43-b.top)/scale]
  clickPos=null
  if(old){
    record();list()[list().indexOf(old)]=o;o.x=old.x;o.y=old.y
    if(old.angle){
      // The corner where the text starts stays in place
      const [u,v]=spin([old.x,old.y],[old.x+old.w/2,old.y+old.h/2],old.angle),[p,q]=spin([o.w/2,o.h/2],[0,0],old.angle)
      o.angle=old.angle;o.x=u+p-o.w/2;o.y=v+q-o.h/2
    }
    setMode('select',o);changed();return
  }
  if(board()){
    // New things appear at the same size on screen at any zoom
    transform(o,{...o},0,0,1/scale,0,0,1/scale);o.x=x+view.x-o.w/2;o.y=y+view.y-o.h/2;return insert(o)
  }
  o.x=clamp(x-o.w/2,6,pg().w-o.w-6);o.y=clamp(y-o.h/2,6,pg().h-o.h-6);insert(o)
}
function editable(){
  record()
  const at=new Map(list().map((o,i)=>[o,i])),old=parts(selected)
  selected=structuredClone(selected);parts(selected).forEach((o,i)=>{list()[at.get(old[i])]=o;if(born.has(old[i]))born.set(o,born.get(old[i]))})
  return selected
}
function setMode(m,o=null){
  // The last 30 seconds are counted back from when the eraser is picked up, not from every touch
  if(m==='erase'&&mode!=='erase')since=Date.now()-30000
  if(writes(m)&&m!==writer){writer=m;savePen()}
  mode=m;selected=o;rotate=false;construction='';picks=[];doomed=null;hint('')
  controls();cursor();draw()
}
function cursor(){
  const v=mode==='pan'?'grab':mode==='select'?'default'
    :mode==='erase'?rubber==='part'?ring(wipe):pointer(rubber==='trim'?'scissors':'eraser')
    :mode==='marker'?pointer('marker',marker):mode==='laser'?pointer('laser'):pointer(mode==='fountain'?'fountain':'pen',color)
  stage.style.setProperty('--cursor',v)
}
function controls(){
  for(const el of all('nav button'))el.classList.toggle('on',el.dataset.c===mode)
  $('nav [data-c=line]').innerHTML=icon(chosen())
  let html=''
  if(document.body.classList.contains('focus'))html+=btn('focus','minimize-2','Trở về')
  if(selected){
    const o=selected
    if(o.solid)html+=btn('rotate','rotate-3-d','Xoay',true,rotate)
    if(o.kind==='geo'){
      if(!o.round&&o.pts.length>1)html+=btn('construct','triangle',construction?'Hủy dựng':'Dựng',true,!!construction)
      html+=btn('labels',o.labels?'eye':'eye-off','Tên điểm',false,o.labels)
    }
    if(o.type==='sketch')html+=btn('split','ungroup','Tách nét',true)
    if(offer(o))html+=btn('join','triangle','Tạo hình',true)
    if(['formula','graph','text'].includes(o.kind))html+=btn('edit','pen-line','Sửa',true)
    if(o.kind==='group')html+=`<small>Đã chọn ${o.items.length}</small>`
    const tinted=paintable(o),strokes=stylable(o)
    if(tinted.length)html+=`<input id="paint" type="color" title="Màu" value="${tinted[0].color}">`
    if(strokes.length)html+=sep+styleRow(strokes.every(s=>s.dash===strokes[0].dash)?strokes[0].dash||'solid':'')
    const lined=inked(o);if(lined.length){const v=Math.round(widthOf(lined[0])*10)/10;html+=sep+`<input type="range" min="1" max="14" step="0.5" value="${v}" id="thick" title="Độ dày"><small id="width">${v}</small>`}
    html+=sep+row([['copy','copy','Nhân đôi'],['remove','trash-2','Xóa'],['done','check','Xong']])
  }else if(['pen','fountain','marker','line'].includes(mode)){
    let high=mode==='marker',v=high?marker:color,wide=high?broad:mode==='fountain'?nibSize:size
    for(const k of high?['#ffda40','#66eda2','#67d4ff','#ffa9cd','#f99a42']:colors)
      html+=`<button class="swatch ${v===k?'on':''}" data-c="${k}" aria-label="Màu ${k}" style="--col:${k};background:${k}">${v===k?ico('check'):''}</button>`
    html+=`<input id="paint" type="color" title="Màu khác" value="${v}">${sep}<input type="range" min="${high?8:1}" max="${high?60:14}" step="0.5" value="${wide}" id="thick" title="Độ dày"><small id="width">${wide}</small>`+(high?'':mode==='fountain'?`${sep}<small>Thanh đậm</small><input type="range" min="0" max="100" step="5" value="${flair}" id="flair" title="Độ chênh giữa nét thanh và nét đậm">${sep}`:sep+styleRow(mode==='line'?lineStyle:style)+sep)+btn('settings','settings-2','Cài đặt bút')
  }else if(mode==='erase'){
    html+=row(Object.entries(rubbers).map(([k,[i,n]])=>['rub-'+k,i,n,true,rubber===k]))
    if(rubber==='part')html+=sep+`<input type="range" min="4" max="40" value="${wipe}" id="wipe" title="Cỡ tẩy"><small id="width">${wipe}</small>`
    html+=sep+`<select id="only" title="Tẩy những nét nào">${Object.entries(limits).map(([k,n])=>`<option value="${k}" ${only===k?'selected':''}>${n}</option>`).join('')}</select>`
    if(only==='color'){
      const used=usedColors();if(!used.includes(onlyColor))onlyColor=used.includes(color)?color:used[0]||color
      for(const k of used.length?used:[onlyColor])html+=`<button class="swatch ${onlyColor===k?'on':''}" data-c="only-${k}" aria-label="Chỉ tẩy màu ${k}" title="Chỉ tẩy màu này" style="--col:${k};background:${k}">${onlyColor===k?ico('check'):''}</button>`
    }
  }else html+=btn(...tools.find(t=>t[0]===writer),true)+sep+row([...board()?[]:[['prev','chevron-left','Trang trước'],['next','chevron-right','Trang sau']],['settings','settings-2','Cài đặt bút']])
  dock.innerHTML=html
  if($('#wipe')){$('#wipe').oninput=e=>{wipe=+e.target.value;$('#width').textContent=wipe;cursor()};$('#wipe').onchange=savePen}
  if($('#only'))$('#only').onchange=e=>{only=e.target.value;controls()}
  if($('#paint'))$('#paint').onchange=e=>recolor(e.target.value)
  if($('#thick')&&selected){
    let begun=false
    $('#thick').oninput=e=>{
      const v=+e.target.value;if(!begun){editable();begun=true}
      for(const o of inked(selected))if(o.kind==='geo'&&!o.size)o.pen=v;else o.size=v
      $('#width').textContent=v;overlay();dirty()
    }
    $('#thick').onchange=()=>{begun=false;changed()}
    update();return
  }
  if($('#thick'))$('#thick').oninput=e=>{let val=+e.target.value;if(mode==='marker')broad=val;else if(mode==='fountain')nibSize=val;else size=val;$('#width').textContent=val}
  if($('#thick'))$('#thick').onchange=savePen
  if($('#flair'))$('#flair').oninput=e=>{flair=+e.target.value;savePen()}
  update()
}
// The colours that can be erased on this page, the most used first
function usedColors(){
  const n=new Map();for(const o of list())if(erasable(o))n.set(o.color,(n.get(o.color)||0)+1)
  return [...n].sort((a,b)=>b[1]-a[1]).slice(0,8).map(q=>q[0])
}
// Recolouring handwriting must not turn the highlighter over it into ink
function paintable(o){
  const all=parts(o).filter(q=>!q.img),plain=all.filter(q=>!q.marker)
  return plain.length?plain:all
}
const inked=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker||q.kind==='geo'),widthOf=o=>o.kind==='geo'?thickness(o):o.size
const stylable=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker&&!q.nib||q.kind==='geo'&&q.size)
function restyle(v){
  if(selected){
    for(const o of stylable(editable())){if(v==='solid')delete o.dash;else o.dash=v}
    changed()
  }else{if(mode==='line')lineStyle=v;else style=v;savePen()}
  controls()
}
function recolor(v){
  if(selected){for(const o of paintable(editable())){o.color=v;delete o.tint}changed()}
  else if(mode==='marker')marker=v
  else color=v
  if(!selected)savePen()
  controls();cursor()
}
function penMenu(el){
  const level=silky?strength:0
  const slider=`<div class="smoothing"><label for="strength">Độ mượt <output id="percent" for="strength">${level}%</output></label>
    <input id="strength" type="range" min="0" max="100" step="1" value="${level}">
    <small>0% giữ nét gốc · 100% lọc mạnh</small></div>`
  popup(el,'<strong>Nét viết</strong>'+btn('smooth',silky?'check':'minus','Làm mượt khi viết',true)+slider+
    btn('steady','settings-2','Ổn định nét (nâng cao)',true)+
    btn('touch',penOnly?'hand':'pointer',penOnly?'Chạm để kéo trang':'Chạm để viết',true)+
    btn('pressure',pressure?'check':'minus','Nhận lực nhấn',true)+btn('straight',straight?'check':'minus','Giữ để kẻ thẳng',true)+
    btn('catch',catching?'check':'minus','Bắt điểm khi vẽ đường',true)+
    btn('scratch',scratch?'check':'minus','Gạch bỏ để xóa',true)+
    btn('predict',foresee?'check':'minus','Dự đoán nét',true)+
    btn('fast',fast?'check':'minus','Độ trễ thấp',true)+'<hr>'+
    btn('smoothPage','pen-line','Làm mượt nét cũ trên trang',true)+btn('help','lightbulb','Cách dùng',true))
  const sliderEl=$('#strength')
  sliderEl.oninput=()=>{
    const n=sliderEl.valueAsNumber
    const was=silky
    silky=n>0
    if(silky)strength=n
    $('#percent').textContent=n+'%'
    if(was!==silky){
      $('[data-c=smooth]').outerHTML=btn('smooth',silky?'check':'minus','Làm mượt khi viết',true)
      update()
    }
    savePen()
  }
}
// A shaky sample (loops, a slow line, sharp corners) for trying the settings without a pen
const shaky=(()=>{
  const pts=[];let seed=7
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*1.1
  for(let t=0;t<1500;t+=6){
    const u=t-900,k=Math.abs(u/75%2-1)
    const [x,y]=t<900?[24+t*.1-13*Math.sin(t/38),30-15*Math.cos(t/38)]:[132+u*.18,15+30*k]
    pts.push([x+rnd()+.7*Math.sin(t/17),y+rnd()+.7*Math.sin(t/15),1,t])
  }
  return pts
})()
function steadyMenu(){
  const s=steady,choose=(k,name,all)=>`<label>${name}<select id="${k}">${Object.entries(all).map(([v,n])=>`<option value="${v}" ${s[k]===v?'selected':''}>${n}</option>`).join('')}</select></label>`
  const units={window:' ms',sigma:' px',radius:' px',mass:'',drag:'%'}
  const bar=(k,name)=>`<label for="${k}">${name} <output id="${k}Value" for="${k}">${s[k]+units[k]}</output></label><input id="${k}" type="range" min="${ranges[k][0]}" max="${ranges[k][1]}" value="${s[k]}">`
  popup($('[data-c=settings]'),`<strong>Ổn định nét</strong><div class="smoothing steady">
    <canvas id="trial" width="540" height="240" aria-label="Xem trước: nét gốc ở trên, nét đã làm mượt ở dưới"></canvas>
    <small>${silky?'Trên: nét rung gốc. Dưới: sau khi làm mượt.':'Đang tắt. Bật Làm mượt khi viết để áp dụng cho nét mới.'}</small></div>
    <div class="smoothing steady">${choose('pre','Tiền xử lý',preprocessors)}
    ${s.pre==='deadzone'?bar('radius','Bán kính'):s.pre==='inertia'?bar('mass','Khối lượng')+bar('drag','Lực cản'):''}</div>
    <div class="smoothing steady">${choose('avg','Trung bình',averaging)}
    ${s.avg==='none'?'':bar('window','Cửa sổ')}${s.avg==='gauss'?bar('sigma','Độ rộng Gauss'):''}</div>
    <div class="smoothing steady"><label><span>Giữ góc nhọn</span><input id="corners" type="checkbox" ${s.corners?'checked':''}></label></div>
    <button id="best">${ico('check-check')}<span>Dùng mức khuyên dùng</span></button>`)
  const trial=()=>{
    const c=$('#trial').getContext('2d'),o={kind:'stroke',size:2.4,color:'#8a9aa6',pts:shaky}
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,270,120);ink(c,o);c.translate(0,60)
    const pts=stabilize(shaky,steady)
    ink(c,{...o,color,smooth:true,crisp:true,pts:smooth(pts,{scale:1,level:strength,times:pts.map(p=>p[3])}).pts})
  }
  const change=(k,v,redraw)=>{steady={...steady,[k]:v};savePen();if(redraw){steadyMenu();$('#'+k).focus()}else trial()}
  for(const k of ['pre','avg'])$('#'+k).onchange=e=>change(k,e.target.value,true)
  for(const k in ranges)if($('#'+k))$('#'+k).oninput=e=>{const v=e.target.valueAsNumber;$('#'+k+'Value').textContent=v+units[k];change(k,v)}
  $('#corners').onchange=e=>change('corners',e.target.checked)
  $('#best').onclick=()=>{steady={...recommended};savePen();steadyMenu()}
  trial()
}

// Lines and shapes to draw by dragging
const chosen=()=>figure==='line'&&lineStyle!=='solid'?'line-'+lineStyle:figure
function figureMenu(el){
  popup(el,`<div class="figures">${Object.entries(palette).map(([k,n])=>`<button data-c="fig-${k}" title="${n}" aria-label="${n}" class="${k===chosen()?'on':''}">${icon(k)}</button>`).join('')}</div>`)
}
function chooseFigure(k){
  if(k==='text')return editor(k)
  const [name,extra]=k.split('-')
  figure=name==='line'?name:k;lineStyle=name==='line'&&extra||'solid'
  savePen();setMode('line')
}
function shapeMenu(el,three){
  const types=Object.keys(shapes).filter(t=>is3(t)===three)
  popup(el,`<div class="row">${btn('two','','Hình phẳng',true,!three)+btn('three','','Không gian',true,three)}</div><div class="grid">${types.map(t=>`<button data-c="shape-${t}"><canvas width="128" height="128"></canvas>${shapes[t]}</button>`).join('')}</div>`)
  all('#pop canvas').forEach((c,i)=>{
    const g=makeGeo(types[i],0,0,124,'#216959');g.labels=false
    const a=c.getContext('2d');a.translate(2,(128-g.h)/2);geometry(a,g)
  })
}
function editor(kind,old){
  if(kind==='text'){
    const [least,most]=board()?[1,2000]:[10,120]
    modal('Văn bản',`<textarea id="source" maxlength="3000" placeholder="Nhập nội dung…">${escape(old?.text||'')}</textarea><label>Cỡ chữ</label><input id="font" type="number" step="any" min="${least}" max="${most}" value="${Math.round((old?.size||26)*10)/10}"><label><input type="checkbox" id="bold" ${old?.bold?'checked':''}> In đậm</label>`,()=>{
      const v=$('#source').value.trim()
      if(!v)throw Error('Nhập nội dung trước khi chèn')
      const obj=textObj(v,0,0,clamp(+$('#font').value,least,most),old?.color||color,$('#bold').checked)
      if(!board()&&obj.w>pg().w-12)throw Error('Dòng quá dài. Hãy xuống dòng hoặc giảm cỡ chữ.')
      place(obj,old)
    },old?'Cập nhật':'Chèn chữ');return
  }
  const fn=kind==='graph',samples=fn?['x^2-2x-3','sin(x); cos(x)','1/x','sqrt(x)']:['\\frac{a}{b}','\\sqrt{x^2+1}','\\int_0^1 x^2\\,dx','\\sum_{i=1}^n i']
  let src=old?.expr||samples[0],col=old?.color||color
  modal(fn?'Đồ thị hàm số':'Công thức LaTeX',`<div id="preview"></div><label>${fn?'Hàm theo x, phân cách bằng dấu chấm phẩy':'Nhập công thức không cần dấu $'}</label><textarea maxlength="1500" id="source">${escape(src)}</textarea><div>${samples.map((v,i)=>`<button type="button" data-sample="${i}">${escape(v)}</button>`).join('')}</div>${fn?`<label>Trục x từ −a đến a</label><input type="number" id="range" min="1" max="100" step="any" value="${old?.range||6}">`:''}`,async()=>{
    const expr=$('#source').value.trim()
    if(fn){curves(expr);place(spec(),old)}
    else place({kind,expr,color:col,...await F.formulaImage(await F.formula(expr,col))},old)
  },old?'Cập nhật':'Chèn vào trang')
  function spec(){return {kind,expr:$('#source').value.trim(),color:col,range:clamp(+$('#range').value,1,100),w:old?.w||620,h:old?.h||430}}
  let version=0
  async function preview(){
    let v=++version
    try{
      const target=$('#preview')
      if(fn){let el=F.canvas(400,240);graph(el.getContext('2d'),{...spec(),w:400,h:240});target.replaceChildren(el)}
      else {const svg=await F.formula($('#source').value,col);if(v===version)target.replaceChildren(svg)}
    }catch{if(v===version&&$('#preview'))$('#preview').textContent='Đang chờ biểu thức hợp lệ…'}
  }
  for(let el of all('[data-sample]'))el.onclick=()=>{$('#source').value=samples[el.dataset.sample];preview()}
  $('#source').oninput=preview;if(fn)$('#range').oninput=preview
  preview()
}
function pick(accept,several=false){
  const input=$('#file');input.value='';input.accept=accept;input.multiple=several;input.click()
}
async function job(fn){
  if(busy)return
  busy=true;close()
  try{await fn();toast('Đã xong',1200)}
  catch(e){console.error(e);toast(e.name==='PasswordException'?'Hãy mở khóa PDF trước khi nhập.':e.message||'Không mở được tệp',5000)}
  finally{busy=false}
}
$('#file').onchange=e=>{
  const files=[...e.target.files];if(!files.length)return
  // Several files open in a tab each. One that fails does not stop the others
  job(async()=>{
    const failed=[];let why
    for(const [i,file] of files.entries())try{await openFile(file,files.length>1?`${i+1}/${files.length} · `:'')}catch(e){console.error(e);why=e;failed.push(file.name)}
    if(files.length===1&&why)throw why
    if(failed.length)throw Error('Không mở được: '+failed.join(', '))
  })
}
async function openFile(file,which){
  if(file.size>360e6)throw Error('Tệp quá lớn')
  if(/\.sotoan$/i.test(file.name))return switchBook(await F.restore(file))
  if(!/\.pdf$/i.test(file.name))return insertImage(file)
  toast(which+'Đang đọc PDF…',0)
  const out=await F.pdfPages(file,(n,m)=>toast(`${which}Đang nhập PDF · trang ${n}/${m}`,0))
  await switchBook(fresh(file.name.slice(0,-4),out));setMode(writer)
}
async function insertImage(file){
  const img=F.add(file),im=await F.load(img)
  let k=Math.min(670/im.width,pg().h*.7/im.height,1)
  place({kind:'image',img,color,w:k*im.width,h:k*im.height})
}
document.onpaste=e=>{
  if(busy||dialog.open||document.activeElement===title)return
  const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
  if(file){e.preventDefault();job(()=>insertImage(file))}
}
async function command(id,el){
  if(busy||!book||gesture)return
  close()
  if(id.startsWith('#'))return recolor(id)
  if(id.startsWith('style-'))return restyle(id.slice(6))
  if(['graph','formula','text'].includes(id))return editor(id)
  if(id==='img')return pick('image/png,image/jpeg,image/webp')
  if(id==='shapes'||id==='two'||id==='three')return shapeMenu($('[data-c=shapes]'),id!=='two')
  if(id.startsWith('shape-')){
    const t=id.slice(6),g=makeGeo(t,0,0,Math.min(405,pg().h*.74),color)
    place(g);if(g.solid)hint('Kéo đỉnh để chỉnh hình. Chọn Xoay rồi kéo trong hình.');return
  }
  if(id==='select')toast('Khoanh quanh phần cần chọn, hoặc nhấn vào một đối tượng')
  if(id.startsWith('rub-')){rubber=id.slice(4);doomed=null;savePen();controls();cursor();overlay();return}
  if(id.startsWith('only-')){onlyColor=id.slice(5);controls();return}
  if(id.startsWith('fig-'))return chooseFigure(id.slice(4))
  if(modes.includes(id)){setMode(id);if(id==='line'&&el)figureMenu(el);return}
  if(board()&&(id==='next'||id==='prev'))return scrollView(0,(id==='next'?.8:-.8)*stage.clientHeight)
  if(/^p\d+$/.test(id)||id==='next'||id==='prev'){
    if(innerWidth<=820)document.body.classList.add('closed')
    holdPage(!!el?.closest('#pages'))
    await show(id==='next'?idx+1:id==='prev'?idx-1:+id.slice(1));dirty();return
  }
  if(id.startsWith('aux-')){
    construction=id.slice(4);picks=[];rotate=false;controls();overlay();constructionHint();return
  }
  if(/^(open|tab)-/.test(id))return goTab(id.replace(/^\w+-/,''))
  if(id.startsWith('shut-'))return closeTab(id.slice(5))
  if(id.startsWith('paper-')){record();pg().paper=id.slice(6);changed();return}
  switch(id){
    case 'library':case 'openTab':{
      const books=await F.books()
      popup(el,btn('new','book-plus','Tạo sổ mới',true)+btn('newBoard','infinity','Tạo bảng vô hạn',true)+btn('import','folder-open','Mở PDF hoặc tệp sổ',true)+(id==='library'?btn('rename','pen-line','Đổi tên sổ này',true):'')+'<hr><strong>Sổ trên máy</strong>'+books.map(b=>`<button class="book ${book.id===b.id?'on':''}" data-c="open-${b.id}">${ico(b.board?'infinity':'book-open')}<span>${escape(b.title)}</span><small>${b.board?'Bảng':b.n+' tr.'}</small></button>`).join('')+'<hr>'+btn('help','lightbulb','Cách dùng',true));break
    }
    case 'new':
      modal('Tạo sổ mới','<label>Tên sổ</label><input maxlength="72" id="name" placeholder="Sổ Toán của tôi"><label>Kiểu giấy</label><select id="paperType">'+Object.keys(papers).map(t=>`<option value="${t}">${papers[t]}</option>`).join('')+'</select>',()=>switchBook(fresh($('#name').value.trim()||'Sổ mới',[blank($('#paperType').value)])),'Tạo sổ');break
    case 'newBoard':
      modal('Tạo bảng vô hạn','<label>Tên bảng</label><input maxlength="72" id="name" placeholder="Bảng của tôi"><label>Nền</label><select id="paperType">'+Object.keys(papers).map(t=>`<option value="${t}">${papers[t]}</option>`).join('')+'</select>',async()=>{
        await switchBook(fresh($('#name').value.trim()||'Bảng vô hạn',[{...blank($('#paperType').value),board:true}]))
        toast('Lăn chuột, dùng bàn tay hoặc ngón tay để đi mọi hướng. Ctrl + lăn để thu phóng.'.replace('Ctrl',mac?'⌘':'Ctrl'),5000)
      },'Tạo bảng');break
    case 'overview':overview();break
    case 'rename':rename();break
    case 'help':
      modal('Cách dùng',keys('<p>Viết bằng bút hoặc chuột. Bút máy (F) cho nét thanh nét đậm. Dùng một ngón tay để kéo trang, hai ngón để thu phóng. Giữ nét cuối khoảng nửa giây để kẻ thẳng.</p><p>Vẽ từng cạnh bằng Đường và hình, các đầu cạnh tự chụm vào nhau. Sau đó dùng Chọn nhấn vào hình: các cạnh thành một khối kéo đỉnh và xoay được.</p><p>Ở chế độ Chọn, khoanh trọn những nét cần chọn rồi kéo đi, đổi màu, nhân đôi hoặc xóa. Nét nào còn lòi ra ngoài vùng khoanh thì không được chọn. Nhấn vào một đối tượng để chọn riêng.</p><p>Chọn hình rồi kéo đỉnh, kéo góc dưới để đổi cỡ, kéo mũi tên vòng ở góc trên để xoay. Đổi cỡ không làm đổi độ dày nét. Chọn Xoay để xoay khối trong không gian. Chọn Dựng rồi chạm các điểm theo thứ tự.</p><p>Bảng vô hạn: mở từ nút ☰ ở góc trái. Lăn chuột hoặc kéo để đi mọi hướng, nút khung ngắm cạnh số % để xem toàn bảng.</p><p>Đường và hình (L): chọn đường, mũi tên hoặc hình rồi kéo để vẽ. Giữ Shift để vẽ vuông, tròn đều.</p><p>Mỗi sổ mở trong một tab ở trên cùng. Nhấn + để mở thêm sổ hoặc nhiều tệp cùng lúc, nhấn × để đóng tab. Đóng tab không xóa sổ.</p><p>Thanh trang bên trái: kéo một trang lên xuống để xếp lại. Kéo trang ra ngoài thanh, hoặc nhấn vào trang rồi nhấn Delete, để xóa.</p><p>Tẩy (E): xóa cả nét, từng phần, hoặc khúc thừa tới giao điểm gần nhất. Khi viết, gạch qua lại nhiều lần lên nét cũng xóa được.</p><p>B · Bút &nbsp; E · Tẩy &nbsp; V · Chọn &nbsp; H · Kéo trang<br>Ctrl + Z / Y · Hoàn tác / Làm lại<br>Ctrl + S · Tải bản sao có thể sửa<br>Esc · Bỏ chọn hoặc thoát trình chiếu</p><p>Sổ tự lưu trong trình duyệt trên máy. Tải tệp .sotoan trước khi xóa dữ liệu trình duyệt, chuyển máy hoặc đổi hồ sơ.</p>'),()=>{},'Đã hiểu');break
    case 'settings':penMenu(el);break
    case 'steady':steadyMenu();break
    case 'pressure':pressure=!pressure;savePen();toast(pressure?'Đã bật lực nhấn':'Nét đều');break
    case 'touch':penOnly=!penOnly;savePen();toast(penOnly?'Dùng ngón tay để di chuyển':'Có thể viết bằng ngón tay');break
    case 'straight':straight=!straight;savePen();toast(straight?'Giữ để kẻ thẳng':'Đã tắt kẻ thẳng tự động');break
    case 'scratch':scratch=!scratch;savePen();toast(scratch?'Dùng bút gạch qua lại nhiều lần lên nét để xóa':'Đã tắt gạch bỏ để xóa',3500);break
    case 'catch':catching=!catching;savePen();toast(catching?'Đầu đường thẳng tự bắt vào đỉnh, trung điểm, giao điểm':'Đã tắt bắt điểm');break
    case 'predict':foresee=!foresee;savePen();toast(foresee?'Đã bật dự đoán nét':'Đã tắt dự đoán nét');break
    case 'fast':fast=!fast;savePen();lowLatency();toast(fast?'Đã bật độ trễ thấp. Tắt nếu thấy nét nhấp nháy.':'Đã tắt độ trễ thấp',3500);break
    case 'smooth':silky=!silky;savePen();toast(silky?'Độ mượt '+strength+'%':'Đã tắt làm mượt nét');break
    case 'smoothPage':smoothPage();break
    case 'focus':document.body.classList.toggle('focus');controls();requestAnimationFrame(resize);break
    case 'sidebar':document.body.classList.toggle('closed');break
    case 'append':idx=book.pages.length-1
    case 'add':record();book.pages.splice(idx+1,0,blank(pg().paper));show(idx+1);dirty();break
    case 'page':
      popup(el,row([['duplicate','copy','Nhân đôi trang',true],['earlier','arrow-up','Đưa lên',true],['later','arrow-down','Đưa xuống',true],['deletePage','trash-2','Xóa trang',true]]));break
    case 'paper':
      popup(el,'<strong>Nền giấy</strong>'+Object.entries(papers).map(([k,n])=>btn('paper-'+k,pg().paper===k?'check':'grid-2x2',n,true)).join(''));break
    case 'duplicate':record();book.pages.splice(idx+1,0,structuredClone(pg()));show(idx+1);dirty();break
    case 'earlier':case 'later':{
      const to=idx+(id==='earlier'?-1:1);if(!book.pages[to])return
      record();let item=book.pages.splice(idx,1)[0];book.pages.splice(to,0,item);show(to);dirty();break
    }
    case 'deletePage':modal('Xóa trang '+(idx+1)+'?',keys('Có thể hoàn tác bằng Ctrl + Z.'),()=>{
      record();book.pages.splice(idx,1);if(!book.pages.length)book.pages.push(blank());show(idx);dirty()
    },'Xóa trang');break
    case 'dropPage':removePage(idx);break
    case 'undo':case 'redo':historyStep(id==='undo');break
    case 'restore':historyStep(true);break
    case 'done':setMode(writer);break
    case 'copy':{const o=structuredClone(selected);const d=board()?22/scale:22;transform(o,selected,d,d);insert(o);break}
    case 'remove':{const gone=new Set(parts(selected));record();pg().objs=list().filter(o=>!gone.has(o));setMode('select');changed();break}
    case 'rotate':rotate=!rotate;construction='';picks=[];hint(rotate?spinHint:'');controls();overlay();break
    case 'join':{const made=offer(selected,true);if(made)combine(made);break}
    case 'split':split();break
    case 'labels':editable().labels=!selected.labels;controls();changed();break
    case 'construct':
      if(construction){setMode('select',selected);break}
      popup(el,'<strong>Dựng theo điểm</strong>'+Object.entries(commands).map(([k,[n]])=>btn('aux-'+k,'triangle',n,true)).join(''));break
    case 'edit':editor(selected.kind,selected);break
    case 'fit':magnify(1);break
    case 'plus':case 'minus':magnify(zoom*(id==='plus'?1.2:1/1.2));break
    case 'import':pick('.pdf,.sotoan',true);break
    case 'export':popup(el,row([['backup','book-marked','Tệp sổ có thể sửa',true],['pdf','file-text',board()?'PDF cả bảng':'PDF toàn bộ sổ',true],['png','image',board()?'Ảnh PNG cả bảng':'Ảnh PNG trang này',true]]));break
    case 'backup':job(async()=>{toast('Đang đóng gói…',0);await F.backup(book)});break
    case 'pdf':case 'png':if(board()){exportBoard(id);break}
      if(id==='pdf')job(()=>F.exportPdf(book,render,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0)))
      else job(async()=>F.download(await F.encode(await render(pg())),book.title+'-'+(idx+1)+'.png'));break
  }
}
function exportBoard(id){
  job(async()=>{
    if(!list().length)throw Error('Bảng chưa có gì để xuất')
    const p=pg(),a=extent(p)
    if(id==='pdf')return F.exportBoard(book,a,tiles(p,a),renderArea,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0))
    const k=Math.min(2,Math.sqrt(16e6/a.w/a.h),12000/Math.max(a.w,a.h))
    F.download(await F.encode(await renderArea(p,a,k)),book.title+'.png')
  })
}
function constructionHint(){
  const n=commands[construction][1],msg=n===2?'Chọn hai điểm':n===4?'Chọn hai điểm mỗi đường thẳng':construction==='centroid'?'Chọn ba đỉnh':'Chọn điểm trước, rồi hai điểm trên đường thẳng'
  hint(msg+' · '+picks.length+'/'+n)
}
function pickVertex(i){
  if(i<0||picks.includes(i))return
  picks.push(i);constructionHint();overlay()
  if(picks.length!==commands[construction][1])return
  const o=structuredClone(selected)
  const names=mesh(o).names
  let name=[...'MNPQHIJKOLTUVXYZ'].find(s=>!names.includes(s))||'M'+o.aux.length
  o.aux.push({mode:construction,ids:picks.slice(),name})
  if(!mesh(o).points.at(-1)&&construction!=='join'){picks=[];constructionHint();overlay();return toast('Không có điểm duy nhất. Kiểm tra các đường đã chọn.')}
  if(o.aux.length>100)return toast('Hình đã có 100 phép dựng.')
  record();list()[list().indexOf(selected)]=o;setMode('select',o);changed()
}

const touches=new Map()
let pinch=null,lastPen=0,hold
function xy(e){const r=(board()?stage:paper).getBoundingClientRect();return [(e.clientX-r.left)/scale+view.x,(e.clientY-r.top)/scale+view.y]}
function pressureVal(e){return pressure&&e.pointerType==='pen'?clamp(.28+e.pressure*1.35,.32,1.65):1}
// The end of a stroke in progress is wet: the last few points may still be smoothed, and a predicted
// tail may run ahead of them. It is repainted on every sample; the tail never enters o.pts.
function area(p,from,to,size){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity,long=0
  for(let i=from;i<=to;i++){
    const [x,y]=p[i];l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
    if(i>from)long=Math.max(long,Math.hypot(x-p[i-1][0],y-p[i-1][1]))
  }
  const m=size+2+long/3
  return [l-m,t-m,r+m,b+m]
}
// Segments below this index can no longer change
const dry=g=>g.obj.smooth?Math.max(1,g.done-1):g.raw.length
function retract(g){
  clearTimeout(g.settle)
  const r=g.wet;if(!r)return
  g.wet=null
  const c=ctx(live),o=g.obj,run=o.dash&&measure(o,g.run,dry(g))
  if(o.marker||o.line){overlay();return}
  // Whole device pixels, so neither the clear nor the clip leaves a soft seam
  const {x:X,y:Y}=view,x=Math.floor((r[0]-X)*ratio),y=Math.floor((r[1]-Y)*ratio),w=Math.ceil((r[2]-X)*ratio)-x,h=Math.ceil((r[3]-Y)*ratio)-y
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(x,y,w,h)
  c.beginPath();c.rect(x,y,w,h);c.clip();aim(c)
  if(o.pts.length===1)ink(c,o)
  for(let i=1;i<dry(g);i++){
    const b=area(o.pts,i-1,i,o.size)
    if(b[2]>r[0]&&b[0]<r[2]&&b[3]>r[1]&&b[1]<r[3])ink(c,o,i,i+1,run)
  }
  c.restore()
}
function extend(g,ahead=true){
  const o=g.obj,c=ctx(live),end=o.pts.at(-1)
  const next=ahead&&foresee&&!o.line?predict(g.trace,30/scale,.03/scale):[]
  const pts=[...o.pts,...next.map(([x,y])=>[x,y,end[2]])],from=dry(g)
  if(o.marker||o.line){overlay();ink(c,{...o,pts})}
  else if(from<pts.length)ink(c,{...o,pts},from,Infinity,o.dash&&measure(o,g.run,from))
  else return
  g.wet=area(pts,Math.min(from,pts.length)-1,pts.length-1,o.size)
  // No new sample means the pen has stopped: pull the tail back to it
  if(next.length)g.settle=setTimeout(()=>{if(gesture===g){retract(g);extend(g,false)}},45)
}
// Holding still straightens a line drawn by hand, but must leave handwriting and curves alone
function nearlyStraight(p){
  const [a,b]=p[0],[u,v]=p.at(-1),l=Math.hypot(u-a,v-b);let path=0
  for(let i=1;i<p.length;i++)path+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])
  return l*scale>48&&path<l*1.25&&p.every(([x,y])=>Math.abs((x-a)*(v-b)-(y-b)*(u-a))/l<=Math.max(4/scale,l*.05))
}
function soften(g){
  const o=g.obj,from=g.done
  if(!o.smooth){
    if(!o.nib){o.pts=g.raw;return}
    o.pts.splice(from,Infinity,...g.raw.slice(from).map(p=>p.slice()));g.done=o.pts.length;return shape(g,from,g.filter.times)
  }
  const {pts,done}=smooth(g.raw,g.filter,g.done)
  if(!g.stab){o.pts.splice(g.done,Infinity,...pts);g.done=done;return shape(g,from,g.filter.times)}
  // The stabilised points trail behind: join them to the pen, but settle nothing on that provisional part
  const tail=g.stab.tail(),filter={...g.filter,times:[...g.filter.times,...tail.map(q=>q[3])]}
  g.whole=[...g.raw,...tail.map(q=>q.slice(0,3))]
  o.pts.splice(g.done,Infinity,...pts.slice(0,done-g.done));g.done=done
  o.pts.push(...smooth(g.whole,filter,done).pts);shape(g,from,filter.times)
}
// The fountain pen turns pressure into width, from the first point that is not final yet
function shape(g,from,times){
  if(!g.obj.nib)return
  g.times=times;widths(g.obj.pts,times,from,{scale:g.filter.scale,size:g.obj.size,flair})
}
function follow(g,x,y,w,t){
  for(const q of g.stab.push(x,y,w,t)){g.raw.push(q.slice(0,3));g.filter.times.push(q[3])}
}
function smoothPage(){
  const rough=o=>o.kind==='stroke'&&!o.line&&!o.smooth&&points(o).length>2
  const n=list().filter(rough).length
  if(!n)return toast('Trang này không còn nét nào cần làm mượt')
  record();pg().objs=list().map(o=>{
    if(!rough(o))return o
    const {q,...rest}=o,next={...rest,smooth:true,crisp:true,pts:smooth(points(o),{scale,level:strength}).pts}
    return q?pack(next):next
  })
  changed();toast(keys(`Đã làm mượt ${n} nét. Ctrl + Z để hoàn tác`))
}
// A low-latency canvas can be cleared on screen before the page shows the finished stroke below it.
// Keep the wet stroke up for a frame or two so the ink never blinks.
function uncover(frames){
  if(!fast||!frames){if(gesture?.type!=='ink')overlay();return}
  requestAnimationFrame(()=>uncover(frames-1))
}
let presenter=null
function lowLatency(){
  stage.onpointerrawupdate=fast?early:null
  // How a canvas is shown is fixed when it is first used, so switching needs a new one
  presenter=null
  const next=live.cloneNode();live.replaceWith(next);live=next
  // Where supported, the system itself draws ink between our last point and the pen
  if(fast)navigator.ink?.requestPresenter({presentationArea:next}).then(p=>{if(live===next)presenter=p}).catch(()=>{})
  if(book)resize()
}
// Pen samples as soon as they arrive instead of once per frame. Fast mice report 1000 times a
// second, so samples are gathered and painted at most every 4 ms.
function early(e){
  const g=gesture
  if(g?.type!=='ink'||e.pointerId!==g.id)return
  const all=e.getCoalescedEvents?.()||[]
  g.early=true;g.late.push(...(all.length?all:[e]))
  if(performance.now()-g.painted>=4)write(g,e,g.late)
}
// Ends of lines catch hold of corners and lines nearby, so that edges really meet
function land(g,x,y,from=g.obj.pts[0]){
  if(!catching||g.obj.marker||g.laser)return [x,y]
  g.targets??=targets(list())
  g.caught=snap(g.targets,[x,y],from,1/scale);return g.caught||[x,y]
}
function lay(g){
  overlay();const c=ctx(live);ink(c,g.obj)
  if(!g.caught)return
  c.save();c.beginPath();c.arc(g.caught[0],g.caught[1],7/scale,0,7);c.lineWidth=2/scale;c.strokeStyle='#0c8e7e';c.fillStyle='#ffffffb0';c.fill();c.stroke();c.restore()
}
function write(g,e,batch){
  const [x,y]=xy(e),dx=x-g.x,dy=y-g.y,o=g.obj,was=dry(g);let moved=false
  g.late=[]
  if(o.line){o.pts[1]=[...land(g,x,y),1];lay(g)}
  else{
    retract(g)
    const times=spread(g.trace.at(-1)[2],batch.map(ev=>ev.timeStamp))
    batch.forEach((ev,i)=>{
      const [a,b]=xy(ev),[u,v,w]=g.pen
      if(Math.hypot(a-u,b-v)>.55/scale){
        moved=true;g.pen=[a,b,w*.45+pressureVal(ev)*.55]
        if(!g.stab){g.raw.push(g.pen);g.filter.times.push(ev.timeStamp)}
      }
      if(g.stab)follow(g,a,b,g.pen[2],times[i])
      g.trace.push([a,b,ev.timeStamp])
    })
    if(g.trace.length>64)g.trace.splice(0,g.trace.length-64)
    if(straight&&!g.laser&&Math.hypot(dx,dy)>48&&moved){
      clearTimeout(hold)
      hold=setTimeout(()=>{const p=g.whole||g.raw;if(gesture===g&&nearlyStraight(p)){
        retract(g);o.line=true;delete o.nib;o.pts=[[...land(g,p[0][0],p[0][1],null),1]];o.pts[1]=[...land(g,p.at(-1)[0],p.at(-1)[1]),1];lay(g)
      }},580)
    }
    soften(g)
    if(!o.marker&&dry(g)>was)ink(ctx(live),o,was,dry(g),o.dash&&measure(o,g.run,dry(g)))
    extend(g)
  }
  g.painted=performance.now()
  // The system trail is opaque and unbroken, so it would show through a highlighter and fill in dashes
  if(presenter&&!o.marker&&!o.dash)try{presenter.updateInkTrailStartPoint(e,{color:o.color,diameter:Math.max(1,o.size*(o.nib?o.pts.at(-1):g.pen)[2]*scale)})}catch{}
}
// A finished laser stroke moves to a small canvas of its own, stays for a moment, then fades away.
// The browser fades it, so writing goes on undisturbed.
const linger=500,glows=new Set()
function afterglow(o){
  const b=bounds(o),m=spill({...o,...b}),from=(v,at)=>Math.floor((v-m-at)*ratio)/ratio+at,x=from(b.x,view.x),y=from(b.y,view.y)
  const el=F.canvas((b.w+2*m)*ratio+1,(b.h+2*m)*ratio+1),c=el.getContext('2d'),q={el,x,y,w:el.width/ratio,h:el.height/ratio,p:pg()}
  c.scale(ratio,ratio);c.translate(-x,-y);ink(c,o)
  el.className='glow';(board()?paper:seat.el).append(el);seatGlow(q);glows.add(q)
  q.fade=el.animate([{opacity:1},{opacity:1,offset:linger/1600,easing:'ease-in-out'},{opacity:0}],{duration:1600,fill:'forwards'})
  q.fade.onfinish=()=>douse(q)
}
function douse(q){glows.delete(q);q.fade.cancel();q.el.remove();q.el.width=0}
// On a page it scales with the paper; on a board it follows the camera
function seatGlow({el,x,y,w,h,p}){
  const u=p.board?v=>v*scale+'px':(v,all)=>v/all*100+'%'
  Object.assign(el.style,{left:u(x-view.x,p.w),top:u(y-view.y,p.h),width:u(w,p.w),height:u(h,p.h)})
}
// Strokes that have not begun to fade wait while the next one is written, so a word disappears as a whole
function steadyGlows(on){
  for(const {fade} of glows){
    if(on&&fade.currentTime<linger)fade.pause()
    else if(!on&&fade.playState==='paused'){fade.currentTime=0;fade.play()}
  }
}
const spinHint='Kéo để xoay khối. Chạm Xoay lần nữa để di chuyển.'
function endGesture(cancel=false){
  const g=gesture;gesture=null;clearTimeout(hold)
  if(!g)return
  if(g.type==='ink'){
    retract(g)
    if(g.laser){if(!cancel)afterglow(g.obj);uncover(1);steadyGlows(false);return}
    if(!cancel&&!(g.obj.tip&&g.obj.pts.length<2)){
      if(scratch&&writes(mode)&&!g.obj.line){const gone=scratched(g.obj.pts,list(),1/scale);if(gone.length)return strike(gone)}
      if(g.obj.nib&&g.times)lift(g.obj.pts,g.times,performance.now(),{scale:g.filter.scale,size:g.obj.size,flair})
      record();list().push(board()?pack(g.obj):g.obj);born.set(list().at(-1),Date.now())
      ink(ctx(base),list().at(-1),0,Infinity,null,board()?easing(ratio):0);uncover(g.obj.marker?1:2);dirty();thumbSoon();if(plain(g.obj))closed()
    }else overlay()
  }else if(g.type==='figure'){
    if(cancel||!g.obj)return overlay()
    record();list().push(g.obj);born.set(g.obj,Date.now());object(ctx(base),g.obj);uncover(2);dirty();thumbSoon()
  }else if(g.type==='erase'){if(g.mutated){changed();if(mode==='erase'&&only==='color')controls()}else overlay()}
  else if(g.mutated){if(g.type==='turn'){if(g.pic&&g.turn!==undefined)turn(selected,g.original,g.turn,...g.pivot);hint(rotate?spinHint:'')}if((g.type==='point'||g.type==='rotate')&&solid(selected))fit(selected);changed()}
  else if(g.type==='lasso'){if(cancel)overlay();else choose(g)}
  else if(g.type==='move'&&!cancel&&(selected.kind==='group'||!hit(selected,g.x,g.y)))choose(g)
}
function stretch(g,x,y,even){
  g.obj=Math.hypot(x-g.x,y-g.y)*scale<6?null:makeFigure(figure,g.x,g.y,x,y,{color,size,dash:lineStyle},even)
  overlay();if(g.obj)object(ctx(live),g.obj)
}
// A loop selects what it surrounds; a tap selects the object under it
function choose(g){
  const {x,y,loop}=g,tap=loop.every(([a,b])=>Math.hypot(a-x,b-y)*scale<6)
  const on=tap?[list().findLast(o=>hit(o,x,y,9/scale))].filter(Boolean):enclosed(list(),loop,scale)
  if(!tap&&!on.length&&nearly(list(),loop))toast('Khoanh trọn cả nét hoặc hình thì mới chọn được',3500)
  // Lines that meet and close a shape become one figure, with corners to pull and a depth to turn in
  if(on.length&&on.every(o=>plain(o)&&!o.loose||solid(o))){
    const made=joined(on[0]);if(made&&(tap||made.used.length===on.length&&on.every(o=>made.used.includes(o))))return combine(made)
  }
  setMode('select',on.length>1?{kind:'group',items:on}:on[0]||null)
}
function joined(o,free=false){
  const found=gather(list(),o,1/scale,free),made=found&&assemble(found,1/scale)
  return made&&{made,used:found.used}
}
// Can the selection be made into a figure? Freehand strokes and lines taken apart need asking for.
const offers=new WeakMap()
function offer(o,again){
  if(again||!offers.has(o))offers.set(o,(()=>{
    if(o.kind==='stroke')return joined(o,true)
    if(o.kind!=='group'||o.items.length>60)return null
    const body=o.items.filter(solid),segs=o.items.filter(q=>!solid(q)).map(pieces)
    if(body.length>1||segs.includes(null))return null
    const made=assemble({segs:segs.flat(),body:body[0]},1/scale)
    return made&&{made,used:o.items}
  })())
  return offers.get(o)
}
function combine({made,used}){
  record();const gone=new Set(used),at=list().findLastIndex(o=>gone.has(o))
  pg().objs=list().flatMap((o,i)=>i===at?[made]:gone.has(o)?[]:[o])
  told=2;setMode('select',made);changed();toast('Đã ghép thành hình. Kéo đỉnh để chỉnh, chọn Xoay để xoay.',3600)
}
const strokeOf=(s,loose)=>{const o={kind:'stroke',color:s.color,size:s.size,line:true,pts:[[...s.a,1],[...s.b,1]]};if(s.dash)o.dash=s.dash;if(loose)o.loose=true;return board()?pack(o):o}
function split(){
  const o=selected,{points:p,helpers}=mesh(o),at=i=>[p[i][0]+o.x,p[i][1]+o.y]
  const items=[...linesOf(o),...helpers.filter(([i,j])=>p[i]&&p[j]).map(([i,j])=>({a:at(i),b:at(j),color:'#de6244',size:o.pen,dash:'dash'}))].map(s=>strokeOf(s,true))
  record();pg().objs=list().flatMap(q=>q===o?items:[q]);setMode('select',{kind:'group',items});changed()
}
// Say once or twice what a closed shape can become
let told=0
function closed(){
  if(told<2&&joined(list().at(-1))){told++;toast('Các cạnh đã khép kín. Dùng Chọn nhấn vào hình để kéo đỉnh hoặc xoay.',4500)}
}
function erase(g,x,y){
  if(rubber==='part')return wipeOut(g,[g.x,g.y],[x,y])
  if(rubber==='trim'){
    if(!g.begun){g.begun=true;const s=excess(x,y);if(s)snip(g,s,x,y)}
    else trimAlong(g,[g.x,g.y],[x,y])
    return
  }
  const o=list().findLast(o=>allowed(o)&&under(o,x,y));if(!o)return
  leave(g,o,o.type==='sketch'?whole3d(o,edgeAt(o,x,y,12/scale)):[]);patch(o)
}
// When things were written, only for as long as the app is open
const born=new WeakMap()
let only='all',onlyColor='',since=0,doomed=null,aimed=null,hovering=0
const erasable=o=>o.kind==='stroke'||o.kind==='geo'&&(!!o.size||o.type==='sketch')
// The limits belong to the eraser tool. The eraser end of a pen, used while writing, takes anything.
const allowed=o=>erasable(o)&&(mode!=='erase'||(only==='color'?o.color===onlyColor:only==='marker'?!!o.marker:only==='recent'?born.get(o)>=since:true))
const under=(o,x,y)=>o.type==='sketch'?edgeAt(o,x,y,12/scale):hit(o,x,y,12/scale)
// Put what is left of an object in its place
function leave(g,o,left){
  if(!g.mutated){record();g.mutated=true}
  const t=born.get(o),now=left.map(q=>q.kind==='stroke'&&!q.q&&board()?pack(q):q)
  if(t)for(const q of now)born.set(q,t)
  list().splice(list().indexOf(o),1,...now)
}
const whole3d=(o,e)=>{const left=without(o,e);return Array.isArray(left)?left.map(s=>strokeOf(s)):[left]}
// The part of every stroke under the eraser as it moved from a to b
function wipeOut(g,a,b){
  let area=null
  for(const o of list().slice()){
    if(!allowed(o)||o.fill)continue
    const r=rub(o,a,b,wipe/scale);if(!r)continue
    leave(g,o,r.left);area=union(area,r.area)
  }
  if(area)mend(area)
}
// The stretch of line under the pointer up to the nearest crossings
function excess(x,y,o=list().findLast(o=>allowed(o)&&!o.fill&&under(o,x,y))){
  if(!o)return null
  if(aimed?.o!==o||aimed.rev!==rev||aimed.scale!==scale)aimed={o,rev,scale,cuts:crossings(o,list().filter(q=>q!==o),2/scale)}
  const s=between(aimed.cuts,x,y);return s&&{...s,o}
}
function snip(g,s,x,y){
  const e=s.o.type==='sketch'&&s.whole&&edgeAt(s.o,x,y,12/scale)
  leave(g,s.o,e?whole3d(s.o,e):s.left);aimed=null;patch(s.o)
}
function trimAlong(g,a,b){
  for(let k=0;k<30;k++){
    let at=null;const o=list().findLast(o=>allowed(o)&&!o.fill&&(at=struck(o,a,b)));if(!o)return
    const s=excess(...at,o);if(!s)return
    snip(g,s,...at)
  }
}
// Show beforehand what a tap would trim
function hover(e){
  const at=xy(e);cancelAnimationFrame(hovering)
  hovering=requestAnimationFrame(()=>{
    if(gesture||mode!=='erase'||rubber!=='trim')return
    const was=doomed;doomed=excess(...at);if(was||doomed)overlay()
  })
}
stage.onpointerleave=()=>{cancelAnimationFrame(hovering);if(doomed){doomed=null;if(!gesture)overlay()}}
let struckOut=0
function strike(gone){
  const s=new Set(gone);record();pg().objs=list().filter(o=>!s.has(o));changed()
  if(struckOut++<3)toast(keys('Đã xóa phần gạch bỏ. Ctrl + Z để lấy lại, hoặc tắt trong Cài đặt bút.'),4200)
}
function picture(o){
  const b=bounds(o),m=6+Math.max(...parts(o).map(spill)),fine=Math.min(ratio,4096/(Math.max(b.w,b.h)+2*m)),el=F.canvas((b.w+2*m)*fine,(b.h+2*m)*fine),c=el.getContext('2d')
  el.fine=fine;c.scale(fine,fine);c.translate(m-b.x,m-b.y);object(c,o);el.margin=m;return el
}
function pinchState(){
  const [[x,y],[a,b]]=Array.from(touches.values())
  return {dist:Math.hypot(x-a,y-b)||1,cx:(x+a)/2,cy:(y+b)/2}
}
stage.onpointerdown=e=>{
  if(e.target.closest('button')||busy||e.button>0&&e.button!==2&&e.button!==5&&!(e.button===1&&board()))return
  close();glide=0
  if(e.pointerType==='pen'){
    lastPen=Date.now()
    if(gesture?.touch)endGesture(true)
    touches.clear();pinch=null
  }
  if(e.pointerType==='touch'){
    if(gesture&&!gesture.touch||Date.now()-lastPen<420)return
    touches.set(e.pointerId,[e.clientX,e.clientY]);stage.setPointerCapture(e.pointerId)
    if(touches.size>=2){endGesture(true);pinch=pinchState();return}
  }
  if(gesture)return
  stage.setPointerCapture(e.pointerId)
  const touch=e.pointerType==='touch',leaf=e.target.closest('.leaf')?.leaf,free=board()
  if(mode==='pan'||(touch&&penOnly)||!leaf&&!free||e.button===1){
    gesture={id:e.pointerId,touch,type:'pan',cx:e.clientX,cy:e.clientY,sx:free?view.x:stage.scrollLeft,sy:free?view.y:stage.scrollTop,path:[[e.clientY,e.timeStamp,e.clientX]]};return
  }
  if(!free)activate(leaf.i)
  else if(blurry)draw()
  else if(pending)travel()
  const [x,y]=xy(e),g={id:e.pointerId,touch,x,y,cx:e.clientX,cy:e.clientY}
  if(mode==='erase'||e.button===2||e.button===5){
    if(selected)setMode('select')
    gesture={...g,type:'erase',pointer:e.pointerType};doomed=null
    if(rubber!=='whole'&&list().findLast(o=>allowed(o)&&under(o,x,y))?.fill)toast('Hình tô đặc chỉ xóa được bằng Cả nét')
    erase(gesture,x,y);overlay();return
  }
  if(mode==='select'){
    const b=selected&&bounds(selected);let type='lasso',vertex=-1
    if(selected?.kind==='geo'&&!selected.round&&selected.pts.length>1&&roomy(selected)){
      vertex=mesh(selected).points.findIndex(v=>v&&Math.hypot(v[0]+b.x-x,v[1]+b.y-y)<Math.max(11,16/scale))
      if(construction)return pickVertex(vertex)
      if(vertex>=0&&(vertex<selected.pts.length||slider(selected,vertex))&&!rotate)type='point'
    }
    const [end,knob]=b?handlesOf(b):[]
    if(b&&Math.hypot(x-knob[0],y-knob[1])<16/scale){gesture={...g,type:'turn',pivot:[b.x+b.w/2,b.y+b.h/2],original:selected};return}
    if(b){
      const within=x>b.x-7&&y>b.y-7&&x<b.x+b.w+7&&y<b.y+b.h+7
      // On something small the handle would cover it all, so inside its frame a drag always moves it
      const small=Math.min(b.w,b.h)*scale<48&&x<b.x+b.w&&y<b.y+b.h
      if(Math.hypot(x-end[0],y-end[1])<18/scale&&!small)type='resize'
      else if(type!=='point'&&within)type=rotate&&selected.solid?'rotate':'move'
    }
    if(type==='lasso'&&selected)setMode('select')
    gesture={...g,type,vertex,original:selected,loop:[[x,y]]};return
  }
  const laser=mode==='laser',high=mode==='marker'
  if(mode==='line'&&!(figure in ends)){gesture={...g,type:'figure',obj:null};overlay();return}
  if(laser)steadyGlows(true)
  const obj={kind:'stroke',color:laser?'#fb354b':high?marker:color,size:laser?5:high?broad:mode==='fountain'?nibSize:size,marker:high,line:mode==='line',smooth:silky&&mode!=='line',pts:[[x,y,pressureVal(e)]]}
  if(obj.smooth)obj.crisp=true
  if(mode==='fountain')obj.nib=true
  const dash=laser||high||obj.nib?'solid':obj.line?lineStyle:style
  if(dash!=='solid')obj.dash=dash
  if(obj.line&&ends[figure])obj.tip=ends[figure]
  gesture={...g,type:'ink',laser,obj,raw:obj.pts.slice(),pen:obj.pts[0],done:0,run:[0],trace:[[x,y,e.timeStamp]],late:[],painted:0,
    stab:obj.smooth&&active(steady)?stabilizer(steady,scale,...obj.pts[0],e.timeStamp):null,
    filter:{scale,level:strength,times:[e.timeStamp]}}
  if(obj.line){obj.pts[0]=[...land(gesture,x,y,null),1];lay(gesture)}
  else{overlay();ink(ctx(live),obj)}
}
stage.oncontextmenu=e=>e.preventDefault()
// Angles stick lightly to every 45°, but not to where the turn began, so small corrections are possible.
// Shift goes in steps of 15°.
function notch(a,was,steps){
  if(steps)return Math.round(a/(Math.PI/12))*Math.PI/12
  const near=Math.round(a/(Math.PI/4))*Math.PI/4
  return Math.abs(a-near)<.035&&Math.abs(near-was)>.05?near:a
}
stage.onpointermove=e=>{
  if(e.pointerType==='touch'&&touches.has(e.pointerId)){
    touches.set(e.pointerId,[e.clientX,e.clientY])
    if(pinch&&touches.size>=2){
      const next=pinchState()
      magnify(zoom*next.dist/pinch.dist,pinch.cx,pinch.cy);scrollView(pinch.cx-next.cx,pinch.cy-next.cy);pinch=next;return
    }
  }
  const g=gesture
  if(!g&&mode==='erase'&&rubber==='trim'&&e.pointerType!=='touch')return hover(e)
  if(!g||e.pointerId!==g.id)return
  let [x,y]=xy(e),dx=x-g.x,dy=y-g.y
  if(g.type==='pan'){
    if(board())camera(g.sx+(g.cx-e.clientX)/scale,g.sy+(g.cy-e.clientY)/scale)
    else stage.scrollTo(g.sx+g.cx-e.clientX,g.sy+g.cy-e.clientY)
    g.path.push([e.clientY,e.timeStamp,e.clientX]);if(g.path.length>12)g.path.shift()
    return
  }
  if(g.type==='erase'){
    if(rubber==='whole'){
      const n=Math.min(80,Math.ceil(Math.hypot(dx,dy)/8))
      for(let i=1;i<=n;i++)erase(g,g.x+dx*i/n,g.y+dy*i/n)
      g.x=x;g.y=y;return
    }
    const all=e.getCoalescedEvents?.()||[]
    for(const ev of all.length?all:[e]){const [u,v]=xy(ev);erase(g,u,v);g.x=u;g.y=v}
    if(g.pointer!=='mouse')overlay()
    return
  }
  if(g.type==='ink'){
    const all=e.getCoalescedEvents?.()||[]
    // Samples that already came in early arrive here again: only finish what is still waiting
    if(!g.early)write(g,e,all.length?all:[e])
    else if(g.late.length)write(g,e,g.late)
    return
  }
  if(g.type==='figure')return stretch(g,x,y,e.shiftKey)
  if(g.type==='lasso'){
    const all=e.getCoalescedEvents?.()||[]
    for(const ev of all.length?all:[e]){
      const p=xy(ev),q=g.loop.at(-1)
      if(Math.hypot(p[0]-q[0],p[1]-q[1])*scale>2)g.loop.push(p)
    }
    overlay();return
  }
  if(!g.mutated){
    if(Math.hypot(dx,dy)*scale<(g.type==='move'?4:2))return
    editable();g.mutated=true
    // Lines keep their width while a group grows, which a scaled picture cannot show; only huge groups use one
    if(selected.kind==='group'&&(g.type!=='resize'||selected.items.reduce((n,o)=>n+(o.q?o.q.length/3:o.pts?.length||0),0)>12000))g.pic=picture(selected)
  }
  const orig=g.original,s=selected
  if(g.type==='turn'){
    const [u,v]=g.pivot,was=orig.angle||0
    g.turn=notch(Math.atan2(y-v,x-u)-Math.atan2(g.y-v,g.x-u)+was,was,e.shiftKey)-was
    if(!g.pic)turn(s,orig,g.turn,u,v)
    hint('Xoay '+Math.round(Math.atan2(Math.sin(g.turn+was),Math.cos(g.turn+was))*180/Math.PI)+'°')
  }else if(g.type==='point'){
    delete s.raw
    if(g.vertex>=s.pts.length)slide(s,g.vertex,x,y)
    else{s.pts[g.vertex]=orig.pts[g.vertex].slice();movePoint(s,g.vertex,dx,dy)}
  }else if(g.type==='rotate'){
    delete s.raw;s.yaw=orig.yaw+dx*.013;s.pitch=clamp(orig.pitch+dy*.012,-1.56,1.56)
  }else if(g.type==='resize'){
    const b=bounds(orig),k=clamp(1+(dx*b.w+dy*b.h)/(b.w**2+b.h**2),Math.min(1,32/Math.max(b.w,b.h)),board()?60:Math.min(pg().w/b.w,pg().h/b.h))
    transform(s,orig,0,0,k,b.x,b.y)
  }else{
    const b=bounds(orig)
    if(!board())dx=clamp(dx,16-b.x-b.w,pg().w-b.x-16),dy=clamp(dy,16-b.y-b.h,pg().h-b.y-16)
    transform(s,orig,dx,dy)
  }
  overlay()
}
// A quick swipe keeps rolling and slows down, so long notebooks are easy to skim
let glide=0
function flick(path,now){
  const recent=path.filter(q=>now-q[1]<90)
  if(recent.length<2)return
  const [a,b]=[recent[0],recent.at(-1)]
  const speed=k=>(a[k]-b[k])/Math.max(1,b[1]-a[1]),free=board()
  let v=speed(0),u=free?speed(2):0,last=performance.now(),at=stage.scrollTop
  if(Math.hypot(u,v)<.25)return
  const run=glide=Symbol()
  requestAnimationFrame(function roll(t){
    if(glide!==run)return
    const dt=clamp(t-last,0,50);last=t;if(free)scrollView(u*dt,v*dt);else stage.scrollTop=at+=v*dt
    u*=Math.exp(-dt/325);v*=Math.exp(-dt/325)
    if(Math.hypot(u,v)>.03&&(free||Math.abs(stage.scrollTop-at)<2))requestAnimationFrame(roll)
  })
}
function up(e){
  touches.delete(e.pointerId);if(touches.size<2)pinch=null
  const g=gesture
  if(g?.id!==e.pointerId)return
  if(g.type==='pan'&&g.touch&&e.type==='pointerup')flick(g.path,e.timeStamp)
  if(g.late?.length)write(g,g.late.at(-1),g.late)
  if(g.type==='figure'&&e.type==='pointerup')stretch(g,...xy(e),e.shiftKey)
  // Only a real pointerup carries a final pen position. Capture loss and
  // cancellation may contain synthetic (0,0) coordinates. Keep contact pressure.
  if(e.type==='pointerup'&&g.type==='ink'){
    const [x,y]=xy(e),o=g.obj,[u,v,w]=o.pts.at(-1)
    if(Number.isFinite(x)&&Number.isFinite(y)&&(x!==u||y!==v)){
      if(o.line)o.pts[1]=[...land(g,x,y),1]
      else{
        if(g.stab)follow(g,x,y,g.pen[2],spread(g.trace.at(-1)[2],[e.timeStamp])[0])
        else{g.raw.push([x,y,w]);g.filter.times.push(e.timeStamp)}
        soften(g)
      }
    }
  }
  endGesture()
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=up
window.onblur=()=>{endGesture();touches.clear();pinch=null}
stage.onwheel=e=>{
  glide=0
  // A Mac trackpad reports pinching as Ctrl + wheel with small steps
  if(mod(e)){e.preventDefault();if(!gesture)magnify(zoom*Math.exp(-e.deltaY*(mac&&e.ctrlKey?.01:.002)),e.clientX,e.clientY)}
  else if(board()){
    e.preventDefault();if(gesture)return
    const k=e.deltaMode===1?40:1,[dx,dy]=e.shiftKey&&!e.deltaX?[e.deltaY,0]:[e.deltaX,e.deltaY]
    scrollView(dx*k,dy*k)
  }
}
document.addEventListener('pointerdown',e=>{
  if(!pop.contains(e.target))close()
  if(innerWidth<=820&&stage.contains(e.target))document.body.classList.add('closed')
})
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-c]')
  if(el)command(el.dataset.c,el).catch(err=>{console.error(err);toast(err.message)})
})
document.onkeydown=e=>{
  if((e.ctrlKey&&e.key==='Tab'||mod(e)&&e.key.toLowerCase()==='w')&&tabs.length>1&&!dialog.open){
    e.preventDefault();if(gesture||busy||sorter.busy())return
    title.blur();if(e.key!=='Tab')return e.repeat||command('shut-'+book.id)
    const i=tabs.findIndex(t=>t.id===(turning?wanted:book.id)),n=tabs.length
    return void command('tab-'+tabs[(i+(e.shiftKey?n-1:1))%n].id)
  }
  if(dialog.open||e.target.matches('input,textarea,select')||gesture||busy)return
  let k=e.key.toLowerCase()
  if(sorter.busy()){e.preventDefault();if(k==='escape')sorter.cancel();return}
  if(k==='escape'){
    if(!pop.hidden)close()
    else if(document.body.classList.contains('focus'))command('focus')
    else setMode(writer)
    return
  }
  // Holding the key down must not empty the book
  const gone=selected?'remove':held&&!e.repeat?'dropPage':null
  const id=mod(e)?{z:e.shiftKey?'redo':'undo',y:'redo',s:'backup',o:'import',d:selected?'copy':null}[k]:
  {b:'pen',f:'fountain',e:'erase',v:'select',h:'pan',l:'line',m:'marker',pageup:'prev',pagedown:'next',delete:gone,backspace:mac?gone:null}[k]
  if(id&&!e.altKey){e.preventDefault();command(id)}
}
title.onchange=()=>{
  title.value=book.title=title.value.trim()||'Sổ mới';dirty()
  const t=tabs.find(t=>t.id===book.id);if(t){t.title=book.title;showTabs()}
}
title.onkeydown=e=>{if(e.key==='Escape')title.value=book.title;if(['Enter','Escape'].includes(e.key))title.blur()}
title.onblur=()=>title.hidden=true
$('#plus').dataset.c='add'
$('#actions').innerHTML=row([['undo','undo-2','Hoàn tác'],['redo','redo-2','Làm lại']])+sep+row([['focus','maximize-2','Trình chiếu'],['import','file-up','Mở tệp',true],['export','download','Xuất',true]])
$('[data-c=import]').id='import'
function bars(){
  $('#bar').innerHTML=(board()?btn('paper','grid-2x2','Nền giấy'):btn('sidebar','panel-left','Các trang'))+sep+tools.map(([k,i,n])=>(['pen','shapes','img'].includes(k)?sep:'')+btn(k,i,n,!['pan','line','img','laser'].includes(k))).join('')
  $('#zoom').innerHTML=row([...board()?[['overview','scan','Xem toàn bảng']]:[],['minus','minus','Thu nhỏ'],['fit','','100%',true],['plus','plus','Phóng to']])
  update()
}
bars();cursor()
$('#pageBar').innerHTML=row([['paper','grid-2x2','Nền giấy',true],['page','ellipsis','Tùy chọn trang']])
const narrow=matchMedia('(max-width:820px)')
document.body.classList.toggle('closed',narrow.matches)
narrow.onchange=()=>document.body.classList.toggle('closed',narrow.matches)
new ResizeObserver(resize).observe(stage)
async function init(){
  const list=await F.books(),known=new Map(list.map(b=>[b.id,b]));let ids=[]
  try{ids=[...new Set(JSON.parse(localStorage.getItem(tabsKey)))]}catch{}
  tabs=ids.filter(id=>known.has(id)).map(id=>({id,title:known.get(id).title,board:known.get(id).board}))
  await switchBook(list.length?await F.read(list[0].id):fresh('Sổ tay Toán học',samples()),!!list.length)
}
async function start(){
  if(!navigator.locks)return init()
  await navigator.locks.request('so-toan-active',{ifAvailable:true},async lock=>{
    if(!lock){
      document.body.innerHTML='<dialog open><h2>Sổ Toán đang mở ở cửa sổ khác</h2><p>Hãy tiếp tục viết ở cửa sổ đó. Nếu đã đóng cửa sổ trước, bạn có thể mở lại tại đây.</p><button class="primary">Mở lại</button></dialog>'
      $('button').onclick=()=>location.reload()
      return
    }
    await init()
    await new Promise(()=>{})
  })
}
if(fast)lowLatency()
start().catch(async err=>{
  console.error(err);toast('Không truy cập được sổ trên máy. Hãy lưu bản sao .sotoan.',7000)
  book=fresh('Sổ tạm',[blank()]);title.value=book.title;tabs=[{id:book.id,title:book.title}];showTabs();await show(0);historyUI();status('Sổ tạm')
})
