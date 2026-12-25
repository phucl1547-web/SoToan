// Notebooks: pages below each other, their pictures, and the list of pages at the side
import * as F from '../files.js'
import {wide} from '../orient.js'
import {coarse,prepare,sheet,strips as shut} from '../render.js'
import {reorder} from '../reorder.js'
import {differences,pictures} from '../repaint.js'
import {pane} from '../split.js'
import * as tape from '../tape.js'
import {$,all,app,base,board,book,busy,clamp,construction,cost,covered,gesture,heldAt,history,idx,indexTimer,keys,leaves,live,onPaper,painting,paper,
  pg,pinch,put,ratio,rev,seat,selected,shown,stage,token,touched,view,wheelScroll,whole,zoom} from './state.js'
import {close,hint,sized,toast} from './panels.js'
import {dirty,record} from './history.js'
import {ctx,draw,overlay,setting,showing,stickTapes} from './canvas.js'
import {arrive,camera,farthest,fix,inHand,keepCamera,leastPage,mini,piecewise,slice,slow} from './camera.js'
import {halves} from './pair.js'
import {placeSoon} from './books.js'
import {cursor} from './tool.js'
import {float,leafing,simple} from './simple.js'
import {flags} from './marks.js'
import {controls} from './controls.js'
import {shelfEl} from './library.js'
import {notePage,reader} from './reading.js'
import {douse,glows} from './writing.js'
import {endGesture} from './selecting.js'
import {carry} from './pointer.js'
import {dress} from './start.js'
// An upright page has a comfortable width, one that lies on its side takes all there is, clear of the floating bar
export const pageWidth=(p=pg())=>{const room=Math.max(200,stage.clientWidth-40);return Math.round((wide(p)?room-besideBar():Math.min(1070,room))*zoom)}
function besideBar(){
  if(pane||halves.on||!simple()||!['left','right'].includes(float.at.side))return 0
  const w=$('#float').offsetWidth;return w?Math.min(w,110)+4:0
}
export const lies=()=>leaves.some(l=>wide(l.p))
const ratioOf=p=>Math.min(3,Math.max(1,pageWidth(p)/p.w*devicePixelRatio),4800/p.h,4800/p.w)
export const loaded=p=>!p.away&&(!p.bg||F.img(p.bg))&&p.objs.every(o=>!o.img||F.img(o.img))
// The page in hand and those in sight keep their pictures. The others near by are drawn already and need them no more
export const pinNear=()=>{
  const s=stage.getBoundingClientRect(),seen=l=>{const r=l.el.getBoundingClientRect();return r.bottom>s.top&&r.top<s.bottom}
  F.pin([pg(),...leaves.filter(l=>l.near&&seen(l)).map(l=>l.p)])
}
// Of a long notebook only the pages round this one are held in memory, see files.js
const reachable=5
export async function bring(p){const b=book;await F.fill(b,[p])}
let settling=null
export function settle(){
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
export const centreAcross=()=>{stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2}
// Judged by the last layout, as the window may have changed since. `all` is the width of everything, `room` what is seen
let laidOut={all:0,room:0}
const centred=()=>Math.abs(stage.scrollLeft-(laidOut.all-laidOut.room)/2)<2,fits=()=>laidOut.all-2*aside<=laidOut.room+1
function syncLeaves(){
  for(const q of glows)if(!book.pages.includes(q.p))douse(q)
  const now=new Set(book.pages),had=new Map(leaves.map(l=>[l.p,l])),spare=leaves.filter(l=>!now.has(l.p)),end=$('#append')
  put.leaves=book.pages.map((p,i)=>{
    let l=had.get(p)
    if(!l){
      l=spare.shift()
      if(l)l.drawn=null
      else{l={el:document.createElement('div')};l.el.className='leaf';l.el.leaf=l;nearby.observe(l.el)}
      l.p=p;l.el.style.aspectRatio=p.w+'/'+p.h;l.el.classList.toggle('wide',wide(p));l.el.classList.toggle('pdf',!!p.bg)
    }
    l.i=i;return l
  })
  for(const l of spare){nearby.unobserve(l.el);if(l===seat){put.seat=null;paper.remove()}shed(l);l.el.remove()}
  leaves.forEach((l,i)=>{const at=$('#spacer').children[i];if(at!==l.el)$('#spacer').insertBefore(l.el,at||end)})
}
// The picture of a page takes 10 to 50 MB. One that is not needed any more would hold them until the browser gets round to
// tidying up, so its canvas serves the next page, or gives the memory back at once
const idleStills=[]
export function shed(l){
  const c=l.still;l.still=l.drawn=null;giveBack(c)
}
function giveBack(c){
  if(!c)return
  c.remove();if(idleStills.length<1)idleStills.push(c);else c.width=c.height=0
}
export const freeStills=()=>{for(const c of idleStills.splice(0))c.width=c.height=0}
// Emptied, and only made anew if the size is another one: that would take new memory before the old is given back
function blank(c,w,h){
  const g=c.getContext('2d');if(c.width===w&&c.height===h)g.reset();else{c.width=w;c.height=h}
  return g
}
function still(l,w,h){
  if(!l.still){l.still=idleStills.pop()||document.createElement('canvas');l.el.prepend(l.still)}
  const g=blank(l.still,w,h);exact(l.still,l.p);return g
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
// The upper canvas lies just over the lower one, whatever size it has itself
const above=()=>{live.style.width=base.style.width;live.style.height=base.style.height}
// Leave a still picture behind before the editing canvases move to another page
function stash(){
  if(!seat)return
  if(selected&&seat.p===pg()){put.selected=null;draw()}
  if(seat.p!==whole||!seat.near){seat.drawn=null;return}
  still(seat,base.width,base.height).drawImage(base,0,0);seat.drawn=seat.p;seat.ratio=ratio
}
// Pages that fly past are drawn half as sharp, which takes a quarter of the memory and of the work. As soon as the paper
// is slow enough to read anything they are drawn as they should be
let swift=-1e9,sharpenPages=0
const flying=()=>performance.now()-swift<130,passing=p=>Math.max(1,ratioOf(p)/2)
const fine=l=>l.drawn===l.p&&(Math.abs(l.ratio-ratioOf(l.p))<=.01||flying()&&l.ratio>=passing(l.p)-.01)
export function refresh(ms=0){if(!painting){put.painting=true;setTimeout(paintNext,ms)}}
async function paintNext(){
  // Never compete with the pen
  if(gesture&&gesture.type!=='pan'&&!gesture.grab){setTimeout(paintNext,120);return}
  let l
  for(const item of leaves){
    if(!item.near||item===seat||l&&Math.abs(l.i-(eye??idx))<=Math.abs(item.i-(eye??idx)))continue
    if(!fine(item))l=item
  }
  if(!l){put.painting=false;return}
  const p=l.p
  const r=flying()?passing(p):ratioOf(p)
  await bring(p).then(()=>prepare(p,r)).catch(console.error)
  if(l.p===p&&!p.away&&l.near&&l!==seat)drawAside(l,p,r);else requestAnimationFrame(paintNext)
}
// A page full of ink takes longer to draw than a frame lasts. So it is drawn a piece at a time beside the page, between
// the frames, and only shown when it is finished. If anything changes meanwhile it is left, and begun again.
function drawAside(l,p,r){
  const full=ratioOf(p)
  const [w,h]=pictureOf(p,r),c=idleStills.pop()||document.createElement('canvas'),was=rev,g=blank(c,w,h)
  const size=Math.max(256,Math.ceil(Math.sqrt(w*h/48))),todo=[];for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size)todo.push({x:x/r,y:y/r,w:Math.min(size,w-x)/r,h:Math.min(size,h-y)/r})
  // Whatever wants the page drawn anew sets `drawn` to null, also in between
  l.drawn=c
  const step=()=>{
    const same=l.drawn===c&&l.p===p&&l.near&&l!==seat&&rev===was&&loaded(p)&&Math.abs(ratioOf(p)-full)<=.01
    if(!same||gesture&&gesture.type!=='pan'&&!gesture.grab){if(l.drawn===c)l.drawn=null;giveBack(c);return void requestAnimationFrame(paintNext)}
    const t=performance.now();do fix(g,p,r,todo.shift());while(todo.length&&performance.now()-t<slice)
    if(todo.length)return void requestAnimationFrame(step)
    const old=l.still;l.still=c;exact(c,p);l.el.prepend(c);giveBack(old)
    tape.lay(l.el,p);l.drawn=p;l.ratio=r;pinNear();F.evict(12,45e6);requestAnimationFrame(paintNext)
  }
  step()
}
// Setting the size empties a canvas and makes a new one of up to 100 MB, even if the size stays
function fitCanvas(c,w,h){
  if(c.width===w&&c.height===h)return
  c.width=w;c.height=h;if(c===base)put.onPaper=null
}
// The size that the board was last drawn for
let drawnFor=''
const stageSize=()=>[stage.clientWidth,stage.clientHeight,devicePixelRatio].join()
export const boardFits=()=>board()&&!!shown&&drawnFor===stageSize()&&base.width===Math.round(stage.clientWidth*devicePixelRatio)
function layout(){
  if(board()){
    const d=devicePixelRatio;drawnFor=stageSize()
    if(paper.parentNode!==stage)stage.append(paper)
    fitCanvas(base,Math.round(stage.clientWidth*d),Math.round(stage.clientHeight*d));for(const c of [base,live]){c.style.width=base.width/d+'px';c.style.height=base.height/d+'px'}
    camera(view.x,view.y);draw();return
  }
  const p=pg(),w=pageWidth(p),l=leaves[idx]
  put.scale=w/p.w;put.ratio=ratioOf(p)
  spreadOut()
  // Strips that hide answers were laid on this page before, and they stay on top of the paper
  if(seat!==l){l.el.insertBefore(paper,l.el.querySelector('.tapes'));put.seat=l}
  put.draft=null
  fitCanvas(base,...pictureOf(p,ratio));exact(base,p);above()
  for(const q of leaves)if(q.still)exact(q.still,q.p)
  sized(Math.round(zoom*100)+'%')
  if(!selected&&l.drawn===p&&l.still.width===base.width&&l.still.height===base.height){
    const c=ctx(base);c.setTransform(1,0,0,1,0,0);c.drawImage(l.still,0,0);put.onPaper=showing();put.whole=p;stickTapes();overlay()
  }else draw()
  l.drawn=null;refresh(120);sharpenSoon();mini.move()
}
let sharpPdfTimer=0
function sharpenSoon(){
  clearTimeout(sharpPdfTimer)
  if(!book||board())return
  const p=pg();if(!p||p.away)return
  // Pictures were read just as large as they were needed before
  if(coarse(p,ratio)){const r=ratio;prepare(p,r).then(()=>{if(pg()===p&&!board()&&ratio===r){put.onPaper=put.whole=null;if(!gesture||gesture.type==='pan')draw()}}).catch(console.error)}
  if(!p.pdf||!p.num||p.w*ratio<=1700)return
  const want=p.w*ratio,b=book
  sharpPdfTimer=setTimeout(()=>{
    if(book!==b||board()||pg()!==p||gesture&&gesture.type!=='pan')return
    F.loadPdfSharp(p,want).then(ok=>{if(!ok||book!==b||board()||pg()!==p)return
      // The same page as far as the book goes, so say that all of it is to be drawn
      put.onPaper=put.whole=null;if(!gesture||gesture.type==='pan')draw()}).catch(()=>{})
  },180)
}
export const leafAt=y=>leaves.find(l=>l.el.getBoundingClientRect().bottom+9>y)||leaves.at(-1)
// Change the layout but keep the same spot of the same page under (cx,cy)
// WebKit scrolls by whole pixels only. So that this does not add up over the many steps of a pinch, the spot is kept
// from one step to the next for as long as nothing else has moved the page.
let spot=null
function anchored(change,cx,cy){
  if(!wheelScroll?.added)put.wheelScroll=null
  const s=stage.getBoundingClientRect(),near=cx!==undefined&&spot;cx??=s.left+s.width/2;cy??=s.top+s.height/2
  const middle=centred()||!fits(),same=near&&spot.cx===cx&&spot.cy===cy&&spot.left===stage.scrollLeft&&spot.top===stage.scrollTop&&leaves.includes(spot.l)
  const l=same?spot.l:leafAt(cy),a=l.el.getBoundingClientRect();let x=same?spot.x:(cx-a.left)/(a.width||1);const y=same?spot.y:(cy-a.top)/(a.height||1)
  change()
  const b=l.el.getBoundingClientRect();stage.scrollBy(Math.round(b.left+x*b.width-cx),Math.round(b.top+y*b.height-cy))
  // A page in the middle stays there, and one that fits again after zooming out goes back to it
  if(middle&&fits()){centreAcross();const c=l.el.getBoundingClientRect();x=(cx-c.left)/(c.width||1)}
  spot={l,x,y,cx,cy,left:stage.scrollLeft,top:stage.scrollTop};if(heldAt)put.heldAt={...heldAt,left:stage.scrollLeft,top:stage.scrollTop}
}
// While a page full of ink changes its size, step after step, its picture is only stretched. It is drawn sharply once
// the size stays. Until then ink still goes where the pen is, as it is measured against the picture.
let smooths=0
function relayout(){
  clearTimeout(smooths);put.slicing++
  if(cost<1.5||!onPaper||onPaper.key!==setting(pg())||seat!==leaves[idx])return layout()
  const w=pageWidth();put.scale=w/pg().w;spreadOut();sized(Math.round(zoom*100)+'%')
  for(const c of [base,...leaves.map(l=>l.still)])if(c)exact(c,c===base?pg():c.parentNode.leaf.p)
  above()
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
export function resize(){if(gesture?.type==='space')endGesture(true);if(board())layout();else if(book&&seat){
  // At the very top it stays there, or the first lines would slip under the tabs
  const top=stage.scrollTop<3;anchored(relayout);if(top)stage.scrollTop=0
}}
let pivot=null
export function magnify(v,cx,cy){
  arrive()
  if(board()){
    const r=stage.getBoundingClientRect(),dx=(cx??r.left+r.width/2)-r.left,dy=(cy??r.top+r.height/2)-r.top,z=clamp(v,farthest,8)
    // The view keeps to whole pixels. Over many steps round one spot that would add up, so the spot is remembered exactly
    const same=pivot&&pivot.dx===dx&&pivot.dy===dy&&pivot.z===zoom&&pivot.vx===view.x&&pivot.vy===view.y&&pivot.p===pg(),x=same?pivot.x:view.x+dx/zoom,y=same?pivot.y:view.y+dy/zoom
    camera(x-dx/z,y-dy/z,z);pivot={dx,dy,x,y,z:zoom,vx:view.x,vy:view.y,p:pg()};return
  }
  anchored(()=>{put.zoom=clamp(v,leastPage,4);relayout()},cx,cy);placeSoon()
}
export function current(){
  for(const el of all('#pages button.on'))el.classList.remove('on')
  const el=$('#pg'+idx)?.parentElement;el?.classList.add('on');el?.scrollIntoView({block:'nearest'})
}
// The page being edited, with its pictures
export async function have(seq){const p=pg(),was=p.away;await bring(p);await prepare(p,ratioOf(p));if(seq===token){if(was){pinNear();controls()}draw();mini.change()}}
// Edit another page without moving the view
export function activate(i){
  if(i===idx||!leaves[i])return
  const seq=++put.token,had=selected||construction
  close();stash()
  put.idx=book.index=i;put.selected=null;put.construction='';put.picks=[];put.rotate=false
  if(had){hint('');controls()}
  pinNear();layout();current();reader.follow()
  settle();if(!loaded(pg()))have(seq)
  clearTimeout(indexTimer);put.indexTimer=setTimeout(dirty,700,false)
}
// The page in the middle of the view becomes the current one while scrolling
// Pages that only roll past are not made ready for writing: that copies each of them to the graphics chip, which keeps
// hundreds of megabytes of them. It waits until the paper is slow or rests; the pen takes the page it comes down on anyway.
let eye=null,rolled={top:0,at:0},rests=0
function rolling(){
  const now=performance.now(),top=stage.scrollTop,ms=now-rolled.at,speed=ms<120?Math.abs(top-rolled.top)/Math.max(ms,8):0,fast=speed>.9
  if(speed>1.6){swift=now;clearTimeout(sharpenPages);sharpenPages=setTimeout(refresh,150)}
  rolled={top,at:now};return fast
}
function look(){
  put.looking=0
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
export function extendAtEnd(motion){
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
export const lookSoon=()=>{put.looking||=requestAnimationFrame(look)}
export function thumb(i){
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
const awaited=new Set();
let drawingThumbs=false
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
export function pages(){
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
export let held=false
export function holdPage(v){held=v&&(simple()?leafing():!document.body.classList.contains('closed'));$('#pages').classList.toggle('held',held)}
// Add, move or remove pages while the page being read stays where it is on screen
function rearrange(change){
  const p=pg(),top=seat.el.getBoundingClientRect().top,y=$('#pages').scrollTop
  record();change(book.pages);if(!book.pages.length)book.pages.push(notePage(p))
  const to=book.pages.indexOf(p)
  if(to<0)show(idx)
  else{show(to,false);stage.scrollBy(0,seat.el.getBoundingClientRect().top-top)}
  $('#pages').scrollTop=y;if(to<0)current();dirty()
}
export function removePage(i){
  const p=book.pages[i];if(!p)return
  if(book.pages.length===1&&!p.objs.length&&!p.bg)return toast('Sổ cần ít nhất một trang')
  rearrange(all=>all.splice(i,1));history.at(-1).idx=i
  toast('Đã xóa trang '+(i+1),6500,true)
}
export const sorter=reorder($('#pages'),$('aside'),{label:'Thả để xóa',ready:()=>!busy&&!gesture&&!covered(),
  lifted(){close();holdPage(false)},move(a,b){rearrange(all=>all.splice(b,0,...all.splice(a,1)))},remove:removePage})
export async function show(i,reset=true){
  const seq=++put.token
  stash();clearTimeout(indexTimer);put.glide=0;put.wheelScroll=null;put.hauling=null
  put.idx=clamp(i,0,book.pages.length-1);book.index=idx;put.selected=null;put.construction='';put.picks=[];hint('')
  if(board()){
    dress();cursor();flags(true)
    for(const l of leaves){nearby.unobserve(l.el);l.el.remove()}
    put.leaves=[];put.seat=put.whole=null;aside=0;keepCamera();pages();controls();layout()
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

// What this module waits for
export function listen(){
  stage.onscroll=()=>{
    // What is being dragged stays under the pointer
    if(gesture?.grab&&!board()){carry(gesture);overlay()}
    lookSoon();mini.move()
    if(wheelScroll&&performance.now()<wheelScroll.until&&stage.scrollTop>wheelScroll.top)extendAtEnd(wheelScroll)
  }
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside'))holdPage(false)},true)
}
