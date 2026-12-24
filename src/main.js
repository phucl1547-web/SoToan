import {createIcons,Map as MapIcon,ChevronDown,Plus,X,BookOpen,BookPlus,PanelLeft,PanelRight,Columns2,ArrowLeftRight,UnfoldVertical,Link2,LocateFixed,MousePointer2,Hand,PenTool,Highlighter,Eraser,Slash,Shapes,ChartSpline,Sigma,Type,ImagePlus,Undo2,Redo2,FileUp,FilePlus,Download,BrushCleaning,Search,Maximize2,Minimize2,Check,CheckCheck,Copy,Trash2,Minus,MoveDiagonal,Scan,FileText,FileDown,Image,Rotate3D,Move,PenLine,ArrowUp,ArrowDown,Grid2x2,Ellipsis,SquareDashedMousePointer,Dot,Lightbulb,Focus,Pen,FolderOpen,Magnet,Settings2,MousePointerClick,Triangle,Pointer,BookMarked,ChevronLeft,ChevronRight,Layers,Blend,Eye,EyeOff,FlipHorizontal2,NotebookPen,LassoSelect,Ungroup,Scissors,CircleDashed,Menu,Library,Palette,Folder,FolderPlus,FolderInput,Volume2,VolumeX,Gauge,Brush,Feather,GripVertical,PanelsTopLeft,Bookmark,BookmarkPlus,MapPin,MapPinPlus,SlidersHorizontal,RectangleHorizontal,RectangleVertical,Settings,Keyboard,MoveVertical,TableOfContents,Infinity as Endless} from 'lucide'
import {createReader} from './reader.js'
import {differences,cluster,pictures} from './repaint.js'
import {gapAt,applyGap} from './spacing.js'
import {wide,turned} from './orient.js'
import * as F from './files.js'
import {geometry,makeGeo,mesh,movePoint,thickness,shapes,is3,commands,decorCommands,pointNames,setPointName,axisNames,nameAxes} from './geo.js'
import {graph,curves} from './math.js'
import {predict} from './predict.js'
import {smooth} from './smooth.js'
import {widths,lift} from './nib.js'
import {stabilizer,stabilize,spread,averaging,preprocessors,ranges,recommended,restore,active} from './stabilizer.js'
import {bounds,parts,transform,turn,spin,hit,object,sheet,render,renderOverlay,prepare,ink,measure,blank,samples,textObj,region,several,footprint,meets,extent,tiles,renderArea,easing,spill,spacing,rimmed,inFrame,strips as shut} from './render.js'
import {pack,points} from './pack.js'
import {palette,ends,icon,makeFigure,shortest} from './figures.js'
import {enclosed,nearly,drawnAt} from './lasso.js'
import {reorder} from './reorder.js'
import {tabStrip} from './tabs.js'
import {pointer,ring,feltRing} from './cursors.js'
import {rub,crossings,stretch as between,struck,scratched} from './eraser.js'
import {linesOf,edgeAt,without,slider,slide,fit} from './sketch.js'
import {hardness,sharpen} from './pencil.js'
import {rub as scrape,pat,hush,tick,knock,ready as readySound} from './sound.js'
import {colourWheel,splash} from './wheel.js'
import {zoomWheel} from './handwheel.js'
import {waving} from './wave.js'
import {pane,recallPairs,keepPairs,guestLine,splitter} from './split.js'
import {themes,roles,accents,recall,colours,wear} from './theme.js'
import {styles,spines,ages,dyes,clean,draw as drawCover,wearOf} from './covers.js'
import {shelfView} from './shelf.js'
import {slates,woods} from './slate.js'
import {floatBar,recall as recallFloat,looks,stuffs,heights,kits,dyes as cases} from './float.js'
import {thing,drawn,grind} from './gear.js'
import {coarse} from './render.js'
import {each,within,hold as unsettle} from './runs.js'
import {choosePages,ranges as pageRanges} from './pdfpick.js'
import {miniMap} from './minimap.js'
import {recallApp,keepApp,appKey,kitsOfBar,cats,shortcuts} from './setup.js'
import {reads,readable,readWriting,readPiece} from './readtext.js'
import {appear,unfold,swap,glider,pop as bounce,still as calm} from './motion.js'
import {setGround,onGround,dark,tone,paint as stick,base as slate} from './ground.js'
import * as tape from './tape.js'
import {plain,solid,targets,snap,pieces,gather,assemble} from './join.js'
const icons={MapIcon,MoveVertical,TableOfContents,BrushCleaning,Search,Settings,Keyboard,RectangleHorizontal,RectangleVertical,ChevronDown,Plus,X,BookOpen,BookPlus,PanelLeft,PanelRight,Columns2,ArrowLeftRight,UnfoldVertical,Link2,LocateFixed,MousePointer2,Hand,PenTool,Highlighter,Eraser,Slash,Shapes,ChartSpline,Sigma,Type,ImagePlus,Undo2,Redo2,FileUp,FilePlus,Download,Maximize2,Minimize2,Check,CheckCheck,Copy,Trash2,Minus,MoveDiagonal,Scan,FileText,FileDown,Image,Rotate3D,Move,PenLine,ArrowUp,ArrowDown,Grid2x2,Ellipsis,SquareDashedMousePointer,Dot,Lightbulb,Focus,Pen,FolderOpen,Magnet,Settings2,MousePointerClick,Triangle,Pointer,BookMarked,ChevronLeft,ChevronRight,Layers,Blend,Eye,EyeOff,FlipHorizontal2,NotebookPen,LassoSelect,Ungroup,Scissors,CircleDashed,Menu,Library,Palette,Folder,FolderPlus,FolderInput,Volume2,VolumeX,Gauge,Brush,Feather,GripVertical,PanelsTopLeft,Bookmark,BookmarkPlus,MapPin,MapPinPlus,SlidersHorizontal,Infinity:Endless,
  // Lucide's pencil looks just like its pen, so this one has wood, a dark tip and a line it has drawn
  Graphite:[['path',{d:'M8.2 17.6 4 19l1.4-4.2L16.2 4a1.7 1.7 0 0 1 2.4 0l.4.4a1.7 1.7 0 0 1 0 2.4z'}],['path',{d:'m5.4 14.8 2.8 2.8M14 6.2 16.8 9M10 14.7 15.2 9.4'}],['path',{d:'m4 19 .7-2.1 1.4 1.4z',fill:'currentColor'}],['path',{d:'M10 20.5c1.6-1.6 2.6-1.6 3.6-.4s2 1.2 3.4-.2 2.4-1.2 3.5-.2'}]]}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const update=()=>createIcons({icons,nameAttr:'data-i'})
