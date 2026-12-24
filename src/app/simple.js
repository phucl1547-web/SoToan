// The simple view with its floating bar, and bars that step aside for the pen
import {icon,palette} from '../figures.js'
import {floatBar,kits,recall as recallFloat} from '../float.js'
import {drawn,grind,thing} from '../gear.js'
import {tone} from '../ground.js'
import {still as calm,glider} from '../motion.js'
import {bounds} from '../render.js'
import {pane} from '../split.js'
import {$,all,app,board,book,btn,color,dock,figure,gesture,ico,inks,leadColor,marker,mode,paper,pg,put,row,scale,selected,sep,stage,theirHalf,tools,
  update,view,writer,writes} from './state.js'
import {close,popup} from './panels.js'
import {historyUI} from './history.js'
import {upright} from './camera.js'
import {current,holdPage,lies,resize} from './leaves.js'
import {halves,tell,theirGround} from './pair.js'
import {controls} from './controls.js'
import {chosen} from './inserts.js'
import {notesItem,splitButton} from './reading.js'
import {wipeAll} from './writing.js'
import {lockName} from './start.js'
// ---- The simple view: one floating bar with the tools used most
export const float=floatBar($('#float'),dock,$('#writing'),{at:recallFloat(),lifted:close,placed:()=>{highlight(true);if(book&&!board()&&lies())resize()},avoid:()=>{
  if(!selected)return null
  const b=bounds(selected),r=(board()?stage:paper).getBoundingClientRect(),x=r.left+(b.x-view.x)*scale,y=r.top+(b.y-view.y)*scale;return {left:x,top:y,right:x+b.w*scale,bottom:y+b.h*scale}
}}),simple=()=>float.at.on||!!pane||halves.on
export const adjustable=m=>inks(m)||m==='erase'||m==='tape'
export function floating(){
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
export function choices(){
  if(!simple()||selected)return ''
  if(writes(mode))return `<div class="kinds3">${tools.filter(t=>writes(t[0])).map(([k,i,n])=>btn(k,i,n,true,k===mode)).join('')}</div>`+sep
  if(mode==='line')return `<div class="figures">${Object.entries(palette).filter(([k])=>k!=='text'&&!/^line-/.test(k)).map(([k,n])=>`<button data-c="fig-${k}" title="${n}" aria-label="${n}" class="${k===figure?'on':''}">${icon(k)}</button>`).join('')}</div>`+sep
  return ''
}
// The highlight slides from the last tool to the next, in the bar of either view
const slides=[glider(()=>$('#bar')),glider(()=>$('#float .strip'))]
export function highlight(jump){for(const s of slides)s(jump)}
export function setSimple(on){
  float.at.on=on;float.save();view2()
}
// Two halves are too narrow for the full view, so there the simple one is used whatever was chosen
export function view2(){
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
export const lidded=()=>simple()?42:0
export function hang(){
  const {look,stuff,clear}=float.at,t=$('#tabs');t.dataset.lid=look==='case'?stuff==='tin'?'metal':'wood':look;t.style.setProperty('--clear',clear/100)
  // Each plate suits the half that it hangs over
  const mine=board()&&pg().ground||'',far=halves.on?theirGround:mine;all('.lid').forEach((l,i)=>{l.dataset.over=!halves.on||(i===0)===(halves.side==='right')?mine:far})
  lightLeaves()
  if(!simple()||look!=='glass')return
  all('#tabs .lid').forEach((l,i)=>{const w=l.offsetWidth,h=l.offsetHeight;if(w)grind('lid'+i,w,h,{radius:Math.min(20,h/2),rim:18,bend:36,frost:(1-clear/100)*8+1.2})})
}
// The pages of the simple view: a glass drawer that slides in from the left over the half in use. The toolbar steps
// aside with it.
export const leafing=()=>document.body.classList.contains('leafing')
export function leaf(v=!leafing()){
  // With two halves the button above is about the one in use
  if(halves.active){halves.tell({do:'leaves'});halves.focus();return}
  if(board())v=false
  if(v===leafing())return
  float.set(false);if(v)placeLeaves();document.body.classList.toggle('leafing',v);lightLeaves()
  if(v){current();if(!calm())[...$('#pages').children].filter(b=>{const r=b.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}).slice(0,9).forEach((b,i)=>b.animate([{translate:'-26px 0',opacity:0},{translate:'0 0',opacity:1}],{duration:440,delay:60+i*28,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))}
  else holdPage(false)
}
export function lightLeaves(){
  const open=leafing()&&!board();if(pane)return tell({half:{board:board(),open}})
  const h=halves.active?theirHalf:{board:!!book&&board(),open},b=$('#leaves');b.hidden=!simple()||!!h.board;b.classList.toggle('on',!!h.open);b.setAttribute('aria-expanded',!!h.open)
}
// Beside a PDF it belongs to the half for writing
function placeLeaves(){
  if(!simple())return
  const el=$('aside'),m=$('main').getBoundingClientRect(),w=$('#writing').getBoundingClientRect();el.style.setProperty('--from',w.left-m.left+'px');el.style.setProperty('--down',w.top-m.top+'px')
  const h=Math.round(w.height-66);if(h>80&&innerWidth)grind('leaves-glass',190,h,{radius:24,rim:22,bend:42,frost:3.2})
}
// They draw back while something is written right below them
let tucked=0
export function tuck(v){
  if(pane)return tell({tuck:v});clearTimeout(tucked)
  if(v)document.body.classList.add('tuck');else tucked=setTimeout(()=>document.body.classList.remove('tuck'),650)
}
// What has no button of its own in the bar in use, and what is needed now and then
export const extra=[['shapes','shapes','Hình học'],['graph','chart-spline','Đồ thị'],['formula','sigma','Công thức'],['text','type','Chữ'],['img','image-plus','Ảnh'],['laser','mouse-pointer-click','Laser'],['tape','eye-off','Băng che'],['space','unfold-vertical','Giãn dòng'],['clearPage','brush-cleaning','Xóa hết']]
export function melt(g,e){
  if(!app.melt||!/^(ink|erase|figure|lasso)$/.test(g.type))return
  g.bars??=all('#float,#dock,#zoom,#mini').filter(el=>el.offsetWidth&&!el.closest('.elsewhere #float')).map(el=>[el,(el.id==='float'?el.firstElementChild:el).getBoundingClientRect()])
  const x=e.clientX,y=e.clientY,m=20
  for(const [el,r] of g.bars)if(x>r.left-m&&x<r.right+m&&y>r.top-m&&y<r.bottom+m){g.near=true;el.classList.add('melted')}
}
export function freeze(){if(gesture?.near)put.cold=setTimeout(freeze,400);else for(const el of all('.melted'))el.classList.remove('melted')}
// The … menu, in named groups. What has a button in the bar in use is not said twice, and what wipes a page stands last in
// its group, away from the tools that are pressed often
export function moreMenu(el){
  const small=simple(),here=k=>(small?float.at.tools:app.bar).includes(k),sheet=!board(),named=k=>[...tools,...extra].find(t=>t[0]===k)
  const item=(k,ic,n,on)=>btn(k,ic,n,true,on),pick=(...v)=>v.filter(Boolean),tool=k=>item(...named(k),mode===k)
  const insert=['shapes','graph','formula','text','img'].filter(k=>!here(k)),many=insert.length>2
  const use=[...tools.map(t=>t[0]).filter(k=>!extra.some(q=>q[0]===k)&&!small),'laser','tape',sheet&&'space'].filter(k=>k&&!here(k))
  const look=small?pick(!here('upright')&&item('upright','move-vertical','Khóa cuộn ngang',upright()),item('mini','map-icon','Bản đồ nhỏ',app.mini),
    !sheet&&item('overview','scan','Xem toàn bảng'),!sheet&&!here('marks')&&item('home','locate-fixed','Về giữa bảng')):pick(!here('focus')&&item('focus','maximize-2','Trình chiếu'))
  const page=pick(small&&item('paper','grid-2x2',sheet?'Kiểu giấy':'Nền giấy'),small&&sheet&&item('add','plus','Thêm trang'),small&&!here('marks')&&item('marks',sheet?'bookmark':'map-pin',sheet?'Dấu trang':'Dấu vị trí'),
    small&&sheet&&book.pages.some(p=>p.pdf)&&item('findPdf','search','Tìm trong PDF'),item('smoothPage','pen-line','Làm mượt nét cũ'),!here('clearPage')&&item(...wipeAll()))
  const file=pick(small&&notesItem(),(small||!here('import'))&&item('import','file-up','Mở tệp'),(small||!here('export'))&&item('export','download','Xuất'))
  const group=(name,list,top='')=>list.length||top?`<section><strong>${name}</strong>${top}<div class="cells">${list.join('')}</div></section>`:''
  const size=small?'<div class="line" role="group" aria-label="Cỡ trang">'+row([['minus','minus','Thu nhỏ'],['fit','','100%',true],['plus','plus','Phóng to']])+'</div>':''
  popup(el,'<div class="groupMenu">'+(many?`<strong>Chèn</strong><div class="tiles">${insert.map(tool).join('')}</div>`:'')
    +'<div class="halves"><div>'+(many?'':group('Chèn',insert.map(tool)))+group('Công cụ',use.map(tool))+group('Xem',look,size)+'</div><div>'+group(sheet?'Trang':'Bảng',page)+group('Tệp',file)+'</div></div>'
    +'<hr><div class="cells">'+item('dress','sliders-horizontal','Chỉnh thanh công cụ')+'</div></div>')
}

// What this module waits for
export function listen(){
  {const o=new ResizeObserver(()=>hang());for(const e of all('#strip,#tabs .lid'))o.observe(e)}
  // The buttons get smaller with the window; the plate stays under the tool in the hand
  new ResizeObserver(()=>highlight(true)).observe($('#bar'))
  // The open tab stays in sight when the bar gets narrower
  new ResizeObserver(()=>{if(!$('.tab.moving'))$('.tab.on')?.scrollIntoView({block:'nearest',inline:'nearest'})}).observe($('#strip'))
  new ResizeObserver(()=>{if(leafing())placeLeaves()}).observe($('main'))
}
