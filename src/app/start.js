// Scrolling and keys, the bars as they are first drawn, and how the app begins
import * as F from '../files.js'
import {setGround} from '../ground.js'
import {blank,samples} from '../render.js'
import {kitsOfBar} from '../setup.js'
import {pane,recallPairs} from '../split.js'
import {wear} from '../theme.js'
import {unpack} from './gifts.js'
import {$,app,board,book,borrowed,btn,busy,covered,dialog,due,fast,gesture,heldAt,leash,mac,mod,pairs,pg,pop,put,row,selected,sep,setupEl,stage,tabs,
  theme,title,tools,update,wheelScroll,zoom} from './state.js'
import {close,status,toast} from './panels.js'
import {dirty,flush,historyUI} from './history.js'
import {scrollView} from './camera.js'
import {seatBars} from './controls.js'
import {boardFits,extendAtEnd,held,magnify,resize,show,sorter} from './leaves.js'
import {halves,lit,nthTab,pairOf,sorry,step,tell,zoomKey} from './pair.js'
import {bookInPlace,fresh,placeOf,resume,showTabs,switchBook,tabsKey} from './books.js'
import {borrow,brief,cursor,giveBack,letGo,prime,toolKeys} from './tool.js'
import {float,hang,lightLeaves,simple,view2} from './simple.js'
import {closeSetup,openSetup} from './settings.js'
import {flight} from './marks.js'
import {closeShelf,reloadShelf,shelf,shelfEl} from './library.js'
import {hasPdf,readItem,reader} from './reading.js'
import {command} from './commands.js'
import {searchBookPdf} from './exporting.js'
import {lowLatency,wipeAll} from './writing.js'
import {endGesture} from './selecting.js'
import {dropHand,handOff,holdHand,zoomer} from './hand.js'
import {listen as panelsListen} from './panels.js'
import {listen as historyListen} from './history.js'
import {listen as canvasListen} from './canvas.js'
import {leave as leaveSession,listen as clockListen,studying} from './clock.js'
import {listen as besideListen} from './beside.js'
import {listen as restListen} from './rest.js'
import {listen as safeListen} from './safe.js'
import {listen as pausesListen} from './pauses.js'
import {listen as leavesListen} from './leaves.js'
import {listen as pairListen} from './pair.js'
import {listen as booksListen} from './books.js'
import {listen as toolListen} from './tool.js'
import {listen as simpleListen} from './simple.js'
import {listen as settingsListen} from './settings.js'
import {listen as marksListen} from './marks.js'
import {listen as openingListen} from './opening.js'
import {listen as erasingListen} from './erasing.js'
import {listen as pointerListen} from './pointer.js'
import {listen as handListen} from './hand.js'
import {listen as neatListen} from './auto-beautify.js'
// Pages may still be rolling when the pen comes down. They stay where it touched them, or the ink would run off below it.
const writing=()=>['ink','erase','figure','lasso'].includes(gesture?.type)&&!board()
const mapName='Bản đồ nhỏ (N)'
export const lockName='Khóa cuộn ngang, chỉ lên xuống'
// The background of the board in view decides how all ink on it looks
export function dress(){const g=board()&&pg().ground||'';setGround(g);document.body.dataset.ground=g;prime();if(pane){tell({ground:g});lightLeaves()}else if(book)hang()}
export function bars(){
  const has=k=>app.bar.includes(k),part=kitsOfBar.slice(1,4).map(k=>k.filter(has).map(k=>tools.find(t=>t[0]===k)).map(([k,i,n])=>btn(k,i,n)).join(''))
  $('#bar').innerHTML=[(board()?btn('paper','grid-2x2','Nền giấy'):btn('sidebar','panel-left','Các trang')+(has('space')?btn('space','unfold-vertical','Giãn dòng'):'')),...part].filter(Boolean).join(sep)+btn('more','ellipsis','Thêm công cụ')+(hasPdf()?sep+readItem():'')
  $('#zoom').innerHTML=row([['mini','map-icon',mapName],['upright','move-vertical',lockName],['marks',board()?'map-pin':'bookmark',board()?'Dấu vị trí':'Dấu trang'],...board()?[['home','locate-fixed','Về giữa bảng, 100%'],['overview','scan','Xem toàn bảng']]:[]])+sep+row([['minus','minus','Thu nhỏ'],['fit','','100%',true],['plus','plus','Phóng to']])
  seatBars()
  update()
}
// What is right in the bar, which is the same for every book
export function acts(){
  const has=k=>app.bar.includes(k)
  $('#actions').innerHTML=row([['undo','undo-2','Hoàn tác'],['redo','redo-2','Làm lại']])+(kitsOfBar[4].some(has)?sep:'')+row([wipeAll(),['focus','maximize-2','Trình chiếu'],['import','file-up','Mở tệp',true],['export','download','Xuất',true]].filter(v=>has(v[0])))
  const f=$('#actions [data-c=import]');if(f)f.id='import'
  update();if(book)historyUI()
}
const narrow=matchMedia('(max-width:820px)')
// A new start begins at the shelf, with the last work under it. Loading the page again goes on where it was
const running='so-toan:running',home=(()=>{let again=false;try{again=!!sessionStorage.getItem(running);sessionStorage.setItem(running,'1')}catch{}return !pane&&!again&&app.start==='shelf'})()
async function openHome(){
  if(!home)return bookInPlace()
  put.laidBy=true;await flush();await reloadShelf()
}
async function init(){
  const list=await F.books(),known=new Map(list.map(b=>[b.id,b]));let ids=[]
  try{ids=[...new Set(JSON.parse(localStorage.getItem(tabsKey)))]}catch{}
  put.tabs=ids.filter(id=>known.has(id)).map(id=>({id,title:known.get(id).title,board:known.get(id).board,at:placeOf(id)}))
  // What was on the screen last. If that was one of two books side by side, it takes the place it had.
  const was=recallPairs(),open=id=>tabs.some(t=>t.id===id);put.pairs=was.pairs.filter(p=>open(p.id)&&open(p.main))
  const last=pairs.some(p=>p.main===was.shown)?was.shown:list[0]&&(pairOf(list[0].id)?.main||list[0].id)
  await switchBook(last?await F.read(last):fresh('Sổ tay Toán học',samples()),!!list.length)
}
async function start(){
  if(pane){
    const b=await F.read(pane);if(!b)return tell({opened:null})
    put.tabs=[{id:b.id,title:b.title,at:placeOf(b.id)}];await switchBook(b,true);tell({opened:b.id});return
  }
  if(!navigator.locks)return init().then(openHome)
  await navigator.locks.request('so-toan-active',{ifAvailable:true},async lock=>{
    if(!lock){
      document.body.innerHTML='<dialog open><h2>Sổ Toán đang mở ở cửa sổ khác</h2><p>Hãy tiếp tục viết ở cửa sổ đó. Nếu đã đóng cửa sổ trước, bạn có thể mở lại tại đây.</p><button class="primary">Mở lại</button></dialog>'
      $('button').onclick=()=>location.reload()
      return
    }
    await init();openHome();setTimeout(()=>F.sweepGone().catch(console.error),9000)
    await new Promise(()=>{})
  })
}