const ico=n=>n?`<i data-i="${n}"></i>`:''
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,ic,name,show=false,on=false)=>`<button data-c="${id}" title="${name}" aria-label="${name}" class="${on?'on':''}">${ico(ic)}${show?'<span>'+name+'</span>':''}</button>`
const sep='<div class="sep"></div>', row=a=>a.map(v=>btn(...v)).join('')
const base=$('#sheet')
const stage=$('#stage'),paper=$('#paper'),dock=$('#dock'),pop=$('#pop'),dialog=$('dialog'),title=$('#title input')
let live=$('#live')
const setupEl=$('#setup'),covered=()=>dialog.open||!setupEl.hidden
let app=recallApp()
const colors=['#183750','#2060cf','#dc473e','#087664','#904ac4','#ef961e']
const tools=[['select','lasso-select','Chọn'],['pan','hand','Di chuyển'],['pen','pen','Bút'],['fountain','pen-tool','Bút máy'],['pencil','graphite','Bút chì'],['marker','highlighter','Tô sáng'],['erase','eraser','Tẩy'],['line','slash','Đường và hình'],['shapes','shapes','Hình học'],['graph','chart-spline','Đồ thị'],['formula','sigma','Công thức'],['text','type','Chữ'],['img','image-plus','Ảnh'],['laser','mouse-pointer-click','Laser'],['tape','eye-off','Băng che đáp án']]
const markers=['#ffda40','#66eda2','#67d4ff','#ffa9cd','#f99a42']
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
// The pens for writing. The last one used is what other tools return to
const writes=m=>m==='pen'||m==='fountain'||m==='pencil'
// With one of these in the hand a tap selects what is under it and the tool stays: a press beside it writes on
const inks=m=>writes(m)||m==='marker'||m==='line',holding=()=>inks(mode)?mode:'select'
function penPreferences(){
  const defaults={color:colors[0],marker:'#ffda40',size:3,broad:23,nibSize:4,flair:70,leadColor:'#3b3f45',leadSize:3.5,lead:55,sound:true,volume:50,amp:100,hand:0,writer:'pen',penOnly:true,pressure:true,straight:true,foresee:true,catching:true,scratch:true,tapping:true,dialing:true,zoomDial:true,waveBack:true,penAfter:false,merging:true,silky:true,strength:60,fast:false,style:'solid',lineStyle:'solid',figure:'line',rubber:'whole',wipe:12,steady:restore()}
  try{
    const saved=JSON.parse(localStorage.getItem(prefsKey))
    if(saved){
      for(const [k,v] of Object.entries(defaults)){
        if(typeof v==='boolean'&&typeof saved[k]==='boolean')defaults[k]=saved[k]
      }
      for(const k of ['color','marker','leadColor'])if(typeof saved[k]==='string'&&/^#[a-f0-9]{6}$/i.test(saved[k]))defaults[k]=saved[k]
      for(const [k,min,max] of [['size',1,14],['nibSize',1,14],['flair',0,200],['leadSize',1,14],['lead',0,100],['volume',0,100],['amp',100,300],['hand',-100,100],['broad',8,60],['strength',1,100],['wipe',4,40]]){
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
let {color,marker,size,nibSize,flair,leadColor,leadSize,lead,sound,volume,amp,hand,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,tapping,dialing,zoomDial,waveBack,penAfter,merging,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe}=penPreferences()
function savePen(){
  try{localStorage.setItem(prefsKey,JSON.stringify({color,marker,size,nibSize,flair,leadColor,leadSize,lead,sound,volume,amp,hand,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,tapping,dialing,zoomDial,waveBack,penAfter,merging,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe}))}
  catch{toast('Không lưu được cài đặt bút cho lần mở sau.')}
  share();prime()
}
mode=writer
let selected=null,construction='',picks=[],rotate=false,zoom=1,scale=1,ratio=1,gesture,history=[],future=[],rev=0,saved=0,saving=null,saveTimer,toastTimer,thumbTimer,submit,token=0,busy=false,clickPos=null
// The colour of the tool in the hand
const tinted=()=>mode==='marker'?marker:mode==='pencil'?leadColor:color
const pg=()=>book.pages[idx], list=()=>pg().objs, board=()=>!!book?.pages[idx]?.board
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
function toast(s,ms=2600,undo=false){const t=$('#toast');t.hidden=false;t.textContent=s;if(undo)t.insertAdjacentHTML('beforeend','<button data-c="restore">Hoàn tác</button>');clearTimeout(toastTimer);if(ms)toastTimer=setTimeout(()=>t.hidden=true,ms)}
// How large the paper is, wherever that is written
function sized(s){for(const b of all('[data-c=fit]'))b.textContent=s}
// How something is used is told the first times only
const toldKey='so-toan:told:v1'
function teach(key,msg,ms,times=2){
  let all={};try{all=JSON.parse(localStorage.getItem(toldKey))||{}}catch{}
  if((all[key]||0)>=times)return
  all[key]=(all[key]||0)+1;try{localStorage.setItem(toldKey,JSON.stringify(all))}catch{}
  toast(msg,ms)
}
function hint(msg){$('#tip').textContent=msg;$('#tip').hidden=!msg}
function status(s,theirs){
  $('#title').dataset.state=/✓/.test(s)?'saved':/^Đang/.test(s)?'saving':'open'
  if(pane)tell({status:s})
  if(!theirs)said=s;$('#status').textContent=pane||!halves.active?said:theirs||said
}
let said=''
function close(){pop.hidden=true}
// Where the open menu hangs, for menus that lead to one another
let hung=null
function popup(el,html){
  const again=!pop.hidden,y=pop.scrollTop,shown=e=>!!e?.getClientRects().length
  if(!el||pop.contains(el))el=hung
  // The bar may have been drawn anew since
  if(el&&!el.isConnected&&el.dataset.c)el=$(`#dock [data-c="${el.dataset.c}"]`)||$(`#float [data-c="${el.dataset.c}"]`)
  // In the simple view most buttons are out of sight: open beside the floating bar instead
  if(!shown(el))el=simple()?$('#float [data-c=more]'):[$('#dock [data-c=settings]'),$('#openTab')].find(shown)||el||document.body
  hung=el
  // What was said before must not lie over the menu
  if(!busy&&!$('#toast button'))$('#toast').hidden=true
  pop.innerHTML=html;pop.hidden=false;pop.dataset.look=simple()?float.at.look:'';update();sized($('[data-c=fit]').textContent)
  // One panel at a time
  if(el.closest('#float'))float.set(false)
  const side=hangUp(el)
  if(again)pop.scrollTop=y;else unfold(pop,side)
}
// The menu goes next to the bar its button is in, on the side where it covers no other bar, and takes the height that is free there
function hangUp(el){
  const gap=8,edge=7,b=el.getBoundingClientRect(),shelved=!shelfEl.hidden,panel=!simple()||document.body.classList.contains('props')||document.body.classList.contains('chosen')
  const bars=shelved?[]:[...all('#float .strip'),...panel?[dock]:[],$('#zoom'),...all(simple()?'#tabs .lid':'#tabs'),$('header')].filter(e=>e?.getClientRects().length&&e.offsetWidth&&e.offsetHeight)
  const own=bars.find(e=>e.contains(el)),o=(own||el).getBoundingClientRect()
  const rest=bars.filter(e=>e!==own&&!(own?.id==='tabs'&&e.matches('header'))).map(e=>e.getBoundingClientRect())
  pop.style.maxHeight='none'
  const w=pop.offsetWidth,h=pop.offsetHeight,cx=b.left+b.width/2,cy=b.top+b.height/2,low=cy>innerHeight/2
  const away={left:'right',right:'left',top:'below',bottom:'above'}[float.at.side],first=simple()&&el.closest('#float,#dock')?away:low?'above':'below'
  const sides=[first,...['below','above','right','left'].filter(s=>s!==first)]
  const tries=sides.map((side,i)=>{
    const across=side==='left'||side==='right'
    const x=clamp(side==='right'?o.right+gap:side==='left'?o.left-gap-w:cx-w/2,edge,Math.max(edge,innerWidth-w-edge))
    let top=side==='below'?o.bottom+gap:edge,bottom=side==='above'?o.top-gap:innerHeight-edge
    // Lying bars above and below narrow the room
    for(const q of rest)if(q.width>q.height&&q.right>x&&q.left<x+w){
      if(q.bottom<innerHeight*.3)top=Math.max(top,q.bottom+gap);else if(q.top>innerHeight*.7&&q.height<90)bottom=Math.min(bottom,q.top-gap)
    }
    const height=Math.min(h,Math.max(0,bottom-top)),y=across?clamp(cy-height/2,top,Math.max(top,bottom-height)):side==='below'?top:bottom-height
    const over=[o,...rest].reduce((n,q)=>n+Math.max(0,Math.min(x+w,q.right)-Math.max(x,q.left))*Math.max(0,Math.min(y+height,q.bottom)-Math.max(y,q.top)),0)
    return {side,x,y,height,cost:over*2+(h-height)*w*(height<180?4:1)+i*200}
  })
  const at=tries.reduce((a,b)=>b.cost<a.cost?b:a)
  Object.assign(pop.style,{left:at.x+'px',top:at.y+'px',maxHeight:Math.max(120,at.height)+'px'})
  return at.side
}
function modal(name,html,fn,label='Chèn'){
  close();dialog.className='';$('h2').textContent=name;$('#body').innerHTML=html;$('#ok').textContent=label;$('#error').textContent='';submit=fn;dialog.showModal();appear(dialog)
  $('#body input, #body textarea')?.focus()
}
$('#cancel').onclick=()=>dialog.close()
$('#form').onsubmit=async e=>{
  e.preventDefault();$('#ok').disabled=true
  try{await submit();dialog.close()}catch(err){$('#error').textContent=err.message}
  finally{$('#ok').disabled=false}
}
// What changed is the page being edited, or only something about the book
let touched=new Set()
function dirty(page=true,drawn=page){
  if(page&&book)touched.add(pg())
  if(drawn)mini.change()
  if(saved===rev)unsaved=performance.now()
  rev++;status('Đang lưu…')
  clearTimeout(saveTimer);saveTimer=setTimeout(calmFlush,340)
}
// Copying a large book takes a moment, so wait until the pen is up
// and, if it takes long enough to be felt, for a rest between two strokes, though never for long
let unsaved=0
function calmFlush(){
  const now=performance.now()
  if(gesture&&gesture.type!=='pan')saveTimer=setTimeout(calmFlush,150)
  else if(F.effort.last>3&&now-stirred<260&&now-unsaved<2600)saveTimer=setTimeout(calmFlush,90)
  else flush()
}
async function flush(){
  clearTimeout(saveTimer)
  if(saving)return saving.then(ok=>ok&&saved<rev?flush():ok)
  if(saved===rev)return true
  const v=rev,which=touched;touched=new Set()
  saving=F.save(book,which).then(()=>{saved=v;if(saved===rev)status('✓  Đã lưu trên máy');settle();return true}).catch(e=>{
    console.error(e);for(const p of which)touched.add(p)
    status('Chưa lưu');toast('Không lưu được trên máy. Hãy xuất tệp .sotoan để giữ bài.',6500);return false
  }).finally(()=>saving=null)
  return saving
}
// Everything of this window on the disk: true only when that is known. Work that is under way may finish first, but a pen
// that is down is not lifted for anyone
async function allKept(){
  for(const from=performance.now();(busy||turning)&&performance.now()-from<6000;)await new Promise(ok=>setTimeout(ok,25))
  if(busy||turning||gesture)return false
  if(book&&board()&&keepCamera())dirty()
  return !book||await flush()&&rev===saved&&!gesture
}
// The same for both halves, before the window goes away for good. A half that is folded away or still opening counts as
// well, and one that does not answer has not saved. What changed while the other half was writing is looked at again.
async function readyToQuit(){
  title.blur()
  for(let i=0;i<4;i++){
    const at=rev,[mine,theirs]=await Promise.all([allKept(),halves.kept()])
    if(!mine||!theirs?.ok)return false
    if(rev===at&&rev===saved&&theirs.still)return true
  }
  return false
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
window.onbeforeunload=e=>{if(rev!==saved){flush();e.preventDefault();e.returnValue=true}}
function snapshot(){return {slides:book.slides,reader:book.reader,pages:book.pages.map(F.copyOf),idx}}
function record(){
  history.push(snapshot());if(history.length>90)history.shift()
  future=[];historyUI()
}
function historyUI(){
  // Its button would undo something else by now
  if($('#toast button'))$('#toast').hidden=true
  for(const el of all('[data-c=undo]'))el.disabled=!history.length
  for(const el of all('[data-c=redo]'))el.disabled=!future.length
}
function historyStep(back){
  const a=back?history:future,b=back?future:history
  if(!a.length)return
  b.push(snapshot());let prev=a.pop()
  const was=board()&&list()
  if(onlyInk(prev)&&(was||inSight(idx))){
    pg().objs=[...prev.pages[idx].objs];doomed=aimed=null;selected=null;construction='';picks=[];glide=0;hint('')
    if(!was)pinNear()
    historyUI();controls();draw();dirty();if(!was)thumbSoon()
    if(was)findChange(was);else if(!loaded(pg()))have(token)
    return
  }
  // What was away then may have been fetched since. It is as it was, or it would have been noted as a step.
  const here=new Map(book.pages.filter(p=>p.key&&!p.away).map(p=>[p.key,p]))
  for(const p of prev.pages){const now=p.away&&here.get(p.key);if(now){p.objs=[...now.objs];delete p.away}}
  book.pages=prev.pages;book.index=prev.idx;doomed=aimed=null
  if(book.slides!==prev.slides){
    if(prev.slides){book.slides=prev.slides;book.reader=prev.reader}
    else{delete book.slides;delete book.reader}
    reader.mount(book)
  }
  if(was){
    show(0);historyUI();dirty()
    findChange(was);return
  }
  // Go to the change only when its page is out of sight
  show(prev.idx,!inSight(prev.idx));historyUI();dirty()
}
function inSight(i){const s=stage.getBoundingClientRect(),r=leaves[i]?.el.getBoundingClientRect();return !!r&&r.bottom>=s.top+90&&r.top<=s.bottom-90}
// On a board, go to where something came or went if that is out of sight
function findChange(was){
  // Most of it is the same from both ends
  const is=list();let a=0,b=was.length,c=is.length;while(a<b&&a<c&&was[a]===is[a])a++;while(b>a&&c>a&&was[b-1]===is[c-1]){b--;c--}
  const gone=was.slice(a,b),came=is.slice(a,c),old=new Set(gone),now=new Set(came),diff=[...gone.filter(o=>!now.has(o)),...came.filter(o=>!old.has(o))]
  if(diff.length&&!diff.some(o=>meets(o,visible())))centre(bounds({kind:'group',items:diff}))
}
// Is what lies on this page all that differs? Then pages, tabs and canvases can stay as they are
function onlyInk(prev){
  if(prev.idx!==idx||prev.slides!==book.slides||prev.pages.length!==book.pages.length)return false
  const aside=new Set(['objs','away','pics','cam','key'])
  return prev.pages.every((q,i)=>{
    const p=book.pages[i]
    if(q.key&&q.key!==p.key||[...Object.keys(p),...Object.keys(q)].some(k=>!aside.has(k)&&p[k]!==q[k]))return false
    if(i===idx)return !p.away&&!q.away
    return !!q.away||!p.away&&p.objs.length===q.objs.length&&p.objs.every((o,j)=>o===q.objs[j])
  })
}
// The small pictures of pages follow once the pen has been up for a moment, and never while it writes
const behind=new Set()
function thumbSoon(){behind.add(pg());clearTimeout(thumbTimer);thumbTimer=setTimeout(thumbNow,180)}
function thumbNow(){
  if(gesture&&gesture.type!=='pan')return void(thumbTimer=setTimeout(thumbNow,120))
  const all=[...behind];behind.clear();for(const p of all)thumb(book.pages.indexOf(p))
}
function changed(){if(!board())pinNear();draw();dirty();thumbSoon()}
// Low latency must never ask for a desynchronized canvas. The browser may hand such a canvas to the screen as a layer that
// knows no transparency, and as this one lies over the paper the whole page turns black, on Windows as on a Mac. It only
// takes pen samples as soon as they arrive, and lets the system draw the last bit of ink where it can.
function ctx(el){if(el===live)topEmpty=false;const c=el.getContext('2d');aim(c);return c}
// Is the upper canvas empty? Then there is nothing to wipe, and nothing of it to be seen through the glass.
let topEmpty=false
const idle=()=>!selected&&!doomed&&(!gesture||gesture.type==='pan')
const aim=c=>c.setTransform(ratio,0,0,ratio,-view.x*ratio,-view.y*ratio)
// What the lower canvas shows at the moment, or null when that is not known. Changing the tool, erasing, undoing
// or letting go of a selection then only draws what differs, which on a full page saves drawing every stroke again
let onPaper=null
const setting=p=>[p.board?'board':'page',p.paper,p.rule||1,p.w,p.h,p.bg,p.ground,ratio,base.width,base.height,...p.board?[view.x,view.y,scale]:[]].join()
function showing(){
  const p=pg(),hidden=selected?new Set(parts(selected)):null,list=hidden?p.objs.filter(o=>!hidden.has(o)):[...p.objs]
  return {key:setting(p),bg:p.bg&&F.img(p.bg)||null,list,pics:pictures(list,F.img)}
}
function stale(now){
  const was=onPaper;if(!was||was.key!==now.key||was.bg!==now.bg)return null
  return differences(was,now,board()?visible():{x:0,y:0,w:pg().w,h:pg().h})
}
// A new stroke was drawn on top. From far away a board shows strokes in a simpler way than that
function laid(o){
  if(!onPaper)return
  if(board()&&(o.size*ratio<2&&!o.marker||Math.max(o.w,o.h)*ratio<2||o.tip))return
  onPaper.list.push(o)
}
// The browser may take the picture away when it runs out of memory
const restored=()=>{onPaper=null;for(const l of leaves)l.drawn=null;draw();refresh()}
base.addEventListener('contextrestored',restored)
// Repairs can leave the soft edge of a line a shade different where they meet. Once the hand has been away for a
// while, everything is drawn afresh
let resting=0,stirred=0
function refine(){
  if(gesture||performance.now()-stirred<2500||document.hidden)return void(resting=setTimeout(refine,1500))
  onPaper=null;draw()
}
function draw(){
  if(!book)return
  slicing++
  if(board()){
    if(blurry||!onPaper||shown?.zoom!==zoom)shown=null
    else if(pending)travel()
    cancelAnimationFrame(pending);clearTimeout(crisp);pending=0;blurry=false
  }
  const now=showing(),areas=stale(now)
  if(board()){
    if(areas)for(const a of areas)mend(a)
    else{
      shown={...view,zoom};now.key=setting(pg())
      const t=performance.now();paint(0,0,base.width,base.height);cost=performance.now()-t;if(pictured())cost=Math.max(cost,slow);clearTimeout(resting)
    }
    onPaper=now;shown||={...view,zoom};stickTapes();overlay();fetchView();return
  }
  if(areas)for(const a of areas)mend(a)
  else{const t=performance.now();sheet(ctx(base),pg(),selected);cost=performance.now()-t;clearTimeout(resting)}
  onPaper=now;whole=!selected&&loaded(pg())?pg():null
  stickTapes();overlay()
}
// ---- Strips that hide answers, see tape.js. These are the ones on the page being edited; one that is selected is
// drawn with its frame instead.
let strips=[]
function stickTapes(){
  const off=selected?parts(selected):[]
  if(board()){strips=tape.lay(paper,pg(),off);tape.glue(paper,view.x,view.y,scale)}else strips=seat?tape.lay(seat.el,pg(),off):[]
}
function openAll(on){
  tape.liftAll(on);stickTapes();for(const l of leaves)if(l!==seat&&l.near&&!l.p.away)tape.lay(l.el,l.p)
}
// The strip at a point. An open one answers only at the tab in its corner, so that writing goes on inside it;
// for tools that do not write, `all` of it will do.
const stripAt=(x,y,r=12,all=false)=>strips.findLast(o=>{
  if(!tape.lifted(o)||all&&inFrame(o,x,y))return inFrame(o,x,y)
  const [u,v]=o.angle?spin([o.x+o.w,o.y],[o.x+o.w/2,o.y+o.h/2],o.angle):[o.x+o.w,o.y]
  return Math.hypot(x-u,y-v)*scale<r
})
const peel=o=>{tape.lift(o);stickTapes()}
// With the hand, or a finger that only moves the page, a tap opens and closes too
function peek({leaf,cx,cy}){
  if(!board()){if(!leaf?.p.objs?.some(o=>o.kind==='tape'))return;activate(leaf.i);if(pg().away)return}
  const o=stripAt(...xy({clientX:cx,clientY:cy}),18,true);if(o)peel(o)
}
// A press on a strip, or one with its tool in the hand, which draws a strip. Held still on one it offers to select it.
function press(g,on){gesture={...g,type:'cover',on,draws:mode==='tape'};if(on)propose(gesture)}
// A swipe along a line covers that line, a wider drag covers a block
function unroll(g,x,y){
  g.obj=null
  if(g.reach>=steadyHand){
    const line=board()?40/scale:40,h=Math.max(line,Math.abs(y-g.y)),w=Math.max(line/2,Math.abs(x-g.x)),p=pg(),fit=(v,m,all)=>board()?v:clamp(v,0,all-m)
    g.obj={kind:'tape',color:'#c9dfd9',x:fit(Math.min(x,g.x),w,p.w),y:fit((y+g.y-h)/2,h,p.h),w,h};tape.lift(g.obj,false)
  }
  overlay();if(g.obj)object(ctx(live),g.obj)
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
// Frames and handles, light on the chalk background
const mark=()=>dark()?'#8df0db':'#0c8e7e'
function overlay(){
  if(topEmpty&&idle())return
  const c=ctx(live);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,live.width,live.height);aim(c)
  // While a merging highlight is drawn the browser lays this canvas over the page in the same way
  const blend=gesture?.type==='ink'&&gesture.obj.merge?dark()?'lighten':'darken':'';c.loose=!blend;if(live.style.mixBlendMode!==blend)live.style.mixBlendMode=blend
  if(selected&&!gesture?.lent){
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
    else if(o.kind==='group'&&board())several(c,o.items,{...visible(),ratio,scale})
    else object(c,o,!roomy(o)?0:board()?Math.max(1,1/scale):1,picks)
    if(construction==='dec:plane'&&picks.length>=2&&o.kind==='geo'){
      const pts=mesh(o).points
      c.save();c.translate(o.x,o.y);c.beginPath()
      picks.forEach((i,k)=>{const q=pts[i];if(q)k?c.lineTo(...q):c.moveTo(...q)})
      if(picks.length>=3){c.closePath();c.fillStyle=mark()+'26';c.fill()}
      c.strokeStyle=mark();c.lineWidth=2/scale;c.setLineDash([6/scale,4/scale]);c.stroke();c.restore()
    }
    if(turning&&!pic)lean()
    c.save();c.lineWidth=1.4/scale;c.strokeStyle=mark();c.setLineDash([6/scale,4/scale])
    c.strokeRect(b.x-4,b.y-4,b.w+8,b.h+8);c.setLineDash([])
    const [[x,y],[u,v]]=handlesOf(b)
    c.beginPath();c.arc(x,y,7/scale,0,7);c.fillStyle=dark()?'#12332b':'white';c.fill();c.stroke()
    c.translate(u,v);c.scale(1/scale,1/scale);c.beginPath();c.arc(0,0,10,0,7);c.fill();c.stroke()
    c.beginPath();c.arc(0,0,5,-.6,4.1);c.stroke();c.beginPath();c.moveTo(6.9,-5.2);c.lineTo(5.9,.4);c.lineTo(1.4,-3);c.closePath();c.fillStyle=mark();c.fill()
    c.restore();c.restore()
  }
  if(doomed){
    // What a tap would take away
    c.save();c.lineCap=c.lineJoin='round';c.beginPath();for(const p of doomed.path)c.lineTo(...p)
    c.strokeStyle='#ffffffc0';c.lineWidth=doomed.size+5/scale;c.stroke();c.strokeStyle='#e5484d';c.lineWidth=doomed.size+1/scale;c.setLineDash([7/scale,6/scale]);c.stroke();c.restore()
  }
  if(gesture?.type==='erase'&&rubber==='part'&&gesture.pointer!=='mouse'){
    c.save();c.beginPath();c.arc(gesture.x,gesture.y,wipe/scale,0,7);c.fillStyle='#ffffff80';c.fill();c.lineWidth=1.5/scale;c.strokeStyle=mark();c.stroke();c.restore()
  }
  if(gesture?.type==='lasso'&&gesture.loop.length>1){
    c.save();c.beginPath();for(const p of gesture.loop)c.lineTo(...p)
    c.fillStyle=mark()+'1c';c.fill();c.lineWidth=1.8/scale;c.strokeStyle=mark();c.lineJoin=c.lineCap='round';c.setLineDash([6/scale,5/scale]);c.stroke();c.restore()
  }
  topEmpty=idle()
}
// An endless board has no pages. Its canvases are only as large as the window, whatever the size of the
// board, and a camera moves over the paper: `view` is the point in the top left corner.
let movedAt=0,view={x:0,y:0},shown=null,pending=0,crisp=0,blurry=false,cost=0,fetching=false,camTimer
const farthest=.003
const visible=()=>({x:view.x,y:view.y,w:live.width/ratio,h:live.height/ratio})
function camera(x,y,z=zoom){
  movedAt=performance.now()
  zoom=scale=z;ratio=z*devicePixelRatio
  // Whole device pixels, so a moved picture stays exact
  view={x:Math.round(x*ratio)/ratio,y:Math.round(y*ratio)/ratio}
  sized((zoom<.1?String(+(zoom*100).toFixed(1)).replace('.',','):Math.round(zoom*100))+'%')
  pending||=requestAnimationFrame(travel);mini.move()
  clearTimeout(camTimer);camTimer=setTimeout(()=>{if(board()&&keepCamera())dirty(true,false)},900)
}
function keepCamera(){
  const now=[view.x,view.y,zoom],moved=String(now)!==String(pg().cam)
  pg().cam=now;return moved
}
const centre=b=>camera(b.x+b.w/2-stage.clientWidth/2/zoom,b.y+b.h/2-stage.clientHeight/2/zoom)
// Large pictures take the graphics card longer than this page can measure
function pictured(){const a=visible();let n=0;each(pg(),a,o=>{if(o.img&&meets(o,a)){const im=F.img(o.img);if(im)n+=im.width*im.height}},true);return n>3e6}
// Draw a rectangle of the canvas, given in device pixels
function paint(x,y,w,h){
  if(w<=0||h<=0)return
  const c=ctx(base);c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();aim(c)
  region(c,pg(),{x:view.x+x/ratio,y:view.y+y/ratio,w:w/ratio,h:h/ratio,ratio,scale},selected);c.restore()
}
const patch=o=>mend(footprint(o))
// Draw one area of a page again, at k pixels a unit: whole pixels, so that no seam is left
function fix(c,p,k,a,skip=null){
  const x=Math.floor(a.x*k),y=Math.floor(a.y*k),w=Math.ceil((a.x+a.w)*k)-x,h=Math.ceil((a.y+a.h)*k)-y
  c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();c.setTransform(k,0,0,k,0,0);sheet(c,p,skip,{x:x/k,y:y/k,w:w/k,h:h/k});c.restore()
}
// Drawing a whole view full of ink takes longer than several pictures of the screen. After zooming nobody waits for it: the
// stretched picture stays while the sharp one is made out of sight, a few tiles for every picture of the screen, and then
// takes its place in one go. Whatever changes the paper or the view meanwhile makes it begin anew, or draw at once
let slicing=0
const slow=12,slice=5
function piecewise(c,w,h,part,still,done){
  const id=++slicing,size=Math.max(256,Math.ceil(Math.sqrt(w*h/48))),todo=[];for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size)todo.push([x,y,Math.min(size,w-x),Math.min(size,h-y)])
  let spent=0
  const step=()=>{
    if(id!==slicing)return
    if(!still()){slicing++;return}
    const t=performance.now();do part(...todo.shift());while(todo.length&&performance.now()-t<slice)
    spent+=performance.now()-t
    if(todo.length)requestAnimationFrame(step);else{slicing++;cost=board()&&pictured()?Math.max(spent,slow):spent;done()}
  }
  requestAnimationFrame(step)
}
let draft=null
function sharpenView(){
  if(!board()||!blurry||cost<slow||selected||gesture&&gesture.type!=='pan')return draw()
  const w=base.width,h=base.height,at={...view,zoom},r=ratio,k=scale,p=pg(),was=rev
  draft||=document.createElement('canvas');if(draft.width!==w||draft.height!==h){draft.width=w;draft.height=h}
  const c=draft.getContext('2d')
  piecewise(c,w,h,(x,y,a,b)=>{
    c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,a,b);c.clip();c.setTransform(r,0,0,r,-at.x*r,-at.y*r)
    region(c,p,{x:at.x+x/r,y:at.y+y/r,w:a/r,h:b/r,ratio:r,scale:k});c.restore()
  },()=>{
    if(blurry&&board()&&p===pg()&&rev===was&&!selected&&view.x===at.x&&view.y===at.y&&zoom===at.zoom&&base.width===w&&base.height===h)return true
    if(blurry&&board()){clearTimeout(crisp);crisp=setTimeout(sharpenView,90)}
  },()=>{
    const b=base.getContext('2d');b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='copy';b.drawImage(draft,0,0);b.globalCompositeOperation='source-over'
    clearTimeout(crisp);clearTimeout(resting);blurry=false;shown=at;onPaper=showing();overlay();fetchView()
  })
}
// Draw one area of the paper again
function mend(a){
  clearTimeout(resting);resting=setTimeout(refine,4000)
  if(!board())return fix(base.getContext('2d'),pg(),ratio,a,selected)
  if(pending)travel()
  if(blurry){slicing++;clearTimeout(crisp);crisp=setTimeout(sharpenView,90);return}
  const x=Math.max(0,Math.floor((a.x-view.x)*ratio)),y=Math.max(0,Math.floor((a.y-view.y)*ratio))
  paint(x,y,Math.min(base.width,Math.ceil((a.x+a.w-view.x)*ratio))-x,Math.min(base.height,Math.ceil((a.y+a.h-view.y)*ratio))-y)
}
// After the camera moved: shift the picture and draw only the strips that came into view
function travel(){
  cancelAnimationFrame(pending);pending=0
  const W=base.width,H=base.height
  if(!board()||!shown||!W||!H)return
  for(const q of glows)seatGlow(q)
  flags();tape.glue(paper,view.x,view.y,scale)
  const k=zoom/shown.zoom,dx=Math.round((shown.x-view.x)*ratio),dy=Math.round((shown.y-view.y)*ratio)
  const near=Math.abs(dx)<W&&Math.abs(dy)<H
  if(k===1?!near:cost<8){shown=null;return draw()}
  const c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy'
  c.drawImage(base,dx,dy,W*k,H*k);c.globalCompositeOperation='source-over'
  shown={...view,zoom}
  if(k===1){
    paint(dx>0?0:W+dx,0,Math.abs(dx),H);paint(0,dy>0?0:H+dy,W,Math.abs(dy))
    if(onPaper)onPaper.key=setting(pg())
    clearTimeout(resting);resting=setTimeout(refine,4000)
  }else{blurry=true;onPaper=null}
  // While zooming over a lot of ink, stretch the last picture and redraw it once the fingers rest
  if(blurry){clearTimeout(crisp);crisp=setTimeout(sharpenView,90)}
  overlay();if(!blurry)fetchView()
}
// Decode the pictures in view, one at a time and no larger than shown, and let go of the others
async function fetchView(){
  if(fetching)return
  fetching=true
  try{
    while(board()){
      const a=visible(),near=within(pg(),a,true).filter(o=>o.img&&meets(o,a)),size=o=>2**Math.ceil(Math.log2(Math.max(64,o.w*ratio)))
      F.pin([{objs:near}]);if(!busy)F.trim(120e6)
      const o=near.find(o=>!F.sharp(o.img,size(o)))
      if(!o)break
      // One that can be shown already gets sharper once the view rests
      if(F.img(o.img)&&performance.now()-movedAt<160){setTimeout(fetchView,170);break}
      await F.load(o.img,size(o))
      if(board()&&list().includes(o)){patch(o);if(selected&&!gesture)overlay()}
    }
  }catch(e){console.error(e)}finally{fetching=false}
}
function overview(){const {x,y,z}=allOf();camera(x,y,z)}
// From where, and how large, everything on the board can be seen
function allOf(){
  if(!list().length)return {x:0,y:0,z:1}
  const W=stage.clientWidth,H=stage.clientHeight,round=(b,z)=>({x:b.x+b.w/2-W/2/z,y:b.y+b.h/2-H/2/z,z})
  const a=extent(pg(),0)
  const z=Math.min((W-50)/a.w,(H-150)/a.h)
  // Too far apart to show at once: go to what was added last
  if(z<farthest)return round(list().at(-1),1)
  // A little higher than the middle, clear of the toolbar
  const k=Math.min(1,z);return round({...a,y:a.y+30/k},k)
}
// The small map in the corner, see minimap.js
const leafBox=p=>leaves[book.pages.indexOf(p)]?.el.getBoundingClientRect()
const mini=miniMap($('#mini'),{
  page:()=>book?pg():null,extent:p=>extent(p,0),calm:()=>!gesture&&!busy&&performance.now()-movedAt>200,
  visible(p){
    if(p.board)return board()?{x:view.x,y:view.y,w:stage.clientWidth/zoom,h:stage.clientHeight/zoom}:null
    const l=leafBox(p),s=stage.getBoundingClientRect();if(!l?.width)return null
    const k=l.width/p.w,x=Math.max(0,s.left-l.left)/k,y=Math.max(0,s.top-l.top)/k
    return {x,y,w:Math.max(0,Math.min(p.w,(s.left+stage.clientWidth-l.left)/k)-x),h:Math.max(0,Math.min(p.h,(s.top+stage.clientHeight-l.top)/k)-y)}
  },
  // So small, ink in its own width would fade away: what counts here is where the lines run and where they end
  paint(c,p,a,k){
    const far={...a,ratio:k*.6,scale:3*k}
    if(p.board)region(c,{...p,paper:'white'},far);else{sheet(c,{...p,objs:[]});several(c,p.objs.filter(o=>o.kind!=='tape'),far)}
    shut(c,p,true)
  },
  go(p,x,y){
    if(gesture||busy)return
    glide=0;flight.now=null
    if(p.board)return haulTo(x-stage.clientWidth/2/zoom,y-stage.clientHeight/2/zoom)
    const l=leafBox(p),s=stage.getBoundingClientRect(),k=l.width/p.w
    haulTo(stage.scrollLeft+l.left+x*k-s.left-stage.clientWidth/2,stage.scrollTop+l.top+y*k-s.top-stage.clientHeight/2)
  },
  // The paper still scrolls and zooms with the pointer over the map
  wheel(e){e.preventDefault();if(mod(e)||board())stage.dispatchEvent(new WheelEvent('wheel',e));else stage.scrollBy(upright()?0:e.deltaX,e.deltaY)}
})
// The hand. A mouse can report far more often than the screen is drawn, so only the last place in a frame is gone to
let hauling=null
function haulTo(x,y){if(!hauling)requestAnimationFrame(arrive);hauling=[x,y]}
function arrive(){
  if(!hauling)return
  let [x,y]=hauling;hauling=null;if(upright())x=board()?view.x:stage.scrollLeft
  if(board()){camera(x,y);travel()}else stage.scrollTo(x,y)
}
// Is the paper in the hand at the moment?
const inHand=()=>gesture?.type==='pan'||leash?.x!=null
// Move the view by a distance on the screen
// Locked, the paper only goes up and down, whatever moves it. Enlarging it still works round any spot
const upright=()=>!!book?.upright
function scrollView(dx,dy){if(upright())dx=0;if(board())camera(view.x+dx/scale,view.y+dy/scale);else stage.scrollBy(dx,dy)}
// Pages lie one below the other. Each has a leaf; the one being edited holds #paper (the seat), the
// others near the view show a still picture, and those far away hold nothing.
// Small enough for several upright pages at once
const leastPage=.1
let leaves=[],seat=null,whole=null,painting=false,looking=0,indexTimer
// An upright page has a comfortable width, one that lies on its side takes all there is, clear of the floating bar
const pageWidth=(p=pg())=>{const room=Math.max(200,stage.clientWidth-40);return Math.round((wide(p)?room-besideBar():Math.min(1070,room))*zoom)}
function besideBar(){
  if(pane||halves.on||!simple()||!['left','right'].includes(float.at.side))return 0
  const w=$('#float').offsetWidth;return w?Math.min(w,110)+4:0
}
const lies=()=>leaves.some(l=>wide(l.p))
const ratioOf=p=>Math.min(3,Math.max(1,pageWidth(p)/p.w*devicePixelRatio),4800/p.h,4800/p.w)
const loaded=p=>!p.away&&(!p.bg||F.img(p.bg))&&p.objs.every(o=>!o.img||F.img(o.img))
// The page in hand and those in sight keep their pictures. The others near by are drawn already and need them no more
const pinNear=()=>{
  const s=stage.getBoundingClientRect(),seen=l=>{const r=l.el.getBoundingClientRect();return r.bottom>s.top&&r.top<s.bottom}
  F.pin([pg(),...leaves.filter(l=>l.near&&seen(l)).map(l=>l.p)])
}
// Of a long notebook only the pages round this one are held in memory, see files.js
const reachable=5
async function bring(p){const b=book;await F.fill(b,[p])}
let settling=null
function settle(){
  if(!book?.split||settling)return settling
  const b=book,here=i=>Math.abs(i-idx)<=reachable||leaves[i]?.near,want=b.pages.filter((p,i)=>p.away&&here(i))
  b.pages.forEach((p,i)=>{if(Math.abs(i-idx)>reachable+2&&!leaves[i]?.near&&!touched.has(p)&&p!==pg())F.rest(b,p)})
  if(!want.length)return
  const i=idx;settling=F.fill(b,want).then(()=>{settling=null;if(book!==b)return settle();refresh();if(idx!==i)settle()},e=>{settling=null;console.error(e);toast('Không đọc được một trang của sổ. Hãy mở lại Sổ Toán.',6000)})
  return settling
}
const nearby=new IntersectionObserver(entries=>{
  for(const e of entries){
    const l=e.target.leaf;l.near=e.isIntersecting
    if(!l.near)shed(l)
    if(!l.near&&l!==seat)tape.lay(l.el,{objs:[]})
  }
  if(book&&!board()){settle();pinNear();refresh()}
},{root:stage,rootMargin:'70% 0px'})
// There is room beside the pages too, so they can be moved out of the middle at any size. Half a window on either side
// always leaves a part of the page in view
let aside=0
function spreadOut(){
  const room=$('#spacer').style,set=(k,v)=>room.setProperty(k,v)
  set('--w',pageWidth({w:1000})+'px')
  if(lies()){
    const across=pageWidth({w:1600}),bar=besideBar()
    set('--wide',across+'px');set('--span',across+bar+'px');set('--beside',float.at.side==='left'?`0 0 0 ${bar}px`:`0 ${bar}px 0 0`)
  }else room.removeProperty('--span')
  // More or less room on the left must not move what is on the screen
  const was=aside;aside=Math.round(stage.clientWidth/2);set('--aside',aside+'px');if(aside!==was)stage.scrollLeft+=aside-was
  laidOut={all:stage.scrollWidth,room:stage.clientWidth}
}
const centreAcross=()=>{stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2}
// Judged by the last layout, as the window may have changed since. `all` is the width of everything, `room` what is seen
let laidOut={all:0,room:0}
const centred=()=>Math.abs(stage.scrollLeft-(laidOut.all-laidOut.room)/2)<2,fits=()=>laidOut.all-2*aside<=laidOut.room+1
function syncLeaves(){
  for(const q of glows)if(!book.pages.includes(q.p))douse(q)
  const now=new Set(book.pages),had=new Map(leaves.map(l=>[l.p,l])),spare=leaves.filter(l=>!now.has(l.p)),end=$('#append')
  leaves=book.pages.map((p,i)=>{
    let l=had.get(p)
    if(!l){
      l=spare.shift()
      if(l)l.drawn=null
      else{l={el:document.createElement('div')};l.el.className='leaf';l.el.leaf=l;nearby.observe(l.el)}
      l.p=p;l.el.style.aspectRatio=p.w+'/'+p.h;l.el.classList.toggle('wide',wide(p));l.el.classList.toggle('pdf',!!p.bg)
    }
    l.i=i;return l
  })
  for(const l of spare){nearby.unobserve(l.el);if(l===seat){seat=null;paper.remove()}shed(l);l.el.remove()}
  leaves.forEach((l,i)=>{const at=$('#spacer').children[i];if(at!==l.el)$('#spacer').insertBefore(l.el,at||end)})
}
// The picture of a page takes 10 to 50 MB. One that is not needed any more would hold them until the browser gets round to
// tidying up, so its canvas serves the next page, or gives the memory back at once
const idleStills=[]
function shed(l){
  const c=l.still;l.still=l.drawn=null;if(!c)return
  c.remove();if(idleStills.length<1)idleStills.push(c);else c.width=c.height=0
}
function still(l,w,h){
  if(!l.still){l.still=idleStills.pop()||document.createElement('canvas');l.el.prepend(l.still)}
  l.still.width=w;l.still.height=h;exact(l.still,l.p);return l.still.getContext('2d')
}
// A page is seldom a whole number of pixels high. Squeezed into its frame, a picture one pixel taller would be blended
// from line to line, and the ink would look soft in some parts of the page and sharp in others. So a picture made for
// the present size is shown pixel for pixel, a hair longer than the page, and only any other one is fitted to the frame.
const natural=p=>{const w=pageWidth(p),k=w/p.w,d=devicePixelRatio;return [[w,Math.ceil(p.h*k-.01)],[Math.round(w*d),Math.round(Math.ceil(p.h*k-.01)*d)]]}
const pictureOf=(p,r)=>Math.abs(r-pageWidth(p)/p.w*devicePixelRatio)<1e-6?natural(p)[1]:[Math.ceil(p.w*r),Math.ceil(p.h*r)]
function exact(c,p){
  const [css,[w,h]]=natural(p),on=c.width===w&&c.height===h
  c.style.width=on?css[0]+'px':'';c.style.height=on?css[1]+'px':''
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
  if(gesture&&gesture.type!=='pan'&&!gesture.grab){setTimeout(paintNext,120);return}
  let l
  for(const item of leaves){
    if(!item.near||item===seat||l&&Math.abs(l.i-(eye??idx))<=Math.abs(item.i-(eye??idx)))continue
    if(item.drawn!==item.p||Math.abs(item.ratio-ratioOf(item.p))>.01)l=item
  }
  if(!l){painting=false;return}
  const p=l.p
  const r=ratioOf(p)
  await bring(p).then(()=>prepare(p,r)).catch(console.error)
  if(l.p===p&&!p.away&&l.near&&l!==seat){
    const c=still(l,...pictureOf(p,r))
    tape.lay(l.el,p);c.scale(r,r);sheet(c,p);l.drawn=p;l.ratio=r;pinNear();F.evict(12,45e6)
  }
  requestAnimationFrame(paintNext)
}
// Setting the size empties a canvas and makes a new one of up to 100 MB, even if the size stays
function fitCanvas(c,w,h){
  if(c.width===w&&c.height===h)return
  c.width=w;c.height=h;if(c===base)onPaper=null
}
function layout(){
  if(board()){
    const d=devicePixelRatio
    if(paper.parentNode!==stage)stage.append(paper)
    for(const c of [base,live]){fitCanvas(c,Math.round(stage.clientWidth*d),Math.round(stage.clientHeight*d));c.style.width=c.width/d+'px';c.style.height=c.height/d+'px'}
    camera(view.x,view.y);draw();return
  }
  const p=pg(),w=pageWidth(p),l=leaves[idx]
  scale=w/p.w;ratio=ratioOf(p)
  spreadOut()
  // Strips that hide answers were laid on this page before, and they stay on top of the paper
  if(seat!==l){l.el.insertBefore(paper,l.el.querySelector('.tapes'));seat=l}
  draft=null
  for(const c of [base,live]){fitCanvas(c,...pictureOf(p,ratio));exact(c,p)}
  for(const q of leaves)if(q.still)exact(q.still,q.p)
  sized(Math.round(zoom*100)+'%')
  if(!selected&&l.drawn===p&&l.still.width===base.width&&l.still.height===base.height){
    const c=ctx(base);c.setTransform(1,0,0,1,0,0);c.drawImage(l.still,0,0);onPaper=showing();whole=p;stickTapes();overlay()
  }else draw()
  l.drawn=null;refresh(120);sharpenSoon();mini.move()
}
let sharpPdfTimer=0
function sharpenSoon(){
  clearTimeout(sharpPdfTimer)
  if(!book||board())return
  const p=pg();if(!p||p.away)return
  // Pictures were read just as large as they were needed before
  if(coarse(p,ratio)){const r=ratio;prepare(p,r).then(()=>{if(pg()===p&&!board()&&ratio===r){onPaper=whole=null;if(!gesture||gesture.type==='pan')draw()}}).catch(console.error)}
  if(!p.pdf||!p.num||p.w*ratio<=1700)return
  const want=p.w*ratio,b=book
  sharpPdfTimer=setTimeout(()=>{
    if(book!==b||board()||pg()!==p||gesture&&gesture.type!=='pan')return
    F.loadPdfSharp(p,want).then(ok=>{if(!ok||book!==b||board()||pg()!==p)return
      // The same page as far as the book goes, so say that all of it is to be drawn
      onPaper=whole=null;if(!gesture||gesture.type==='pan')draw()}).catch(()=>{})
  },180)
}
const leafAt=y=>leaves.find(l=>l.el.getBoundingClientRect().bottom+9>y)||leaves.at(-1)
// Change the layout but keep the same spot of the same page under (cx,cy)
// WebKit scrolls by whole pixels only. So that this does not add up over the many steps of a pinch, the spot is kept
// from one step to the next for as long as nothing else has moved the page.
let spot=null
function anchored(change,cx,cy){
  if(!wheelScroll?.added)wheelScroll=null
  const s=stage.getBoundingClientRect(),near=cx!==undefined&&spot;cx??=s.left+s.width/2;cy??=s.top+s.height/2
  const middle=centred()||!fits(),same=near&&spot.cx===cx&&spot.cy===cy&&spot.left===stage.scrollLeft&&spot.top===stage.scrollTop&&leaves.includes(spot.l)
  const l=same?spot.l:leafAt(cy),a=l.el.getBoundingClientRect();let x=same?spot.x:(cx-a.left)/(a.width||1);const y=same?spot.y:(cy-a.top)/(a.height||1)
  change()
  const b=l.el.getBoundingClientRect();stage.scrollBy(Math.round(b.left+x*b.width-cx),Math.round(b.top+y*b.height-cy))
  // A page in the middle stays there, and one that fits again after zooming out goes back to it
  if(middle&&fits()){centreAcross();const c=l.el.getBoundingClientRect();x=(cx-c.left)/(c.width||1)}
  spot={l,x,y,cx,cy,left:stage.scrollLeft,top:stage.scrollTop};if(heldAt)heldAt={...heldAt,left:stage.scrollLeft,top:stage.scrollTop}
}
// While a page full of ink changes its size, step after step, its picture is only stretched. It is drawn sharply once
// the size stays. Until then ink still goes where the pen is, as it is measured against the picture.
let smooths=0
function relayout(){
  clearTimeout(smooths);slicing++
  if(cost<6||!onPaper||onPaper.key!==setting(pg())||seat!==leaves[idx])return layout()
  const w=pageWidth();scale=w/pg().w;spreadOut();sized(Math.round(zoom*100)+'%')
  for(const c of [base,live,...leaves.map(l=>l.still)])if(c)exact(c,c===base||c===live?pg():c.parentNode.leaf.p)
  overlay();smooths=setTimeout(resettle,140)
}
function resettle(){
  if(gesture&&gesture.type!=='pan')return void(smooths=setTimeout(resettle,140))
  if(!book||!seat||board())return
  const l=seat,p=pg();if(cost<slow||selected||l!==leaves[idx]||l.p!==p||p.away)return layout()
  const r=ratioOf(p),[w,h]=pictureOf(p,r),was=rev,z=zoom,c=still(l,w,h);l.drawn=null
  piecewise(c,w,h,(x,y,a,b)=>fix(c,p,r,{x:x/r,y:y/r,w:a/r,h:b/r}),()=>{
    if(book&&!board()&&seat===l&&l===leaves[idx]&&l.p===p&&!p.away&&rev===was&&zoom===z&&!selected&&!(gesture&&gesture.type!=='pan'))return true
    if(book&&seat&&!board()){clearTimeout(smooths);smooths=setTimeout(resettle,140)}
  },()=>{l.drawn=p;l.ratio=r;layout()})
}
function resize(){if(gesture?.type==='space')endGesture(true);if(board())layout();else if(book&&seat)anchored(relayout)}
let pivot=null
function magnify(v,cx,cy){
  arrive()
  if(board()){
    const r=stage.getBoundingClientRect(),dx=(cx??r.left+r.width/2)-r.left,dy=(cy??r.top+r.height/2)-r.top,z=clamp(v,farthest,8)
    // The view keeps to whole pixels. Over many steps round one spot that would add up, so the spot is remembered exactly
    const same=pivot&&pivot.dx===dx&&pivot.dy===dy&&pivot.z===zoom&&pivot.vx===view.x&&pivot.vy===view.y&&pivot.p===pg(),x=same?pivot.x:view.x+dx/zoom,y=same?pivot.y:view.y+dy/zoom
    camera(x-dx/z,y-dy/z,z);pivot={dx,dy,x,y,z:zoom,vx:view.x,vy:view.y,p:pg()};return
  }
  anchored(()=>{zoom=clamp(v,leastPage,4);relayout()},cx,cy);placeSoon()
}
function current(){
  for(const el of all('#pages button.on'))el.classList.remove('on')
  const el=$('#pg'+idx)?.parentElement;el?.classList.add('on');el?.scrollIntoView({block:'nearest'})
}
// The page being edited, with its pictures
async function have(seq){const p=pg(),was=p.away;await bring(p);await prepare(p,ratioOf(p));if(seq===token){if(was){pinNear();controls()}draw();mini.change()}}
// Edit another page without moving the view
function activate(i){
  if(i===idx||!leaves[i])return
  const seq=++token,had=selected||construction
  close();stash()
  idx=book.index=i;selected=null;construction='';picks=[];rotate=false
  if(had){hint('');controls()}
  pinNear();layout();current();reader.follow()
  settle();if(!loaded(pg()))have(seq)
  clearTimeout(indexTimer);indexTimer=setTimeout(dirty,700,false)
}
// The page in the middle of the view becomes the current one while scrolling
// Pages that only roll past are not made ready for writing: that copies each of them to the graphics chip, which keeps
// hundreds of megabytes of them. It waits until the paper is slow or rests; the pen takes the page it comes down on anyway.
let eye=null,rolled={top:0,at:0},rests=0
function rolling(){
  const now=performance.now(),top=stage.scrollTop,ms=now-rolled.at,fast=ms<120&&Math.abs(top-rolled.top)/Math.max(ms,8)>.9
  rolled={top,at:now};return fast
}
function look(){
  looking=0
  // Moving the canvases to another page takes a moment, so that waits until the paper is let go
  if(inHand())return
  if(!book||!seat||busy||covered()||sorter.busy()||gesture&&gesture.type!=='pan')return
  const s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect()
  if(a.top>=s.top-1&&a.bottom<=s.bottom+1)return
  if((selected||construction)&&a.bottom>s.top+40&&a.top<s.bottom-40)return
  const i=leafAt(s.top+s.height/2).i;eye=i;clearTimeout(rests)
  if(rolling()){rests=setTimeout(lookSoon,140);return}
  eye=null;activate(i)
}
// Only a downward input may extend the book. Opening, zooming and following a
// slide can also scroll to the bottom. Keep the paper under the pen in place.
function extendAtEnd(motion){
  if(motion.added||!book||board()||busy||covered()||!shelfEl.hidden||!app.grow||sorter.busy()||pinch||gesture&&gesture!==motion)return
  if(!stage.clientHeight||stage.scrollHeight-stage.clientHeight-stage.scrollTop>2||book.pages.length>=800)return
  // An empty page at the end will do, and reading a PDF to its end is no reason to add to it
  const last=book.pages.at(-1);if(last.away||last.bg||!last.objs.length)return
  motion.added=true
  const page=notePage(last)
  // A large wheel step can reach the end before look() updates the current page.
  record();history.at(-1).idx=book.pages.length-1
  book.pages.push(page);syncLeaves();pages()
  touched.add(page);dirty(false)
}
// A trackpad may send many wheel events, including momentum, for one swipe.
let wheelScroll=null
const lookSoon=()=>{looking||=requestAnimationFrame(look)}
stage.onscroll=()=>{
  // What is being dragged stays under the pointer
  if(gesture?.grab&&!board()){carry(gesture);overlay()}
  lookSoon();mini.move()
  if(wheelScroll&&performance.now()<wheelScroll.until&&stage.scrollTop>wheelScroll.top)extendAtEnd(wheelScroll)
}
function thumb(i){
  let t=$('#pg'+i),p=book.pages[i];if(!t||!p)return
  const paint=(q=p)=>{
    if(book.pages[i]!==p||!t.isConnected)return
    // Only what changed since the picture was made is drawn again
    const now={key:[p.paper,p.rule||1,p.w,p.h,p.bg].join(),bg:p.bg&&F.img(p.bg)||null,list:[...q.objs],pics:pictures(q.objs,F.img)},was=t.width===260&&t.seen
    const taped=q.objs.some(o=>o.kind==='tape'),areas=was&&!taped&&!t.taped&&was.key===now.key&&was.bg===now.bg?differences(was,now,{x:0,y:0,w:p.w,h:p.h}):null,c=t.getContext('2d'),k=260/p.w
    if(areas)for(const a of areas)fix(c,q,k,a)
    else{t.width=260;t.height=260*p.h/p.w;c.scale(k,k);sheet(c,q);shut(c,q,true)}
    t.seen=now;t.taped=taped;F.evict()
  }
  if(p.away)F.peek(book,p).then(q=>F.inSmall(q,260,()=>paint(q))).catch(console.error)
  else if(!loaded(p))F.inSmall(p,260,()=>paint()).catch(console.error)
  else paint()
}
// Those that come into sight are drawn one after the other between frames, so scrolling through a long book never waits
// for them. One that has left again before its turn is not drawn at all.
const awaited=new Set();let drawingThumbs=false
function thumbsAtLeisure(){
  if(drawingThumbs||!awaited.size)return
  drawingThumbs=true;(window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),16)))(left=>{
    drawingThumbs=false
    do{const t=awaited.values().next().value;if(!t)break;awaited.delete(t);if(t.isConnected)thumb(+t.dataset.idx)}while(left.timeRemaining()>6)
    thumbsAtLeisure()
  },{timeout:250})
}
// Pictures far out of sight are let go
const watcher=new IntersectionObserver(entries=>{for(const e of entries){
  const t=e.target;if(!t.isConnected)continue
  if(e.isIntersecting){awaited.add(t);thumbsAtLeisure()}else if(awaited.delete(t));else if(t.width>130){const h=Math.round(130*t.height/t.width);t.width=130;t.height=h}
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
  all('#pages canvas').forEach(t=>watcher.observe(t))
  $('#pg'+idx).parentElement.scrollIntoView({block:'nearest'})
}
// After a click in the list of pages, Delete is about that page, until something else is touched
let held=false
function holdPage(v){held=v&&(simple()?leafing():!document.body.classList.contains('closed'));$('#pages').classList.toggle('held',held)}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside'))holdPage(false)},true)
// Add, move or remove pages while the page being read stays where it is on screen
function rearrange(change){
  const p=pg(),top=seat.el.getBoundingClientRect().top,y=$('#pages').scrollTop
  record();change(book.pages);if(!book.pages.length)book.pages.push(notePage(p))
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
const sorter=reorder($('#pages'),$('aside'),{label:'Thả để xóa',ready:()=>!busy&&!gesture&&!covered(),
  lifted(){close();holdPage(false)},move(a,b){rearrange(all=>all.splice(b,0,...all.splice(a,1)))},remove:removePage})
async function show(i,reset=true){
  const seq=++token
  stash();clearTimeout(indexTimer);glide=0;wheelScroll=null;hauling=null
  idx=clamp(i,0,book.pages.length-1);book.index=idx;selected=null;construction='';picks=[];hint('')
  if(board()){
    dress();cursor();flags(true)
    for(const l of leaves){nearby.unobserve(l.el);l.el.remove()}
    leaves=[];seat=whole=null;aside=0;keepCamera();pages();controls();layout()
    // Measured while the view was changing, the size may be that of a moment
    requestAnimationFrame(()=>{if(seq===token&&board()&&base.width!==Math.round(stage.clientWidth*devicePixelRatio))resize()});return
  }
  syncLeaves();pinNear();pages();flags();controls();layout();reader.follow()
  if(reset){
    const top=leaves[idx].el.getBoundingClientRect().top-stage.getBoundingClientRect().top
    stage.scrollBy(0,top-parseFloat(getComputedStyle($('#spacer')).paddingTop))
  }
  settle();await have(seq)
}
// ---- Two books side by side, see split.js
const halves=pane?{on:false,id:null,active:false,kept:async()=>({ok:true,still:true}),tell(){},close(){},fold(){},show(){},aim(){}}:splitter($('#desk'),{calm,moved(){noted()},pushed:gone=>pushed(gone).catch(sorry),changed(){if(!book)return;noted();/* what stays on the screen is what opens next time */if(!halves.on)F.touch(book).catch(console.error);if(book.slides)reader.mount(book);showTabs();view2();lit()},said:heard})
// Books that stand side by side belong together: their tabs are joined, and choosing one brings both back. Any
// other tab is shown alone meanwhile.
let pairs=[]
const pairOf=id=>pairs.find(p=>p.main===id||p.id===id)
function noted(){
  if(pane)return
  const p=halves.on&&pairOf(book.id);if(p){p.side=halves.side;p.part=halves.part}
  keepPairs(pairs,p?p.main:null)
}
// The book in the frame must be let go before this window may open it
async function dissolve(p){if(halves.id===p.id)await halves.close();pairs=pairs.filter(q=>q!==p);showTabs()}
async function bringBack(p,id=p.main){
  await goTab(p.main);if(book.id!==p.main)return
  const at=!halves.on&&!board()&&tabs.find(t=>t.id===p.main)?.at
  rooms.delete(p.id);await halves.open(p.id,p.side,p.part);halves.tell({tools:tooling()})
  // It was laid out for the whole window first, where a page is wider and may not reach as far
  if(at&&book.id===p.main&&at.zoom===zoom&&idx===at.i){resize();comeTo(at)}
  // Something else was chosen in the meantime
  if(pairOf(book.id)!==p)return halves.fold()
  if(id===p.id){halves.active=true;halves.tell({active:true});halves.focus();lit()}
}
const sorry=e=>{console.error(e);toast(e.message,4500)}
// The bar stands in the half that is being used. The tools in it are the same for both.
function lit(){
  const away=pane?!awakeHere:halves.active;document.body.classList.toggle('elsewhere',away);if(away)float.set(false);else{if(simple()&&book){float.seat();highlight(true)}}
  if(!pane){status(said,halves.active?theirStatus:'');lightLeaves()}
}
let awakeHere=false,theirStatus='',theirGround='',deaf=false
function wakeHere(){
  if(pane){if(!awakeHere){awakeHere=true;tell({active:true});lit()}}
  else if(halves.active){halves.active=false;halves.tell({active:false});lit()}
}
document.addEventListener('pointerdown',e=>{if(pane||halves.on&&e.target.closest('main')){window.focus();wakeHere()}},true)
const tell=pane?guestLine(async m=>{
  if(m.tools)take(m.tools)
  if('active' in m){awakeHere=m.active;if(!m.active&&gesture?.type!=='ink'&&selected)letGo();lit()}
  if(m.title){book.title=m.title;dirty(false)}
  if(m.face!==undefined&&board())wearGround(m.face)
  if(m.open){if(!tabs.some(t=>t.id===m.open))tabs.push({id:m.open,at:placeOf(m.open)});try{await goTab(m.open)}catch(e){sorry(e)}tabs=tabs.filter(t=>t.id===book.id);tell({opened:book.id})}
  if(m.do)command(m.do).catch(sorry)
  if(m.zoom)zoomHere(m.zoom)
  if('hand' in m)theirHand(m.hand)
  if(m.pinch)pinchHere(...m.pinch)
  if(m.release){if(gesture)endGesture();tell({released:await allKept()})}
  if(m.keep){const at=rev,was=saved===rev,ok=await allKept();tell({kept:{ok,still:was&&rev===at}})}
}):m=>halves.tell(m)
function heard(m){
  if(m.tools)take(m.tools)
  if(m.active){halves.active=true;close();if(selected)letGo();lit()}
  if(m.status){theirStatus=m.status;status(said,theirStatus)}
  if(m.step)step(m.step,halves.id)
  if(m.nth)nthTab(m.nth)
  if(m.zoom)zoomKey(m.zoom,true)
  if('hand' in m)theirHand(m.hand)
  if('tuck' in m)tuck(m.tuck)
  if(m.files)openFiles(m.files)
  if('ground' in m){theirGround=m.ground;hang()}
  if(m.half){theirHalf=m.half;lightLeaves()}
  if(m.do)command(m.do,m.do==='openTab'||m.do==='library'?$('#openTab'):null).catch(sorry)
}
// Zoom keys are about what lies below the pointer, as the wheel is: the PDF, this half or the other one. The window with
// the tabs decides, for only it sees both halves. With the pointer over neither it is the half that is being used.
function zoomKey(k,theirs=halves.active){
  if(halves.on&&($('#pane').matches(':hover')||theirs&&!$('#desk>main').matches(':hover')))halves.tell({zoom:k});else zoomHere(k)
}
function zoomHere(k){
  if(!gesture&&!busy&&!covered()&&shelfEl.hidden)command(reader.over()?{plus:'refIn',minus:'refOut',fit:'refFit'}[k]:k).catch(sorry)
}
function pinchHere(x,y,k){
  const el=document.elementFromPoint(x,y);if(!el||gesture||busy||covered()||!shelfEl.hidden)return
  if(el.closest('#reference'))reader.grow(k,x,y);else if(stage.contains(el))magnify(zoom*k,x,y)
}
// The same pens, colours and looks in both halves
// They are sent along, because what one half has just stored may not have reached the other
const common=[prefsKey,'so-toan:theme:v1','so-toan:simple:v1',appKey],tooling=()=>({mode,kept:common.map(k=>localStorage.getItem(k))})
function share(){if(!deaf&&(pane||halves.on))tell({tools:tooling()})}
function take({mode:m,kept}){
  const quick=fast;deaf=true
  try{
    common.forEach((k,i)=>{if(typeof kept?.[i]==='string')localStorage.setItem(k,kept[i])})
    ;({color,marker,size,nibSize,flair,leadColor,leadSize,lead,sound,volume,amp,hand,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,tapping,dialing,zoomDial,waveBack,penAfter,merging,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe}=penPreferences())
    app=recallApp();theme=recall();wear(theme);const {on,...at}=recallFloat();Object.assign(float.at,at)
    if(fast!==quick)lowLatency()
    hang()
    const known=modes.includes(m)||m==='space'&&!!book&&!board()
    // In the middle of a stroke the tool stays; it changes once that is done, see catchUp
    if(!book||gesture){if(gesture&&known)theirTool=m;else if(known)mode=m;return}
    if(known&&m!==mode)setMode(m);else{controls();cursor()}
    float.seat()
  }finally{queueMicrotask(()=>deaf=false)}
}
// Show a book: where it is already, or in the half that is being used
async function reach(id){
  const p=pairOf(id)
  if(halves.on&&id===halves.id){halves.active=true;halves.tell({active:true});halves.focus();return lit()}
  if(halves.on&&id===book.id)return wakeHere()
  if(!p)return goTab(id)
  if(innerWidth>=640)return bringBack(p,id)
  // Too narrow for both
  if(id===halves.id)await halves.close()
  return goTab(id)
}
// The same as pressing that tab
function nthTab(n){const t=tabs[n-1];if(t&&!gesture&&!sorter.busy())command('tab-'+t.id).catch(sorry)}
function step(by,from=turning?wanted:book.id){
  const i=tabs.findIndex(t=>t.id===from),n=tabs.length;if(n>1)command('tab-'+tabs[(i+by+n)%n].id).catch(sorry)
}
const roomForTwo=()=>innerWidth>=640||void toast('Cửa sổ hơi hẹp để chia đôi, hãy kéo rộng ra',3000)
async function beside(id,side){
  if(!roomForTwo())return
  for(const q of [pairOf(id),pairOf(book.id)])if(q)await dissolve(q)
  const p={main:book.id,id,side,part:.5};pairs.push(p);rooms.delete(id)
  try{await halves.open(id,side,.5)}catch(e){pairs=pairs.filter(q=>q!==p);showTabs();throw e}
  halves.tell({tools:tooling()});if(pairOf(book.id)!==p)halves.fold()
}
// Another book takes the place of one of the two
async function replace(id,at){
  const p=pairOf(book.id),q=pairOf(id);if(q)await dissolve(q)
  if(at===halves.side){const was=p.id;p.id=id;rooms.delete(id);try{await halves.open(id)}catch(e){p.id=was;throw e}}
  else{p.main=id;wakeHere();await goTab(id)}
  showTabs()
}
// The only open book was dragged to a half: beside it comes the one read last, or a new one if there is no other
async function company(side){
  if(!roomForTwo())return
  let b=(await F.books()).find(b=>b.id!==book.id);const old=!!b
  if(!old)await F.save(b=fresh('Sổ mới',[blank()]))
  if(!tabs.some(t=>t.id===b.id))tabs.push({id:b.id,title:b.title,board:b.board})
  await beside(b.id,side);toast((old?'Đã mở bên cạnh: ':'Đã tạo sổ mới bên cạnh: ')+b.title,3400)
}
// What letting go of a tab over a half would do, if anything
function dropping(id,at){
  if(!halves.on){
    if(id!==book.id)return ()=>beside(id,at)
    const i=tabs.findIndex(t=>t.id===id),near=[...tabs.slice(i+1),...tabs.slice(0,i).reverse()],other=near.find(t=>!pairOf(t.id))||near[0],away=at==='left'?'right':'left';return other?()=>beside(other.id,away):()=>company(away)
  }
  if(id===halves.id||id===book.id)return (id===halves.id)===(at!==halves.side)&&(async()=>halves.flip())
  return ()=>replace(id,at)
}
// The line pushed all the way to an edge closes the half that it was pushed over
async function pushed(gone){
  const p=pairOf(book.id);if(!p)return
  const left=gone===halves.side?null:p.id;await dissolve(p);if(left)await goTab(left)
}
// As it was when the app was closed
let laidBy=false
function resume(){closeShelf();if(laidBy&&!halves.on)bookInPlace();laidBy=false}
async function bookInPlace(){const p=pairOf(book.id);if(p&&innerWidth>=640)await bringBack(p).catch(sorry)}
// ---- Open books, one tab each
const tabsKey='so-toan-tabs'
let tabs=[],wanted=null,turning=null
// The books used last stay in memory with their undo steps. The others are read from the disk again.
// In the second half none do: the other half may change them in the meantime.
const rooms=new Map(),awake=pane?0:3
const strip=tabStrip($('#strip'),{icon:ico,escape,rename,
  reorder(ids,moved){
    if(!ids)return showTabs()
    tabs.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
    // Within the shared tab the sides change places
    const p=pairOf(moved),i=p&&ids.indexOf(p.id),j=p&&ids.indexOf(p.main)
    if(p&&Math.abs(i-j)===1&&(i<j)!==(p.side==='left')){if(halves.on&&halves.id===p.id)return halves.flip();p.side=p.side==='left'?'right':'left';p.part=1-p.part}
    // Pulled apart they are two books again
    if(p&&Math.abs(i-j)>1)return void dissolve(p).catch(sorry)
    showTabs(moved)
  },
  pulled:{over(id,x,y){const at=id&&halves.aim(x,y);halves.show(at&&dropping(id,at)?at:null);return at},drop:(id,at)=>{const go=dropping(id,at);if(go&&!busy&&!gesture)go().catch(sorry)}},shut:id=>command('shut-'+id)})
function showTabs(anchor=book.id){
  // Two notebooks side by side share one tab, in the order in which they stand
  if(pane)return
  pairs=pairs.filter(p=>[p.id,p.main].every(id=>tabs.some(t=>t.id===id)))
  for(const p of pairs){
    const g=tabs.find(t=>t.id===p.id),me=tabs.find(t=>t.id===p.main),[stay,move]=anchor===g.id?[g,me]:[me,g];tabs=tabs.filter(t=>t!==move);const i=tabs.indexOf(stay);tabs.splice((move===g)===(p.side==='left')?i:i+1,0,move)
  }
  noted()
  strip(tabs,book.id,id=>{const p=pairOf(id);return !p?'':id===p.id?p.side:p.side==='left'?'right':'left'},halves.on?halves.id:null);update()
  try{localStorage.setItem(tabsKey,JSON.stringify(tabs.map(t=>t.id)))}catch{}
}
// The name is typed right on the tab
function rename(){
  const tab=$('.tab.on');tab.scrollIntoView({block:'nearest',inline:'nearest'});const r=tab.getBoundingClientRect()
  Object.assign(title.style,{left:r.left+28+'px',top:r.top+3+'px',width:Math.max(110,r.width-58)+'px'})
  title.value=book.title;title.hidden=false;title.focus();title.select()
}
// Where a notebook is being read, relative to its page. A board keeps that itself. It is written down too, so that the
// tabs come back as they were when the app is opened again, in both halves.
const placesKey='so-toan-places',places=()=>{try{return JSON.parse(localStorage.getItem(placesKey))||{}}catch{return {}}}
function placeOf(id){
  const a=places()[id];return a&&Number.isInteger(a.i)&&a.i>=0&&[a.zoom,a.x,a.y].every(Number.isFinite)?{...a,zoom:clamp(a.zoom,leastPage,4)}:null
}
let placing
function placeSoon(){clearTimeout(placing);placing=setTimeout(keepPlace,400)}
function keepPlace(){
  clearTimeout(placing);const t=tabs.find(t=>t.id===book?.id),s=stage.getBoundingClientRect(),a=seat?.el.getBoundingClientRect();if(!t)return
  t.at=board()||!a?.width||!s.width?null:{i:idx,zoom,x:(s.left-a.left)/a.width,y:(s.top-a.top)/a.height}
  const all=places();delete all[t.id];if(t.at)all[t.id]=t.at
  try{localStorage.setItem(placesKey,JSON.stringify(Object.fromEntries(Object.entries(all).slice(-60))))}catch{}
}
addEventListener('pagehide',keepPlace)
stage.addEventListener('scroll',placeSoon,{passive:true})
function comeTo(at){
  if(leaves[at.i]&&seat!==leaves[at.i])return
  const s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect();stage.scrollBy(Math.round(a.left-s.left+at.x*a.width),Math.round(a.top-s.top+at.y*a.height))
}
// Remember what is on screen, relative to the page being read
function park(){
  keepPlace()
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
// The tab that was closed last comes back
let shutTabs=[]
async function reopen(){
  const all=await F.books();let id
  while((id=shutTabs.pop())&&(tabs.some(t=>t.id===id)||!all.some(b=>b.id===id)));
  if(id)await reach(id);else toast('Không có tab nào vừa đóng',1800)
}
async function closeTab(id){
  const i=tabs.findIndex(t=>t.id===id),p=pairOf(id);if(i<0||tabs.length<2)return
  const next=p?p.id===id?p.main:p.id:(tabs[i+1]||tabs[i-1]).id;if(p)await dissolve(p)
  // Its partner stays, or its neighbour comes
  if(id===book.id)await reach(next)
  if(id===book.id)return
  tabs=tabs.filter(t=>t.id!==id);rooms.delete(id);shutTabs=[...shutTabs.filter(q=>q!==id),id].slice(-20);showTabs()
  if(!shutBefore)toast('Đã đóng tab. Sổ vẫn còn trên máy. Mở lại: '+keys('Ctrl + Shift + T'),3500);shutBefore=true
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
  // A book that does not belong beside the one in the frame is shown alone
  if(halves.on&&pairOf(b.id)?.id!==halves.id)halves.fold()
  const room=rooms.get(b.id);rooms.delete(b.id)
  let tab=tabs.find(t=>t.id===b.id);if(!tab)tabs.push(tab={id:b.id})
  touched=new Set();book=b;tab.title=b.title;tab.board=!!b.pages[0].board;doomed=aimed=null;holdPage(false);showTabs()
  glows.forEach(douse);whole=null;for(const l of leaves)shed(l)
  tape.liftAll(false);tape.lay(paper,{objs:[]})
  const at=tab.board?null:tab.at
  title.value=b.title;history=room?.history||[];future=room?.future||[];historyUI();zoom=at?.zoom||1
  idx=clamp(at?.i??b.index??0,0,b.pages.length-1);view={x:0,y:0};shown=null;clearTimeout(camTimer)
  if(board()&&Array.isArray(pg().cam)&&pg().cam.length===3&&pg().cam.every(Number.isFinite)){const [x,y,z]=pg().cam;view={x,y};zoom=clamp(z,farthest,8)}
  if(board()&&mode==='space')mode=writer
  document.body.classList.toggle('board',board());dress();bars();cursor();reader.mount(book)
  const shownAll=show(idx,!at)
  if(!at&&!board())centreAcross()
  if(at)comeTo(at)
  await shownAll
  if(stored&&!room)F.tidy(b).catch(console.error)
  // A long notebook from before is written page by page once
  if(stored&&(b.split||b.pages.length<=20)){await F.touch(b);if(rev===saved)status('✓  Đã lưu trên máy')}else{dirty();await flush()}
}
function fresh(name,pages){return {id:F.uid(),title:name,pages,index:0}}
function insert(o){
  record();list().push(...parts(o));setMode(selected?holding():'select',o);changed()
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
    setMode(holding(),o);changed();return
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
  selected=structuredClone(selected);unsettle(parts(selected));parts(selected).forEach((o,i)=>{list()[at.get(old[i])]=o;if(born.has(old[i]))born.set(o,born.get(old[i]));if(o.kind==='tape')tape.lift(o,tape.lifted(old[i]))})
  return selected
}
// Holding the key of a tool borrows it: letting go brings the last tool back. What is selected stays selected,
// whether it was before or has been chosen meanwhile, until a press beside it.
// A short press changes the tool for good.
const toolKeys={b:'pen',f:'fountain',e:'erase',v:'select',h:'pan',l:'line',m:'marker',p:'pencil',c:'tape'},brief=250
let borrowed=null,due=null,theirTool=''
// While the key of the hand is down the page is held: it follows the pointer without any button
let leash=null,lately=null
function haul(e){
  stirred=performance.now()
  if(e.pointerType==='touch')return
  lately={x:e.clientX,y:e.clientY}
  if(!leash)return
  if(mode!=='pan'||gesture||e.buttons||covered()){leash.x=null;return}
  const h=leash,{clientX:x,clientY:y}=e,pdf=reader.covers(x,y)
  // The hand moves what it is over. From the PDF to the notes, or back, it takes hold anew
  if(h.x!=null&&h.pdf!==undefined&&h.pdf!==pdf){h.x=null;h.at=null}
  h.pdf=pdf
  if(h.x!=null&&pdf){
    reader.push(h.x-x,h.y-y);h.far+=Math.hypot(x-h.x,y-h.y);if(borrowed&&h.far>10)borrowed.used=true
  }else if(h.x!=null){
    glide=0;flight.now=null
    // Counted from where the paper should be, as rounding every small step would let it slip under the pointer
    const is=board()?[view.x,view.y]:[stage.scrollLeft,stage.scrollTop],from=hauling||(h.at&&Math.hypot(h.at[0]-is[0],h.at[1]-is[1])*(board()?scale:1)<1.5?h.at:is),k=board()?scale:1
    h.at=[upright()?is[0]:from[0]+(h.x-x)/k,from[1]+(h.y-y)/k];haulTo(...h.at);h.far+=Math.hypot(x-h.x,y-h.y)
    if(h.y>y&&h.far>10)extendAtEnd(h)
    // A short press still picks the hand for good, even if the mouse trembles
    if(borrowed&&h.far>10)borrowed.used=true
  }
  h.x=x;h.y=y
}
document.addEventListener('pointermove',haul);document.documentElement.addEventListener('pointerleave',()=>{lately=null;if(leash)leash.x=null})
function borrow(id,code,at){
  if(id===mode)return command(id)
  const back=borrowed?.back||{mode,selected,since,writer}
  command(id);if(id==='pan'&&back.selected)setMode(id,back.selected)
  borrowed={code,at,back}
}
function giveBack(){
  if(!borrowed)return
  // What is being drawn or erased is finished first
  if(gesture){borrowed.over=true;return}
  const {back}=borrowed,here=new Set(list()),o=selected||(mode==='select'?null:back.selected);borrowed=null
  if(writer!==back.writer){writer=back.writer;savePen()}
  const kept=o&&parts(o).every(q=>here.has(q))?o:null
  // The eraser and the laser cannot hold a selection, so then the selection tool stays
  setMode(kept&&!inks(back.mode)?'select':back.mode,kept);since=back.since
}
// Keys that were pressed or let go during a gesture count once it is over
function catchUp(){
  if(gesture)return
  if(borrowed?.over)giveBack()
  if(theirTool){const m=theirTool;theirTool='';if(m!==mode)setMode(m)}
  if(due){const d=due;due=null;borrow(...d)}
}
// What the selection tool holds once it has chosen something: the pen again if that is wanted. A tool borrowed with
// its key goes back by itself.
const chooser=()=>mode==='select'&&penAfter&&!borrowed?writer:holding()
// Drop the selection; a tool that writes stays in the hand
const letGo=()=>setMode(selected&&inks(mode)?mode:writer)
function setMode(m,o=null){
  if(m!==mode)borrowed=null
  // The last 30 seconds are counted back from when the eraser is picked up, not from every touch
  if(m==='erase'&&mode!=='erase')since=Date.now()-30000
  // Known before it is stored, as storing also tells the other half which tool is in the hand
  const other=m!==mode;mode=m
  if(writes(m)&&m!==writer){writer=m;savePen()}
  else if(other)queueMicrotask(share)
  selected=o;rotate=false;construction='';picks=[];doomed=null;hint('')
  controls();cursor();draw();prime()
}
// What the first stroke with a tool would otherwise wait for is made in quiet moments: the sound of the paper, the
// grains of the pencil and the chalk of this colour
let priming=0
const atLeisure=window.requestIdleCallback?f=>requestIdleCallback(f):f=>setTimeout(f,80)
function prime(){
  const turn=++priming;let heard=false
  atLeisure(function next(){
    if(turn!==priming||!book)return
    if(gesture||performance.now()-stirred<200)return void setTimeout(()=>atLeisure(next),250)
    let more=false
    if(sound&&!heard){readySound();heard=more=true}
    else if(mode==='pencil')more=sharpen(base.getContext('2d'),lead/100,tone(leadColor),slate())
    else if(dark()&&inks(mode))stick(base.getContext('2d'),tinted())
    if(more)atLeisure(next)
  })
}
let gripped=''
const grips={move:'move',turn:'grab',rotate:'grab',point:'pointer',resize:'nwse-resize',strip:'pointer'}
function cursor(on=''){
  gripped=on
  const v=on?grips[on]:mode==='space'?'ns-resize':mode==='pan'?leash?'grabbing':'grab':mode==='select'?'default':mode==='tape'?'crosshair'
    :mode==='erase'?rubber==='part'?(dark()?feltRing:ring)(wipe):pointer(rubber==='trim'?'scissors':dark()?'felt':'eraser')
    :mode==='marker'?pointer('marker',tone(marker)):mode==='laser'?pointer('laser'):pointer(mode==='fountain'||mode==='pencil'?mode:'pen',tone(tinted()))
  stage.style.setProperty('--cursor',v)
}
// ---- The simple view: one floating bar with the tools used most
const float=floatBar($('#float'),dock,$('#writing'),{at:recallFloat(),lifted:close,placed:()=>{highlight(true);if(book&&!board()&&lies())resize()},avoid:()=>{
  if(!selected)return null
  const b=bounds(selected),r=(board()?stage:paper).getBoundingClientRect(),x=r.left+(b.x-view.x)*scale,y=r.top+(b.y-view.y)*scale;return {left:x,top:y,right:x+b.w*scale,bottom:y+b.h*scale}
}}),simple=()=>float.at.on||!!pane||halves.on
const adjustable=m=>inks(m)||m==='erase'||m==='tape'
function floating(){
  if(!simple())return
  const held=writes(mode)?mode:writer,pen=tools.find(t=>t[0]===held),inCase=float.at.look==='case',inks2={[held]:held==='pencil'?leadColor:color,marker,line:color}
  const tool=k=>{
    if(k==='marks'&&board())return btn('marks','map-pin','Dấu vị trí')+btn('home','locate-fixed','Về giữa bảng, 100%')
    if(k==='space')return board()?'':btn('space','unfold-vertical','Giãn dòng',false,mode==='space')
    if(k==='clearPage')return btn(...wipeAll())
    if(k==='upright')return btn('upright','move-vertical',lockName,false,upright())
    const id=k==='pen'?held:k,[,ic,n]=k==='pen'?pen:k==='marks'?[,board()?'map-pin':'bookmark',board()?'Dấu vị trí':'Dấu trang']:tools.find(t=>t[0]===k),col=inks2[id],real=inCase&&drawn(id)
    return `<button data-c="${id}" title="${n}" aria-label="${n}" class="${id===mode?'on':''} ${real?'gear':''}" ${id===mode?'aria-pressed="true"':''}>${real?thing(id==='erase'&&board()?'felt':id,col&&tone(col)):k==='line'?icon(chosen()):ico(ic)}${col&&!real?`<u style="background:${tone(col)}"></u>`:''}</button>`
  }
  $('#float .strip').innerHTML=`<button class="grip" title="Kéo để đổi chỗ. Phím mũi tên cũng được" aria-label="Kéo để đổi chỗ thanh công cụ">${ico('grip-vertical')}</button>`
    +kits.map(k=>k.filter(t=>float.at.tools.includes(t)).map(tool).join('')).filter(Boolean).join('<hr>')+'<hr>'+btn('undo','undo-2','Hoàn tác')+btn('redo','redo-2','Làm lại')+btn('more','ellipsis','Thêm công cụ')
  historyUI()
  $('#float .flare').hidden=!adjustable(mode)||!!selected||!$('#float .strip .on')
  // With something selected the panel shows what can be done with it
  document.body.classList.toggle('chosen',!!selected)
  if(float.open&&(!adjustable(mode)||selected))float.set(false)
}
// In the panel of a pen the other pens come first, and in that of lines all shapes
function choices(){
  if(!simple()||selected)return ''
  if(writes(mode))return `<div class="kinds3">${tools.filter(t=>writes(t[0])).map(([k,i,n])=>btn(k,i,n,true,k===mode)).join('')}</div>`+sep
  if(mode==='line')return `<div class="figures">${Object.entries(palette).filter(([k])=>k!=='text'&&!/^line-/.test(k)).map(([k,n])=>`<button data-c="fig-${k}" title="${n}" aria-label="${n}" class="${k===figure?'on':''}">${icon(k)}</button>`).join('')}</div>`+sep
  return ''
}
// The highlight slides from the last tool to the next, in the bar of either view
const slides=[glider(()=>$('#bar')),glider(()=>$('#float .strip'))]
function highlight(jump){for(const s of slides)s(jump)}
function setSimple(on){
  float.at.on=on;float.save();view2()
}
// Two halves are too narrow for the full view, so there the simple one is used whatever was chosen
function view2(){
  const on=simple(),top=!!book&&!board()&&stage.scrollTop<3;close();float.set(false);document.body.classList.remove('focus');document.body.classList.toggle('simple',on)
  $('#plain').hidden=halves.on;splitButton()
  if(!on)dock.style.left=dock.style.top=''
  hang()
  const b=$('#plain');b.innerHTML=ico(on?'panels-top-left':'feather');b.title=on?'Giao diện đầy đủ':'Giao diện đơn giản';b.setAttribute('aria-label',b.title)
  // At the very top one stays there, clear of the tabs
  if(book){controls();resize();if(top)stage.scrollTop=0;float.seat();highlight()}else update()
}
// In the simple view there is no bar for the tabs: they hang from the upper edge over the page, on a plate of the
// same make as the toolbar. A pencil case goes with wood, one of tin with metal.
const lidded=()=>simple()?42:0
function hang(){
  const {look,stuff,clear}=float.at,t=$('#tabs');t.dataset.lid=look==='case'?stuff==='tin'?'metal':'wood':look;t.style.setProperty('--clear',clear/100)
  // Each plate suits the half that it hangs over
  const mine=board()&&pg().ground||'',far=halves.on?theirGround:mine;all('.lid').forEach((l,i)=>{l.dataset.over=!halves.on||(i===0)===(halves.side==='right')?mine:far})
  lightLeaves()
  if(!simple()||look!=='glass')return
  all('#tabs .lid').forEach((l,i)=>{const w=l.offsetWidth,h=l.offsetHeight;if(w)grind('lid'+i,w,h,{radius:Math.min(20,h/2),rim:18,bend:36,frost:(1-clear/100)*8+1.2})})
}
{const o=new ResizeObserver(()=>hang());for(const e of all('#strip,#tabs .lid'))o.observe(e)}
// The buttons get smaller with the window; the plate stays under the tool in the hand
new ResizeObserver(()=>highlight(true)).observe($('#bar'))
// The open tab stays in sight when the bar gets narrower
new ResizeObserver(()=>{if(!$('.tab.moving'))$('.tab.on')?.scrollIntoView({block:'nearest',inline:'nearest'})}).observe($('#strip'))
// The pages of the simple view: a glass drawer that slides in from the left over the half in use. The toolbar steps
// aside with it.
const leafing=()=>document.body.classList.contains('leafing')
let theirHalf={}
function leaf(v=!leafing()){
  // With two halves the button above is about the one in use
  if(halves.active){halves.tell({do:'leaves'});halves.focus();return}
  if(board())v=false
  if(v===leafing())return
  float.set(false);if(v)placeLeaves();document.body.classList.toggle('leafing',v);lightLeaves()
  if(v){current();if(!calm())[...$('#pages').children].filter(b=>{const r=b.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}).slice(0,9).forEach((b,i)=>b.animate([{translate:'-26px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:440,delay:60+i*28,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))}
  else holdPage(false)
}
function lightLeaves(){
  const open=leafing()&&!board();if(pane)return tell({half:{board:board(),open}})
  const h=halves.active?theirHalf:{board:!!book&&board(),open},b=$('#leaves');b.hidden=!simple()||!!h.board;b.classList.toggle('on',!!h.open);b.setAttribute('aria-expanded',!!h.open)
}
// Beside a PDF it belongs to the half for writing
function placeLeaves(){
  if(!simple())return
  const el=$('aside'),m=$('main').getBoundingClientRect(),w=$('#writing').getBoundingClientRect();el.style.setProperty('--from',w.left-m.left+'px');el.style.setProperty('--down',w.top-m.top+'px')
  const h=Math.round(w.height-66);if(h>80&&innerWidth)grind('leaves-glass',190,h,{radius:24,rim:22,bend:42,frost:3.2})
}
new ResizeObserver(()=>{if(leafing())placeLeaves()}).observe($('main'))
// They draw back while something is written right below them
let tucked=0
function tuck(v){
  if(pane)return tell({tuck:v});clearTimeout(tucked)
  if(v)document.body.classList.add('tuck');else tucked=setTimeout(()=>document.body.classList.remove('tuck'),650)
}
// What has no button of its own in the bar in use, and what is needed now and then
const extra=[['shapes','shapes','Hình học'],['graph','chart-spline','Đồ thị'],['formula','sigma','Công thức'],['text','type','Chữ'],['img','image-plus','Ảnh'],['laser','mouse-pointer-click','Laser'],['tape','eye-off','Băng che'],['space','unfold-vertical','Giãn dòng'],['clearPage','brush-cleaning','Xóa hết']]
// The bars that float over the paper dissolve when the pen gets to them, so that one can write on below, and come back
// once it has rested there. Where they are is looked up once for each stroke.
let cold=0
function melt(g,e){
  if(!app.melt||!/^(ink|erase|figure|lasso)$/.test(g.type))return
  g.bars??=all('#float,#dock,#zoom,#mini').filter(el=>el.offsetWidth&&!el.closest('.elsewhere #float')).map(el=>[el,(el.id==='float'?el.firstElementChild:el).getBoundingClientRect()])
  const x=e.clientX,y=e.clientY,m=20
  for(const [el,r] of g.bars)if(x>r.left-m&&x<r.right+m&&y>r.top-m&&y<r.bottom+m){g.near=true;el.classList.add('melted')}
}
function freeze(){if(gesture?.near)cold=setTimeout(freeze,400);else for(const el of all('.melted'))el.classList.remove('melted')}
function moreMenu(el){
  const small=simple(),shown=small?extra:[...tools.filter(t=>!extra.some(q=>q[0]===t[0])),...extra].filter(t=>!app.bar.includes(t[0])),tiles=shown.filter(t=>t[0]!=='space'||!board())
  popup(el,'<div class="wide">'+(tiles.length?`<strong>${small?'Chèn':'Công cụ khác'}</strong><div class="tiles">`+tiles.map(v=>btn(...v,true,mode===v[0])).join('')+'</div>':'')
    +(small?'<div class="line"><span>Cỡ trang</span>'+row([['minus','minus','Thu nhỏ'],['fit','','100%',true],['plus','plus','Phóng to']])+'</div>':'')+'<div class="cells">'
    +(small?btn('upright','move-vertical','Khóa cuộn ngang',true,upright())+btn('mini','map-icon','Bản đồ nhỏ',true,app.mini):'')
    +(small?btn('paper','grid-2x2',board()?'Nền giấy':'Kiểu giấy',true)+(board()?btn('overview','scan','Xem toàn bảng',true)+btn('marks','map-pin','Dấu vị trí',true)+btn('home','locate-fixed','Về giữa bảng, 100%',true):btn('marks','bookmark','Dấu trang',true)+btn('add','plus','Thêm trang',true))+notesItem():'')+(small&&!board()&&book.pages.some(p=>p.pdf)?btn('findPdf','search','Tìm chữ trong PDF',true):'')
    +btn('smoothPage','pen-line','Làm mượt nét cũ',true)+(small||!app.bar.includes('import')?btn('import','file-up','Mở tệp',true):'')+(small||!app.bar.includes('export')?btn('export','download','Xuất',true):'')+(small||app.bar.includes('focus')?'':btn('focus','maximize-2','Trình chiếu',true))+btn('dress','sliders-horizontal','Chọn công cụ hiện ra',true)+'</div></div>')
}
// ---- The page of settings: everything that can be set, by subject. It lies over the app and takes no part in writing
let setupAt='general'
const seg=(name,all,on)=>`<div class="seg">${Object.entries(all).map(([k,n])=>`<button data-${name}="${k}" class="${k===String(on)?'on':''}">${Array.isArray(n)?n[0]:n}</button>`).join('')}</div>`
const opt=(name,say,control)=>`<div class="opt"><div><b>${name}</b>${say?`<small>${say}</small>`:''}</div>${control}</div>`
const pickOf=(name,ids,on)=>`<div class="picks">${ids.map(k=>{const [,ic,n]=k==='marks'?[,'bookmark','Dấu trang']:k==='upright'?[,'move-vertical','Khóa cuộn ngang']:[...tools,...extra,['focus','maximize-2','Trình chiếu'],['import','file-up','Mở tệp'],['export','download','Xuất']].find(t=>t[0]===k);return `<button data-${name}="${k}" class="${on.includes(k)?'on':''}" aria-pressed="${on.includes(k)}">${ico(ic)}<span>${n}</span></button>`}).join('')}</div>`
const beneath=()=>all('#tabs,header,#desk,#shelf')
function openSetup(at=setupAt){
  if(pane)return tell({do:'cat-'+at})
  const was=!setupEl.hidden;close();setupAt=at;setupEl.hidden=false;for(const e of beneath())e.inert=true
  fillSetup(true);if(!was){window.focus();appear($('#setup .card'))}
}
function closeSetup(){
  if(setupEl.hidden)return
  setupEl.hidden=true;$('#setup .card').innerHTML='';for(const e of beneath())e.inert=false
  if(halves.active&&shelfEl.hidden)halves.focus()
}
setupEl.addEventListener('pointerdown',e=>{if(e.target===setupEl)closeSetup()})
function fillSetup(anew=false){
  const y=anew?0:$('#setup .fields')?.scrollTop||0,page=pagesOfSetup[setupAt]
  $('#setup .card').innerHTML=`<div class="cats"><h2>Cài đặt</h2>${Object.entries(cats).map(([k,[i,n]])=>btn('cat-'+k,i,n,true,k===setupAt)).join('')}</div><div class="fields"><div class="head"><h3>${cats[setupAt][1]}</h3>${btn('setupClose','x','Đóng cài đặt')}</div>${page.html()}</div>`
  update();page.wire?.();$('#setup .fields').scrollTop=y
}
const every=(q,fn)=>{for(const b of all('#setup '+q))b.onclick=()=>fn(b)}
const pagesOfSetup={
  general:{
    html:()=>opt('Khi mở ứng dụng','Giá sách có sẵn nút Tiếp tục để mở lại các tab và chỗ đang viết.',seg('start',{shelf:'Giá sách',last:'Việc đang dở'},app.start))
      +opt('Khi mở PDF','Chỉ đọc nhẹ máy hơn. Sau đó vẫn chuyển được thành sổ để viết.',seg('pdf',{ask:'Hỏi',read:'Chỉ đọc',write:'Để viết'},app.pdf))
      +(halves.on?'':opt('Giao diện','Đơn giản chỉ còn một thanh nổi trên trang giấy.',seg('view',{full:'Đầy đủ',simple:'Đơn giản'},simple()?'simple':'full')))
      +'<div class="block">'+flag('melt','Thanh công cụ tan đi khi viết tới','Dừng bút một lúc thì thanh hiện lại')+flag('grow','Tự thêm trang ở cuối sổ','Cuộn quá trang cuối đã viết thì có ngay trang mới')+flag('mini','Bản đồ nhỏ ở góc trên','Cho biết đang xem phần nào của trang hoặc bảng. Phím N')+'</div>'
      +'<div class="saves"><b>Đèn lưu bài ở góc trên bên phải</b><p><i></i>Xanh: đã lưu trên máy</p><p><i class="saving"></i>Vàng: đang lưu</p><p>Nếu không lưu được, chữ <b>Chưa lưu</b> hiện cạnh đèn. Hãy xuất tệp .sotoan để giữ bài.</p></div>',
    wire(){every('[data-pdf]',b=>{app={...app,pdf:b.dataset.pdf};keepApp(app);share();fillSetup()});every('[data-start]',b=>{app={...app,start:b.dataset.start};keepApp(app);fillSetup()});every('[data-view]',b=>{setSimple(b.dataset.view==='simple');fillSetup()})}
  },
  look:{
    html:()=>`<div class="themes">${Object.entries(themes).map(([k,[n,panel,desk,fg,accent]])=>`<button data-theme="${k}" title="${n}"><i style="background:${desk}"><b style="background:${panel}"></b><s style="background:${accent}"></s><u style="background:${fg}"></u></i>${n}</button>`).join('')}</div>
    <div class="smoothing palette"><label>Màu nhấn</label><div class="dyes">${accents.map(v=>`<button data-accent="${v}" style="background:${v}" title="Màu nhấn ${v}" aria-label="Màu nhấn ${v}"></button>`).join('')}</div>
    <div class="roles">${Object.entries(roles).map(([k,n])=>`<label>${n}<input type="color" data-role="${k}"></label>`).join('')}</div></div>
    <button id="best">${ico('undo-2')}<span>Về màu gốc của giao diện</span></button>`,
    wire(){
      const mark=()=>{
        const c=colours(theme);for(const b of all('[data-theme]'))b.classList.toggle('on',b.dataset.theme===theme.id)
        for(const b of all('[data-accent]'))b.classList.toggle('on',b.dataset.accent===c.accent);for(const i of all('[data-role]'))i.value=c[i.dataset.role]
        $('#best').disabled=!Object.keys(theme.own).length
      },set=t=>{theme=t;wear(theme);share();mark()}
      every('[data-theme]',b=>set({id:b.dataset.theme,own:{}}));every('[data-accent]',b=>set({...theme,own:{...theme.own,accent:b.dataset.accent}}))
      for(const i of all('[data-role]'))i.oninput=()=>set({...theme,own:{...theme.own,[i.dataset.role]:i.value}})
      $('#best').onclick=()=>set({id:theme.id,own:{}});mark()
    }
  },
  bar:{
    html(){
      const {at}=float
      return `<h4>Giao diện đầy đủ</h4><p>Chọn nút hiện trên thanh. Nút còn lại nằm trong dấu ba chấm, phím tắt vẫn dùng được.</p>${pickOf('full',kitsOfBar.flat(),app.bar)}
      <h4>Giao diện đơn giản</h4>${pickOf('pick',kits.flat(),at.tools)}
      <div class="looks">${Object.entries(looks).map(([k,n])=>`<button data-kind="${k}" class="${k===at.look?'on':''}"><i class="${k}" style="--case:${at.dye}"><b></b><b></b><b></b></i>${n}</button>`).join('')}</div>`
      +(at.look==='glass'?`<div class="smoothing"><label for="clear">Độ trong <output for="clear">${at.clear}%</output></label><input id="clear" type="range" min="0" max="100" step="5" value="${at.clear}"></div>`:'')
      +(at.look==='case'?opt('Chất liệu','',seg('stuff',stuffs,at.stuff))+opt('Màu hộp','',`<div class="dyes">${cases.map(v=>`<button data-dye="${v}" class="${v===at.dye?'on':''}" style="background:${v}" aria-label="Màu ${v}"></button>`).join('')}<input id="dye" type="color" value="${at.dye}" title="Màu khác"></div>`):'')
      +opt('Cỡ nút','',seg('size',heights,at.size))+opt('Cạnh màn hình','Cũng có thể kéo thanh tới chỗ khác.',seg('side',{left:'Trái',right:'Phải',top:'Trên',bottom:'Dưới'},at.side))+opt('Vị trí trên cạnh','',seg('spot',{start:'Đầu',middle:'Giữa',end:'Cuối'},at.spot))
    },
    wire(){
      const {at}=float,set=(k,v,again=true)=>{at[k]=v;float.save();share();hang();if(k!=='clear'){floating();update()}float.seat();highlight(true);if(/^(size|side|spot)$/.test(k)&&book&&!board()&&lies())resize();if(again)fillSetup()}
      every('[data-full]',b=>{app={...app,bar:kitsOfBar.flat().filter(t=>t===b.dataset.full?!app.bar.includes(t):app.bar.includes(t))};keepApp(app);acts();bars();controls();fillSetup()})
      for(const [k,name] of [['kind','look'],['stuff','stuff'],['size','size'],['dye','dye'],['side','side'],['spot','spot']])every(`[data-${k}]`,b=>set(name,b.dataset[k]))
      every('[data-pick]',b=>set('tools',kits.flat().filter(t=>t===b.dataset.pick?!at.tools.includes(t):at.tools.includes(t))))
      if($('#clear'))$('#clear').oninput=e=>{set('clear',+e.target.value,false);$('output[for=clear]').textContent=at.clear+'%'}
      if($('#dye'))$('#dye').oninput=e=>set('dye',e.target.value,false)
    }
  },
  pen:{
    html(){
      const level=silky?strength:0
      return '<div class="block">'+flag('smooth','Làm mượt khi viết')+`<div class="smoothing"><label for="strength">Độ mượt <output id="percent" for="strength">${level}%</output></label>
      <input id="strength" type="range" min="0" max="100" step="1" value="${level}"><small>0% giữ nét gốc · 100% lọc mạnh</small></div>`
      +flag('pressure','Nhận lực nhấn','Nhấn mạnh thì nét đậm, tùy bút và bảng vẽ')+flag('predict','Dự đoán nét','Vẽ trước một chút để mực theo sát đầu bút')+flag('fast','Độ trễ thấp','Tắt nếu thấy nét nhấp nháy')
      +`<div class="smoothing"><label for="volume">Tiếng bút <output for="volume">${sound?volume:0}%</output></label><input id="volume" type="range" min="0" max="100" value="${sound?volume:0}"></div></div>`
      +'<div class="block">'+[['steady','settings-2','Ổn định nét (nâng cao)'],['force','gauge','Lực nhấn cho bảng vẽ'+(amp>100||hand?' · đang chỉnh':'')]].map(v=>btn(...v,true).replace('class=""','class="go"').replace('</button>',ico('chevron-right')+'</button>')).join('')+'</div>'
    },
    wire(){
      $('#volume').oninput=e=>{const v=e.target.valueAsNumber;sound=v>0;if(sound)volume=v;$('output[for=volume]').textContent=v+'%';savePen();scrape(1.6,.6,v/100,voice())}
      $('#volume').onchange=()=>{if(inks(mode))controls()}
      $('#strength').oninput=e=>{const n=e.target.valueAsNumber;silky=n>0;if(silky)strength=n;$('#percent').textContent=n+'%';$('#setup [data-c=smooth]').setAttribute('aria-checked',silky);savePen()}
    }
  },
  touch:{html:()=>'<div class="block">'+flag('touch','Viết bằng ngón tay','Tắt thì ngón tay dùng để kéo trang')+flag('straight','Giữ để kẻ thẳng','Giữ yên cuối nét, nét thành đường thẳng')+flag('catch','Bắt điểm khi vẽ đường','Đầu đường tự vào đỉnh, trung điểm, giao điểm')+flag('scratch','Gạch bỏ để xóa','Gạch qua lại nhiều lần lên nét')
    +flag('tapping','Nhấn giữ để chọn','Đang viết, giữ bút trên hình hoặc nét')+flag('dialing','Giữ lâu để đổi màu','Vòng màu mở ra quanh bút')+flag('zoomDial','Giữ bàn tay để thu phóng','Giữ yên bàn tay hoặc phím H')+flag('waveBack','Vẫy bút để cầm lại bút','Vẫy nhanh trên không khi đang cầm công cụ khác')+flag('penAfter','Chọn xong về bút')+'</div>'},
  keys:{html:()=>shortcuts.map(([t,l])=>`<h4>${t}</h4><div class="keys">${l.map(([k,n])=>`<span>${n}</span><kbd>${mac?k.replace('Ctrl + Tab','⌃ Tab').replaceAll('Ctrl + ','⌘ ').replaceAll('Shift + ','⇧ '):k}</kbd>`).join('')}</div>`).join('')+`<p>Giữ phím công cụ để dùng tạm, thả ra là về công cụ cũ.${globalThis.sotoanMac?.peek?' Giữ X để nhìn xuyên qua cửa sổ.':''}</p><div class="block">`+btn('help','lightbulb','Hướng dẫn đầy đủ',true).replace('class=""','class="go"')+'</div>'},
  steady:{html:()=>steadyFields(),wire:()=>steadyWire()},force:{html:()=>forceFields(),wire:()=>forceWire()}
}
// ---- Bookmarks: a ribbon on a page of a notebook, or a flag on a board that remembers the view. Going back to a
// flag puts it in the upper left corner again.
const inkset=['#dc473e','#ef961e','#2060cf','#087664','#904ac4','#33424d']
const markList=()=>board()?pg().marks||[]:book.pages.flatMap((p,i)=>p.mark?[{...p.mark,i}]:[])
const markName=m=>m.name||(board()?'Vị trí':'Trang '+(m.i+1))
// Clear of the floating bar, if that stands in this corner
function corner(){const {side,spot}=float.at,away=simple()&&spot==='start';return [away&&side==='left'?90:24,(away&&side==='top'?96:24)+lidded()]}
function writeMark(id,change){
  record()
  if(board()){const now=(pg().marks||[]).flatMap(m=>m.id===id?change?[{...m,...change}]:[]:[m]);if(now.length)pg().marks=now;else delete pg().marks}
  else{const p=book.pages.find(p=>p.mark?.id===id);if(p){if(change)p.mark={...p.mark,...change};else delete p.mark}}
  flags(true);dirty()
}
function addMark(){
  const all=markList(),m={id:F.uid(),name:'',color:inkset[all.length%inkset.length]};record()
  if(board()){const [a,b]=corner();Object.assign(m,{name:'Vị trí '+(all.length+1),x:view.x+a/scale,y:view.y+b/scale,z:zoom});pg().marks=[...all,m]}else pg().mark=m
  flags(true,m.id);dirty();return m
}
function toggleMark(){
  if(!board()&&pg().mark){writeMark(pg().mark.id,null);toast('Đã bỏ dấu trang',1500)}
  else{const m=addMark();toast(board()?'Đã đánh dấu “'+m.name+'”':'Đã đánh dấu trang '+(idx+1),1800)}
}
function goMark(id){
  const m=markList().find(m=>m.id===id);if(!m)return
  if(board()){const z=clamp(m.z,farthest,8),[a,b]=corner();fly(m.x-a/z,m.y-b/z,z)}
  else{
    const far=Math.abs(m.i-idx),s=stage.getBoundingClientRect(),top=leaves[m.i].el.getBoundingClientRect().top-s.top-parseFloat(getComputedStyle($('#spacer')).paddingTop)
    // Near pages glide into view, far ones would rush past empty
    if(far<4&&!calm())stage.scrollBy({top,behavior:'smooth'});else show(m.i)
    dirty()
  }
}
const marksButton=()=>all('#float [data-c=marks],#zoom [data-c=marks],#float [data-c=more]').find(b=>b.getClientRects().length)
// Back to the place where the board began, at full size
function goHome(){if(board())fly(0,0,1)}
function markMenu(el){
  const all=markList(),here=!board()&&pg().mark
  popup(el,`<strong>${board()?'Dấu vị trí':'Dấu trang'}</strong>`+btn('mk-toggle',board()?'map-pin-plus':here?'bookmark':'bookmark-plus',board()?'Đánh dấu chỗ đang xem':here?'Bỏ dấu trang này':'Đánh dấu trang này',true,!!here)+(all.length?'<hr>':`<small class="none">${board()?'Dấu nhớ cả vị trí lẫn mức thu phóng.':'Chưa có trang nào được đánh dấu.'}</small>`)
    +all.map(m=>`<div class="mk"><button data-c="mk-go-${m.id}">${ico(board()?'map-pin':'bookmark')}<span>${escape(markName(m))}</span>${board()||!m.name?'':`<small>tr. ${m.i+1}</small>`}</button><button data-c="mk-edit-${m.id}" title="Sửa dấu" aria-label="Sửa ${escape(markName(m))}">${ico('pen-line')}</button><button data-c="mk-drop-${m.id}" title="Xóa dấu" aria-label="Xóa ${escape(markName(m))}">${ico('trash-2')}</button></div>`).join(''))
  all.forEach((m,i)=>$(`#pop .mk:nth-of-type(${i+1})`).style.setProperty('--ink',m.color))
}
function editMark(id){
  const m=markList().find(m=>m.id===id);if(!m)return
  let col=m.color
  modal(board()?'Sửa dấu vị trí':'Sửa dấu trang',`<label>Tên</label><input id="name" maxlength="60" value="${escape(m.name)}" placeholder="${escape(markName(m))}"><label>Màu</label><div class="dyes">${inkset.map(v=>`<button type="button" data-ink="${v}" class="${v===col?'on':''}" style="background:${v}" aria-label="Màu ${v}"></button>`).join('')}</div>${board()?'<label><input type="checkbox" id="again"> Dời dấu tới chỗ đang xem</label>':''}`,()=>{
    const [a,b]=corner();writeMark(id,{name:$('#name').value.trim()||(board()?m.name:''),color:col,...$('#again')?.checked&&{x:view.x+a/scale,y:view.y+b/scale,z:zoom}})},'Lưu')
  for(const b of all('[data-ink]'))b.onclick=()=>{col=b.dataset.ink;for(const q of all('[data-ink]'))q.classList.toggle('on',q===b)}
}
// Ribbons on the pages and in the list of pages, flags on a board
let planted=null
function flags(again,fresh){
  if(!board()){
    if(planted){for(const f of all('#paper .flag'))f.remove();planted=null}
    for(const l of leaves){
      let r=l.el.querySelector(':scope>.ribbon');const m=l.p.mark
      if(!m){r?.remove();continue}
      if(!r){r=document.createElement('button');r.className='ribbon';l.el.append(r)}
      r.dataset.c='mk-edit-'+m.id;r.title=m.name||'Dấu trang';r.setAttribute('aria-label','Dấu trang: '+(m.name||'trang '+(l.i+1)));r.style.setProperty('--ink',m.color);r.classList.toggle('fresh',m.id===fresh)
    }
    for(const b of all('#pages button')){const m=book.pages[+b.dataset.c.slice(1)]?.mark;b.classList.toggle('marked',!!m);if(m)b.style.setProperty('--ink',m.color)}
    return
  }
  const list=pg().marks
  if(!list?.length){
    if(planted){for(const f of all('#paper .flag'))f.remove();planted=null}
    return
  }
  if(again||planted!==list){
    for(const f of all('#paper .flag'))f.remove()
    for(const m of list){const f=document.createElement('button');f.className='flag'+(m.id===fresh?' fresh':'');f.dataset.c='mk-edit-'+m.id;f.title=markName(m);f.setAttribute('aria-label','Dấu vị trí: '+markName(m));f.style.setProperty('--ink',m.color);f.innerHTML=ico('map-pin')+`<span>${escape(markName(m))}</span>`;paper.append(f)}
    planted=list;update()
  }
  ;[...all('#paper .flag')].forEach((f,i)=>{
    const x=(list[i].x-view.x)*scale,y=(list[i].y-view.y)*scale
    f.style.transform=`translate(${x}px,${y}px)`;f.hidden=x<-260||y<-10||x>stage.clientWidth+20||y>stage.clientHeight+40
  })
}
// Travel over the board: out far enough to see both ends, then in again
function fly(x,y,z,done=()=>{}){
  if(calm()){camera(x,y,z);return done()}
  const w=stage.clientWidth,h=stage.clientHeight,from={x:view.x+w/2/zoom,y:view.y+h/2/zoom,z:zoom},to={x:x+w/2/z,y:y+h/2/z,z},far=Math.hypot((to.x-from.x)/w,(to.y-from.y)/h),dip=Math.min(1,.9/(far*Math.min(from.z,to.z)||1e-9)),ms=Math.min(950,380+150*Math.log2(1+far*Math.min(from.z,to.z))),run=flight.now={},t0=performance.now();glide=0
  requestAnimationFrame(function step(t){
    if(flight.now!==run||gesture&&!homing)return done()
    const k=clamp((t-t0)/ms,0,1),e=k<.5?4*k**3:1-(2-2*k)**3/2
    if(k>=1){flight.now=null;camera(x,y,z);return done()}
    const q=Math.exp(Math.log(from.z)*(1-e)+Math.log(to.z)*e+Math.log(dip)*Math.sin(Math.PI*k)*(dip<1?1:0)),cx=from.x+(to.x-from.x)*e,cy=from.y+(to.y-from.y)*e
    camera(cx-w/2/q,cy-h/2/q,q);requestAnimationFrame(step)
  })
}
const flight={now:null}
// A press on the tool in the hand opens its panel
$('#float').addEventListener('click',e=>{
  const b=e.target.closest('[data-c]');if(!b)return
  if(b.dataset.c===mode&&adjustable(mode)&&!selected){e.stopPropagation();close();float.set(!float.open,true)}
  else if(!/^(undo|redo)$/.test(b.dataset.c))float.set(false)
})
document.addEventListener('pointerdown',e=>{if(simple()&&float.open&&!e.target.closest('#float,#dock,#pop,dialog'))float.set(false)},true)
function controls(){
  stage.classList.toggle('upright',upright());mini.show(app.mini&&!!book&&!reader.only&&stage.clientWidth>380);mini.move()
  for(const b of all('[data-c=mini]:not(.onoff)')){b.classList.toggle('on',app.mini);b.setAttribute('aria-pressed',app.mini)}
  floating();for(const b of all('[data-c=upright]')){b.classList.toggle('on',upright());b.setAttribute('aria-pressed',upright())}
  for(const el of all('nav button'))el.classList.toggle('on',el.dataset.c===mode)
  $('nav [data-c=line]').innerHTML=icon(chosen())
  let html=choices()
  if(document.body.classList.contains('focus'))html+=btn('focus','minimize-2','Trở về')
  if(selected){
    const o=selected
    if(o.solid)html+=btn('rotate','rotate-3-d','Xoay',true,rotate)
    if(o.kind==='geo'){
      if(!o.round&&o.pts.length>1){
        html+=btn('construct','triangle',construction?'Hủy dựng':'Dựng',true,!!construction)
        if(construction==='dec:plane'&&picks.length>=3)html+=btn('finishPlane','check','Khép thiết diện',true,true)
      }
      if(o.type==='axes')html+=btn('geoNames','type','Tên trục',true)
      if(o.type!=='axes'||axisNames(o).some(Boolean))html+=btn('labels',o.labels?'eye':'eye-off',o.type==='axes'?'Hiện tên trục':'Tên điểm',false,o.labels)
    }
    if(o.type==='sketch')html+=btn('split','ungroup','Tách nét',true)
    if(offer(o))html+=btn('join','triangle','Tạo hình',true)
    if(['formula','graph','text'].includes(o.kind))html+=btn('edit','pen-line','Sửa',true)
    if(reads()&&readable(o))html+=btn('toText','type','Chuyển thành chữ',true)
    if(o.kind==='group')html+=`<small>Đã chọn ${o.items.length}</small>`
    const tinted=paintable(o),strokes=stylable(o)
    if(tinted.length)html+=`<input id="paint" type="color" title="Màu" value="${tone(tinted[0].color)}">`
    if(strokes.length)html+=sep+styleRow(strokes.every(s=>s.dash===strokes[0].dash)?strokes[0].dash||'solid':'')
    const lined=inked(o);if(lined.length){const v=Math.round(widthOf(lined[0])*10)/10;html+=sep+`<input type="range" min="1" max="14" step="0.5" value="${v}" id="thick" title="Độ dày"><small id="width">${v}</small>`}
    html+=sep+row([['copy','copy','Nhân đôi'],['remove','trash-2','Xóa'],['done','check','Xong']])
  }else if(mode==='space'){
    html+='<small>Kéo xuống để chèn, kéo lên để thu</small>'+btn('done','check','Xong',true)
  }else if(mode==='tape'){
    html+='<small>Kéo để che, chạm để mở</small>'+sep+row([['bare','eye','Mở hết',true],['shut','eye-off','Che hết',true]])
  }else if(inks(mode)){
    let high=mode==='marker',v=tinted(),wide=high?broad:mode==='fountain'?nibSize:mode==='pencil'?leadSize:size
    for(const k of high?markers:mode==='pencil'?['#3b3f45',...colors.slice(1)]:colors)
      html+=`<button class="swatch ${v===k?'on':''}" data-c="${k}" aria-label="Màu ${k}" style="--col:${tone(k)};background:${tone(k)}">${v===k?ico('check'):''}</button>`
    html+=`<input id="paint" type="color" title="Màu khác" value="${tone(v)}">${sep}<input type="range" min="${high?8:1}" max="${high?60:14}" step="0.5" value="${wide}" id="thick" title="Độ dày"><small id="width">${wide}</small>`+(high?sep+btn('merging','blend','Gộp chỗ chồng nhau',true,merging)+sep:mode==='fountain'?`${sep}<small>Thanh đậm</small><input type="range" min="0" max="200" step="5" value="${flair}" id="flair" title="Độ chênh giữa nét thanh và nét đậm. Quá nửa là để viết tiêu đề">${sep}`:mode==='pencil'?`${sep}<small>Độ đậm</small><input type="range" min="0" max="100" value="${lead}" id="lead" title="Độ đậm nhạt của ruột chì"><small id="leadName">${hardness(lead)}</small>${sep}`+'':sep+styleRow(mode==='line'?lineStyle:style)+sep)+btn('sound',sound?'volume-2':'volume-x',sound?'Tắt tiếng bút':'Bật tiếng bút')+btn('settings','settings-2','Cài đặt bút',simple())
  }else if(mode==='erase'){
    html+=row(Object.entries(rubbers).map(([k,[i,n]])=>['rub-'+k,i,n,true,rubber===k]))
    if(rubber==='part')html+=sep+`<input type="range" min="4" max="40" value="${wipe}" id="wipe" title="Cỡ tẩy"><small id="width">${wipe}</small>`
    html+=sep+`<select id="only" title="Tẩy những nét nào">${Object.entries(limits).map(([k,n])=>`<option value="${k}" ${only===k?'selected':''}>${n}</option>`).join('')}</select>`
    // The full view has it in its top row
    if(simple()||document.body.classList.contains('focus')||!app.bar.includes('clearPage'))html+=sep+btn(...wipeAll(),true)
    if(only==='color'){
      const used=usedColors();if(!used.includes(onlyColor))onlyColor=used.includes(color)?color:used[0]||color
      for(const k of used.length?used:[onlyColor])html+=`<button class="swatch ${onlyColor===k?'on':''}" data-c="only-${k}" aria-label="Chỉ tẩy màu ${k}" title="Chỉ tẩy màu này" style="--col:${tone(k)};background:${tone(k)}">${onlyColor===k?ico('check'):''}</button>`
    }
  }else html+=btn(...tools.find(t=>t[0]===writer),true)+(mode==='select'?btn('penAfter',penAfter?'check':'minus','Chọn xong về bút',true,penAfter):'')+sep+row([...board()?[]:[['prev','chevron-left','Trang trước'],['next','chevron-right','Trang sau']],['settings','settings-2','Cài đặt bút']])
  const tall=simple()&&float.open&&dock.offsetHeight
  dock.innerHTML=html;update()
  if(simple()){float.seat();if(tall&&dock.offsetHeight!==tall&&!calm())dock.animate([{height:tall+'px'},{height:dock.offsetHeight+'px'}],{duration:200,easing:'cubic-bezier(.3,1,.4,1)'})}
  highlight()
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
    return
  }
  if($('#thick'))$('#thick').oninput=e=>{let val=+e.target.value;if(mode==='marker')broad=val;else if(mode==='fountain')nibSize=val;else if(mode==='pencil')leadSize=val;else size=val;$('#width').textContent=val}
  if($('#thick'))$('#thick').onchange=savePen
  if($('#lead')){$('#lead').oninput=e=>{lead=+e.target.value;$('#leadName').textContent=hardness(lead)};$('#lead').onchange=savePen}
  if($('#flair'))$('#flair').oninput=e=>{flair=+e.target.value;savePen()}
}
// The colours that can be erased on this page, the most used first
function usedColors(){
  const n=new Map();for(const o of list())if(erasable(o))n.set(o.color,(n.get(o.color)||0)+1)
  return [...n].sort((a,b)=>b[1]-a[1]).slice(0,8).map(q=>q[0])
}
// Recolouring handwriting must not turn the highlighter over it into ink
function paintable(o){
  const all=parts(o).filter(q=>!q.img),plain=all.filter(q=>!q.marker&&q.kind!=='tape')
  return plain.length?plain:all
}
const inked=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker||q.kind==='geo'),widthOf=o=>o.kind==='geo'?thickness(o):o.size
const stylable=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker&&!q.nib&&q.lead===undefined||q.kind==='geo'&&q.size)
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
  else if(mode==='pencil')leadColor=v
  else color=v
  if(!selected)savePen()
  controls();cursor()
}
// Settings that are on or off. Their menu stays open, so several can be changed in one go.
const switches={smooth:()=>silky,pressure:()=>pressure,predict:()=>foresee,fast:()=>fast,touch:()=>!penOnly,straight:()=>straight,catch:()=>catching,scratch:()=>scratch,tapping:()=>tapping,dialing:()=>dialing,zoomDial:()=>zoomDial,waveBack:()=>waveBack,penAfter:()=>penAfter,melt:()=>app.melt,grow:()=>app.grow,mini:()=>app.mini}
const flag=(id,name,say='')=>`<button data-c="${id}" class="onoff" role="switch" aria-checked="${switches[id]()}"><span>${name}${say?`<small>${say}</small>`:''}</span><i></i></button>`
function flip(){
  for(const b of all('#setup .onoff'))b.setAttribute('aria-checked',switches[b.dataset.c]())
  const level=silky?strength:0;if($('#strength')){$('#strength').value=level;$('#percent').textContent=level+'%'}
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
const units={window:' ms',sigma:' px',radius:' px',mass:'',drag:'%'}
function steadyFields(){
  const s=steady,choose=(k,name,all)=>`<label>${name}<select id="${k}">${Object.entries(all).map(([v,n])=>`<option value="${v}" ${s[k]===v?'selected':''}>${n}</option>`).join('')}</select></label>`
  const bar=(k,name)=>`<label for="${k}">${name} <output id="${k}Value" for="${k}">${s[k]+units[k]}</output></label><input id="${k}" type="range" min="${ranges[k][0]}" max="${ranges[k][1]}" value="${s[k]}">`
  return `<div class="smoothing steady">
    <canvas id="trial" width="540" height="240" aria-label="Xem trước: nét gốc ở trên, nét đã làm mượt ở dưới"></canvas>
    <small>${silky?'Trên: nét rung gốc. Dưới: sau khi làm mượt.':'Đang tắt. Bật Làm mượt khi viết để áp dụng cho nét mới.'}</small></div>
    <div class="smoothing steady">${choose('pre','Tiền xử lý',preprocessors)}
    ${s.pre==='deadzone'?bar('radius','Bán kính'):s.pre==='inertia'?bar('mass','Khối lượng')+bar('drag','Lực cản'):''}</div>
    <div class="smoothing steady">${choose('avg','Trung bình',averaging)}
    ${s.avg==='none'?'':bar('window','Cửa sổ')}${s.avg==='gauss'?bar('sigma','Độ rộng Gauss'):''}</div>
    <div class="smoothing steady"><label><span>Giữ góc nhọn</span><input id="corners" type="checkbox" ${s.corners?'checked':''}></label></div>
    <button id="best">${ico('check-check')}<span>Dùng mức khuyên dùng</span></button>`
}
function steadyWire(){
  const trial=()=>onGround(null,()=>{
    const c=$('#trial').getContext('2d'),o={kind:'stroke',size:2.4,color:'#8a9aa6',pts:shaky}
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,270,120);ink(c,o);c.translate(0,60)
    const pts=stabilize(shaky,steady)
    ink(c,{...o,color,smooth:true,crisp:true,pts:smooth(pts,{scale:1,level:strength,times:pts.map(p=>p[3])}).pts})
  })
  const change=(k,v,redraw)=>{steady={...steady,[k]:v};savePen();if(redraw){fillSetup();$('#'+k).focus()}else trial()}
  for(const k of ['pre','avg'])$('#'+k).onchange=e=>change(k,e.target.value,true)
  for(const k in ranges)if($('#'+k))$('#'+k).oninput=e=>{const v=e.target.valueAsNumber;$('#'+k+'Value').textContent=v+units[k];change(k,v)}
  $('#corners').onchange=e=>change('corners',e.target.checked)
  $('#best').onclick=()=>{steady={...recommended};savePen();fillSetup()}
  trial()
}

// How strongly the pressure of a pen counts, with a place to try it
const forceFields=()=>`<div class="smoothing steady">
    <canvas id="trial" width="540" height="240" aria-label="Viết thử ở đây"></canvas><div id="meter"><i></i></div>
    <small id="reading">Viết thử bằng bút của bạn vào ô trên.</small></div>
    <div class="smoothing steady"><label for="amp">Khuếch đại <output for="amp">${amp}%</output></label><input id="amp" type="range" min="100" max="300" step="5" value="${amp}">
    <small>Càng cao, nhấn nhẹ càng mảnh và nhấn mạnh càng đậm.</small></div>
    <div class="smoothing steady"><label for="hand">Lực tay <output for="hand">${handName()}</output></label><input id="hand" type="range" min="-100" max="100" step="5" value="${hand}">
    <small>Kéo sang trái nếu nhấn mãi nét vẫn mảnh, sang phải nếu nét dễ bị quá đậm.</small></div>
    <button id="best">${ico('check-check')}<span>Về mặc định</span></button>${pressure?'':'<div class="smoothing steady"><small>Nhận lực nhấn đang tắt trong mục Bút, nên nét viết sẽ đều.</small></div>'}`
function forceWire(){
  const el=$('#trial'),c=el.getContext('2d');let pts=null,done=[]
  const wavy=()=>({kind:'stroke',size:3,color,smooth:true,crisp:true,pts:Array.from({length:60},(_,i)=>[22+i*3.85,60+16*Math.sin(i/5),weigh(i/59)])})
  const paint=()=>onGround(null,()=>{c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,270,120);for(const q of done.length||pts?done:[wavy()])ink(c,{...q,pts:q.raw?q.raw.map(([x,y,f])=>[x,y,weigh(f)]):q.pts});if(pts)ink(c,{kind:'stroke',size:3,color,pts:pts.map(([x,y,f])=>[x,y,weigh(f)])})})
  const at=e=>{const r=el.getBoundingClientRect(),felt=forceOf(e),f=felt??.533;$('#meter i').style.width=f*100+'%'
    $('#reading').textContent=felt!==null?`Lực bút báo về ${Math.round(f*100)}% · nét dày ${Math.round(weigh(f)*100)}%`:'Chuột và ngón tay không báo lực nhấn. Hãy thử bằng bút.'
    return [(e.clientX-r.left)*270/r.width,(e.clientY-r.top)*120/r.height,f]}
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pts=[at(e)];paint()}
  el.onpointermove=e=>{if(!pts)return;for(const v of e.getCoalescedEvents?.()||[e])pts.push(at(v));paint()}
  el.onpointerup=el.onpointercancel=()=>{if(!pts)return;done=[...done,{kind:'stroke',size:3,color,raw:pts}].slice(-6);pts=null;paint()}
  $('#amp').oninput=e=>{amp=e.target.valueAsNumber;$('output[for=amp]').textContent=amp+'%';savePen();paint()}
  $('#hand').oninput=e=>{hand=e.target.valueAsNumber;$('output[for=hand]').textContent=handName();savePen();paint()}
  $('#best').onclick=()=>{amp=100;hand=0;savePen();fillSetup()}
  paint()
}
const handName=()=>!hand?'Vừa':(hand<0?'Nhẹ tay ':'Mạnh tay ')+Math.abs(hand)
// Paper: its kind, and how far apart the ruling is
const sizes={small:['Nhỏ',.7],medium:['Vừa',1],large:['Lớn',1.45]}
const mm=.21,gapOf=(p,k=p.rule||1)=>spacing({...p,rule:k})*mm
const faces={'':'Giấy trắng',green:'Bảng phấn xanh',black:'Bảng phấn đen'}
function paperMenu(el){
  const p=pg(),now=p.rule||1,least=Math.ceil(gapOf(p,.35)*2)/2,most=Math.floor(gapOf(p,4)*2)/2,vi=v=>String(+v.toFixed(1)).replace('.',',')
  popup(el,(board()?'':sheetChoice(p))+(board()?`<strong>Mặt bảng</strong><div class="faces">${Object.entries(faces).map(([k,n])=>`<button data-ground="${k}" class="${(p.ground||'')===k?'on':''}"><i></i>${n}</button>`).join('')}</div>`:'')+`<strong>${board()?'Đường kẻ':'Nền giấy'}</strong>`+Object.entries(papers).map(([k,n])=>btn('paper-'+k,p.paper===k?'check':'grid-2x2',board()&&k==='white'?'Không kẻ':n,true)).join('')+(p.paper==='white'?'':
    `<div class="smoothing ruler"><label for="gap">${p.paper==='dots'?'Khoảng cách chấm':p.paper==='grid'?'Cỡ ô':'Khoảng cách dòng'} <output for="gap">${vi(gapOf(p))} mm</output></label>
    <div class="seg">${Object.entries(sizes).map(([k,[n,v]])=>`<button data-size="${k}" class="${Math.abs(now-v)<.004?'on':''}">${n}</button>`).join('')}</div>
    <input id="gap" type="range" min="${least}" max="${most}" step="0.1" value="${gapOf(p)}">
    <label for="exact">Tự nhập <span><input id="exact" type="number" min="${least}" max="${most}" step="0.1" value="${+gapOf(p).toFixed(1)}"> mm</span></label></div>`)
    +(board()?'':`<button id="everywhere">${ico('book-open')}<span>Dùng nền này cho cả sổ</span></button>`))
  // The menu stays, to choose the ruling as well
  const lay=to=>job(()=>turnPages(to),'').then(()=>{if(!board()&&!busy)paperMenu(el)})
  for(const b of all('#pop [data-lie]'))b.onclick=()=>{if(!!b.dataset.lie!==wide(p))lay(!!b.dataset.lie)}
  for(const b of all('#pop [data-ground]'))b.onclick=()=>{
    record();if(b.dataset.ground)p.ground=b.dataset.ground;else delete p.ground
    dress();draw();cursor();controls();dirty();for(const q of all('#pop [data-ground]'))q.classList.toggle('on',q===b)
  }
  let begun=false
  const set=(k,from)=>{
    if(!begun){record();begun=true}
    k=clamp(k,.2,5);if(Math.abs(k-1)<.002)delete p.rule;else p.rule=k
    $('output[for=gap]').textContent=vi(gapOf(p))+' mm';if(from!=='gap')$('#gap').value=gapOf(p);if(from!=='exact')$('#exact').value=+gapOf(p).toFixed(1)
    for(const b of all('#pop [data-size]'))b.classList.toggle('on',Math.abs((p.rule||1)-sizes[b.dataset.size][1])<.004)
    draw();dirty();thumbSoon()
  }
  for(const b of all('#pop [data-size]'))b.onclick=()=>set(sizes[b.dataset.size][1])
  if($('#gap')){
    const unit=gapOf(p,1);$('#gap').oninput=e=>set(e.target.valueAsNumber/unit,'gap')
    $('#exact').oninput=e=>{const v=e.target.valueAsNumber;if(v>=least&&v<=most)set(v/unit,'exact')}
    $('#exact').onchange=e=>{e.target.value=+gapOf(p).toFixed(1)}
  }
  if($('#everywhere'))$('#everywhere').onclick=()=>{
    close();record();let n=0
    // Pages of a PDF have their own background
    const own=(p.rule||1)/(p.shrunk||1)
    for(const q of book.pages)if(!q.bg){const k=own*(q.shrunk||1);q.paper=p.paper;if(Math.abs(k-1)>.002)q.rule=k;else delete q.rule;n++}
    for(const l of leaves)l.drawn=null
    draw();refresh();pages();dirty();toast(`Đã đổi nền ${n} trang`,3000,true)
  }
}
// ---- Sheets on their side
function sheetChoice(p){
  if(p.bg)return ''
  const lie=wide(p)
  return `<strong>Khổ giấy</strong><div class="seg sheets">${[['','rectangle-vertical','Dọc'],['1','rectangle-horizontal','Ngang']].map(([k,i,name])=>`<button data-lie="${k}" class="${!!k===lie?'on':''}" aria-pressed="${!!k===lie}">${ico(i)}<span>${name}</span></button>`).join('')}</div>`
    +turnBook()
}
// The whole notebook at once, always in sight: to lie if any page stands, to stand if any lies
function turnBook(){
  const own=book.pages.filter(q=>!q.bg);if(own.length<2)return ''
  return (own.some(q=>!wide(q))?btn('lieAll','rectangle-horizontal','Xoay ngang cả sổ',true):'')+(own.some(wide)?btn('standAll','rectangle-vertical','Xoay dọc cả sổ',true):'')
}
const inkFrame=o=>{const b=bounds(o),m=spill(o);return {x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m}}
// Turn this page or all pages. Those of a PDF keep their shape
async function turnPages(lie,every=false){
  const b=book,todo=(every?b.pages:[pg()]).filter(p=>!p.bg&&wide(p)!==lie);if(!todo.length)return
  // Far pages of a long notebook are only looked at if all fits. Ink that changes has to be here, for Undo
  const made=new Map(),inked=[]
  for(const p of todo){
    if(p.away){const q=await F.peek(b,p),t=turned(q,lie,inkFrame,transform);if(t.objs===q.objs){made.set(p,{...p,w:t.w,h:t.h});continue}await F.fill(b,[p])}
    const t=turned(p,lie,inkFrame,transform);made.set(p,t)
    if(t.objs!==p.objs){inked.push(p);t.objs.forEach((o,i)=>{if(born.has(p.objs[i]))born.set(o,born.get(p.objs[i]))})}
  }
  for(let gone;(gone=inked.filter(p=>p.away)).length;)await F.fill(b,gone)
  if(b!==book)return
  const less=[...made].some(([p,t])=>(t.shrunk||1)<(p.shrunk||1)-.004),s=stage.getBoundingClientRect(),a=seat.el.getBoundingClientRect(),at=(s.top-a.top)/a.height
  record();b.pages.forEach((p,i)=>{const t=made.get(p);if(t)b.pages[i]=t})
  const shown=show(idx,false),c=seat.el.getBoundingClientRect()
  // The same part of the page stays at the top
  stage.scrollBy(0,c.top-(at>0?s.top-at*c.height:a.top));dirty();await shown
  toast((every?`Đã xoay ${lie?'ngang':'dọc'} ${made.size} trang`:`Đã xoay ${lie?'ngang':'dọc'} trang ${idx+1}`)+(less?', bài thu nhỏ lại cho vừa khổ':''),3800,true)
}
// ---- Colours of the app
let theme=recall()
// ---- The shelf
const shelfEl=$('#shelf')
// What lies under the shelf: the book or the two that were in use, and how many tabs are open
function workspace(){
  if(!book)return ''
  const p=pairOf(book.id),name=id=>tabs.find(t=>t.id===id)?.title||'',names=p?(p.side==='left'?[p.id,p.main]:[p.main,p.id]).map(name).join(' | '):book.title
  return names+(tabs.length>1?` · ${tabs.length} tab`:'')
}
const shelf=shelfView(shelfEl,{icon:ico,escape,update,ready:()=>!busy&&!covered(),picture:firstPage,resume:workspace,
  open:id=>job(async()=>{await reach(id);closeShelf()},''),
  move:(id,folder)=>arrange(()=>F.mark(id,{folder}),folder?'Đã chuyển vào '+shelf.find(folder).title:'Đã đưa ra giá sách')})
const reloadShelf=async()=>{if(!shelfEl.hidden)shelf.show(...await F.shelfItems())}
async function arrange(change,say){await change();await reloadShelf();if(say)toast(say,1800)}
async function openShelf(){
  if(gesture)return
  if(board()&&keepCamera())dirty()
  await flush();shelf.forget(book.id);shelfEl.hidden=false;document.body.classList.add('shelved');appear(shelfEl,null,'rise')
  // It opens where it was left, at the shelf or in a folder
  await reloadShelf()
}
function closeShelf(){close();shelfEl.hidden=true;shelfEl.innerHTML='';document.body.classList.remove('shelved')}
// A small picture of the first page, kept until the book is opened again
async function firstPage(b){
  let src=b.id!==book.id&&b.thumb?.at===b.at?b.thumb.src:null
  if(!src){
    const full=b.id===book.id?book:rooms.get(b.id)?.book||await F.read(b.id);if(!full)return null
    const p=await F.peek(full,full.pages[0]);let c
    if(full.reader?.only){c=(await F.pageAt(full.slides[0],520)).c;if(full.id!==book.id)F.closePdfs(book.slides?.map(s=>s.pdf)||book.pages.map(p=>p.pdf))}
    else if(p.board){const a=p.objs.length?extent(p):{x:0,y:0,w:900,h:1200};c=await renderArea(p,a,260/a.w,true)}
    else{await prepare(p);c=F.canvas(260,260*p.h/p.w);const x=c.getContext('2d');x.scale(260/p.w,260/p.w);sheet(x,p);shut(x,p,true);F.evict()}
    src=c.toDataURL('image/jpeg',.82);if(b.id!==book.id)await F.mark(b.id,{thumb:{src,at:b.at}})
  }
  const im=document.createElement('img');im.src=src;await im.decode();return im
}
// A board is written on in the colour it has on the shelf
const groundOf=slate=>slate==='white'?'':slate
function wearGround(g){
  const p=pg();if((p.ground||'')===g)return
  record();if(g)p.ground=g;else delete p.ground
  dress();draw();cursor();controls();dirty()
}
async function groundTo(id,g){
  if(id===book.id)return wearGround(g)
  if(id===halves.id)return halves.tell({face:g})
  const p=rooms.get(id)?.book?.pages[0];if(p){if(g)p.ground=g;else delete p.ground}
  await F.setGround(id,g)
}
// Choosing how a book looks. `get` gives the choice, `title` may follow an input
function maker(cover,{id,title,thumb=null,made=Date.now(),board=false}){
  let v={...cover},picked=false
  const age=`<label for="age">Vết thời gian</label><select id="age">${Object.entries(ages).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`,dye=board?'frame':'color'
  const seg=(name,all)=>`<div class="seg">${Object.entries(all).map(([k,n])=>`<button type="button" data-${name}="${k}">${n}</button>`).join('')}</div>`
  return {html:board?`<div class="maker"><canvas id="cover"></canvas><div><label>Hình bảng trên giá sách</label><div class="kinds slates">${Object.entries(slates).map(([k,{name}])=>`<button type="button" data-slate="${k}"><canvas></canvas>${name}</button>`).join('')}</div>
    <label>Màu khung</label><div class="dyes">${woods.map(k=>`<button type="button" data-dye="${k}" style="background:${k}" aria-label="Khung màu ${k}"></button>`).join('')}<input type="color" id="dye" title="Màu khác"></div>${age}</div></div>`
    :`<div class="maker"><canvas id="cover"></canvas><div><label>Kiểu bìa</label><div class="kinds">${Object.entries(styles).map(([k,n])=>`<button type="button" data-kind="${k}" title="${n}" aria-label="${n}"><canvas></canvas></button>`).join('')}</div>
    <label>Màu bìa</label><div class="dyes">${dyes.map(k=>`<button type="button" data-dye="${k}" style="background:${k}" aria-label="Màu ${k}"></button>`).join('')}<input type="color" id="dye" title="Màu khác"></div>
    <label>Gáy sổ</label>${seg('spine',spines)}${age}</div></div>`,
  wire(){
    const paint=()=>{
      const o={...v,id,thumb,board,wear:wearOf(v,made)},now=board?v.frame||slates[v.slate].frame:v.color;drawCover($('#cover'),150,200,{...o,title:title()})
      for(const b of all('[data-kind]')){b.classList.toggle('on',b.dataset.kind===v.style);drawCover(b.firstChild,42,56,{...o,style:b.dataset.kind,title:'',wear:0})}
      for(const b of all('[data-dye]'))b.classList.toggle('on',b.dataset.dye===now);for(const b of all('[data-spine]'))b.classList.toggle('on',b.dataset.spine===v.spine)
      for(const b of all('[data-slate]')){b.classList.toggle('on',b.dataset.slate===v.slate);drawCover(b.firstChild,66,84,{...o,slate:b.dataset.slate,small:true,wear:0})}
      $('#dye').value=now;$('#age').value=v.age
    }
    const on=(k,q)=>{v={...v,[k]:q};paint()}
    for(const b of all('[data-kind]'))b.onclick=()=>on('style',b.dataset.kind);for(const b of all('[data-dye]'))b.onclick=()=>on(dye,b.dataset.dye);for(const b of all('[data-slate]'))b.onclick=()=>{picked=true;on('slate',b.dataset.slate);if($('#face'))$('#face').value=groundOf(v.slate)}
    for(const b of all('[data-spine]'))b.onclick=()=>on('spine',b.dataset.spine);$('#dye').oninput=e=>on(dye,e.target.value);$('#age').onchange=e=>on('age',e.target.value)
    paint();return paint
  },get:()=>v,picked:()=>picked}
}
function newBook(endless){
  const here=shelfEl.hidden?null:shelf.inside,name=endless?'Bảng vô hạn':'Sổ mới',id=F.uid(),typed=()=>$('#name')?.value.trim()||name
  const m=maker(clean(endless?{slate:'white'}:null,id),{id,title:typed,board:endless})
  modal(endless?'Tạo bảng vô hạn':'Tạo sổ mới',`<label>${endless?'Tên bảng':'Tên sổ'}</label><input maxlength="72" id="name" placeholder="${endless?'Bảng của tôi':'Sổ Toán của tôi'}"><div class="two${endless?'':' three'}"><div><label>${endless?'Nền':'Kiểu giấy'}</label><select id="paperType">${Object.keys(papers).map(t=>`<option value="${t}">${papers[t]}</option>`).join('')}</select></div>
    <div><label>Cỡ kẻ</label><select id="ruleSize">${Object.entries(sizes).map(([k,[n]])=>`<option value="${k}" ${k==='medium'?'selected':''}>${n}</option>`).join('')}</select></div>${endless?'':'<div><label for="lie">Khổ giấy</label><select id="lie"><option value="">Dọc</option><option value="1">Ngang</option></select></div>'}</div>${endless?`<label for="face">Mặt bảng</label><select id="face">${Object.entries(faces).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`:''}`+m.html,async()=>{
    const p=blank($('#paperType').value,sizes[$('#ruleSize').value][1],!!$('#lie')?.value),ground=$('#face')?.value,b={...fresh(typed(),[endless?{...p,board:true,...ground&&{ground}}:p]),id}
    await switchBook(b);await F.mark(id,{cover:m.get(),folder:here});closeShelf()
    if(endless)teach('board','Lăn chuột, dùng bàn tay hoặc ngón tay để đi mọi hướng. Ctrl + lăn để thu phóng.'.replace('Ctrl',mac?'⌘':'Ctrl'),5000)
  },endless?'Tạo bảng':'Tạo sổ')
  dialog.className='wide';$('#name').oninput=m.wire()
}
async function renameBook(id,name){
  if(id===book.id){book.title=title.value=name;dirty();await flush()}
  else if(id===halves.id)halves.tell({title:name});else{const b=rooms.get(id)?.book;if(b)b.title=name;await F.retitle(id,name)}
  const t=tabs.find(t=>t.id===id);if(t){t.title=name;showTabs()}
}
async function discard(id){
  const p=pairOf(id);if(p)await dissolve(p)
  if(id===book.id){
    const next=tabs.find(t=>t.id!==id)?.id||(await F.books()).find(b=>b.id!==id)?.id
    if(next)await reach(next);else await switchBook(fresh('Sổ mới',[blank()]))
    if(id===book.id)throw Error('Chưa chuyển được sang sổ khác, hãy thử lại')
  }
  tabs=tabs.filter(t=>t.id!==id);rooms.delete(id);showTabs();await F.remove(id)
}
async function shelfCommand(what){
  const [,act,id='']=/^([a-z]+)-?(.*)$/.exec(what),it=id&&shelf.find(id),spot=()=>shelfEl.querySelector(`[data-c="bk-menu-${id}"]`)
  if(act==='new'||act==='board')return newBook(act==='board')
  if(act==='import')return pick('.pdf,.sotoan',true)
  if(act==='close')return resume()
  if(act==='folder'){
    modal('Tạo thư mục','<label>Tên thư mục</label><input maxlength="60" id="name" placeholder="Hình học lớp 11">',async()=>{
      const f=await F.addFolder($('#name').value.trim()||'Thư mục mới');if(id)await F.mark(id,{folder:f.id});await reloadShelf()},'Tạo');return
  }
  if(act==='into'){const book=id.slice(0,36),folder=id.slice(37)||null;return arrange(()=>F.mark(book,{folder}),folder?'Đã chuyển vào '+shelf.find(folder).title:'Đã đưa ra giá sách')}
  if(!it)return
  const dir=it.kind==='folder'
  if(act==='menu')popup(spot(),dir?btn('bk-name-'+id,'pen-line','Đổi tên thư mục',true)+btn('bk-drop-'+id,'ungroup','Bỏ thư mục',true)
    :btn('bk-cover-'+id,'brush',it.board?'Trang trí bảng':'Trang trí bìa',true)+btn('bk-name-'+id,'pen-line','Đổi tên',true)+btn('bk-move-'+id,'folder-input','Chuyển vào thư mục',true)+'<hr>'+btn('bk-drop-'+id,'trash-2','Xóa sổ',true))
  else if(act==='move')popup(spot(),'<strong>Chuyển vào</strong>'+(it.folder?btn(`bk-into-${id}-`,'library','Giá sách',true):'')+shelf.folders.filter(f=>f.id!==it.folder).map(f=>btn(`bk-into-${id}-${f.id}`,'folder',escape(f.title),true)).join('')+btn('bk-folder-'+id,'folder-plus','Thư mục mới…',true))
  else if(act==='name'){
    modal(dir?'Đổi tên thư mục':'Đổi tên sổ',`<label>Tên</label><input maxlength="72" id="name" value="${escape(it.title)}">`,async()=>{
      const v=$('#name').value.trim();if(!v)throw Error('Hãy nhập tên');await (dir?F.mark(id,{title:v}):renameBook(id,v));await reloadShelf()},'Lưu');$('#name').select()
  }else if(act==='cover'){
    const v=clean(it.cover,id,it.pdf?'pdf':''),m=maker(v,{id,title:()=>it.title,made:it.made||it.at,board:it.board,thumb:await firstPage(it).catch(()=>null)})
    modal(it.board?'Trang trí bảng':'Trang trí bìa',m.html,async()=>{await F.mark(id,{cover:m.get()});if(m.picked())await groundTo(id,groundOf(m.get().slate));await reloadShelf()},'Lưu');dialog.className='wide';m.wire()
  }else if(act==='drop'){
    if(dir)return arrange(()=>F.dropFolder(id),'Đã bỏ thư mục, các sổ trở về giá sách')
    modal('Xóa sổ này?',`<p>“${escape(it.title)}” sẽ bị xóa hẳn khỏi máy, không hoàn tác được. Nếu còn cần, hãy mở sổ và tải tệp .sotoan trước.</p>`,async()=>{await discard(id);await reloadShelf()},'Xóa hẳn')
  }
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
    const a=c.getContext('2d');a.translate(2,(128-g.h)/2);onGround(null,()=>geometry(a,g))
  })
}
// The chosen handwriting as typed text in the same place. What was read can be corrected first
let readingText=false
async function toText(){
  const o=selected,p=pg();if(!o||readingText)return
  readingText=true;const slow=setTimeout(()=>toast('Đang đọc chữ…',0),250);let r
  try{r=await readWriting(o)}catch(e){r=e}
  clearTimeout(slow);readingText=false;$('#toast').hidden=true
  // Meanwhile something else may have been begun
  if(selected!==o||pg()!==p||gesture||covered()||busy)return
  offerText(r,'Không đọc được chữ nào trong phần đã chọn',r?.ink?.length?'Thay chữ viết':'Chèn chữ',t=>{
    if(pg()!==p||r.ink.some(q=>!list().includes(q)))throw Error('Phần đã chọn vừa thay đổi. Hãy chọn lại')
    t.x=r.x;t.y=r.y;if(r.color)t.color=r.color
    if(!board()){t.x=clamp(t.x,6,p.w-t.w-6);t.y=clamp(t.y,0,Math.max(0,p.h-t.h))}
    record();const gone=new Set(r.ink),at=r.ink.length?list().findIndex(q=>gone.has(q)):list().length,all=list().filter(q=>!gone.has(q));all.splice(at,0,t);p.objs=all
    setMode('select',t);changed()
  })
}
// What was read, or why not, to be corrected before `put` gets it as typed text
function offerText(r,none,label,put){
  if(r instanceof Error)return void toast(r.message.replace(/^Error invoking.*?: /,''),4000)
  if(!r)return void toast(none,3500)
  const [least,most]=board()?[.1,2000]:[10,120],size=Math.round(clamp(r.size,least,most)*10)/10
  modal('Chuyển thành chữ',`<div id="preview"></div><label>Chữ đọc được. Hãy sửa dấu nếu cần, công thức thì không đọc được</label><textarea id="source" maxlength="3000">${escape(r.text)}</textarea><label>Cỡ chữ</label><input id="font" type="number" step="any" min="${least}" max="${most}" value="${size}"><label><input type="checkbox" id="bold"> In đậm</label>`,()=>{
    const v=$('#source').value.trim();if(!v)throw Error('Chưa có chữ nào')
    const t=textObj(v,0,0,clamp(+$('#font').value||size,least,most),color,$('#bold').checked)
    if(!board()&&t.w>pg().w-12)throw Error('Dòng quá dài. Hãy xuống dòng hoặc giảm cỡ chữ.')
    put(t)
  },label)
  $('#preview').replaceChildren(r.picture);return true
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
  const fn=kind==='graph'
  if(fn){
    const samples=['x^2 - 2x - 3; x + 1','(2x + 1)/(x - 1)','x^3 - 3x','sin(x); cos(x)','cbrt(x)']
    let src=old?.expr||samples[0],col=old?.color||color
    const r0=old?.range||6,x0=old?.xmin??-r0,x1=old?.xmax??r0,y0=old?.ymin??'',y1=old?.ymax??'',det=old?!!old.details:true
    modal('Đồ thị hàm số',`<div id="preview"></div><label>Hàm theo x (tối đa 4 hàm, phân cách bằng dấu chấm phẩy; hỗ trợ sqrt, cbrt, abs, sin, cos, tan, log, ln…)</label><textarea maxlength="1500" id="source">${escape(src)}</textarea><div class="sym-pad">${samples.map((v,i)=>`<button type="button" data-sample="${i}">${escape(v)}</button>`).join('')}</div><div class="bounds"><div><label for="xmin">x từ</label><input type="number" id="xmin" step="any" value="${x0}"></div><div><label for="xmax">x đến</label><input type="number" id="xmax" step="any" value="${x1}"></div><div><label for="ymin">y từ</label><input type="number" id="ymin" step="any" value="${y0}" placeholder="Tự động"></div><div><label for="ymax">y đến</label><input type="number" id="ymax" step="any" value="${y1}" placeholder="Tự động"></div></div><label class="check-row"><input type="checkbox" id="details" ${det?'checked':''}> Đánh dấu giao điểm, nghiệm, cực trị và tiệm cận</label>`,async()=>{
      const o=spec(true);curves(o.expr);place(o,old)
    },old?'Cập nhật':'Chèn vào trang')
    dialog.className='wide'
    function spec(strict=false){
      const a=+$('#xmin').value,b=+$('#xmax').value
      if(!Number.isFinite(a)||!Number.isFinite(b)||a>=b||Math.abs(a)>1000||Math.abs(b)>1000){
        if(strict)throw Error('Khoảng trục x không hợp lệ (cần x từ < x đến, trong ±1000)')
        return {kind,expr:$('#source').value.trim(),color:col,range:6,details:$('#details').checked,w:old?.w||620,h:old?.h||430}
      }
      const ys=$('#ymin').value.trim(),ye=$('#ymax').value.trim(),hasY=ys!==''||ye!==''
      let yLim={}
      if(hasY){
        const c=+ys,d=+ye
        if(ys===''||ye===''||!Number.isFinite(c)||!Number.isFinite(d)||c>=d||Math.abs(c)>1000||Math.abs(d)>1000){
          if(strict)throw Error('Nhập đủ cả y từ < y đến (trong ±1000), hoặc để trống để tự cân tỉ lệ')
        }else yLim={ymin:c,ymax:d}
      }
      return {kind,expr:$('#source').value.trim(),color:col,range:Math.max(Math.abs(a),Math.abs(b)),xmin:a,xmax:b,...yLim,details:$('#details').checked,w:old?.w||620,h:old?.h||430}
    }
    function preview(){
      try{const el=F.canvas(520,260);onGround(null,()=>graph(el.getContext('2d'),{...spec(),w:520,h:260}));$('#preview').replaceChildren(el)}
      catch{$('#preview').textContent='Đang chờ biểu thức hợp lệ…'}
    }
    for(let el of all('[data-sample]'))el.onclick=()=>{$('#source').value=samples[el.dataset.sample];preview()}
    for(const id of ['#source','#xmin','#xmax','#ymin','#ymax','#details'])$(id).oninput=preview
    preview();return
  }
  const latexTabs={
    basic:['Cơ bản',[
      ['a/b','\\frac{■}{}','Phân số'],['√x','\\sqrt{■}','Căn bậc hai'],['ⁿ√x','\\sqrt[n]{■}','Căn bậc n'],
      ['x²','^{■}','Lũy thừa'],['xₙ','_{■}','Chỉ số dưới'],['( )','\\left(■\\right)','Ngoặc co giãn'],
      ['|x|','|■|','Giá trị tuyệt đối'],['±','\\pm ','Cộng trừ'],['·','\\cdot ','Nhân'],
      ['≠','\\neq ','Khác'],['≤','\\le ','Nhỏ hơn hoặc bằng'],['≥','\\ge ','Lớn hơn hoặc bằng'],['≈','\\approx ','Xấp xỉ']
    ]],
    calc:['Giải tích',[
      ['∫ᵃᵇ','\\int_{a}^{b} ■\\,dx','Tích phân'],['∫','\\int ■\\,dx','Nguyên hàm'],
      ['lim','\\lim_{x \\to ■} ','Giới hạn'],['Σ','\\sum_{i=1}^{n} ■','Tổng Sigma'],
      ["f'","f'(■)",'Đạo hàm'],['∞','\\infty ','Vô cực'],['→','\\to ','Tiến tới'],
      ['π','\\pi ','Số Pi'],['logₐ','\\log_{a}(■)','Logarit'],['ln','\\ln(■)','Logarit tự nhiên'],
      ['Cₙᵏ','C_{n}^{k}','Tổ hợp'],['Aₙᵏ','A_{n}^{k}','Chỉnh hợp']
    ]],
    geom:['Hình học',[
      ['AB⃗','\\vec{■}','Vectơ'],['∠ABC','\\widehat{■}','Góc'],['△','\\triangle ','Tam giác'],
      ['⊥','\\perp ','Vuông góc'],['∥','\\parallel ','Song song'],['°','^\\circ','Độ'],
      ['∈','\\in ','Thuộc'],['∉','\\notin ','Không thuộc'],['⊂','\\subset ','Tập con'],
      ['∩','\\cap ','Giao'],['∪','\\cup ','Hợp'],['∅','\\emptyset ','Tập rỗng']
    ]],
    sys:['Hệ & Suy luận',[
      ['Hệ {','\\begin{cases} ■ \\\\  \\end{cases}','Hệ phương trình'],
      ['Hoặc [','\\left[\\begin{array}{l} ■ \\\\  \\end{array}\\right.','Hoặc'],
      ['⇒','\\Rightarrow ','Suy ra'],['⇔','\\Leftrightarrow ','Tương đương'],
      ['∀','\\forall ','Với mọi'],['∃','\\exists ','Tồn tại'],
      ['Ma trận','\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}','Ma trận 2×2'],
      ['ℝ','\\mathbb{R}','Số thực'],['ℤ','\\mathbb{Z}','Số nguyên'],['ℕ','\\mathbb{N}','Số tự nhiên'],
      ['Chữ','\\text{■}','Chữ trong công thức']
    ]]
  }
  let src=old?.expr||'\\frac{a}{b}',col=old?.color||color,tab='basic'
  modal('Công thức LaTeX',`<div id="preview"></div><div class="seg" id="ltabs">${Object.entries(latexTabs).map(([k,[n]])=>`<button type="button" data-ltab="${k}" class="${k===tab?'on':''}">${n}</button>`).join('')}</div><div class="sym-pad" id="lpad"></div><label>Nhập công thức không cần dấu $ (bôi đen rồi bấm ký hiệu để bọc nhanh)</label><textarea maxlength="1500" id="source">${escape(src)}</textarea>`,async()=>{
    const expr=$('#source').value.trim()
    place({kind,expr,color:col,...await F.formulaImage(await F.formula(expr,col))},old)
  },old?'Cập nhật':'Chèn vào trang')
  dialog.className='wide'
  let version=0
  async function preview(){
    let v=++version
    try{const svg=await F.formula($('#source').value,col);if(v===version)$('#preview')?.replaceChildren(svg)}
    catch{if(v===version&&$('#preview'))$('#preview').textContent='Đang chờ biểu thức hợp lệ…'}
  }
  function insertSnippet(tpl){
    const ta=$('#source'),s=ta.selectionStart,e=ta.selectionEnd,sel=ta.value.slice(s,e),at=tpl.indexOf('■')
    const text=at<0?tpl:tpl.replace('■',sel)
    ta.setRangeText(text,s,e,'end')
    if(at>=0){const pos=s+at+sel.length;ta.setSelectionRange(pos,pos)}
    ta.focus();preview()
  }
  function renderPad(){
    const list=latexTabs[tab][1]
    $('#lpad').innerHTML=list.map(([lbl,,tip],i)=>`<button type="button" data-sym="${i}" title="${escape(tip)}">${escape(lbl)}</button>`).join('')
    for(const b of all('#lpad button'))b.onclick=()=>insertSnippet(list[+b.dataset.sym][1])
    for(const b of all('#ltabs button'))b.classList.toggle('on',b.dataset.ltab===tab)
  }
  for(const b of all('#ltabs button'))b.onclick=()=>{tab=b.dataset.ltab;renderPad()}
  renderPad()
  $('#source').oninput=preview
  preview()
}
// PDF and writing have independent geometry. The slide number travels with the note
// through duplication, sorting, continuation pages, Undo and .sotoan backups.
const reader=createReader({mac,btn,update,dirty:()=>dirty(false),toast,allowed:()=>!pane&&!halves.on,changed(){splitButton();if(simple()&&book&&seat)float.seat()},toNotebook:i=>job(()=>writeOnPdf(i),''),
  copyClip:make=>job(async()=>{
    // Made while it is being copied, as some browsers only allow that right after a press
    await navigator.clipboard.write([new ClipboardItem({'image/png':make()})]);toast('Đã sao chép. Nhấn '+keys('Ctrl + V')+' trong sổ để dán',3500)
  },''),canEdit:()=>!busy&&!gesture&&!covered()&&!sorter.busy()&&shelfEl.hidden,
  goNote(i,create){
    let n=book.pages.findIndex(p=>p.slide===i)
    if(n===-1){
      if(!create)return
      n=book.pages.findIndex(p=>p.slide>i)
      if(n<0)n=book.pages.length
      record();book.pages.splice(n,0,{...blank('dots',1,wide(pg())),slide:i})
    }
    show(n);dirty()
  },
  // Which page a point is about: the one below it, or else the nearest. A board is one
  pageAt(x,y){
    if(board())return stage
    const far=l=>{const r=l.el.getBoundingClientRect();return Math.max(r.top-y,y-r.bottom,0)+Math.max(r.left-x,x-r.right,0)}
    return leaves.reduce((a,l)=>far(l)<far(a)?l:a)
  },
  // The same as words, where there is something to read them with
  putText:reads()?async(piece,leaf,cx,cy,taken,copy)=>{
    if(readingText)return
    const flat=board(),b=book,p=flat?pg():(leaf||seat).p,r=(flat?stage:(leaf||seat).el).getBoundingClientRect(),W=flat?r.width:p.w,H=flat?r.height:p.h,s=flat?scale:r.width/p.w,at=leaf?[(cx-r.x)/s,(cy-r.y)/s]:null
    readingText=true;const slow=setTimeout(()=>toast('Đang đọc chữ…',0),250);let got
    try{got=await readPiece(piece,Math.min(W*.68/piece.width,H*.68/piece.height,1))}catch(e){got=e}
    clearTimeout(slow);readingText=false;$('#toast').hidden=true
    if(book!==b||!b.pages.includes(p)||flat&&pg()!==p||gesture||covered()||busy)return
    if(offerText(got,'Không đọc được chữ nào trong vùng này. Bỏ chọn Thành chữ để chèn ảnh',copy?'Sao chép':'Chèn chữ',t=>{
      if(copy){navigator.clipboard.writeText(t.text).then(()=>toast('Đã sao chép chữ',1800)).catch(sorry);return}
      if(!flat){const l=leaves.find(l=>l.p===p);if(!l)throw Error('Trang này không còn trong sổ');activate(l.i)}
      clickPos=at;place(t)
    }))taken()
  }:null,
  putClip(encode,leaf,cx,cy){
    if(board()){
      // A board has no pages: the piece goes where it was let go, at a size that suits what is in view
      const r=stage.getBoundingClientRect(),at=leaf?[(cx-r.x)/scale,(cy-r.y)/scale]:null
      return job(async()=>{
        const img=F.add(await encode()),im=await F.load(img),k=Math.min(r.width*.68/im.width,r.height*.68/im.height,1)
        clickPos=at;place({kind:'image',img,color,w:k*im.width,h:k*im.height})
      },'')
    }
    const target=leaf||seat
    const r=target.el.getBoundingClientRect(),p=target.p
    const at=leaf?[(cx-r.x)*p.w/r.width,(cy-r.y)*p.h/r.height]:null
    job(async()=>{
      const img=F.add(await encode()),im=await F.load(img)
      const k=Math.min(p.w*.68/im.width,p.h*.68/im.height,1)
      activate(target.i);clickPos=at
      place({kind:'image',img,color,w:k*im.width,h:k*im.height})
    },'')
  }
})
const notePage=p=>({...blank(p.paper,(p.rule||1)/(p.shrunk||1),wide(p)),...Number.isInteger(p.slide)&&{slide:p.slide}})
const slideOf=({w,h,bg,from,pdf,num})=>({w,h,bg,...from&&{from},...pdf&&{pdf,num}})
function attach(b,slides){
  b.slides=slides.map(slideOf)
  b.reader={open:true,linkedScroll:false,index:clamp(b.index,0,slides.length-1),ratio:45}
  // A board is one endless sheet, so no page of it belongs to a page of the PDF
  if(b.pages[0]?.board)return
  while(b.pages.length<slides.length)b.pages.push(blank('dots',1,!!b.pages.length&&wide(b.pages.at(-1))))
  b.pages.forEach((p,i)=>p.slide=Math.min(i,slides.length-1))
}
// The tab strip stays available in both layouts, including when the other pane has focus.
function splitButton(){
  if(pane)return
  const b=$('#splitView'),on=halves.on||reader.active()&&!reader.only
  const label=halves.on?'Tách hai sổ':on?'Ẩn PDF':'Chia đôi màn hình'
  b.classList.toggle('on',on)
  b.setAttribute('aria-pressed',on)
  b.setAttribute('aria-label',label)
  b.setAttribute('aria-keyshortcuts',(mac?'Meta':'Control')+'+\\')
  b.title=label+' ('+keys('Ctrl + \\')+')'
  b.querySelector('span').textContent=on?label:'Chia đôi'
  const s=$('#swapSides');s.hidden=!on;s.title='Đổi hai bên ('+(mac?'⇧ ⌘ \\':'Ctrl + Shift + \\')+')'
}
// What is on the left goes to the right and the other way round: two notebooks, or a PDF and what is written beside it
function swapSides(){
  if(halves.on)halves.flip()
  else if(reader.active()&&!reader.only)reader.flip()
}
function chooseBesidePdf(){
  const input=document.createElement('input'),target=book
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{
    const file=input.files[0]
    if(file&&book===target&&!halves.on&&!book.slides)job(()=>attachPdf(file),'')
  }
  input.click()
}
// A new tab beside the PDF that is being read. What comes from a file goes there too, see receive
let toSide=false
async function putBeside(b,props){
  await F.save(b);if(props)await F.mark(b.id,props)
  tabs.push({id:b.id,title:b.title,board:b.board});await beside(b.id,'right')
}
const newBeside=endless=>job(()=>putBeside(fresh(endless?'Bảng vô hạn':'Sổ mới',[endless?{...blank(),board:true}:blank()])),'')
function pdfBeside(){
  const input=document.createElement('input'),target=book.id
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{const f=input.files[0];if(f&&book.id===target&&!halves.on)job(async()=>{toSide=true;try{await openFile(f,'')}finally{toSide=false}},'')}
  input.click()
}
function quickSplit(){
  if(halves.on){
    // Keep the book currently in use and return both tabs to the strip.
    return pushed(halves.active?(halves.side==='left'?'right':'left'):halves.side)
  }
  if(book.slides&&!reader.only||book.pages.some(p=>p.bg))return toggleReading()
  // Never take a book away from an existing pair just to fill the other half.
  const other=tabs.filter(t=>t.id!==book.id&&!pairOf(t.id))
  // Beside a PDF that is only read comes another tab. With none free, one is made
  if(reader.only){
    if(!roomForTwo())return
    if(!other.length){
      popup($('#splitView'),'<strong>Tạo tab mới bên cạnh</strong>'+btn('sideNew','book-plus','Sổ mới',true)+btn('sideBoard','infinity','Bảng vô hạn',true)+btn('sidePdf','file-text','PDF khác…',true))
      return pop.querySelector('button').focus({preventScroll:true})
    }
  }
  if(innerWidth<640||!other.length)return chooseBesidePdf()
  // Beside a board one usually wants a PDF, so there the choice is always given
  if(other.length===1&&!board()&&!reader.only)return beside(other[0].id,'right')
  const list=other.map(t=>'<button class="book" data-c="beside-'+escape(t.id)+'">'+ico(t.board?'infinity':'book-open')+'<span>'+escape(t.title)+'</span></button>').join('')
  popup($('#splitView'),`<strong>Chọn ${reader.only?'tab':'sổ'} bên phải</strong>`+list+(reader.only?'':'<hr>'+btn('besidePdf','file-text','Mở PDF bên cạnh',true)))
  pop.querySelector('button').focus({preventScroll:true})
}
// What a book has to do with a PDF: notes of its own for it, or the one it was written beside
const moreItem=()=>book.slides||book.pages.some(p=>p.bg)?btn('morePdf','file-plus','Thêm trang từ PDF…',true):''
const hasPdf=()=>!!book&&!pane&&book.pages.some(p=>p.pdf)
const readItem=()=>hasPdf()?btn('readPdf','book-open','Đọc PDF',true):''
const notesItem=()=>readItem()+moreItem()+(pane||halves.on||reader.active()||!book.slides&&!book.pages.some(p=>p.bg)?'':btn('reading','notebook-pen',book.slides?'Hiện PDF đi kèm':'Sổ ghi chú cho PDF này',true))
function toggleReading(){
  if(reader.only)return
  if(book.slides){
    book.reader.open=!book.reader.open;reader.mount(book);dirty();return
  }
  const pdf=book.pages.filter(p=>p.bg)
  if(pdf.length)return job(async()=>{
    const source=book.id,existing=(await F.books()).find(b=>b.source===source)
    const n=Math.max(0,pdf.indexOf(pg()))
    if(existing){
      const slide=pg().bg,from=pg().from
      await reach(existing.id);if(book.id!==existing.id)return
      if(book.reader){
        if(!book.reader.open){book.reader.open=true;reader.mount(book);dirty()}
        // Pages may have been added on either side since
        const same=from?book.slides.findIndex(s=>s.from===from):-1,i=same<0?existing.originals?.indexOf(slide)??-1:same
        const to=book.pages.findIndex(p=>p.slide===(i<0?n:i))
        if(to!==-1){await show(to);dirty()}
      }
    }else{
      const b=fresh(book.title.slice(0,62)+' · Ghi chú',[])
      // Every book owns its assets: deleting the original must not break the notes.
      b.index=n
      attach(b,pdf);if(book.origin)b.origin={...book.origin}
      const own=new Map(),copy=async id=>{if(!own.has(id))own.set(id,F.add(await F.blob(id)));return own.get(id)}
      for(const s of b.slides){s.bg=await copy(s.bg);if(s.pdf)s.pdf=await copy(s.pdf)}
      await switchBook(b);await F.mark(b.id,{source,originals:pdf.map(p=>p.bg)})
      toast('Đã tạo sổ ghi chú riêng cho PDF này')
    }
    setMode(writer)
  },'')
}
// The pages of a PDF, all of them or, from a long one, those that are asked for. Null if none are wanted after all.
// `have` are the numbers of those that are here already, when more are to join them
const lengthy=100
async function fromPdf(file,which,have=null,known){
  if(file.size>360e6)throw Error('Tệp quá lớn')
  toast(which+'Đang đọc PDF…',0)
  const pdf=await F.openPdf(file)
  try{
    if(have){
      const o=book.origin
      if(o&&o.print!==pdf.origin.print)throw Error('Đây là một PDF khác. Hãy chọn lại “'+o.name+'”.')
      if(have.size>=pdf.n)throw Error('Mọi trang của PDF này đã có trong sổ')
    }
    let list=Array.from({length:pdf.n},(_,i)=>i+1)
    if(have||pdf.n>lengthy){
      const contents=await pdf.chapters();$('#toast').hidden=true
      list=await choosePages(modal,{name:file.name.replace(/\.pdf$/i,''),n:pdf.n,contents,have:have||new Set(),room:F.most-(have?Math.max(book.pages.length,book.slides?.length||0):0),more:!!have})
      if(!list)return null
    }
    return {origin:pdf.origin,pages:await pdf.pages(list,(i,n)=>toast(`${which}Đang nhập PDF · trang ${i}/${n}`,0),known)}
  }catch(e){$('#toast').hidden=true;throw e}
  finally{await pdf.close()}
}
function chooseMore(){
  const input=document.createElement('input'),target=book
  input.type='file';input.accept='.pdf,application/pdf'
  input.onchange=()=>{const file=input.files[0];if(file&&book===target)job(()=>morePages(file),'')}
  input.click()
}
// More pages of the PDF this book was made from, or that lies beside it. They go where they belong in the PDF
async function morePages(file){
  const all=book.slides||book.pages.filter(p=>p.bg),got=await fromPdf(file,'',new Set(all.map(s=>s.from).filter(Boolean)),all.find(s=>s.pdf)?.pdf)
  if(!got)return
  record();const now=pg()
  const place=(list,q)=>{const i=list.findIndex(s=>s.from>q.from);list.splice(i<0?list.length:i,0,q)}
  if(book.slides){
    const was=book.slides,next=[...was],reading=was[book.reader.index];for(const q of got.pages)place(next,slideOf(q))
    // The notes stay with their pages, and each new page gets one to write on
    book.slides=next;book.reader={...book.reader,index:next.indexOf(reading)}
    if(!board()){
      const at=was.map(s=>next.indexOf(s));for(const p of book.pages)if(Number.isInteger(p.slide))p.slide=at[p.slide]
      next.forEach((s,i)=>{if(was.includes(s))return;const k=book.pages.findIndex(p=>p.slide>i);book.pages.splice(k<0?book.pages.length:k,0,{...blank('dots',1,wide(now)),slide:i})})
    }
    book.index=Math.max(0,book.pages.indexOf(now));reader.mount(book)
  }else for(const q of got.pages)place(book.pages,q)
  book.origin=got.origin;await show(Math.max(0,book.pages.indexOf(now)));dirty()
  toast(`Đã thêm ${got.pages.length} trang`,4000,true)
}
// A PDF let go over the page is read beside it. Over the tabs it opens as a book, as other files do anywhere.
async function attachPdf(f){
  const got=await fromPdf(f,'');if(!got)return
  record();attach(book,got.pages);book.origin=got.origin;reader.mount(book);await show(idx);dirty()
  toast(board()?'Đã đặt PDF cạnh bảng':'Đã đặt PDF cạnh trang viết',3000,true)
}
const carriesFiles=e=>[...e.dataTransfer?.types||[]].includes('Files')
const besideHere=e=>!pane&&!halves.on&&book&&!book.slides&&shelfEl.hidden&&!covered()&&!e.target.closest?.('#tabs')&&!book.pages.some(p=>p.bg)
document.addEventListener('dragover',e=>{
  if(!carriesFiles(e))return
  // Otherwise the browser would leave the app to show the file
  e.preventDefault();const pdf=[...e.dataTransfer.items].length===1&&[...e.dataTransfer.items][0].type==='application/pdf';halves.show(pdf&&besideHere(e)?'left':null)
})
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)halves.show(null)})
document.addEventListener('drop',e=>{
  if(!carriesFiles(e))return
  e.preventDefault();halves.show(null);const files=[...e.dataTransfer.files];if(!files.length||busy||covered()||gesture)return
  if(files.length===1&&/\.pdf$/i.test(files[0].name)&&besideHere(e))return void job(()=>attachPdf(files[0]),'')
  if(pane&&!files.every(f=>f.type.startsWith('image/')))return tell({files})
  openFiles(files)
})

function pick(accept,several=false){
  const input=$('#file');input.value='';input.accept=accept;input.multiple=several;input.click()
}
async function job(fn,say='Đã xong'){
  if(busy)return
  busy=true;close()
  try{await fn();if(say)toast(say,1200)}
  catch(e){console.error(e);toast(e.name==='PasswordException'?'Hãy mở khóa PDF trước khi nhập.':e.message||'Không mở được tệp',5000)}
  finally{busy=false}
}
$('#file').onchange=e=>{
  const files=[...e.target.files];if(files.length)openFiles(files)
}
// Several files open in a tab each. One that fails does not stop the others
function openFiles(files){
  job(async()=>{
    const failed=[],asked={};let why,some=false
    for(const [i,file] of files.entries())try{if(await openFile(file,files.length>1?`${i+1}/${files.length} · `:'',asked)!==false)some=true}catch(e){console.error(e);why=e;failed.push(file.name)}
    if(files.length===1&&why)throw why
    if(failed.length)throw Error('Không mở được: '+failed.join(', '))
    if(some)toast('Đã xong',1200)
  },'')
}
// While the shelf is open, files are put there without opening them
async function receive(b,extra){
  const props={...b.shelf,...extra};delete b.shelf
  if(toSide)return putBeside(b,props)
  if(shelfEl.hidden)await switchBook(b)
  else{await F.save(b);props.folder=shelf.inside}
  await F.mark(b.id,props);await reloadShelf()
}
// A PDF is opened to be read, in a tab without paper and pens, or as a book to write on its pages
function askWay(name){
  return new Promise(done=>{
    let way=null
    modal('Mở PDF','<p class="about">“'+escape(name)+'”</p><div class="ways"><button type="button" data-way="read">'+ico('book-open')+'<b>Chỉ đọc</b><small>Mở ngay, nhẹ máy. Có mục lục và liên kết</small></button><button type="button" data-way="write">'+ico('notebook-pen')+'<b>Viết lên PDF</b><small>Mỗi trang PDF thành một trang vở</small></button></div><label class="check-row"><input type="checkbox" id="always"> Luôn mở như vậy (đổi lại trong Cài đặt)</label>',()=>{},'Mở')
    dialog.className='asking';update()
    for(const b of all('.ways button'))b.onclick=()=>{way=b.dataset.way;if($('#always').checked){app={...app,pdf:way};keepApp(app);share()}dialog.close()}
    dialog.addEventListener('close',()=>done(way),{once:true});$('.ways button').focus()
  })
}
const titled=name=>name.replace(/\.pdf$/i,'').slice(0,72)
async function openToRead(file,which){
  toast(which+'Đang mở PDF…',0)
  const got=await F.openForReading(file,(i,n)=>toast(`${which}Đang mở PDF · ${i}/${n}`,0)).finally(()=>$('#toast').hidden=true)
  await receive({...fresh(titled(file.name),[blank()]),slides:got.slides,reader:{open:true,only:true,linkedScroll:false,index:0,ratio:45,zoom:1},origin:got.origin},{pdf:true})
}
// The other way round: the PDF this book was made from, to read, in a tab of its own at the same page. What is written stays here
async function readPdf(){
  const p=pg().pdf?pg():book.pages.find(p=>p.pdf),id=book.id,num=p.num||1,old=(await F.books()).find(b=>b.reads===id)
  const turn=()=>{const i=book.slides?.findIndex(s=>s.from===num);if(i>=0&&book.reader.index!==i){book.reader.index=i;reader.mount(book);dirty(false)}}
  if(old){await reach(old.id);if(book.id===old.id)turn();return}
  const title=book.title,name=book.origin?.name||title+'.pdf',got=await F.openForReading(new File([await F.blob(p.pdf)],name),()=>{})
  await receive({...fresh(title.slice(0,64)+' · Đọc',[blank()]),slides:got.slides,reader:{open:true,only:true,writes:id,linkedScroll:false,index:clamp(num-1,0,got.slides.length-1),ratio:45,zoom:1},origin:got.origin},{pdf:true,reads:id})
}
// The PDF that was only read becomes a book with its pages to write on, under the same name and in the same tab
async function writeOnPdf(at){
  // It has a book already
  const own=book.reader.writes;if(own&&(await F.books()).some(b=>b.id===own)){const num=book.slides[at].from;await reach(own);const i=book.id===own?book.pages.findIndex(p=>p.from===num):-1;if(i>=0)await show(i);return}
  const target=book,s=book.slides[at],file=new File([await F.blob(s.pdf)],book.origin?.name||book.title+'.pdf')
  const got=await fromPdf(file,'',null,s.pdf);if(!got||book!==target)return
  $('#toast').hidden=true;history=[];future=[];const lock=book.reader.upright;delete book.slides;delete book.reader;if(lock)book.upright=true
  book.pages=got.pages;book.origin=got.origin;for(const p of got.pages)touched.add(p)
  reader.mount(book);const i=got.pages.findIndex(p=>p.from>=s.from);historyUI();const shown=show(i<0?0:i);centreAcross();await shown;setMode(writer);dirty();showTabs();toast('Giờ bạn có thể viết lên PDF này',2500)
}
async function openFile(file,which,asked={}){
  if(file.size>360e6)throw Error('Tệp quá lớn')
  if(/\.sotoan$/i.test(file.name))return receive(await F.restore(file))
  if(!/\.pdf$/i.test(file.name)){if(!shelfEl.hidden)throw Error('Chỉ thêm được PDF hoặc tệp .sotoan vào giá sách');if(reader.only)throw Error('PDF này chỉ để đọc. Nhấn Viết lên PDF trước khi chèn ảnh');return insertImage(file)}
  const way=asked.way||=app.pdf==='ask'?await askWay(file.name):app.pdf;if(!way)return false
  if(way==='read')return openToRead(file,which)
  const got=await fromPdf(file,which);if(!got)return false
  await receive({...fresh(file.name.slice(0,-4),got.pages),origin:got.origin},{pdf:true});if(shelfEl.hidden)setMode(writer)
}
async function insertImage(file){
  await bring(pg());const img=F.add(file),im=await F.load(img)
  let k=Math.min(670/im.width,pg().h*.7/im.height,1)
  place({kind:'image',img,color,w:k*im.width,h:k*im.height})
}
// Copy, cut and paste what is selected, also into another book or the other half. Pasted, it lies where the pointer is, or in
// the middle if that is not over the paper; pasted there once more, a little further down
const clip='application/x-sotoan',typing=()=>document.activeElement?.matches('input,textarea,select')
const canClip=()=>!!selected&&!busy&&!gesture&&!covered()&&shelfEl.hidden&&!typing()
let pastedAt=null
for(const k of ['copy','cut']){
  // The menu of the Mac app asks first whether there is anything to copy
  document.addEventListener('before'+k,e=>{if(canClip())e.preventDefault()})
  document.addEventListener(k,e=>{
    if(!canClip())return
    e.preventDefault();pastedAt=null;const objs=parts(selected),words=objs.map(o=>o.kind==='text'?o.text:o.kind==='formula'||o.kind==='graph'?o.expr:'').filter(Boolean)
    e.clipboardData.setData(clip,F.toText(objs));if(words.length)e.clipboardData.setData('text/plain',words.join('\n'))
    // A picture that is not saved yet could not be found by the other half
    F.keep(objs.map(o=>o.img).filter(Boolean)).catch(console.error)
    if(k==='cut')command('remove').catch(sorry);else toast('Đã sao chép',1200)
  })
}
async function pasteObjects(text){
  const s=stage.getBoundingClientRect(),over=lately&&stage.contains(document.elementFromPoint(lately.x,lately.y)),at=over?[lately.x,lately.y]:[s.left+s.width/2,s.top+s.height*.43]
  // The page that lies there gets it
  if(!board()){const l=leafAt(at[1]);if(l&&l.i!==idx)activate(l.i)}
  await bring(pg());const items=await F.fromText(text,book),o=items.length>1?{kind:'group',items}:items[0],b=bounds(o),q=paper.getBoundingClientRect()
  pastedAt=pastedAt&&pastedAt.p===pg()&&pastedAt.at.every((v,i)=>v===at[i])?{...pastedAt,n:pastedAt.n+1}:{p:pg(),at,n:0}
  const off=pastedAt.n*22/scale;let x=(at[0]-q.left)/scale+off,y=(at[1]-q.top)/scale+off,k=1
  if(board()){x+=view.x;y+=view.y}
  else{
    // All of it on the page, smaller if it comes from a board and is larger than that
    k=Math.min(1,(pg().w-12)/b.w,(pg().h-12)/b.h);const w=b.w*k/2,h=b.h*k/2;x=clamp(x,w+6,pg().w-w-6);y=clamp(y,h+6,pg().h-h-6)
  }
  transform(o,structuredClone(o),x-b.x-b.w/2*k,y-b.y-b.h/2*k,k,b.x,b.y,k)
  const ready=board()?parts(o).map(v=>v.kind==='stroke'?pack(v):v):parts(o)
  insert(ready.length>1?{kind:'group',items:ready}:ready[0])
}
document.addEventListener('beforepaste',e=>{if(!typing())e.preventDefault()})
document.onpaste=e=>{
  if(busy||covered()||!shelfEl.hidden||reader.only||document.activeElement===title||typing())return
  const mine=e.clipboardData.getData(clip);if(mine){e.preventDefault();if(!gesture)job(()=>pasteObjects(mine),'');return}
  const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
  if(file){e.preventDefault();job(()=>insertImage(file))}
}
// What concerns the tabs and the shelf is done by the window that has them
const ours=/^(open|tab|shut|cat)-|^(openTab|splitView|swapSides|shelf|new|newBoard|import|rename|setup|settings|theme|dress|steady|force)$/
const whileReading=/^(open|tab|shut|bk)-|^(openTab|reopen|new|newBoard|shelf|theme|setup|plain|dress|force|sound|rename|help|settings|steady|melt|grow|mini|pressure|touch|straight|scratch|merging|penAfter|waveBack|zoomDial|dialing|tapping|catch|predict|fast|smooth|import|backup|pan)$/
async function command(id,el){
  if(busy||!book||gesture)return
  // The menu stays for the next step of the size
  if(el?.matches('.onoff'))queueMicrotask(flip)
  else if(!(/^(plus|minus|fit)$/.test(id)&&el&&pop.contains(el)))close()
  if(pane&&ours.test(id))return tell({do:id})
  if(id.startsWith('cat-'))return Object.hasOwn(cats,id.slice(4))&&openSetup(id.slice(4))
  if(id==='setupClose')return closeSetup()
  if(id==='splitView')return quickSplit()
  if(id==='swapSides')return swapSides()
  if(id==='besidePdf')return chooseBesidePdf()
  if(id==='sideNew'||id==='sideBoard'){close();return newBeside(id==='sideBoard')}
  if(id==='sidePdf'){close();return pdfBeside()}
  if(id==='morePdf')return chooseMore()
  if(id.startsWith('beside-')){
    const other=id.slice(7)
    if(!halves.on&&tabs.some(t=>t.id===other&&other!==book.id&&!pairOf(other)))return beside(other,'right')
    return
  }
  if(id==='reading'||id==='refClose')return toggleReading()
  if(id.startsWith('ref')||['insertClip','clipText','cancelClip'].includes(id))return reader.action(id)
  if(id==='space'&&!board()){setMode(mode==='space'?writer:'space');return}
  if(reader.only){
    // Nothing here is about paper or pens
    if(id==='next'||id==='prev')return reader.action(id==='next'?'refNext':'refPrev')
    if(!whileReading.test(id))return
  }
  if(pg().away)await bring(pg())
  if(id.startsWith('#'))return recolor(id)
  if(id.startsWith('bk-'))return shelfCommand(id.slice(3))
  if(id==='marks')return markMenu(el?.getClientRects().length?el:marksButton())
  if(id==='home')return goHome()
  if(id==='mk-toggle')return toggleMark()
  if(id.startsWith('mk-go-'))return goMark(id.slice(6))
  if(id.startsWith('mk-edit-'))return editMark(id.slice(8))
  if(id.startsWith('mk-drop-')){writeMark(id.slice(8),null);return markMenu(marksButton())}
  if(id.startsWith('style-'))return restyle(id.slice(6))
  if(['graph','formula','text'].includes(id))return editor(id)
  if(id==='img')return pick('image/png,image/jpeg,image/webp')
  if(id==='shapes'||id==='two'||id==='three')return shapeMenu($('[data-c=shapes]'),id!=='two')
  if(id.startsWith('shape-')){
    const t=id.slice(6),g=makeGeo(t,0,0,Math.min(405,pg().h*.74),color)
    place(g);if(t==='axes')hint('Chọn Tên trục để ghi tên theo bài: x, y, t, v…')
    if(g.solid)hint('Kéo đỉnh để chỉnh (giữ Shift để khóa trục). Chọn Xoay để xoay khối.');return
  }
  if(id==='select')teach('select','Khoanh quanh phần cần chọn, hoặc nhấn vào một đối tượng')
  if(id.startsWith('rub-')){rubber=id.slice(4);doomed=null;savePen();controls();cursor();overlay();return}
  if(id.startsWith('only-')){onlyColor=id.slice(5);controls();return}
  if(id.startsWith('fig-'))return chooseFigure(id.slice(4))
  if(modes.includes(id)){setMode(id);if(id==='tape'&&el&&simple()&&!float.at.tools.includes(id))float.set(true);if(id==='line'&&el&&!simple())figureMenu(el);return}
  if(board()&&(id==='next'||id==='prev'))return scrollView(0,(id==='next'?.8:-.8)*stage.clientHeight)
  if(/^p\d+$/.test(id)||id==='next'||id==='prev'){
    if(innerWidth<=820)document.body.classList.add('closed')
    holdPage(!!el?.closest('#pages'))
    document.body.classList.remove('showPages')
    await show(id==='next'?idx+1:id==='prev'?idx-1:+id.slice(1));dirty(false);return
  }
  if(id.startsWith('aux-')){
    construction=id.slice(4);picks=[];rotate=false;controls();overlay();constructionHint();return
  }
  if(id.startsWith('dec-')){
    construction='dec:'+id.slice(4);picks=[];rotate=false;controls();overlay();constructionHint();return
  }
  if(id==='finishPlane'){finishPlane();return}
  if(id==='geoNames'){renameGeoPoints();return}
  if(id==='undoAux'){undoGeoPart('aux');return}
  if(id==='undoDecor'){undoGeoPart('decor');return}
  if(/^(open|tab)-/.test(id))return reach(id.replace(/^\w+-/,''))
  if(id.startsWith('shut-'))return closeTab(id.slice(5))
  if(id.startsWith('paper-')){record();pg().paper=id.slice(6);changed();return}
  switch(id){
    case 'openTab':{
      const books=await F.books()
      popup(el,btn('new','book-plus','Tạo sổ mới',true)+btn('newBoard','infinity','Tạo bảng vô hạn',true)+btn('import','folder-open','Mở PDF hoặc tệp sổ',true)+btn('rename','pen-line','Đổi tên sổ này',true)+'<hr><strong>Sổ trên máy</strong>'+books.map(b=>`<button class="book ${book.id===b.id?'on':''}" data-c="open-${b.id}">${ico(b.board?'infinity':'book-open')}<span>${escape(b.title)}</span><small>${b.board?'Bảng':b.n+' tr.'}</small></button>`).join(''));break
    }
    case 'new':case 'newBoard':newBook(id==='newBoard');break
    case 'shelf':await openShelf();break
    case 'theme':openSetup('look');break
    case 'setup':openSetup();break
    case 'plain':swap(()=>setSimple(!simple()));break
    case 'dress':openSetup('bar');break
    case 'more':moreMenu(el);break
    case 'force':openSetup('force');break
    case 'sound':sound=!sound;if(sound&&!volume)volume=50;savePen();controls();break
    case 'overview':overview();break
    case 'rename':rename();break
    case 'help':
      modal('Cách dùng',keys('<p><b>Chia đôi màn hình</b> bằng nút cạnh dấu + hoặc Ctrl + \\. Nhấn lại để trở về một khung. Bạn cũng có thể kéo một tab xuống nửa trái hoặc nửa phải của trang. Viết được ở cả hai bên. Nhấn tab khác để xem riêng sổ đó, nhấn lại tab đôi để trở về hai bên. Kéo hai nửa tab rời nhau, hoặc kéo vạch giữa sát mép, để thôi. Kéo một tệp PDF từ máy vào trang để vừa đọc vừa ghi chú: bật Đồng bộ nếu muốn chuyển trang cùng nhau; chọn Cắt vùng, khoanh một phần PDF rồi kéo sang trang viết hoặc nhấn Chèn.</p><p><b>Giãn dòng</b> cho phép kéo xuống giữa hai dòng để chèn chỗ trống, kéo lên để thu lại. Phần không vừa sẽ sang trang tiếp theo. Ctrl + Z để hoàn tác.</p><p>Viết bằng bút hoặc chuột. Bút máy (F) cho nét thanh nét đậm, bút chì (P) có vân giấy và tiếng viết. Dùng một ngón tay để kéo trang, hai ngón để thu phóng. Giữ nét cuối khoảng nửa giây để kẻ thẳng.</p><p>Vẽ từng cạnh bằng Đường và hình, các đầu cạnh tự chụm vào nhau. Sau đó dùng Chọn nhấn vào hình: các cạnh thành một khối kéo đỉnh và xoay được.</p><p>Ở chế độ Chọn, khoanh trọn những nét cần chọn rồi kéo đi, đổi màu, nhân đôi hoặc xóa. Nét nào còn lòi ra ngoài vùng khoanh thì không được chọn. Nhấn vào một đối tượng để chọn riêng.</p><p>Đang viết, nhấn giữ vào hình, ảnh, chữ hoặc nét khoảng nửa giây, thấy hiện khung thì thả ra là chọn được: kéo để di chuyển, kéo mũi tên vòng để xoay. Nhấn ra ngoài là viết tiếp. Nhấn nhanh vẫn là chấm mực. Giữ yên hơn một giây thì vòng màu mở ra quanh bút: đưa bút về phía một màu rồi thả để đổi, về giữa rồi thả để thôi.</p><p>Chọn hình rồi kéo đỉnh, kéo góc dưới để đổi cỡ, kéo mũi tên vòng ở góc trên để xoay. Đổi cỡ không làm đổi độ dày nét. Chọn Xoay để xoay khối trong không gian. Chọn Dựng rồi chạm các điểm theo thứ tự.</p><p>Bảng vô hạn: mở từ nút + cạnh các tab. Lăn chuột hoặc kéo để đi mọi hướng, nút khung ngắm cạnh số % để xem toàn bảng.</p><p>Đường và hình (L): chọn đường, mũi tên hoặc hình rồi kéo để vẽ. Giữ Shift để vẽ vuông, tròn đều.</p><p>Giá sách (nút ở góc trên bên phải): xem mọi quyển sổ, gom vào thư mục, chọn kiểu bìa và màu bìa. Sổ để lâu bìa sẽ cũ dần.</p><p>Cài đặt (nút bánh răng cạnh Giá sách): chọn nút nào hiện ra, bút, cử chỉ, màu giao diện.</p><p>Nút lông vũ ở góc trên bên phải: giao diện đơn giản, chỉ còn một thanh nổi. Kéo thanh tới bốn cạnh để đổi chỗ, nó tự bám vào góc hoặc giữa cạnh. Nhấn lại công cụ đang dùng, hoặc rê vào nút mũi tên cạnh nó, để chọn màu, độ dày, kiểu nét.</p><p>Mỗi sổ mở trong một tab ở trên cùng. Nhấn + để mở thêm sổ hoặc nhiều tệp cùng lúc, nhấn × để đóng tab. Đóng tab không xóa sổ.</p><p>Thanh trang bên trái: kéo một trang lên xuống để xếp lại. Kéo trang ra ngoài thanh, hoặc nhấn vào trang rồi nhấn Delete, để xóa.</p><p>Tẩy (E): xóa cả nét, từng phần, hoặc khúc thừa tới giao điểm gần nhất. Khi viết, gạch qua lại nhiều lần lên nét cũng xóa được.</p><p>B · Bút &nbsp; E · Tẩy &nbsp; V · Chọn &nbsp; H · Kéo trang (giữ H rồi rê chuột, không cần nhấn)<br>Giữ phím công cụ · Dùng tạm, thả ra là về công cụ cũ<br>Ctrl + Z / Y · Hoàn tác / Làm lại<br>Ctrl + B · Đánh dấu trang hoặc vị trí<br>Ctrl + cộng, trừ, 0 · Phóng to, thu nhỏ, về 100%<br>Ctrl + S · Tải bản sao có thể sửa<br>Esc · Bỏ chọn hoặc thoát trình chiếu</p><p>Sổ tự lưu trong trình duyệt trên máy. Tải tệp .sotoan trước khi xóa dữ liệu trình duyệt, chuyển máy hoặc đổi hồ sơ.</p>'),()=>{},'Đã hiểu');break
    case 'settings':openSetup('pen');break
    case 'steady':openSetup('steady');break
    case 'melt':app={...app,melt:!app.melt};keepApp(app);share();break
    case 'mini':app={...app,mini:!app.mini};keepApp(app);share();controls();if(app.mini)teach('mini','Bản đồ hiện ra khi phóng to trang, hoặc khi bảng đã có nét',3200);break
    case 'grow':app={...app,grow:!app.grow};keepApp(app);share();break
    case 'pressure':pressure=!pressure;savePen();toast(pressure?'Đã bật lực nhấn':'Nét đều');break
    case 'touch':penOnly=!penOnly;savePen();toast(penOnly?'Dùng ngón tay để di chuyển':'Có thể viết bằng ngón tay');break
    case 'straight':straight=!straight;savePen();toast(straight?'Giữ để kẻ thẳng':'Đã tắt kẻ thẳng tự động');break
    case 'scratch':scratch=!scratch;savePen();toast(scratch?'Dùng bút gạch qua lại nhiều lần lên nét để xóa':'Đã tắt gạch bỏ để xóa',3500);break
    case 'merging':merging=!merging;savePen();controls();toast(merging?'Tô chồng lên nhau vẫn một màu, không đậm thêm':'Tô chồng lên nhau sẽ đậm dần',3000);break
    case 'penAfter':
      penAfter=!penAfter;savePen();if(mode==='select'){if(penAfter&&selected)setMode(writer,selected);else controls()}
      toast(penAfter?'Khoanh hoặc nhấn chọn xong là cầm lại bút. Phần đã chọn vẫn kéo, xoay được':'Chọn xong vẫn giữ công cụ Chọn',3500);break
    case 'waveBack':waveBack=!waveBack;savePen();toast(waveBack?'Đang cầm công cụ khác, vẫy nhanh trên không để cầm lại bút':'Đã tắt vẫy bút',3500);break
    case 'zoomDial':zoomDial=!zoomDial;savePen();toast(zoomDial?'Giữ yên bàn tay hoặc phím H để mở vòng thu phóng':'Đã tắt vòng thu phóng',3500);break
    case 'dialing':dialing=!dialing;savePen();toast(dialing?'Giữ yên bút hơn một giây để mở vòng màu, đưa bút về phía màu rồi thả':'Đã tắt vòng màu',3500);break
    case 'tapping':tapping=!tapping;savePen();toast(tapping?'Đang viết, nhấn giữ vào hình hoặc nét tới khi hiện khung rồi thả ra để chọn':'Đã tắt nhấn giữ để chọn',3500);break
    case 'catch':catching=!catching;savePen();toast(catching?'Đầu đường thẳng tự bắt vào đỉnh, trung điểm, giao điểm':'Đã tắt bắt điểm');break
    case 'predict':foresee=!foresee;savePen();toast(foresee?'Đã bật dự đoán nét':'Đã tắt dự đoán nét');break
    case 'fast':fast=!fast;savePen();lowLatency();toast(fast?'Đã bật độ trễ thấp. Tắt nếu thấy nét nhấp nháy.':'Đã tắt độ trễ thấp',3500);break
    case 'smooth':silky=!silky;savePen();toast(silky?'Độ mượt '+strength+'%':'Đã tắt làm mượt nét');break
    case 'smoothPage':smoothPage();break
    case 'focus':document.body.classList.toggle('focus');controls();requestAnimationFrame(resize);break
    case 'leaves':leaf();break
    case 'sidebar':document.body.classList.toggle(reader.active()?'showPages':'closed');break
    case 'append':idx=book.pages.length-1
    case 'add':record();book.pages.splice(idx+1,0,notePage(pg()));show(idx+1);dirty();break
    case 'page':
      popup(el,row([['duplicate','copy','Nhân đôi trang',true],['earlier','arrow-up','Đưa lên',true],['later','arrow-down','Đưa xuống',true],['deletePage','trash-2','Xóa trang',true]])+(pg().bg?'':btn('turn',wide(pg())?'rectangle-vertical':'rectangle-horizontal',wide(pg())?'Xoay dọc trang này':'Xoay ngang trang này',true))+turnBook()+(book.pages.some(p=>p.pdf)?btn('findPdf','search','Tìm chữ trong PDF',true):'')+notesItem());break
    case 'reopen':return reopen()
    case 'readPdf':job(readPdf,'');break
    case 'findPdf':searchBookPdf();break
    case 'turn':job(()=>turnPages(!wide(pg())),'');break
    case 'lieAll':case 'standAll':job(()=>turnPages(id==='lieAll',true),'');break
    case 'paper':paperMenu(el);break
    case 'duplicate':record();book.pages.splice(idx+1,0,{...structuredClone(pg()),mark:undefined,key:undefined});show(idx+1);dirty();break
    case 'earlier':case 'later':{
      const to=idx+(id==='earlier'?-1:1);if(!book.pages[to])return
      record();let item=book.pages.splice(idx,1)[0];book.pages.splice(to,0,item);show(to);dirty();break
    }
    case 'deletePage':modal('Xóa trang '+(idx+1)+'?',keys('Có thể hoàn tác bằng Ctrl + Z.'),()=>{
      record();const [gone]=book.pages.splice(idx,1);if(!book.pages.length)book.pages.push(notePage(gone));show(idx);dirty()
    },'Xóa trang');break
    case 'clearPage':clearPage();break
    case 'dropPage':removePage(idx);break
    case 'undo':case 'redo':historyStep(id==='undo');break
    case 'restore':historyStep(true);break
    case 'done':letGo();break
    case 'bare':case 'shut':openAll(id==='bare');break
    case 'copy':{const o=structuredClone(selected);const d=board()?22/scale:22;transform(o,selected,d,d);insert(o);break}
    case 'remove':{const gone=new Set(parts(selected));record();pg().objs=list().filter(o=>!gone.has(o));setMode(holding());changed();break}
    case 'rotate':rotate=!rotate;construction='';picks=[];hint(rotate?spinHint:'');controls();overlay();break
    case 'join':{const made=offer(selected,true);if(made)combine(made);break}
    case 'split':split();break
    case 'labels':editable().labels=!selected.labels;controls();changed();break
    case 'construct':
      if(construction){setMode(holding(),selected);break}
      popup(el,'<strong>Dựng điểm & đường</strong><div class="aux-grid">'+Object.entries(commands).map(([k,[n]])=>btn('aux-'+k,'triangle',n,true)).join('')+'</div><hr><strong>Ký hiệu & thiết diện</strong><div class="aux-grid">'+Object.entries(decorCommands).map(([k,[n]])=>btn('dec-'+k,'pen-line',n,true)).join('')+'</div><hr>'+btn('geoNames','type','Đổi tên các điểm',true)+(selected.aux.length?btn('undoAux','undo-2','Bỏ bước dựng cuối',true):'')+(selected.decor?.length?btn('undoDecor','trash-2','Bỏ ký hiệu / thiết diện cuối',true):''));break
    case 'edit':editor(selected.kind,selected);break
    case 'toText':toText();break
    case 'upright':if(book.upright)delete book.upright;else book.upright=true;controls();dirty(false);toast(book.upright?'Chỉ cuộn lên xuống':'Cuộn được mọi hướng',1800);break
    case 'fit':magnify(1);if(!board())centreAcross();break
    case 'plus':case 'minus':magnify(zoom*(id==='plus'?1.2:1/1.2));break
    case 'import':pick('.pdf,.sotoan',true);break
    case 'export':popup(el,row([['backup','book-marked','Tệp sổ có thể sửa',true],['pdf','file-text',board()?'PDF cả bảng':'PDF toàn bộ sổ',true],...!board()?[['pdfCustom','sliders-horizontal','PDF tùy chọn…',true]]:[],...dark()?[['pdfPrint','file-text','PDF nền trắng để in',true]]:[],['png','image',board()?'Ảnh PNG cả bảng':'Ảnh PNG trang này',true]])+(strips.length?'<small>Băng đang che cũng che trong PDF và ảnh.</small>':''));break
    case 'backup':job(async()=>{toast('Đang đóng gói…',0);await F.backup(book)});break
    case 'pdfCustom':if(!board())exportPdfDialog();break
    case 'pdf':case 'pdfPrint':case 'png':if(board()){exportBoard(id);break}
      if(id==='pdf')job(()=>F.exportPdf(book,render,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0),{overlay:renderOverlay}))
      else job(async()=>F.download(await F.encode(await render(pg())),book.title+'-'+(idx+1)+'.png'));break
  }
}
function exportPdfDialog(){
  const total=book.pages.length,marked=book.pages.flatMap((p,i)=>p.mark?[i]:[]),hasRuled=book.pages.some(p=>!p.bg)
  let scope='all',compact=false
  modal('Xuất PDF tùy chọn',`<label>Phạm vi trang</label><div class="seg" id="pdfScope">
    <button type="button" data-sc="all" class="on">Tất cả (${total})</button>
    <button type="button" data-sc="current">Trang ${idx+1}</button>
    ${marked.length?`<button type="button" data-sc="marked">Đã đánh dấu (${marked.length})</button>`:''}
    <button type="button" data-sc="range">Chọn khoảng</button></div>
    <div id="rangeWrap" hidden><label for="pdfRange">Nhập số trang hoặc khoảng (ví dụ: 1-3, 5, 8-10)</label><input id="pdfRange" value="1-${total}" placeholder="1-3, 5"></div>
    <label>Chất lượng</label><div class="seg" id="pdfQual">
    <button type="button" data-q="0" class="on">Nét cao (giữ vector PDF)</button>
    <button type="button" data-q="1">Nhẹ để gửi nhanh</button></div>
    ${hasRuled?'<label class="check-row"><input type="checkbox" id="pdfPlain"> Nền trắng sạch để in (ẩn dòng kẻ, chấm, ô vuông)</label>':''}`,()=>{
    const pages=scope==='current'?[idx]:scope==='marked'?marked:scope==='range'?pageRanges($('#pdfRange').value,total).map(n=>n-1):null
    const plain=!!$('#pdfPlain')?.checked,suffix=scope==='current'?`-tr${idx+1}`:scope==='marked'?'-danh-dau':''
    job(()=>F.exportPdf(book,render,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0),{pages,plain,compact,overlay:renderOverlay,name:book.title+suffix}))
  },'Xuất PDF')
  dialog.className='wide'
  for(const b of all('#pdfScope button'))b.onclick=()=>{
    scope=b.dataset.sc;for(const q of all('#pdfScope button'))q.classList.toggle('on',q===b)
    $('#rangeWrap').hidden=scope!=='range';if(scope==='range'){$('#pdfRange').focus();$('#pdfRange').select()}
  }
  for(const b of all('#pdfQual button'))b.onclick=()=>{
    compact=b.dataset.q==='1';for(const q of all('#pdfQual button'))q.classList.toggle('on',q===b)
  }
}
function searchBookPdf(){
  const pdfPages=book.pages.map((p,i)=>p.pdf&&p.num?{i,pdf:p.pdf,num:p.num}:null).filter(Boolean)
  if(!pdfPages.length)return toast('Tệp PDF cũ chưa lưu lớp văn bản để tìm kiếm')
  modal('Tìm chữ trong PDF',`<label for="bookQuery">Nhập từ khóa (không cần gõ dấu)</label><input id="bookQuery" type="search" placeholder="Ví dụ: phuong trinh, bai 2…"><div class="hits" id="bookHits"></div>`,()=>{},'Đóng')
  dialog.className='wide'
  let t=0,lastFound=[],revision=0
  const input=$('#bookQuery')
  const run=async()=>{
    clearTimeout(t)
    const seq=++revision,q=input.value.trim(),box=$('#bookHits')
    const stale=()=>seq!==revision||!input.isConnected||!dialog.open
    if(stale()||!box)return
    if(!q){lastFound=[];box.innerHTML='';return}
    const byPdf=new Map()
    for(const item of pdfPages){if(!byPdf.has(item.pdf))byPdf.set(item.pdf,[]);byPdf.get(item.pdf).push(item)}
    const found=[]
    for(const [pdfId,items] of byPdf){
      const res=await F.searchPdf(pdfId,q,items.map(x=>x.num),stale).catch(()=>[])
      if(stale())return
      for(const r of res)found.push({page:items[r.index].i,snippet:r.snippet})
    }
    found.sort((a,b)=>a.page-b.page);lastFound=found
    box.innerHTML=found.length
      ?found.slice(0,40).map(r=>`<button type="button" data-go="${r.page}"><b>Trang ${r.page+1}</b><span>${escape(r.snippet)}</span></button>`).join('')
      :'<small class="none">Không tìm thấy từ khóa này trong PDF.</small>'
    for(const b of all('#bookHits [data-go]'))b.onclick=()=>{dialog.close();show(+b.dataset.go)}
  }
  input.oninput=()=>{
    revision++;lastFound=[];clearTimeout(t)
    $('#bookHits').textContent=input.value.trim()?'Đang tìm…':''
    if(input.value.trim())t=setTimeout(run,180)
  }
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(lastFound.length){dialog.close();show(lastFound[0].page)}else run()}}
}
function exportBoard(id){
  job(async()=>{
    if(!list().length)throw Error('Bảng chưa có gì để xuất')
    const p=pg(),a=extent(p)
    if(id!=='png')return F.exportBoard(id==='pdf'?book:{...book,pages:[{...p,ground:undefined}]},a,tiles(p,a),renderArea,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0))
    const k=Math.min(2,Math.sqrt(16e6/a.w/a.h),12000/Math.max(a.w,a.h))
    F.download(await F.encode(await renderArea(p,a,k)),book.title+'.png')
  })
}
function constructionHint(){
  if(construction.startsWith('dec:')){
    const kind=construction.slice(4)
    if(kind==='plane')return hint(picks.length<3?`Chọn các đỉnh thiết diện (≥ 3) · ${picks.length}`:`Đã chọn ${picks.length} đỉnh · Chạm lại đỉnh đầu hoặc bấm Khép thiết diện`)
    const n=decorCommands[kind][1],msg=kind==='right'?'Chọn đỉnh góc vuông trước, rồi hai điểm trên hai cạnh':'Chọn hai đầu đoạn thẳng (chọn lại để đổi 1–3 gạch)'
    return hint(msg+' · '+picks.length+'/'+n)
  }
  const n=commands[construction][1]
  const msgs={
    mid:'Chọn hai điểm',join:'Chọn hai điểm cần nối',reflect:'Chọn điểm trước, rồi tâm đối xứng',
    foot:'Chọn điểm trước, rồi hai điểm trên đường thẳng',parallel:'Chọn điểm trước, rồi hai điểm xác định phương song song',
    symLine:'Chọn điểm trước, rồi hai điểm trên trục đối xứng',
    bisect:'Chọn đỉnh góc trước, rồi hai điểm trên hai cạnh',
    centroid:'Chọn ba đỉnh tam giác',circum:'Chọn ba đỉnh tam giác',ortho:'Chọn ba đỉnh tam giác',
    meet:'Chọn hai điểm mỗi đường thẳng'
  }
  hint((msgs[construction]||'Chọn điểm')+' · '+picks.length+'/'+n)
}
function finishPlane(){
  if(construction!=='dec:plane'||picks.length<3||!selected)return
  const o=structuredClone(selected);o.decor??=[]
  if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
  o.decor.push({kind:'plane',ids:picks.slice(),color})
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}
// The usual pairs, across and up
const usual=[['x','y'],['t','x'],['t','v'],['V','p']]
function renameAxes(target){
  const now=axisNames(target)
  modal('Tên trục',`<p>Để trống ô nào thì chỗ đó không ghi tên.</p><div class="pt-grid">${['Trục ngang','Trục dọc','Gốc'].map((n,i)=>`<div class="pt-item"><small>${n}</small><input maxlength="16" data-axis="${i}" aria-label="${n}" value="${escape(now[i])}"></div>`).join('')}</div><div class="sym-pad">${usual.map(([a,b],i)=>`<button type="button" data-pair="${i}">O${a}${b}</button>`).join('')}<button type="button" data-pair="">Không ghi tên</button></div>`,()=>{
    const o=structuredClone(target),at=list().indexOf(target);nameAxes(o,all('[data-axis]').map(i=>i.value.trim()))
    if(at>=0){record();list()[at]=o;setMode(holding(),o);changed()}
  },'Lưu tên')
  for(const b of all('[data-pair]'))b.onclick=()=>{const p=usual[b.dataset.pair];all('[data-axis]').forEach((i,k)=>i.value=p?[...p,'O'][k]:'')}
}
function renameGeoPoints(){
  if(!selected||selected.kind!=='geo')return
  if(selected.type==='axes')return renameAxes(selected)
  const target=selected,pts=pointNames(target)
  if(!pts.length)return toast('Hình này không có điểm để đặt tên')
  modal('Đổi tên các điểm',`<p>Sửa tên đỉnh hoặc để trống để ẩn riêng điểm đó.</p><div class="pt-grid">${pts.map((p,k)=>`<div class="pt-item"><small>${p.aux?'Điểm dựng':'Đỉnh'} ${k+1}</small><input maxlength="8" data-pt="${p.index}" value="${escape(p.name)}" placeholder="Ẩn"></div>`).join('')}</div>`,()=>{
    const o=structuredClone(target)
    for(const inp of all('[data-pt]'))setPointName(o,+inp.dataset.pt,inp.value.trim())
    o.labels=true
    record();const at=list().indexOf(target);if(at>=0){list()[at]=o;setMode(holding(),o);changed()}
  },'Lưu tên điểm')
  dialog.className='wide'
}
function undoGeoPart(part){
  if(!selected||selected.kind!=='geo')return
  const o=structuredClone(selected)
  if(part==='decor'){
    if(!o.decor?.length)return
    o.decor.pop();if(!o.decor.length)delete o.decor
  }else{
    if(!o.aux.length)return
    const gone=o.aux.pop()
    if(gone.mode!=='join'){
      const max=o.pts.length+o.aux.filter(a=>a.mode!=='join').length
      if(o.decor){o.decor=o.decor.filter(d=>d.ids.every(i=>i<max));if(!o.decor.length)delete o.decor}
      if(o.wires)o.wires=o.wires.filter(([i,j])=>i<max&&j<max)
    }
  }
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}
function pickVertex(i){
  if(i<0)return
  if(construction==='dec:plane'){
    if(picks.length>=3&&i===picks[0])return finishPlane()
    if(picks.includes(i))return
    picks.push(i);controls();constructionHint();overlay();return
  }
  if(picks.includes(i))return
  picks.push(i);constructionHint();overlay()
  if(construction.startsWith('dec:')){
    const kind=construction.slice(4)
    if(picks.length!==decorCommands[kind][1])return
    const o=structuredClone(selected);o.decor??=[]
    if(kind==='tick'){
      const [a,b]=picks[0]<picks[1]?picks:[picks[1],picks[0]]
      const at=o.decor.findIndex(d=>d.kind==='tick'&&d.ids[0]===a&&d.ids[1]===b)
      if(at>=0){
        const next=(o.decor[at].n||1)+1
        if(next>3){o.decor.splice(at,1);toast('Đã bỏ đánh dấu cạnh',1600)}
        else{o.decor[at].n=next;toast(`Đã đánh dấu ${next} gạch`,1600)}
      }else{
        if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
        o.decor.push({kind:'tick',ids:[a,b],n:1})
      }
    }else if(kind==='right'){
      const [v,a,b]=picks
      const at=o.decor.findIndex(d=>d.kind==='right'&&d.ids[0]===v&&(d.ids[1]===a&&d.ids[2]===b||d.ids[1]===b&&d.ids[2]===a))
      if(at>=0){o.decor.splice(at,1);toast('Đã bỏ ký hiệu góc vuông',1600)}
      else{
        if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
        o.decor.push({kind:'right',ids:[v,a,b]})
      }
    }
    if(!o.decor.length)delete o.decor
    record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed();return
  }
  if(picks.length!==commands[construction][1])return
  const o=structuredClone(selected)
  const names=mesh(o).names
  let name=[...'MNPQHIJKOLTUVXYZ'].find(s=>!names.includes(s))||'M'+o.aux.length
  o.aux.push({mode:construction,ids:picks.slice(),name})
  if(!mesh(o).points.at(-1)&&construction!=='join'){picks=[];constructionHint();overlay();return toast('Không xác định được điểm dựng. Kiểm tra các điểm đã chọn.')}
  if(o.aux.length>100)return toast('Hình đã có 100 phép dựng.')
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}