// In this order, as some of them hear the same events
panelsListen();historyListen();safeListen();pausesListen();besideListen();clockListen();canvasListen();restListen();leavesListen();pairListen();booksListen();toolListen();simpleListen();settingsListen();marksListen();openingListen();erasingListen();pointerListen();handListen();neatListen()
stage.addEventListener('pointerdown',()=>{if(writing()&&heldAt?.g!==gesture)put.heldAt={g:gesture,left:stage.scrollLeft,top:stage.scrollTop}})
stage.addEventListener('wheel',e=>{if(writing()&&e.cancelable&&!mod(e))e.preventDefault()},{passive:false})
stage.addEventListener('scroll',()=>{
  if(!writing())return void(put.heldAt=null)
  if(heldAt?.g!==gesture)return
  if(Math.abs(stage.scrollTop-heldAt.top)>=1||Math.abs(stage.scrollLeft-heldAt.left)>=1)stage.scrollTo(heldAt.left,heldAt.top)
})
stage.onwheel=e=>{
  put.glide=0;flight.now=null
  const down=!mod(e)&&!e.shiftKey&&!gesture&&e.deltaY>Math.abs(e.deltaX)
  if(!down)put.wheelScroll=null
  // A Mac trackpad reports pinching as Ctrl + wheel with small steps
  if(mod(e)){e.preventDefault();if(!gesture)magnify(zoom*Math.exp(-e.deltaY*(mac&&e.ctrlKey?.01:.002)),e.clientX,e.clientY)}
  else if(board()){
    e.preventDefault();if(gesture)return
    const k=e.deltaMode===1?40:1,[dx,dy]=e.shiftKey&&!e.deltaX?[e.deltaY,0]:[e.deltaX,e.deltaY]
    scrollView(dx*k,dy*k)
  }else if(down){
    const now=performance.now()
    if(!wheelScroll||now>=wheelScroll.until)put.wheelScroll={}
    wheelScroll.until=now+350;wheelScroll.top=stage.scrollTop
    // There is no native scroll event if the last sheet already fits on screen.
    extendAtEnd(wheelScroll)
  }
}
// Over the tabs, a bar or the line between two halves there is nothing to enlarge, and the window itself must not be
document.addEventListener('wheel',e=>{if(mod(e))e.preventDefault()},{passive:false})
document.addEventListener('pointerdown',e=>{
  put.wheelScroll=null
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
  if(!shelfEl.hidden){if(mod(e)&&e.key.toLowerCase()==='f'&&!covered()){e.preventDefault();return shelf.seek()}if(e.key==='Escape'&&!covered()){e.preventDefault();if(pop.hidden)resume();else close()}return}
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
  if(gesture){if(tool&&!e.repeat)put.due=[tool,e.code,e.timeStamp];return}
  if(sorter.busy()){e.preventDefault();if(k==='escape')sorter.cancel();return}
  if(k==='escape'){
    if(!pop.hidden)close()
    else if(reader.escape())return
    else if(document.body.classList.contains('focus'))command('focus')
    else if(studying()&&!selected)leaveSession()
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
  if(due?.[1]===e.code)put.due=null
  // A Mac does not report letters let go while Command is down
  if(!borrowed||e.code!==borrowed.code&&e.key!=='Meta')return
  if(!borrowed.used&&e.timeStamp-borrowed.at<brief)put.borrowed=null
  else giveBack()
}
title.onchange=()=>{
  title.value=book.title=title.value.trim()||'Sổ mới';dirty()
  const t=tabs.find(t=>t.id===book.id);if(t){t.title=book.title;showTabs()}
}
title.onkeydown=e=>{if(e.key==='Escape')title.value=book.title;if(['Enter','Escape'].includes(e.key))title.blur()}
title.onblur=()=>title.hidden=true
$('#plus').dataset.c='add'
acts();
bars();
cursor()
$('#pageBar').innerHTML=row([['paper','grid-2x2','Kiểu giấy',true],['page','ellipsis','Tùy chọn trang']])
document.body.classList.toggle('closed',narrow.matches)
new ResizeObserver(seatBars).observe(stage);new ResizeObserver(seatBars).observe($('#zoom'))
narrow.onchange=()=>document.body.classList.toggle('closed',narrow.matches)
// A board that was drawn for this size already, as when the view was changed, is not drawn once more
new ResizeObserver(()=>{if(!boardFits())resize();if(simple())float.seat()}).observe(stage)
wear(theme);unpack();
if(pane)document.body.classList.add('pane');
if(home){shelfEl.hidden=false;document.body.classList.add('shelved')}
view2();
lit()
if(fast)lowLatency()
start().catch(async err=>{
  closeShelf();console.error(err);toast('Không truy cập được sổ trên máy. Hãy lưu bản sao .sotoan.',7000)
  put.book=fresh('Sổ tạm',[blank()]);title.value=book.title;put.tabs=[{id:book.id,title:book.title}];showTabs();await show(0);historyUI();status('Sổ tạm')
})