const touches=new Map()
let pinch=null,lastPen=0,hold
function xy(e,r=(board()?stage:paper).getBoundingClientRect()){return [(e.clientX-r.left)/scale+view.x,(e.clientY-r.top)/scale+view.y]}
// From the force a pen reports to the weight of the line. Amplifying it moves light and heavy further apart
const force=f=>hand?f**(2**(hand/100)):f
function weigh(f){const w=.28+force(f)*1.35;return amp>100?clamp(1+(w-1)*amp/100,.1,2):clamp(w,.32,1.65)}
const forceOf=e=>e.pointerType==='pen'?e.pressure:unnamed(e)
// Some tablets never say that a pen came near, and Chromium then calls them a mouse. But a button of a mouse always counts
// as exactly half pressed, so any other force comes from a pen, for as long as that touch lasts
let penlike=false
function unnamed(e){
  if(e.pointerType!=='mouse'||!e.buttons)return null
  const f=e.pressure;if(f>0&&f!==.5)penlike=true;else if(e.type==='pointerdown')penlike=false
  return penlike?f:null
}
function pressureVal(e){const f=pressure?forceOf(e):null;return f===null?1:weigh(f)}
// Every pen is heard: higher with more speed, louder with more force
// On a chalkboard all ink is chalk
const voice=()=>dark()&&mode!=='marker'?'chalk':inks(mode)?mode:'pencil'
const firmness=e=>{const f=forceOf(e);return f===null?.5:clamp(force(f)*(1+(amp-100)/300),0,1)}
function hear(g,e){
  if(!sound||g.laser)return
  g.heard=true
  const t=g.trace,[x,y,at]=t.at(-1);let j=t.length-1;while(j>0&&at-t[j][2]<28)j--
  scrape(Math.hypot(x-t[j][0],y-t[j][1])*scale/Math.max(6,at-t[j][2]),firmness(e),volume/100,voice())
}
// On a chalkboard the eraser is of felt. It is heard on the board, and fuller while it takes chalk away
const felt=()=>sound&&dark()&&rubber!=='trim'
function brush(g,e){
  if(!felt())return
  const [x,y,at]=g.felt||[e.clientX,e.clientY,e.timeStamp-8],t=e.timeStamp-at;if(t<4&&g.felt)return
  if(g.mutated&&g.tearing){g.tearing=false;g.dusty=e.timeStamp}
  g.felt=[e.clientX,e.clientY,e.timeStamp];g.heard=true
  scrape(Math.hypot(e.clientX-x,e.clientY-y)/Math.max(6,t),e.timeStamp-(g.dusty??-1e9)<160?.95:.6,volume/100,'felt')
}
// The end of a stroke in progress is wet: the last few points may still be smoothed, and a predicted
// tail may run ahead of them. It is repainted on every sample and never saved.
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
  const o=g.obj
  // These are cleared as a whole by whatever is drawn next
  if(o.marker||o.line)return
  const c=ctx(live),run=o.dash&&measure(o,g.run,dry(g))
  // Whole device pixels, so neither the clear nor the clip leaves a soft seam
  const {x:X,y:Y}=view,x=Math.floor((r[0]-X)*ratio),y=Math.floor((r[1]-Y)*ratio),w=Math.ceil((r[2]-X)*ratio)-x,h=Math.ceil((r[3]-Y)*ratio)-y
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(x,y,w,h)
  c.beginPath();c.rect(x,y,w,h);c.clip();aim(c)
  if(o.pts.length===1)ink(c,o)
  // Bounds of complete blocks are stable once all their segments are dry.
  // Revisit every intersecting block, including earlier loops of this stroke.
  const blocks=g.blocks??=[],stop=dry(g),step=64
  for(let i=1;i<stop;i++){
    if((i-1)%step===0&&i+step<=stop){
      const box=blocks[(i-1)/step]??=area(o.pts,i-1,i+step-1,o.size+rimmed(o))
      if(box[2]<=r[0]||box[0]>=r[2]||box[3]<=r[1]||box[1]>=r[3]){i+=step-1;continue}
    }
    const b=area(o.pts,i-1,i,o.size+rimmed(o))
    if(b[2]>r[0]&&b[0]<r[2]&&b[3]>r[1]&&b[1]<r[3])ink(c,o,i,i+1,run)
  }
  c.restore()
}
function extend(g,ahead=true){
  const o=g.obj,c=ctx(live),end=o.pts.at(-1)
  const next=ahead&&foresee&&!o.line?predict(g.trace,30/scale,.03/scale,1/scale):[]
  const pts=o.pts,from=dry(g),n=pts.length
  // Prediction exists only for this synchronous paint, even if the canvas throws.
  try{
    for(const [x,y] of next)pts.push([x,y,end[2]])
    if(o.marker||o.line){overlay();ink(c,o)}
    else if(from<pts.length)ink(c,o,from,Infinity,o.dash&&measure(o,g.run,from))
    else return
    g.wet=area(pts,Math.min(from,pts.length)-1,pts.length-1,o.size+rimmed(o))
  }finally{pts.length=n}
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
  // Keep the provisional tail for hold-to-straighten and nib lift. The next
  // sample replaces only that tail, leaving the settled arrays in place.
  g.settled=g.raw.length
  for(const [x,y,w,t] of g.stab.tail()){g.raw.push([x,y,w]);g.filter.times.push(t)}
  o.pts.splice(g.done,Infinity,...pts.slice(0,done-g.done));g.done=done
  o.pts.push(...smooth(g.raw,g.filter,done).pts);shape(g,from,g.filter.times)
}
// The fountain pen turns pressure into width, from the first point that is not final yet
function shape(g,from,times){
  if(!g.obj.nib)return
  g.times=times;widths(g.obj.pts,times,from,{scale:g.filter.scale,size:g.obj.size,flair})
}
function follow(g,x,y,w,t){
  if(g.settled!==undefined){
    g.raw.length=g.filter.times.length=g.settled
    g.settled=undefined
  }
  for(const q of g.stab.push(x,y,w,t)){g.raw.push(q.slice(0,3));g.filter.times.push(q[3])}
}
// Take everything off the page or the board, after asking once more. The paper, or the PDF page below, stays.
const wipeAll=()=>['clearPage','brush-cleaning',board()?'Xóa hết bảng này':'Xóa hết trang này']
function clearPage(){
  const b=book,i=idx,it=board()?'bảng này':'trang '+(i+1)
  if(!list().length)return toast((board()?'Bảng này':'Trang '+(i+1))+' đang trống, không có gì để xóa')
  modal(`Xóa hết nội dung ${it}?`,`<p>${board()?'Mọi thứ trên bảng sẽ bị xóa, kể cả phần nằm ngoài màn hình.':`Mọi nét viết, hình, chữ và ảnh trên trang ${i+1} sẽ bị xóa. ${pg().bg?'Trang PDF bên dưới':'Nền giấy'} và các trang khác giữ nguyên.`} ${keys('Lỡ xóa thì nhấn Ctrl + Z để lấy lại.')}</p><button type="button" id="keep">Không xóa</button>`,()=>{
    // The other half of the window may have turned to another book meanwhile
    if(book!==b||idx!==i)throw Error('Trang đang mở đã đổi, hãy đóng bảng này và thử lại')
    record();pg().objs=[];setMode(mode);changed();toast('Đã xóa hết nội dung '+it,6000,true)
  },'Xóa hết')
  // Enter alone must not confirm it
  dialog.className='danger';$('#keep').onclick=()=>dialog.close();$('#keep').focus()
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
// With low latency the wet stroke stays up for a frame or two, so the ink never blinks
function uncover(frames){
  if(!fast||!frames){if(gesture?.type!=='ink')overlay();return}
  requestAnimationFrame(()=>uncover(frames-1))
}
let presenter=null
function lowLatency(){
  // In a frame these events come in the coordinates of the whole window, so the ink would lie beside the pen
  stage.onpointerrawupdate=fast&&!pane?early:null
  presenter=null
  // Where supported, the system itself draws ink between our last point and the pen
  if(fast&&!pane)navigator.ink?.requestPresenter({presentationArea:live}).then(p=>{if(fast)presenter=p}).catch(()=>{})
}
// Paint a 240 Hz pen sample even if the previous one took a couple of ms.
// Batch bursts from high polling rate mice and keep every point.
function early(e){
  const g=gesture
  if(g?.type!=='ink'||e.pointerId!==g.id)return
  const all=e.getCoalescedEvents?.()||[]
  g.early=true;g.late.push(...(all.length?all:[e]))
  if(performance.now()-g.painted>=(e.pointerType==='pen'?2:4))write(g,e,g.late)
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
  c.save();c.beginPath();c.arc(g.caught[0],g.caught[1],7/scale,0,7);c.lineWidth=2/scale;c.strokeStyle=mark();c.fillStyle='#ffffffb0';c.fill();c.stroke();c.restore()
}
function write(g,e,batch){
  const rect=(board()?stage:paper).getBoundingClientRect()
  const [x,y]=xy(e,rect),dx=x-g.x,dy=y-g.y,o=g.obj,was=dry(g);let moved=false
  g.late=[]
  if(o.line){o.pts[1]=[...land(g,x,y),1];lay(g)}
  else{
    retract(g)
    const times=spread(g.trace.at(-1)[2],batch.map(ev=>ev.timeStamp))
    batch.forEach((ev,i)=>{
      const [a,b]=xy(ev,rect),[u,v,w]=g.pen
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
      hold=setTimeout(()=>{const p=g.raw;if(gesture===g&&nearlyStraight(p)){
        retract(g);o.line=true;delete o.nib;o.pts=[[...land(g,p[0][0],p[0][1],null),1]];o.pts[1]=[...land(g,p.at(-1)[0],p.at(-1)[1]),1];lay(g)
      }},580)
    }
    hear(g,e);soften(g)
    if(!o.marker&&dry(g)>was)ink(ctx(live),o,was,dry(g),o.dash&&measure(o,g.run,dry(g)))
    extend(g)
  }
  g.painted=performance.now()
  // The system trail is opaque and unbroken, so it would show through a highlighter and fill in dashes
  if(presenter&&!o.marker&&!o.dash&&o.lead===undefined)try{presenter.updateInkTrailStartPoint(e,{color:o.color,diameter:Math.max(1,o.size*(o.nib?o.pts.at(-1):g.pen)[2]*scale)})}catch{}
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
// Cache the ink once per drag and move that transparent layer over the original paper.
// The model changes only on pointerup, so Escape, palm rejection and capture loss are safe.
function beginSpace(g){
  const gap=gapAt(pg(),g.y,bounds)
  if(!gap)return toast('Đặt bút phía trên phần ghi chú cần dời')
  const ink=F.canvas(base.width,base.height),c=ink.getContext('2d')
  c.loose=true;c.scale(ratio,ratio)
  for(const o of list())if(gap.below.has(o))object(c,o)
  gesture={...g,gap,ink,type:'space',page:pg()}
  sheet(ctx(base),pg(),{kind:'group',items:[...gap.below]});whole=onPaper=null;tape.lay(seat.el,pg(),[...gap.below])
  previewSpace(gesture,0)
}
function previewSpace(g,distance){
  const {cut,plan}=g.gap,p=g.page,next=g.plan=plan(distance)
  const c=ctx(live),end=cut+next.dy
  c.clearRect(0,0,p.w,p.h)
  c.save()
  if(next.overflow){
    c.beginPath();c.rect(0,0,p.w,next.breakAt+next.dy);c.clip()
  }
  c.drawImage(g.ink,0,next.dy,p.w,p.h);c.restore()
  c.save();c.fillStyle=next.dy<0?'#f3992c28':'#0c8e7e20';c.fillRect(0,cut,p.w,next.dy)
  c.lineWidth=1.6/scale;c.strokeStyle=mark();c.setLineDash([7/scale,5/scale])
  for(const y of [cut,end]){c.beginPath();c.moveTo(0,y);c.lineTo(p.w,y);c.stroke();c.setLineDash([])}
  c.restore()
  const rows=Math.round(Math.abs(next.dy)/spacing(p)*10)/10
  hint(next.oversize?'Khối quá cao để chuyển trang':(next.dy<0?'Thu ':'Chèn ')+rows+' dòng'+(next.overflow?' · Phần dư sẽ sang trang sau':''))
}
function finishSpace(g,cancel){
  g.ink.width=0;hint('')
  if(cancel||g.page!==pg()||!g.ended||Math.abs(g.plan.dy)*scale<3)return draw()
  const made=applyGap(pg(),g.gap,g.plan,transform),next=book.pages[idx+1]
  const reuse=made.length>1&&next&&!next.away&&!next.bg&&!next.objs.length&&next.slide===pg().slide&&next.w===pg().w&&next.h===pg().h
  if(reuse)made[1]={...next,objs:made[1].objs}
  if(made.length>1&&!reuse&&book.pages.length>=800){draw();return toast('Sổ đã đủ 800 trang. Hãy thu bớt khoảng trống.')}
  record();book.pages.splice(idx,reuse?2:1,...made)
  show(idx,false);dirty();setMode(writer)
  if(made.length>1)toast('Đã chuyển phần dư sang trang '+(idx+2),3800,true)
}
function endGesture(cancel=false){
  const g=gesture;gesture=null;clearTimeout(hold)
  if(!g)return
  if(g.tuck)tuck(false)
  if(g.near){clearTimeout(cold);cold=setTimeout(freeze,1100)}
  if(g.type==='space')return finishSpace(g,cancel)
  const offered=!!g.offer;unoffer(g);noDial(g);if(g.type==='dial')return dialled(g,cancel)
  if(g.heard)hush()
  if(g.type==='ink'){
    // Lying on top of itself a highlight would flash darker
    retract(g);if(fast&&g.obj.marker)overlay()
    if(g.laser){const on=!cancel&&g.ended&&g.reach<steadyHand&&stripAt(g.x,g.y,12,true);if(on)peel(on);else if(!cancel)afterglow(g.obj);uncover(1);steadyGlows(false);return}
    if(!cancel&&tapped(g,offered))return
    if(!cancel&&!(g.obj.tip&&g.obj.pts.length<2)){
      if(scratch&&writes(mode)&&!g.obj.line){const gone=scratched(g.obj.pts,list(),1/scale);if(gone.length)return strike(gone)}
      if(g.obj.nib&&g.times)lift(g.obj.pts,g.times,performance.now(),{scale:g.filter.scale,size:g.obj.size,flair})
      record();list().push(board()?pack(g.obj):g.obj);born.set(list().at(-1),Date.now())
      ink(ctx(base),list().at(-1),0,Infinity,null,board()?easing(ratio):0);laid(list().at(-1));uncover(g.obj.marker?1:2);dirty();thumbSoon();if(plain(g.obj))closed()
    }else overlay()
  }else if(g.type==='figure'){
    if(!cancel&&!g.obj&&tapped(g,offered))return
    if(cancel||!g.obj)return overlay()
    record();list().push(g.obj);born.set(g.obj,Date.now());object(ctx(base),g.obj);laid(g.obj);uncover(2);dirty();thumbSoon()
  }else if(g.type==='erase'){if(g.mutated){changed();if(mode==='erase'&&only==='color')controls()}else overlay()}
  else if(g.grab)drop(g)
  else if(g.mutated){if(g.type==='turn'){if(g.pic&&g.turn!==undefined)turn(selected,g.original,g.turn,...g.pivot);hint(rotate?spinHint:'')}if((g.type==='point'||g.type==='rotate')&&solid(selected))fit(selected);changed()}
  else if(g.type==='lasso'){if(cancel)overlay();else choose(g)}
  else if(g.type==='pan'){if(!cancel&&g.ended&&g.tap&&g.reach<steadyHand&&g.ended-g.at<restFor)peek(g)}
  else if(g.type==='cover'){
    if(g.obj&&!cancel){record();list().push(g.obj);stickTapes();overlay();dirty();thumbSoon()}
    else{overlay();if(!cancel&&!tapped(g,offered)&&g.ended&&g.reach<steadyHand&&g.on)peel(g.on)}
  }
  else if(g.type==='move'&&!cancel&&!inks(mode)&&(selected.kind==='group'||!hit(selected,g.x,g.y)))choose(g)
}
function stretch(g,x,y,even){
  g.obj=Math.hypot(x-g.x,y-g.y)*scale<6?null:makeFigure(figure,g.x,g.y,x,y,{color,size,dash:lineStyle},even)
  overlay();if(g.obj)object(ctx(live),g.obj)
}
// While writing only what is right under the pen counts, and inside an empty figure there is nothing
const tapHits=(o,x,y)=>inks(mode)?drawnAt(o,x,y,6/scale):hit(o,x,y,9/scale)
// A pen held still on something offers to select it: a frame appears, and letting go then selects. Before the
// frame it is a dot, held on until the frame is gone it is a dot again, and moving always writes.
const offerAt=400,inkAgain=2000,steadyHand=6
// Held longer still, the colours open round the pen, see wheel.js
const dialAt=1200,chargeAt=380
const wheel=colourWheel($('#wheel'),{calm,tick:i=>sound&&tick(volume/100,i*2)})
function ponder(g){
  if(dialing){
    const rests=()=>gesture===g&&g.reach<steadyHand
    g.hint=setTimeout(()=>rests()&&wheel.charge(g.cx,g.cy,tone(tinted()),dialAt-chargeAt),chargeAt)
    g.dial=setTimeout(()=>rests()&&dial(g),dialAt)
  }
  propose(g)
}
// What lies on top is found first, and a strip lies above all else
const topmost=(x,y)=>strips.findLast(o=>tapHits(o,x,y))||list().findLast(o=>tapHits(o,x,y))
function propose(g){
  if(!tapping)return
  g.wait=setTimeout(()=>{
    const o=gesture===g&&g.reach<steadyHand&&topmost(g.x,g.y);if(!o)return
    const b=bounds(o),el=document.createElement('div'),q={el,x:b.x-4,y:b.y-4,w:b.w+8,h:b.h+8,p:pg()}
    el.className='offer';(board()?paper:seat.el).append(el);seatGlow(q);g.offer=el
    if(!dialing)g.wait=setTimeout(()=>unoffer(g),inkAgain-offerAt)
  },offerAt)
}
function unoffer(g){clearTimeout(g.wait);g.offer?.remove();g.offer=null}
// The press is about a colour from now on, and leaves no ink
function dial(g){
  unoffer(g);if(g.type==='ink')retract(g);clearTimeout(hold);g.type='dial';g.late=[];overlay()
  const set=(mode==='marker'?markers:mode==='pencil'?['#3b3f45',...colors.slice(1)]:colors),own=tinted(),all=set.includes(own)?set:[...set,own]
  wheel.open(g.cx,g.cy,all.map(v=>[v,tone(v)]),tone(own))
}
function dialled(g,cancel){
  const got=wheel.close(!cancel&&!!g.ended);if(!got)return
  if(sound)tick(volume/100,0,true)
  const button=()=>[...all(`[data-c="${mode}"]`)].find(b=>b.getClientRects().length&&b.closest('#float,nav'))
  recolor(got.color);if(!calm())splash(got,button(),()=>bounce(button()))
}
const noDial=g=>{clearTimeout(g.hint);clearTimeout(g.dial);if(g.type!=='dial')wheel.drop()}
function reached(g,e){
  if(!g.tuck&&e.clientY<72&&simple()&&(g.type==='ink'||g.type==='erase')){g.tuck=true;tuck(true)}
  melt(g,e)
  g.reach=Math.max(g.reach,Math.hypot(e.clientX-g.cx,e.clientY-g.cy))
  if(g.reach>=steadyHand){unoffer(g);noDial(g)}
}
// What a press without a stroke does. One that only let go of a selection leaves no dot.
function tapped(g,offered){
  if(!g.ended||!(g.reach<steadyHand))return false
  if(offered){choose({...g,loop:[[g.x,g.y]]});cursor('move');return true}
  if(!g.fresh||g.ended-g.at>=inkAgain)return false
  overlay();return true
}
// A loop selects what it surrounds; a tap selects the object under it
function choose(g){
  const {x,y,loop}=g,tap=loop.every(([a,b])=>Math.hypot(a-x,b-y)*scale<6)
  const on=tap?[topmost(x,y)].filter(Boolean):enclosed(list(),loop,scale)
  if(!tap&&!on.length&&nearly(list(),loop))toast('Khoanh trọn cả nét hoặc hình thì mới chọn được',3500)
  // Lines that meet and close a shape become one figure, with corners to pull and a depth to turn in
  if(on.length&&on.every(o=>plain(o)&&!o.loose||solid(o))){
    const made=joined(on[0]);if(made&&(tap||made.used.length===on.length&&on.every(o=>made.used.includes(o))))return combine(made)
  }
  setMode(on.length?chooser():holding(),on.length>1?{kind:'group',items:on}:on[0]||null)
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
  told=2;setMode(chooser(),made);changed();toast('Đã ghép thành hình. Kéo đỉnh để chỉnh, chọn Xoay để xoay.',3600)
}
const strokeOf=(s,loose)=>{const o={kind:'stroke',color:s.color,size:s.size,line:true,pts:[[...s.a,1],[...s.b,1]]};if(s.dash)o.dash=s.dash;if(loose)o.loose=true;return board()?pack(o):o}
function split(){
  const o=selected,{points:p,helpers}=mesh(o),at=i=>[p[i][0]+o.x,p[i][1]+o.y]
  const items=[...linesOf(o),...helpers.filter(([i,j])=>p[i]&&p[j]).map(([i,j])=>({a:at(i),b:at(j),color:'#de6244',size:o.pen,dash:'dash'}))].map(s=>strokeOf(s,true))
  record();pg().objs=list().flatMap(q=>q===o?items:[q]);setMode(holding(),{kind:'group',items});changed()
}
// Say once or twice what a closed shape can become
let told=0
function closed(){
  if(told<2&&joined(list().at(-1))){told++;toast('Các cạnh đã khép kín. Dùng Chọn nhấn vào hình để kéo đỉnh hoặc xoay.',4500)}
}
function erase(g,x,y){
  // What is covered cannot be seen, so it is not erased either
  if(strips.some(o=>!tape.lifted(o)&&inFrame(o,x,y)))return
  if(rubber==='part')return wipeOut(g,[g.x,g.y],[x,y])
  if(rubber==='trim'){
    if(!g.begun){g.begun=true;const s=excess(x,y);if(s)snip(g,s,x,y)}
    else trimAlong(g,[g.x,g.y],[x,y])
    return
  }
  const o=(g.near||list()).findLast(o=>allowed(o)&&under(o,x,y));if(!o)return
  leave(g,o,o.type==='sketch'?whole3d(o,edgeAt(o,x,y,12/scale)):[]);tear(g,footprint(o))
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
  list().splice(list().indexOf(o),1,...now);g.near=null
}
const whole3d=(o,e)=>{const left=without(o,e);return Array.isArray(left)?left.map(s=>strokeOf(s)):[left]}
// What an eraser moving from a to b can reach at all, still from the lowest to the highest
function along([a,b],[u,v],m){
  const l=Math.min(a,u)-m,r=Math.max(a,u)+m,t=Math.min(b,v)-m,d=Math.max(b,v)+m
  return within(pg(),{x:l,y:t,w:r-l,h:d-t}).filter(o=>{const q=bounds(o),k=o.size||4;return q.x-k<=r&&q.x+q.w+k>=l&&q.y-k<=d&&q.y+q.h+k>=t})
}
// Holes in the ink are drawn over once all samples of a movement are done, close ones together
function tear(g,a){g.tearing=true;(g.torn??=[]).push(a)}
function repair(g){
  const all=g.torn;if(!all)return
  g.torn=null;const whole=board()?visible():{x:0,y:0,w:pg().w,h:pg().h}
  for(const a of cluster(all,whole)||[whole])mend(a)
}
// The part of every stroke under the eraser as it moved from a to b
function wipeOut(g,a,b){
  for(const o of along(a,b,wipe/scale+1)){
    if(!allowed(o)||o.fill)continue
    const r=rub(o,a,b,wipe/scale);if(!r)continue
    leave(g,o,r.left);if(r.area)tear(g,r.area)
  }
}
// The stretch of line under the pointer up to the nearest crossings
function excess(x,y,o=list().findLast(o=>allowed(o)&&!o.fill&&under(o,x,y))){
  if(!o)return null
  if(aimed?.o!==o||aimed.rev!==rev||aimed.scale!==scale)aimed={o,rev,scale,cuts:crossings(o,list().filter(q=>q!==o),2/scale)}
  const s=between(aimed.cuts,x,y);return s&&{...s,o}
}
function snip(g,s,x,y){
  const e=s.o.type==='sketch'&&s.whole&&edgeAt(s.o,x,y,12/scale)
  leave(g,s.o,e?whole3d(s.o,e):s.left);aimed=null;tear(g,footprint(s.o))
}
function trimAlong(g,a,b){
  for(let k=0;k<30;k++){
    let at=null;const o=along(a,b,3).findLast(o=>allowed(o)&&!o.fill&&(at=struck(o,a,b)));if(!o)return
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
  el.fine=fine;c.loose=true;c.scale(fine,fine);c.translate(m-b.x,m-b.y)
  if(o.kind==='group'&&board())several(c,o.items,{x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m,ratio:fine,scale:scale*fine/ratio});else object(c,o)
  el.margin=m;return el
}
function pinchState(){
  const [[x,y],[a,b]]=Array.from(touches.values())
  return {dist:Math.hypot(x-a,y-b)||1,cx:(x+a)/2,cy:(y+b)/2}
}
// Which part of the selection is at (x,y), if any
function grip(x,y){
  const b=selected&&bounds(selected);let type='',vertex=-1
  if(!b)return {type,vertex}
  if(selected.kind==='geo'&&!selected.round&&selected.pts.length>1&&roomy(selected)){
    vertex=mesh(selected).points.findIndex(v=>v&&Math.hypot(v[0]+b.x-x,v[1]+b.y-y)<Math.max(11,16/scale))
    if(vertex>=0&&(vertex<selected.pts.length||slider(selected,vertex))&&!rotate)type='point'
  }
  const [end,knob]=handlesOf(b)
  if(Math.hypot(x-knob[0],y-knob[1])<16/scale)return {type:'turn',vertex}
  const within=x>b.x-7&&y>b.y-7&&x<b.x+b.w+7&&y<b.y+b.h+7
  // On something small the handle would cover it all, so inside its frame a drag always moves it
  const small=Math.min(b.w,b.h)*scale<48&&x<b.x+b.w&&y<b.y+b.h
  if(Math.hypot(x-end[0],y-end[1])<18/scale&&!small)type='resize'
  else if(type!=='point'&&within)type=rotate&&selected.solid?'rotate':'move'
  return {type,vertex}
}
stage.onpointerdown=e=>{
  if(e.target.closest('button')||busy||e.button>0&&e.button!==2&&e.button!==5&&!(e.button===1&&board()))return
  // The room may have changed just now, as when the other half opens: the ink has to land where the pen is
  if(book&&seat&&!board()&&!gesture&&Math.abs(seat.el.offsetWidth-pageWidth(seat.p))>1)resize()
  const rolling=!!glide;close();glide=0;flight.now=null;arrive();if(borrowed)borrowed.used=true
  // A PDF opened as a tab can also share the desk with a notebook. Leave
  // ordinary paper writable and restore PDF annotation when the pair closes.
  const leaf=e.target.closest('.leaf')?.leaf,reference=(pane||halves.on)&&leaf?.p.bg
  if(e.pointerType==='pen'){
    lastPen=Date.now()
    if(gesture?.touch)endGesture(true)
    touches.clear();pinch=null
  }
  if(e.pointerType==='touch'){
    if(gesture&&!gesture.touch||Date.now()-lastPen<420)return
    touches.set(e.pointerId,[e.clientX,e.clientY]);stage.setPointerCapture(e.pointerId)
    if(mode==='space'&&!reference&&!gesture?.reference&&touches.size>=2){
      if(touches.size===2){
        const [a,b]=[...touches.values()],y=(a[1]+b[1])/2,leaf=leafAt(y)
        endGesture(true);activate(leaf.i)
        beginSpace({touch:true,id:e.pointerId,pair:[...touches.keys()],span:Math.abs(a[1]-b[1]),y:(y-paper.getBoundingClientRect().top)/scale})
      }
      return
    }
    if(touches.size>=2){endGesture(true);pinch=pinchState();return}
  }
  if(gesture)return
  stage.setPointerCapture(e.pointerId)
  const touch=e.pointerType==='touch',free=board()
  if(reference||mode==='pan'||(touch&&penOnly&&mode!=='space')||!leaf&&!free||e.button===1){
    gesture={id:e.pointerId,touch,reference:!!reference,type:'pan',reach:0,leaf,at:e.timeStamp,tap:e.button===0&&!rolling&&!reference,sideways:zoom>1,cx:e.clientX,cy:e.clientY,sx:free?view.x:stage.scrollLeft,sy:free?view.y:stage.scrollTop,path:[[e.clientY,e.timeStamp,e.clientX]]}
    if(!touch&&mode==='pan')restHand('press',e.clientX,e.clientY)
    return
  }
  const had=!!selected
  if(!free){activate(leaf.i);if(pg().away)return}
  else if(blurry)draw()
  else if(pending)travel()
  const [x,y]=xy(e),g={id:e.pointerId,touch,x,y,cx:e.clientX,cy:e.clientY,at:e.timeStamp,reach:0}
  if(mode==='space'&&!free&&e.button===0)return beginSpace(g)
  const on=mode!=='select'&&e.button===0&&stripAt(x,y,touch?18:12,mode==='tape')
  if(mode==='tape'&&e.button===0||on&&mode==='erase')return press(g,on)
  if(mode==='erase'||e.button===2||e.button===5){
    if(selected)setMode(holding())
    gesture={...g,type:'erase',pointer:e.pointerType};doomed=null;if(felt())pat(volume/100)
    if(rubber!=='whole'&&list().findLast(o=>allowed(o)&&under(o,x,y))?.fill)toast('Hình tô đặc chỉ xóa được bằng Cả nét')
    erase(gesture,x,y);repair(gesture);overlay();return
  }
  if(mode==='select'||selected){
    const {type,vertex}=grip(x,y)
    if(construction)return pickVertex(vertex)
    if(type==='turn'){const b=bounds(selected);gesture={...g,type,pivot:[b.x+b.w/2,b.y+b.h/2],original:selected};return}
    if(selected&&!type)setMode(mode)
    if(type||mode==='select'){gesture={...g,type:type||'lasso',vertex,original:selected,loop:[[x,y]]};return}
  }
  g.fresh=had
  if(on&&mode!=='laser')return press(g,on)
  const laser=mode==='laser',high=mode==='marker'
  if(mode==='line'&&!(figure in ends)){gesture={...g,type:'figure',obj:null};ponder(gesture);overlay();return}
  if(laser)steadyGlows(true)
  const obj={kind:'stroke',color:laser?'#fb354b':tinted(),size:laser?5:high?broad:mode==='fountain'?nibSize:mode==='pencil'?leadSize:size,marker:high,line:mode==='line',smooth:silky&&mode!=='line',pts:[[x,y,pressureVal(e)]]}
  if(obj.smooth)obj.crisp=true
  if(high&&merging)obj.merge=true
  if(laser){obj.bare=true;obj.rim='#ff9fb0'}
  if(mode==='fountain')obj.nib=true
  if(mode==='pencil')obj.lead=lead/100
  const dash=laser||high||obj.nib||mode==='pencil'?'solid':obj.line?lineStyle:style
  if(dash!=='solid')obj.dash=dash
  if(obj.line&&ends[figure])obj.tip=ends[figure]
  gesture={...g,type:'ink',laser,obj,raw:obj.pts.slice(),pen:obj.pts[0],done:0,run:[0],trace:[[x,y,e.timeStamp]],late:[],painted:0,
    stab:obj.smooth&&active(steady)?stabilizer(steady,scale,...obj.pts[0],e.timeStamp):null,
    filter:{scale,level:strength,times:[e.timeStamp]}}
  if(!laser){ponder(gesture);if(sound&&voice()==='chalk')knock(firmness(e),volume/100)}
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
    if(gesture?.pair){
      const [a,b]=gesture.pair.map(id=>touches.get(id))
      if(a&&b)previewSpace(gesture,(Math.abs(a[1]-b[1])-gesture.span)/scale)
      return
    }
    if(pinch&&touches.size>=2){
      const next=pinchState()
      magnify(zoom*next.dist/pinch.dist,pinch.cx,pinch.cy);scrollView(pinch.cx-next.cx,pinch.cy-next.cy);pinch=next;return
    }
  }
  const g=gesture
  if(!g&&!selected&&strips.length&&mode!=='select'&&e.pointerType!=='touch'){
    const on=stripAt(...xy(e),12,mode==='tape'||mode==='pan'||mode==='laser')
    if(!on!==(gripped!=='strip'))cursor(on?'strip':'')
    if(on){cancelAnimationFrame(hovering);if(doomed){doomed=null;overlay()}return}
  }
  if(!g&&mode==='erase'&&rubber==='trim'&&e.pointerType!=='touch')return hover(e)
  if(!g&&selected&&inks(mode)&&e.pointerType!=='touch'){const {type}=grip(...xy(e));if(type!==gripped)cursor(type);return}
  if(!g||e.pointerId!==g.id)return
  if(g.type==='dial')return wheel.move(e.clientX,e.clientY)
  reached(g,e)
  if(g.type==='ink'){
    // Samples received via pointerrawupdate must not be drawn twice.
    if(!g.early){
      const all=e.getCoalescedEvents?.()||[]
      write(g,e,all.length?all:[e])
    }else if(g.late.length)write(g,e,g.late)
    return
  }
  let [x,y]=xy(e),dx=x-g.x,dy=y-g.y
  if(g.type==='space')return previewSpace(g,dy)
  if(g.type==='pan'){
    // A finger that goes up or down never does so quite straight. Pages follow it sideways only once it means to
    if(g.touch&&!board()&&!g.sideways){const u=e.clientX-g.cx;if(Math.abs(u)>12&&Math.abs(u)>Math.abs(e.clientY-g.cy)*.6){g.sideways=true;g.cx=e.clientX}}
    const k=board()?scale:1;haulTo(g.sx+(g.touch&&!board()&&!g.sideways?0:g.cx-e.clientX)/k,g.sy+(g.cy-e.clientY)/k)
    if(!board()&&g.cy-e.clientY>12&&e.clientY<g.path.at(-1)[0])extendAtEnd(g)
    g.path.push([e.clientY,e.timeStamp,e.clientX]);if(g.path.length>12)g.path.shift()
    return
  }
  if(g.type==='erase'){
    if(rubber==='whole'){
      const n=Math.min(80,Math.ceil(Math.hypot(dx,dy)/8))
      // On the way only what lies near is looked at, anew after something is gone
      for(let i=1;i<=n;i++){g.near||=along([g.x,g.y],[x,y],12/scale+1);erase(g,g.x+dx*i/n,g.y+dy*i/n)}
      g.x=x;g.y=y;g.near=null;brush(g,e);repair(g);return
    }
    const all=e.getCoalescedEvents?.()||[]
    for(const ev of all.length?all:[e]){const [u,v]=xy(ev);erase(g,u,v);g.x=u;g.y=v}
    brush(g,e);repair(g)
    if(g.pointer!=='mouse')overlay()
    return
  }
  if(g.type==='figure')return stretch(g,x,y,e.shiftKey)
  if(g.type==='cover'){if(g.draws)unroll(g,x,y);return}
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
    else{s.pts[g.vertex]=orig.pts[g.vertex].slice();movePoint(s,g.vertex,dx,dy,e.shiftKey)}
  }else if(g.type==='rotate'){
    delete s.raw;s.yaw=orig.yaw+dx*.013;s.pitch=clamp(orig.pitch+dy*.012,-1.56,1.56)
  }else if(g.type==='resize'&&s.kind==='tape'&&!s.angle){
    // Only the size of a strip matters, not its proportions
    s.w=Math.max(20/scale,orig.w+dx);s.h=Math.max(12/scale,orig.h+dy);if(!board()){s.w=Math.min(s.w,pg().w-s.x);s.h=Math.min(s.h,pg().h-s.y)}
  }else if(g.type==='resize'){
    const b=bounds(orig),k=clamp(1+(dx*b.w+dy*b.h)/(b.w**2+b.h**2),Math.min(1,32/Math.max(b.w,b.h)),board()?60:Math.min(pg().w/b.w,pg().h/b.h))
    transform(s,orig,0,0,k,b.x,b.y)
  }else if(board())transform(s,orig,dx,dy)
  else{
    if(!g.grab)requestAnimationFrame(t=>drift(g,t))
    g.grab={clientX:e.clientX,clientY:e.clientY};carry(g)
  }
  overlay()
}
// ---- Dragging from one page to another. The canvases end with their page, so what sticks out of it is shown by a
// picture that lies over all pages. The page that has the middle of it when it is let go gets it.
function carry(g){
  const b=g.box??=bounds(g.original),[x,y]=xy(g.grab),r=paper.getBoundingClientRect(),place=(v,at)=>(v-at)/scale
  const top=place(leaves[0].el.getBoundingClientRect().top,r.top),end=place(leaves.at(-1).el.getBoundingClientRect().bottom,r.top),cy=b.y+b.h/2
  const dy=clamp(y-g.y,Math.min(0,top-cy),Math.max(0,end-cy)),leaf=leafAt(r.top+(cy+dy)*scale),q=leaf.el.getBoundingClientRect(),left=place(q.left,r.left)
  const dx=clamp(x-g.x,left+16-b.x-b.w,left+q.width/scale-b.x-16)
  g.dx=dx;g.dy=dy;transform(selected,g.original,dx,dy)
  if(leaf!==g.over){
    g.over?.el.classList.remove('aim');g.over=leaf;leaf.el.classList.toggle('aim',leaf!==seat)
    if(leaf.p.away)bring(leaf.p).catch(console.error)
  }
  const p=pg(),out=b.y+dy<-4||b.y+dy+b.h>p.h+4
  if(out&&!g.sheet){
    const pic=g.pic||picture(g.original),m=pic.margin,el=g.sheet=document.createElement('div'),pct=(v,all)=>v/all*100+'%'
    Object.assign(pic.style,{left:pct(4-m,b.w+8),top:pct(4-m,b.h+8),width:pct(b.w+2*m,b.w+8),height:pct(b.h+2*m,b.h+8)})
    el.className='lent';el.style.outlineColor=mark();el.append(pic)
  }
  if(out!==!!g.lent){
    g.lent=out;seat.el.classList.toggle('lending',out)
    if(out)seat.el.append(g.sheet);else g.sheet.remove()
  }
  if(out)seatGlow({el:g.sheet,x:b.x+dx-4,y:b.y+dy-4,w:b.w+8,h:b.h+8,p})
}
// Near the upper and lower edge the pages roll on, once the pointer has moved that way
function drift(g,last){
  requestAnimationFrame(t=>{
    if(gesture!==g)return
    const s=stage.getBoundingClientRect(),y=g.grab.clientY,edge=Math.min(80,s.height*.15),up=(s.top+edge-y)/edge,down=(y-s.bottom+edge)/edge
    if(up>0&&y<g.cy-12)stage.scrollTop-=Math.min(1,up)*1.1*Math.min(50,t-last);else if(down>0&&y>g.cy+12)stage.scrollTop+=Math.min(1,down)*1.1*Math.min(50,t-last)
    drift(g,t)
  })
}
function drop(g){
  g.over.el.classList.remove('aim');g.sheet?.remove();g.sheet?.firstChild?.removeAttribute('style');seat.el.classList.remove('lending')
  const s=selected,b=bounds(s),to=g.over,p=to.p
  // Wholly on the page, unless it only sticks out a little or did so before
  const inside=(y,h,all,was)=>{const over=y+h-all;return h>all-12?y:y<-16&&!(was<=y)?6:over>16&&!(was+h-all>=over)?all-h-6:y}
  if(to===seat||p.away){
    if(to!==seat)toast('Trang này chưa mở xong. Hãy thử lại.')
    const y=inside(b.y,b.h,pg().h,g.box.y);if(y!==b.y)transform(s,g.original,g.dx,g.dy+y-b.y)
    changed();return
  }
  // The size stays; only what is too large for that page shrinks
  const r=paper.getBoundingClientRect(),q=to.el.getBoundingClientRect(),n=q.width/p.w,k=Math.min(1,(p.w-12)/b.w,(p.h-12)/b.h),w=b.w*k,h=b.h*k
  const x=clamp((r.left+(b.x+b.w/2)*scale-q.left)/n-w/2,16-w,p.w-16),y=clamp((r.top+(b.y+b.h/2)*scale-q.top)/n-h/2,6,p.h-h-6)
  const items=parts(s),gone=new Set(items),from=idx
  pg().objs=list().filter(o=>!gone.has(o));dirty();activate(to.i)
  transform(s,structuredClone(s),x-b.x,y-b.y,k,b.x,b.y,k)
  list().push(...items);setMode(mode,s);changed();thumb(from)
  toast('Đã chuyển sang trang '+(to.i+1),1600)
}
// A quick swipe keeps rolling and slows down, so long notebooks are easy to skim
let glide=0,heldAt=null
function flick(g,now){
  const sideways=g.sideways,recent=g.path.filter(q=>now-q[1]<90)
  if(recent.length<2)return
  const [a,b]=[recent[0],recent.at(-1)]
  const speed=k=>(a[k]-b[k])/Math.max(1,b[1]-a[1]),free=board()
  let v=speed(0),u=!upright()&&(free||sideways)?speed(2):0,last=performance.now(),at=stage.scrollTop,left=stage.scrollLeft
  if(Math.hypot(u,v)<.25)return
  const run=glide=Symbol()
  requestAnimationFrame(function roll(t){
    if(glide!==run)return
    const dt=clamp(t-last,0,50);last=t;if(free)scrollView(u*dt,v*dt);else stage.scrollTo(left+=u*dt,at+=v*dt)
    if(!free&&v>0)extendAtEnd(g)
    u*=Math.exp(-dt/325);v*=Math.exp(-dt/325)
    if(Math.hypot(u,v)>.03&&(free||Math.abs(stage.scrollTop-at)<2))requestAnimationFrame(roll);else glide=0
  })
}
function up(e){
  touches.delete(e.pointerId);if(touches.size<2)pinch=null
  const g=gesture
  if(g?.pair?.includes(e.pointerId)){
    if(e.type==='pointerup')g.ended=e.timeStamp
    endGesture(e.type!=='pointerup');return catchUp()
  }
  if(g?.id!==e.pointerId)return catchUp()
  if(g.type==='space'&&e.type==='pointerup')previewSpace(g,xy(e)[1]-g.y)
  if(g.type==='pan'){arrive();lookSoon();if(g.touch&&e.type==='pointerup')flick(g,e.timeStamp)}
  if(g.late?.length)write(g,g.late.at(-1),g.late)
  if(g.type==='figure'&&e.type==='pointerup')stretch(g,...xy(e),e.shiftKey)
  if(g.draws&&e.type==='pointerup')unroll(g,...xy(e))
  if(e.type==='pointerup'){g.ended=e.timeStamp;if(g.type==='dial')wheel.move(e.clientX,e.clientY);else reached(g,e)}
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
  endGesture();catchUp()
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=up
window.onblur=()=>{if(leash&&(pane||halves.on))tell({hand:null});handOff();leash=null;if(halves.on)close();endGesture();due=null;giveBack();touches.clear();pinch=null}
// ---- The zoom wheel, see handwheel.js. It opens when the hand is held, by the key or by a press, and has not moved since.
// What it is about: the board or the pages of this half, or the PDF beside the notes
// A hand that presses a button on the pen meanwhile trembles, so it may stray this far from where the hold began
const restFor=350,ringFrom=100,looseHand=20
const sheetLens={get zoom(){return zoom},to:magnify,range:()=>board()?[farthest,8]:[leastPage,4],near:()=>board()?2:1.8}
const pdfLens={get zoom(){return reader.zoom},to:reader.to,range:()=>reader.range,near:()=>2}
let rest=null,spinning=null,homing=false,handAt=null
const zoomer=zoomWheel($('#zoomer'),{calm,icon:ico,update,tick:i=>sound&&tick(volume/100,i*2),spin:way=>enlarging(way)})
function lensAt(x,y){
  if(halves.on&&$('#pane').matches(':hover'))return null
  const el=document.elementFromPoint(x,y);return el&&reader.active()&&el.closest('#slides')?pdfLens:el&&stage.contains(el)?sheetLens:null
}
function restHand(by,x,y){
  handOff();handAt=null;if(!zoomDial)return
  const lens=lensAt(x,y);if(!lens)return
  const q=rest={by,x,y,lens},still=()=>rest===q&&mode==='pan'&&!covered()&&!busy&&(by==='key'?!!leash&&!gesture:by==='pdf'||gesture?.type==='pan')
  q.ring=setTimeout(()=>still()&&zoomer.charge(x,y,restFor-ringFrom),ringFrom)
  q.open=setTimeout(()=>{
    if(!still())return void handOff()
    // The paper may have followed a trembling hand a little. It stays as it is now
    arrive();glide=0;flight.now=null;if(borrowed)borrowed.used=true;if(lens===pdfLens)reader.release()
    clearTimeout(q.ring);[q.x,q.y]=handAt||[x,y];zoomer.open(q.x,q.y,lens.zoom)
  },restFor)
}
// Whatever was waiting or open is over
function handOff(){if(rest){clearTimeout(rest.ring);clearTimeout(rest.open);rest=null}spinning=null;if(zoomer.on)takeAgain();zoomer.close()}
// Let go: over one of the sizes, that is the one
function letHandGo(){const k=zoomer.choice;if(!k)return handOff();zoomer.close(true);preset(k)}
// The hand goes on from where it is now, not from where it was before the paper changed its size
function takeAgain(){
  const g=gesture;if(g?.type==='pan'&&handAt)Object.assign(g,{cx:handAt[0],cy:handAt[1],sx:board()?view.x:stage.scrollLeft,sy:board()?view.y:stage.scrollTop})
  if(leash)[leash.x,leash.y]=handAt||[null],leash.at=null
}
function holdHand(code){
  if(halves.on&&$('#pane').matches(':hover'))lately=null
  leash={x:null,...lately,far:0,code};cursor();if(lately&&!gesture)restHand('key',lately.x,lately.y)
}
function dropHand(){leash=null;if(rest?.by==='key')letHandGo();lookSoon();if(mode==='pan')cursor()}
// The key is pressed in one half, but it is about the one under the pointer
function theirHand(code){if(code)holdHand(code);else if(leash)dropHand()}
// Another tool in the hand, nothing pressed: a quick wave in the air takes the pen again, the one that was used last
const wave=waving()
document.addEventListener('pointermove',e=>{
  if(!waveBack||writes(mode)||e.pointerType==='touch')return
  if(e.buttons||gesture||borrowed||leash||rest||homing||busy||covered()||construction||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||document.activeElement?.matches('input,textarea,select'))return wave.forget()
  if(wave.seen(e.clientX,e.clientY,e.timeStamp)){wave.forget();setMode(writer);toast('Đã cầm lại bút',1200)}
},true)
// Before anything else hears of a movement: while the wheel is open the paper does not follow
document.addEventListener('pointermove',e=>{
  if(!rest&&!homing||e.pointerType==='touch')return
  handAt=[e.clientX,e.clientY]
  if(zoomer.on)zoomer.move(...handAt)
  else if(homing){if(!gesture&&!leash)return}
  else{if(Math.hypot(e.clientX-rest.x,e.clientY-rest.y)>=looseHand)handOff();return}
  lately={x:e.clientX,y:e.clientY};e.stopPropagation()
},true)
for(const t of ['pointerup','pointercancel'])document.addEventListener(t,()=>{if(rest&&rest.by!=='key')t==='pointerup'?letHandGo():handOff()},true)
// Whoever writes or drags before the size is reached has the paper at once
document.addEventListener('pointerdown',()=>{if(homing){homing=false;flight.now=null}},true)
$('#slides').addEventListener('pointerdown',e=>{if(mode==='pan'&&!e.button&&e.pointerType!=='touch'&&!reader.cutting)restHand('pdf',e.clientX,e.clientY)})
// Larger or smaller for as long as the pointer is there, gently at first, round the spot where the wheel opened
function enlarging(way){
  spinning=null;if(!way||!rest)return
  const me=spinning={},{lens,x,y}=rest,[least,most]=lens.range();let last=performance.now(),v=0
  requestAnimationFrame(function step(t){
    if(spinning!==me)return
    const dt=clamp((t-last)/1000,0,.04);last=t;v=Math.min(1,v+dt*4)
    const z=clamp(lens.zoom*Math.exp(way*v*dt*1.1),least,most);if(z!==lens.zoom){lens.to(z,x,y);zoomer.show(lens.zoom)}
    requestAnimationFrame(step)
  })
}
function preset(k){
  const {lens,x,y}=rest;rest=null;homing=true
  const done=()=>{if(homing){homing=false;takeAgain()}}
  if(k!=='wide')return settleAt(lens,k==='near'?lens.near():1,x,y,done)
  if(lens===pdfLens)return settleAt(lens,Math.min(1,reader.whole()),x,y,done)
  if(board()){const {x,y,z}=allOf();return fly(x,y,z,done)}
  const {z,pull}=written();settleAt(lens,z,x,y,done,pull)
}
// The pages that are written on, all of them in view if they fit. Otherwise as many as there is room for
function written(){
  const used=leaves.filter(l=>l.p.away||l.p.objs.length),[a,b]=used.length?[used[0],used.at(-1)]:[seat,seat],among=leaves.slice(leaves.indexOf(a),leaves.indexOf(b)+1)
  const sizes=among.map(l=>l.el.getBoundingClientRect()),tall=sizes.reduce((n,r)=>n+r.height,0)/zoom,broad=Math.max(...sizes.map(r=>r.width))/zoom,gaps=sizes.at(-1).bottom-sizes[0].top-tall*zoom
  const z=Math.min(1,(stage.clientHeight-40-gaps)/tall,(stage.clientWidth-40)/broad)
  if(z<leastPage)return {z:leastPage}
  return {z,pull(part){const s=stage.getBoundingClientRect(),t=a.el.getBoundingClientRect().top,u=b.el.getBoundingClientRect().bottom;stage.scrollBy(0,((t+u)/2-s.top-s.height/2)*part)}}
}
// Smoothly to a size, round a spot. `pull` moves the paper by its part of what is left on the way
function settleAt(lens,z,x,y,done,pull){
  const from=lens.zoom,run=flight.now={},t0=performance.now(),ms=calm()?0:clamp(260+220*Math.abs(Math.log(z/from)),260,900);let was=0
  const step=t=>{
    if(flight.now!==run)return done()
    const k=ms?clamp((t-t0)/ms,0,1):1,e=k<.5?4*k**3:1-(2-2*k)**3/2
    lens.to(k<1?from*(z/from)**e:z,x,y);if(was<1)pull?.((e-was)/(1-was));was=e
    if(k<1)requestAnimationFrame(step);else{flight.now=null;done()}
  }
  ms?requestAnimationFrame(step):step(t0)
}
// Pages may still be rolling when the pen comes down. They stay where it touched them, or the ink would run off below it.
const writing=()=>['ink','erase','figure','lasso'].includes(gesture?.type)&&!board()
stage.addEventListener('pointerdown',()=>{if(writing()&&heldAt?.g!==gesture)heldAt={g:gesture,left:stage.scrollLeft,top:stage.scrollTop}})
stage.addEventListener('wheel',e=>{if(writing()&&e.cancelable&&!mod(e))e.preventDefault()},{passive:false})
stage.addEventListener('scroll',()=>{
  if(!writing())return void(heldAt=null)
  if(heldAt?.g!==gesture)return
  if(Math.abs(stage.scrollTop-heldAt.top)>=1||Math.abs(stage.scrollLeft-heldAt.left)>=1)stage.scrollTo(heldAt.left,heldAt.top)
})
stage.onwheel=e=>{
  glide=0;flight.now=null
  const down=!mod(e)&&!e.shiftKey&&!gesture&&e.deltaY>Math.abs(e.deltaX)
  if(!down)wheelScroll=null
  // A Mac trackpad reports pinching as Ctrl + wheel with small steps
  if(mod(e)){e.preventDefault();if(!gesture)magnify(zoom*Math.exp(-e.deltaY*(mac&&e.ctrlKey?.01:.002)),e.clientX,e.clientY)}
  else if(board()){
    e.preventDefault();if(gesture)return
    const k=e.deltaMode===1?40:1,[dx,dy]=e.shiftKey&&!e.deltaX?[e.deltaY,0]:[e.deltaX,e.deltaY]
    scrollView(dx*k,dy*k)
  }else if(down){
    const now=performance.now()
    if(!wheelScroll||now>=wheelScroll.until)wheelScroll={}
    wheelScroll.until=now+350;wheelScroll.top=stage.scrollTop
    // There is no native scroll event if the last sheet already fits on screen.
    extendAtEnd(wheelScroll)
  }
}
// Over the tabs, a bar or the line between two halves there is nothing to enlarge, and the window itself must not be
document.addEventListener('wheel',e=>{if(mod(e))e.preventDefault()},{passive:false})
document.addEventListener('pointerdown',e=>{
  wheelScroll=null
  if(!pop.contains(e.target))close()
  if(!e.target.closest('aside,[data-c=sidebar]'))document.body.classList.remove('showPages')
  if(innerWidth<=820&&stage.contains(e.target))document.body.classList.add('closed')
})
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-c]')
  if(el)command(el.dataset.c,el).catch(err=>{console.error(err);toast(err.message)})
})
document.onkeydown=e=>{
  // The browser would enlarge the whole app instead of the paper
  const zoomed=mod(e)&&!e.altKey&&{'+':'plus','=':'plus','-':'minus','_':'minus','0':'fit'}[e.key]
  if(zoomed){e.preventDefault();if(pane)tell({zoom:zoomed});else zoomKey(zoomed);return}
  if(!setupEl.hidden){if(e.key==='Escape'&&!dialog.open){e.preventDefault();closeSetup()}return}
  if(mod(e)&&e.key===','&&!covered()&&!gesture&&!busy){e.preventDefault();return pane?tell({do:'setup'}):openSetup()}
  if(!shelfEl.hidden){if(e.key==='Escape'&&!covered()){e.preventDefault();if(pop.hidden)resume();else close()}return}
  if((e.ctrlKey&&e.key==='Tab'||mod(e)&&e.key.toLowerCase()==='w')&&(pane||tabs.length>1)&&!covered()){
    e.preventDefault();if(gesture||busy||sorter.busy())return
    title.blur();if(pane)return tell(e.key==='Tab'?{step:e.shiftKey?-1:1}:{do:'shut-'+book.id})
    if(e.key!=='Tab')return e.repeat||command('shut-'+book.id)
    return step(e.shiftKey?-1:1)
  }
  if(covered()||e.target.matches('input,textarea,select')||busy)return
  if(/^[1-9]$/.test(e.key)&&!mod(e)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault();if(e.repeat||gesture)return
    return pane?tell({nth:+e.key}):nthTab(+e.key)
  }
  if(mod(e)&&!e.altKey&&(e.key==='\\'||e.code==='Backslash')){
    e.preventDefault()
    if(!e.repeat&&!gesture&&!sorter.busy())command(e.shiftKey?'swapSides':'splitView').catch(sorry)
    return
  }
  if(mod(e)&&e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='t'&&!covered()&&!busy&&!gesture){e.preventDefault();if(!e.repeat){if(pane)tell({do:'reopen'});else command('reopen').catch(sorry)}return}
  if(mod(e)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='f'){
    if(reader.active()){e.preventDefault();reader.action('refSearch');return}
    if(book&&!board()&&book.pages.some(p=>p.pdf)){e.preventDefault();searchBookPdf();return}
  }
  let k=e.key.toLowerCase()
  const tool=!mod(e)&&!e.metaKey&&!e.altKey&&toolKeys[k]
  if(k==='escape'&&gesture?.type==='space'){endGesture(true);return}
  if(k==='escape'&&zoomer.on){e.preventDefault();handOff();return}
  if(tool==='pan'&&!e.repeat){holdHand(e.code);if(pane||halves.on)tell({hand:e.code})}
  // Held down, X makes the window of the Mac app invisible. The app itself brings it back, see chromium/main.cjs
  if(e.code==='KeyX'&&!mod(e)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&globalThis.sotoanMac?.peek){e.preventDefault();if(!e.repeat&&!gesture&&!sorter.busy())sotoanMac.peek();return}
  if(gesture){if(tool&&!e.repeat)due=[tool,e.code,e.timeStamp];return}
  if(sorter.busy()){e.preventDefault();if(k==='escape')sorter.cancel();return}
  if(k==='escape'){
    if(!pop.hidden)close()
    else if(reader.escape())return
    else if(document.body.classList.contains('focus'))command('focus')
    else letGo()
    return
  }
  if(tool&&reader.only&&tool!=='pan')return
  if(tool){e.preventDefault();if(!e.repeat)borrow(tool,e.code,e.timeStamp);return}
  // Holding the key down must not empty the book
  const gone=selected?'remove':held&&!e.repeat?'dropPage':null
  const id=mod(e)?{z:e.shiftKey?'redo':'undo',b:'mk-toggle',y:'redo',s:'backup',o:'import',d:selected?'copy':null}[k]:
  {n:e.repeat||e.metaKey?null:'mini',pageup:'prev',pagedown:'next',delete:gone,backspace:mac?gone:null}[k]
  if(id&&!e.altKey){e.preventDefault();command(id)}
}
document.onkeyup=e=>{
  if(leash&&(e.code===leash.code||e.key==='Meta')){dropHand();if(pane||halves.on)tell({hand:null})}
  if(due?.[1]===e.code)due=null
  // A Mac does not report letters let go while Command is down
  if(!borrowed||e.code!==borrowed.code&&e.key!=='Meta')return
  if(!borrowed.used&&e.timeStamp-borrowed.at<brief)borrowed=null
  else giveBack()
}
title.onchange=()=>{
  title.value=book.title=title.value.trim()||'Sổ mới';dirty()
  const t=tabs.find(t=>t.id===book.id);if(t){t.title=book.title;showTabs()}
}
title.onkeydown=e=>{if(e.key==='Escape')title.value=book.title;if(['Enter','Escape'].includes(e.key))title.blur()}
title.onblur=()=>title.hidden=true
$('#plus').dataset.c='add'
const mapName='Bản đồ nhỏ (N)'
const lockName='Khóa cuộn ngang, chỉ lên xuống'
// The background of the board in view decides how all ink on it looks
function dress(){const g=board()&&pg().ground||'';setGround(g);document.body.dataset.ground=g;prime();if(pane){tell({ground:g});lightLeaves()}else if(book)hang()}
function bars(){
  const has=k=>app.bar.includes(k),part=kitsOfBar.slice(1,4).map(k=>k.filter(has).map(k=>tools.find(t=>t[0]===k)).map(([k,i,n])=>btn(k,i,n)).join(''))
  $('#bar').innerHTML=[(board()?btn('paper','grid-2x2','Nền giấy'):btn('sidebar','panel-left','Các trang')+(has('space')?btn('space','unfold-vertical','Giãn dòng'):'')),...part].filter(Boolean).join(sep)+btn('more','ellipsis','Thêm công cụ')+(hasPdf()?sep+readItem():'')
  $('#zoom').innerHTML=row([['marks',board()?'map-pin':'bookmark',board()?'Dấu vị trí':'Dấu trang'],...board()?[['home','locate-fixed','Về giữa bảng, 100%'],['overview','scan','Xem toàn bảng']]:[],['minus','minus','Thu nhỏ'],['fit','','100%',true],['plus','plus','Phóng to'],['upright','move-vertical',lockName],['mini','map-icon',mapName]])
  update()
}
// What is right in the bar, which is the same for every book
function acts(){
  const has=k=>app.bar.includes(k)
  $('#actions').innerHTML=row([['undo','undo-2','Hoàn tác'],['redo','redo-2','Làm lại']])+(kitsOfBar[4].some(has)?sep:'')+row([wipeAll(),['focus','maximize-2','Trình chiếu'],['import','file-up','Mở tệp',true],['export','download','Xuất',true]].filter(v=>has(v[0])))
  const f=$('#actions [data-c=import]');if(f)f.id='import'
  update();if(book)historyUI()
}
acts();bars();cursor()
$('#pageBar').innerHTML=row([['paper','grid-2x2','Kiểu giấy',true],['page','ellipsis','Tùy chọn trang']])
const narrow=matchMedia('(max-width:820px)')
document.body.classList.toggle('closed',narrow.matches)
narrow.onchange=()=>document.body.classList.toggle('closed',narrow.matches)
new ResizeObserver(()=>{resize();if(simple())float.seat()}).observe(stage)
// A new start begins at the shelf, with the last work under it. Loading the page again goes on where it was
const running='so-toan:running',home=(()=>{let again=false;try{again=!!sessionStorage.getItem(running);sessionStorage.setItem(running,'1')}catch{}return !pane&&!again&&app.start==='shelf'})()
async function openHome(){
  if(!home)return bookInPlace()
  laidBy=true;await flush();await reloadShelf()
}
async function init(){
  const list=await F.books(),known=new Map(list.map(b=>[b.id,b]));let ids=[]
  try{ids=[...new Set(JSON.parse(localStorage.getItem(tabsKey)))]}catch{}
  tabs=ids.filter(id=>known.has(id)).map(id=>({id,title:known.get(id).title,board:known.get(id).board,at:placeOf(id)}))
  // What was on the screen last. If that was one of two books side by side, it takes the place it had.
  const was=recallPairs(),open=id=>tabs.some(t=>t.id===id);pairs=was.pairs.filter(p=>open(p.id)&&open(p.main))
  const last=pairs.some(p=>p.main===was.shown)?was.shown:list[0]&&(pairOf(list[0].id)?.main||list[0].id)
  await switchBook(last?await F.read(last):fresh('Sổ tay Toán học',samples()),!!list.length)
}
async function start(){
  if(pane){
    const b=await F.read(pane);if(!b)return tell({opened:null})
    tabs=[{id:b.id,title:b.title,at:placeOf(b.id)}];await switchBook(b,true);tell({opened:b.id});return
  }
  if(!navigator.locks)return init().then(openHome)
  await navigator.locks.request('so-toan-active',{ifAvailable:true},async lock=>{
    if(!lock){
      document.body.innerHTML='<dialog open><h2>Sổ Toán đang mở ở cửa sổ khác</h2><p>Hãy tiếp tục viết ở cửa sổ đó. Nếu đã đóng cửa sổ trước, bạn có thể mở lại tại đây.</p><button class="primary">Mở lại</button></dialog>'
      $('button').onclick=()=>location.reload()
      return
    }
    await init();openHome()
    await new Promise(()=>{})
  })
}
wear(theme);if(pane)document.body.classList.add('pane');if(home){shelfEl.hidden=false;document.body.classList.add('shelved')}view2();lit()
if(fast)lowLatency()
start().catch(async err=>{
  closeShelf();console.error(err);toast('Không truy cập được sổ trên máy. Hãy lưu bản sao .sotoan.',7000)
  book=fresh('Sổ tạm',[blank()]);title.value=book.title;tabs=[{id:book.id,title:book.title}];showTabs();await show(0);historyUI();status('Sổ tạm')
})
