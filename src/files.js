import {clean as labCard} from './labs/cards.js'
import {Zip,ZipPassThrough,zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {curves} from './math.js'
import {shapes} from './geo.js'
import {pack,unpack} from './pack.js'
import {clean} from './covers.js'
import {grounds} from './ground.js'
import {runs,prime} from './runs.js'
import {encode} from './encode.js'

// Share one load across previews and repeated clicks. A failed load can be retried.
const loading=new Map()
export function feature(name){
  if(!loading.has(name))loading.set(name,new Promise((ok,no)=>{
    const script=document.createElement('script')
    script.src=name+'.js'
    script.onload=()=>ok(window[name])
    script.onerror=()=>{loading.delete(name);script.remove();no(Error('Không tải được '+name+'.js'))}
    document.head.append(script)
  }))
  return loading.get(name)
}
export const uid=()=>crypto.randomUUID()
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)})
export {encode}
export function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name.replace(/[<>:"/\\|?*]/g,'-');a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const db=typeof indexedDB==='undefined'?null:new Promise((ok,no)=>{
  let req=indexedDB.open('SoToanOffline',1)
  req.onupgradeneeded=()=>{for(let name of ['books','info','img'])req.result.createObjectStore(name)}
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
})
async function query(table,op,key){
  const req=(await db).transaction(table).objectStore(table)[op](key)
  return new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)})
}
// What the shelf knows about each book (cover, folder, when it was made) lies in the small `info` records, next
// to the folders themselves, so nothing large is read or written to show or arrange it
const records=async()=>(await query('info','getAll')).sort((a,b)=>b.at-a.at)
const notebooks=rows=>rows.filter(b=>b.kind!=='folder'&&!b.gone)
export const books=async()=>notebooks(await records())
export async function shelfItems(){
  const rows=await records()
  return [notebooks(rows),rows.filter(b=>b.kind==='folder').sort((a,b)=>a.title.localeCompare(b.title,'vi')),rows.filter(b=>b.gone).sort((a,b)=>b.gone-a.gone)]
}
// A deleted book stays on the disk for a month, only marked as gone, and can be taken back. Then it goes for good
export const kept=30
export const daysLeft=b=>Math.max(1,Math.ceil(kept-(Date.now()-b.gone)/864e5))
export async function sweepGone(){for(const b of await records())if(b.gone&&Date.now()-b.gone>kept*864e5)await remove(b.id)}
export const about=id=>query('info','get',id)
const finished=tx=>new Promise((ok,no)=>{tx.oncomplete=()=>ok();tx.onabort=()=>no(tx.error)})
// Change what is known about a book or folder, inside a transaction, keeping everything else
function note(tx,id,change){
  const all=tx.objectStore('info'),req=all.get(id)
  req.onsuccess=()=>{const now=change(req.result);if(now)all.put(now,id)}
}
export async function mark(id,props){const tx=(await db).transaction('info','readwrite');note(tx,id,was=>was&&{...was,...props});return finished(tx)}
export async function addFolder(title){
  const f={id:uid(),kind:'folder',title,at:Date.now()},tx=(await db).transaction('info','readwrite');tx.objectStore('info').put(f,f.id);await finished(tx);return f
}
// The books of a folder that goes return to the shelf
export async function dropFolder(id){
  const inside=(await books()).filter(b=>b.folder===id),tx=(await db).transaction('info','readwrite')
  for(const b of inside)note(tx,b.id,was=>was&&{...was,folder:null})
  tx.objectStore('info').delete(id);return finished(tx)
}
export async function retitle(id,title){
  const tx=(await db).transaction(['books','info'],'readwrite'),all=tx.objectStore('books'),req=all.get(id)
  req.onsuccess=()=>{if(req.result)all.put({...req.result,title},id)}
  note(tx,id,was=>was&&{...was,title});return finished(tx)
}
// A board that is not open gets another background
export async function setGround(id,ground){
  const tx=(await db).transaction('books','readwrite'),all=tx.objectStore('books'),req=all.get(id)
  req.onsuccess=()=>{const b=req.result,p=b?.pages?.[0];if(!p?.board)return;const {ground:_,...rest}=p;all.put({...b,pages:[{...rest,...ground&&{ground}}]},id)}
  return finished(tx)
}
export async function remove(id){
  const b=await read(id).catch(()=>null),tx=(await db).transaction(['books','info','img'],'readwrite')
  tx.objectStore('books').delete(id);tx.objectStore('info').delete(id)
  // Every book has its own copies of its pictures and PDFs
  if(b)for(const i of refs(b)){tx.objectStore('img').delete(i);assets.delete(i);dirty.delete(i);dropPdf(i)}
  tx.objectStore('books').delete(under(id))
  return finished(tx)
}
// A long notebook is kept page by page: its own record holds only what the pages look like, and what is written on
// each lies beside it under `book/page`. So a stroke writes one page instead of all of them, and only the pages
// round the one being read have to be in memory. The others are `away`, with nothing on them that could be changed.
export const long=20,nothing=Object.freeze([]),bigBoard=2000,under=id=>IDBKeyRange.bound(id+'/',id+'/\uffff')
// A shorter notebook that is full of ink is kept the same way: copying all of it after every pause would be felt
const heavy=40000,points=b=>b.pages.reduce((n,p)=>n+p.objs.reduce((m,o)=>m+(o.pts?.length||0),0),0)
const paged=b=>b.split||b.pages.length>long||b.pages.length>1&&points(b)>heavy
// How long the last save kept the page busy, in milliseconds
export const effort={last:0}
// Told after every book that was written
export const watch={wrote:null}
const imgs=p=>p.objs&&!p.away?p.objs.map(o=>o.img).filter(Boolean):p.pics||[]
// By book: what was last written of each page, and the pages changed since it was opened. Those stay in memory,
// because the undo steps count on what is away being as it was.
const ledgers=new WeakMap(),ledger=b=>{if(!ledgers.has(b))ledgers.set(b,{was:new Map(),kept:new Set()});return ledgers.get(b)}
const same=(a,b)=>a&&a.length===b.length&&a.every((o,i)=>o===b[i])
export async function read(id){
  const b=await query('books','get',id)
  if(b?.runs){
    const parts=await written(b,b.runs.map(key=>({key}))),keys=b.runs;delete b.runs
    const p=b.pages[0],all=prime(p,parts);ledger(b).cells=new Map(all.map((r,i)=>[r,keys[i]]))
  }
  if(b?.split)b.pages=b.pages.map(p=>({...p,objs:nothing,away:true}))
  return b
}
async function written(b,ps){
  const all=(await db).transaction('books').objectStore('books')
  return Promise.all(ps.map(p=>new Promise((ok,no)=>{const req=all.get(b.id+'/'+p.key);req.onsuccess=()=>Array.isArray(req.result)?ok(req.result):no(Error('Không đọc được một trang của sổ'));req.onerror=()=>no(req.error)})))
}
// Bring pages back into memory
export async function fill(b,ps){
  ps=ps.filter(p=>p.away);if(!ps.length)return
  const got=await written(b,ps)
  ps.forEach((p,i)=>{if(p.away){p.objs=got[i];delete p.away;delete p.pics;ledger(b).was.set(p.key,[...got[i]])}})
}
// A page with all that is on it, to look at or to send elsewhere, without keeping it
export const peek=async(b,p)=>p.away?{...p,objs:(await written(b,[p]))[0],away:undefined}:p
export const copyOf=p=>({...p,objs:p.away?nothing:[...p.objs]})
// Let a page go again, unless it was changed
export function rest(b,p){
  const {was,kept}=ledger(b)
  if(p.away||!b.split||!p.key||kept.has(p.key)||!same(was.get(p.key),p.objs))return false
  p.pics=imgs(p);p.objs=nothing;p.away=true;was.delete(p.key);return true
}
// Pages taken out of the book are kept until it is opened anew, since taking them out can be undone
export async function tidy(b){
  if(!b.split)return
  const used=new Set(b.pages.map(p=>b.id+'/'+p.key)),left=(await query('books','getAllKeys',under(b.id))).filter(k=>!used.has(k));if(!left.length)return
  const tx=(await db).transaction('books','readwrite');for(const k of left)tx.objectStore('books').delete(k);return finished(tx)
}
const assets=new Map()
const dirty=new Set(),thumbs=new Map(),natural=new Map()
let pinned=new Set()
export function pin(ps){pinned=new Set(ps.flatMap(p=>[p.bg,...p.objs.map(o=>o.img)]).filter(Boolean))}
// At most so many, and so many bytes: twelve photos or sharp pages of a PDF can be 600 MB
export function evict(keep=12,bytes=160e6){
  trim(bytes)
  for(const [id,im] of thumbs){
    if(thumbs.size<=keep)break
    if(!pinned.has(id)){im.close();thumbs.delete(id);natural.delete(id)}
  }
}
// The same by the memory they take
export function trim(bytes){
  let sum=0;for(const im of thumbs.values())sum+=4*im.width*im.height
  for(const [id,im] of thumbs){
    if(sum<=bytes)break
    if(!pinned.has(id)){sum-=4*im.width*im.height;im.close();thumbs.delete(id);natural.delete(id)}
  }
}
export const refs=b=>[...new Set([...b.pages.flatMap(p=>[p.bg,p.pdf,...imgs(p)]),...(b.slides||[]).flatMap(s=>[s.bg,s.pdf])].filter(Boolean))]
const card=b=>({id:b.id,title:b.title,n:b.pages.length,board:!!b.pages[0].board,at:Date.now()})
// `wrote` is when something in it changed, `at` also when it was only opened
const renew=(tx,b,wrote)=>note(tx,b.id,was=>({made:was?.at||Date.now(),...was,gone:undefined,...card(b),...wrote&&{wrote:Date.now()}}))
// Note that a book was opened, without writing all of it again
export async function touch(b){
  const tx=(await db).transaction('info','readwrite');renew(tx,b)
  return finished(tx)
}
// `touched` are the pages that may have changed. The rest are compared by what is on them
export async function save(b,touched=new Set()){
  const con=await db
  const tx=con.transaction(['books','img','info'],'readwrite')
  const ids=dirty.size?refs(b).filter(id=>dirty.has(id)):[]
  const all=tx.objectStore('books'),news=[],from=performance.now();let cells
  if(paged(b)&&!b.pages[0].board){
    const {was,kept}=ledger(b),seen=new Set();b.split=true
    for(const p of b.pages){
      if(!p.key||seen.has(p.key)&&!p.away)p.key=uid()
      seen.add(p.key)
      if(p.away||!touched.has(p)&&same(was.get(p.key),p.objs))continue
      all.put(p.objs,b.id+'/'+p.key);news.push([p.key,[...p.objs]]);if(touched.has(p)||was.has(p.key))kept.add(p.key)
    }
    all.put({...b,pages:b.pages.map(p=>{const {objs,away,...rest}=p;return {...rest,pics:imgs(p)}})},b.id)
  }else if(b.pages[0].board){
    // A big board is kept in stretches, so a stroke writes a few hundred objects and not all of them. Without a list of
    // objects in its record an older version cannot take such a board for an empty one
    const p=b.pages[0],big=p.objs.length>bigBoard,was=ledger(b).cells;cells=big?new Map():null
    if(was===undefined)all.delete(under(b.id))
    if(big){
      for(const r of runs(p)){
        let key=!r.unsure&&was?.get(r);if(!key){key=uid();all.put(r.objs,b.id+'/'+key)}
        cells.set(r,key)
      }
      const {objs,...rest}=p;all.put({...b,pages:[rest],runs:[...cells.values()]},b.id)
    }else all.put(b,b.id)
    if(was)for(const [r,key] of was)if(cells?.get(r)!==key)all.delete(b.id+'/'+key)
  }else all.put(b,b.id)
  renew(tx,b,true)
  for(const id of ids)tx.objectStore('img').put(assets.get(id),id)
  effort.last=performance.now()-from
  return new Promise((ok,no)=>{
    tx.oncomplete=()=>{ids.forEach(id=>{dirty.delete(id);if(b.split)assets.delete(id)});for(const [k,v] of news)ledger(b).was.set(k,v);if(cells!==undefined)ledger(b).cells=cells;watch.wrote?.();ok()}
    tx.onabort=()=>no(tx.error)
  })
}
// The pictures of a long notebook are fetched when they are to be shown
export async function initAssets(b){
  // Keep pending writes even if the user switches tabs before a save completes.
  const ids=new Set(b.split?[]:refs(b))
  for(const id of assets.keys())if(!dirty.has(id)&&!ids.has(id))assets.delete(id)
  await Promise.all([...ids].map(async id=>{if(!assets.has(id)){
    const blob=await query('img','get',id)
    if(!blob)throw Error('Thiếu ảnh của sổ')
    assets.set(id,blob)
  }}))
}
export function add(blob){const id=uid();assets.set(id,blob);dirty.add(id);return id}
let small=null
// Write pictures at once, also those no page holds any more: the other half finds them on the disk
export async function keep(ids){
  const fresh=ids.filter(id=>dirty.has(id));if(!fresh.length)return
  const tx=(await db).transaction('img','readwrite');for(const id of fresh)tx.objectStore('img').put(assets.get(id),id)
  return finished(tx)
}
export const img=id=>small?.get(id)||thumbs.get(id)
// Draw a small picture of a page, px wide, whose images are not in memory: they are decoded no larger than needed
// and let go again, instead of keeping up to 20 MB for each page of a PDF
export async function inSmall(p,px,draw){
  const wanted=new Map();if(p.bg)wanted.set(p.bg,px);for(const o of p.objs)if(o.img)wanted.set(o.img,Math.max(wanted.get(o.img)||0,Math.ceil(o.w/p.w*px)))
  const made=new Map()
  try{
    for(const [id,w] of wanted)if(!thumbs.has(id))made.set(id,await createImageBitmap(await blob(id),{resizeWidth:Math.max(1,w*2),resizeQuality:'high'}))
    small=made;draw()
  }finally{small=null;for(const im of made.values())im.close()}
}
export async function blob(id){const b=assets.get(id)||await query('img','get',id);if(!b)throw Error('Thiếu ảnh của sổ');return b}
// Is the decoded picture good enough to show px pixels wide?
export const sharp=(id,px)=>thumbs.has(id)&&thumbs.get(id).width>=Math.min(px,natural.get(id))
// A photo seen from far away is decoded small: the full one can take 50 MB
// The thumbnail and the page can request the same bitmap concurrently.
const decoding=new Map()
// A page of a PDF at just the width it is shown at, as a canvas of its own that is given back when the page goes out of
// sight. `natural` is the width of the stored picture; where that is too coarse the page is drawn from the PDF itself
// The canvases go round: pictures that are merely dropped stay in memory, hundreds of megabytes of them, until the
// browser tidies up. For the same reason they are drawn in ordinary memory and not by the graphics chip.
const sheets=[],plainCtx=c=>c.getContext('2d',{willReadFrequently:true})
const freshSheet=(w,h)=>{const c=sheets.pop()||document.createElement('canvas');c.width=w;c.height=h;return c}
export function giveUp(c){c.width=c.height=0;if(sheets.length<6)sheets.push(c)}
export async function pageAt(s,px,natural=0){
  if(s.bg&&!(s.pdf&&natural&&px>natural*1.12)){
    const im=await createImageBitmap(await blob(s.bg));natural=im.width
    if(s.pdf&&px>natural*1.12)im.close()
    else{
      const w=px<natural*.95?px:natural;let fit=im
      try{if(w!==natural)fit=await createImageBitmap(im,{resizeWidth:w,resizeHeight:Math.max(1,Math.round(w*im.height/im.width)),resizeQuality:'high'});const c=freshSheet(fit.width,fit.height);plainCtx(c).drawImage(fit,0,0);return {c,natural}}
      finally{im.close();if(fit!==im)fit.close()}
    }
  }
  return {c:await drawPdfPage(s.pdf,s.num,px,freshSheet),natural}
}
export async function load(id,px=Infinity){
  while(!sharp(id,px)){
    if(decoding.has(id)){await decoding.get(id);continue}
    const job=decode(id,px)
    decoding.set(id,job)
    try{return await job}finally{decoding.delete(id)}
  }
  return img(id)
}
// A late preview never takes the place of a sharper picture
function cacheImage(id,im,width){
  const old=thumbs.get(id)
  if(old&&old.width>=im.width){im.close();return false}
  old?.close();thumbs.set(id,im);natural.set(id,width);return true
}
async function decode(id,px){
  let im=await createImageBitmap(await blob(id));natural.set(id,im.width)
  if(px<im.width*.75){
    const full=im
    try{im=await createImageBitmap(full,{resizeWidth:Math.max(1,Math.ceil(px)),resizeHeight:Math.max(1,Math.ceil(px*full.height/full.width)),resizeQuality:'high'})}
    finally{full.close()}
  }
  return cacheImage(id,im,natural.get(id))?im:img(id)
}
// What was selected, as text for the clipboard, and back. A picture stays where it is stored and is named only; another
// book gets a copy of its own when it is put there
export const toText=os=>JSON.stringify(os.map(unpack))
export async function fromText(text,b){
  const os=JSON.parse(text);if(!Array.isArray(os)||!os.length)throw Error('Không dán được')
  const mine=new Set(refs(b)),own=new Map()
  for(const o of os){
    if(!o||typeof o!=='object')throw Error('Không dán được')
    checked(o,true);if(o.kind!=='image'){delete o.img;continue}
    if(!/^[a-f0-9-]{36}$/.test(o.img))throw Error('Không dán được')
    if(!mine.has(o.img)&&!own.has(o.img))own.set(o.img,add(await blob(o.img)))
    o.img=own.get(o.img)||o.img
  }
  return os
}
export async function backup(b){
  const {cover,made,pdf}=await about(b.id)||{}
  const pages=[];for(const q of b.pages){const {key,pics,away,...p}=await peek(b,q);pages.push(p.board?{...p,objs:p.objs.map(unpack)}:p)}
  const plain={...b,cover,made,pdf,split:undefined,pages}
  const files={'book.json':strToU8(JSON.stringify(plain))}
  for(let id of refs(b))files[id]=new Uint8Array(await (await blob(id)).arrayBuffer())
  download(new Blob([zipSync(files,{level:0})]),b.title+'.sotoan')
}
// The same file as it is on the disk, in pieces of a few megabytes, without ever having all of it in memory
export async function* pieces(id){
  const b=await read(id);if(!b)throw Error('gone')
  const {cover,made,pdf}=await about(id)||{},out=[];let size=0,failed=null
  const zip=new Zip((e,d)=>{if(e)failed=e;else{out.push(d);size+=d.length}})
  const take=()=>{const all=new Uint8Array(size);let i=0;for(const d of out){all.set(d,i);i+=d.length}out.length=size=0;return all}
  const full=()=>{if(failed)throw failed;return size>3e6}
  const text=new ZipPassThrough('book.json');zip.add(text);const put=s=>text.push(strToU8(s))
  const {pages,...head}=b;put(JSON.stringify({...head,cover,made,pdf,split:undefined,runs:undefined}).slice(0,-1)+',"pages":[')
  for(const [n,q] of pages.entries()){
    const {key,pics,away,objs,...p}=await peek(b,q);put((n?',':'')+JSON.stringify(p).slice(0,-1)+',"objs":[')
    for(let i=0;i<objs.length;i+=400){
      put((i?',':'')+objs.slice(i,i+400).map(o=>JSON.stringify(p.board?unpack(o):o)).join(','))
      if(full())yield take();else if(i)await new Promise(ok=>setTimeout(ok))
    }
    put(']}');if(full())yield take()
  }
  text.push(strToU8(']}'),true)
  for(const id of refs(b)){
    const f=new ZipPassThrough(id),pic=await blob(id);zip.add(f)
    for(let i=0;i<pic.size;i+=2e6){f.push(new Uint8Array(await pic.slice(i,i+2e6).arrayBuffer()),i+2e6>=pic.size);if(full())yield take()}
  }
  zip.end();if(failed)throw failed;yield take()
}
// Figures made of drawn lines carry their own faces and lines, which must refer to points that exist
const sound=o=>{
  const n=o.pts.length+o.aux.length,ids=a=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n),hex=v=>/^#[a-f0-9]{6}$/i.test(v)
  if(o.decor!==undefined&&(!Array.isArray(o.decor)||o.decor.length>200||!o.decor.every(d=>d&&['right','tick','plane'].includes(d.kind)&&ids(d.ids)&&(d.kind==='right'?d.ids.length===3:d.kind==='tick'?d.ids.length===2&&(d.n===undefined||[1,2,3].includes(d.n)):d.ids.length>=3&&d.ids.length<=20)&&(d.color===undefined||hex(d.color)))))return false
  if(o.type!=='sketch'&&!o.wires&&!o.tint)return true
  return o.solid===true&&o.pts.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))&&o.names.length===o.pts.length&&(o.pen===undefined||valid(o.pen))
    &&[o.yaw,o.pitch].every(Number.isFinite)&&o.faces.every(f=>ids(f)&&f.length>2&&f.every(i=>i<o.pts.length))&&o.aux.every(a=>ids(a.ids)&&(a.mode!=='on'||Number.isFinite(a.t)))
    &&(o.wires||[]).length<=500&&(o.wires||[]).every(w=>ids(w.slice(0,2))&&w.length===3&&['','dash','dot','dashdot'].includes(w[2]))&&Object.values(o.tint||{}).every(hex)
}
const valid=n=>Number.isFinite(n)&&n>0&&n<=20000
// One object as it comes from outside. With `strict` every place and size is looked at as well: on a board they are all there is
export function checked(o,strict=false){
  if(!['stroke','geo','graph','text','formula','image','tape'].includes(o.kind)||!/^#[a-f0-9]{6}$/i.test(o.color))throw Error('Đối tượng không hợp lệ')
  if(o.kind==='graph'){
    curves(o.expr)
    const lim=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a<b&&Math.abs(a)<=1000&&Math.abs(b)<=1000
    if((o.xmin!==undefined||o.xmax!==undefined)&&!lim(o.xmin,o.xmax)){delete o.xmin;delete o.xmax}
    if((o.ymin!==undefined||o.ymax!==undefined)&&!lim(o.ymin,o.ymax)){delete o.ymin;delete o.ymax}
    if(o.details!==undefined&&typeof o.details!=='boolean')delete o.details
  }
  if(o.kind==='tape'&&!(valid(o.w)&&valid(o.h)&&Number.isFinite(o.x)&&Number.isFinite(o.y)))throw Error('Đối tượng không hợp lệ')
  if(strict&&(o.kind==='stroke'?!Array.isArray(o.pts)||!o.pts.length||!o.pts.every(q=>q.length===3&&q.every(Number.isFinite)):![o.x,o.y,o.w,o.h].every(Number.isFinite)))throw Error('Đối tượng không hợp lệ')
  if(o.kind==='geo'&&(!(Object.hasOwn(shapes,o.type)||o.size>0&&['poly','pill'].includes(o.type)||o.type==='sketch')||o.pts.length>150||o.aux.length>250||!sound(o)))throw Error('Hình không hợp lệ')
  if(o.tags!==undefined&&!(Array.isArray(o.tags)&&o.tags.length===3&&o.tags.every(t=>typeof t==='string'&&t.length<=16)))throw Error('Hình không hợp lệ')
  if(o.angle!==undefined&&!Number.isFinite(o.angle)||o.pen!==undefined&&!valid(o.pen))throw Error('Đối tượng không hợp lệ')
  if(o.lead!==undefined&&!(o.lead>=0&&o.lead<=1))throw Error('Đối tượng không hợp lệ')
  // What a picture says about the experiment it came from: only what is understood stays, the picture always does
  if(o.lab!==undefined){const l=o.kind==='image'?labCard(o.lab):null;if(l)o.lab=l;else delete o.lab}
  if(o.even!==undefined&&o.even!==true)delete o.even
  if(o.inkSource!==undefined){
    const s=o.inkSource
    if(o.kind==='stroke'&&valid(s?.size)&&Array.isArray(s.pts)&&s.pts.length&&s.pts.length===o.pts?.length&&
      s.pts.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&p[2]>=0&&p[2]<=3))
      o.inkSource={size:s.size,pts:s.pts,...typeof s.smooth==='boolean'&&{smooth:s.smooth},...typeof s.crisp==='boolean'&&{crisp:s.crisp}}
    else delete o.inkSource
  }
  return o
}
export async function restore(file){
  let total=0
  const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
    total+=f.originalSize
    if(total>900e6||!/^(book\.json|[a-f0-9-]{36})$/.test(f.name))throw Error('Tệp sổ không hợp lệ')
    return true
  }})
  const b=JSON.parse(strFromU8(data['book.json']))
  if(!b.pages?.length||b.pages.length>800||typeof b.title!=='string')throw Error('Tệp sổ không hợp lệ')
  if(b.pages.length>1&&b.pages.some(p=>p.board))throw Error('Tệp sổ không hợp lệ')
  delete b.split;delete b.runs
  const page=v=>Number.isInteger(v)&&v>0&&v<1e6,o=b.origin;if(o&&typeof o.name==='string'&&typeof o.print==='string')b.origin={name:o.name.slice(0,200),print:o.print.slice(0,200)};else delete b.origin
  for(const p of [...b.pages,...Array.isArray(b.slides)?b.slides:[]])if(p&&p.from!==undefined&&!page(p.from))delete p.from
  const uuid=/^[a-f0-9-]{36}$/
  if(b.slides!==undefined){
    if(!Array.isArray(b.slides)||!b.slides.length||b.slides.length>longest||
      !b.slides.every(s=>s&&valid(s.w)&&valid(s.h)&&(s.bg===undefined?!!s.pdf:typeof s.bg==='string'&&uuid.test(s.bg))&&(s.pdf===undefined||typeof s.pdf==='string'&&uuid.test(s.pdf)&&Number.isInteger(s.num)&&s.num>=1&&s.num<1e6)))throw Error('Tài liệu tham chiếu không hợp lệ')
    const r=b.reader||{}
    b.reader={open:r.open!==false,linkedScroll:r.linkedScroll===true,ratio:r.ratio>=25&&r.ratio<=70?+r.ratio:45,...r.side==='right'&&{side:'right'},...r.only===true&&{only:true,open:true},...r.upright===true&&{upright:true},...r.contents===true&&{contents:true},zoom:r.zoom>=.4&&r.zoom<=5?+r.zoom:1,index:Number.isInteger(r.index)&&b.slides[r.index]?r.index:0,...Number.isFinite(r.at?.x)&&Number.isFinite(r.at?.y)&&{at:{x:r.at.x,y:r.at.y,...Number.isFinite(r.at.c)&&{c:r.at.c}}}}
  }else delete b.reader
  if(b.upright!==true)delete b.upright
  if(b.slides?.some(s=>!s.bg))b.reader.only=b.reader.open=true
  for(let p of b.pages){
    delete p.key;delete p.pics;delete p.away
    if(p.board||!Number.isInteger(p.slide)||!b.slides?.[p.slide])delete p.slide
    if(p.pdf!==undefined&&!(typeof p.pdf==='string'&&uuid.test(p.pdf)&&Number.isInteger(p.num)&&p.num>=1&&p.num<1e6)){delete p.pdf;delete p.num}
    if(!valid(p.w)||!valid(p.h)||!Array.isArray(p.objs))throw Error('Trang không hợp lệ')
    if(p.rule!==undefined&&!(p.rule>=.2&&p.rule<=5))delete p.rule
    if(p.shrunk!==undefined&&!(p.shrunk>.01&&p.shrunk<1))delete p.shrunk
    const sane=m=>m&&/^[a-z0-9-]{1,40}$/i.test(m.id)&&typeof m.name==='string'&&m.name.length<=60&&/^#[a-f0-9]{6}$/i.test(m.color)
    if(p.mark!==undefined&&(p.board||!sane(p.mark)))delete p.mark
    if(p.marks!==undefined)p.marks=p.board&&Array.isArray(p.marks)?p.marks.filter(m=>sane(m)&&[m.x,m.y,m.z].every(Number.isFinite)&&m.z>0).slice(0,500):undefined
    if(p.ground!==undefined&&!(p.board&&Object.hasOwn(grounds,p.ground)))delete p.ground
    for(const o of p.objs)checked(o,p.board)
  }
  const map=new Map(),pdfIds=new Set([...b.pages.map(p=>p.pdf),...(b.slides||[]).map(s=>s.pdf)].filter(Boolean))
  for(let id of refs(b)){
    if(!data[id])throw Error('Thiếu ảnh')
    if(pdfIds.has(id)){
      const d=data[id]
      if(d.length<5||d[0]!==37||d[1]!==80||d[2]!==68||d[3]!==70)throw Error('Tệp PDF đính kèm không hợp lệ')
      map.set(id,add(new Blob([d],{type:'application/pdf'})))
    }else{
      const blob=new Blob([data[id]],{type:data[id][0]===137?'image/png':'image/jpeg'})
      const tmp=await createImageBitmap(blob);tmp.close();map.set(id,add(blob))
    }
  }
  for(const p of b.pages){
    if(p.bg)p.bg=map.get(p.bg);if(p.pdf)p.pdf=map.get(p.pdf)
    for(const o of p.objs)if(o.img)o.img=map.get(o.img)
    if(p.board)p.objs=p.objs.map(o=>o.kind==='stroke'?pack(o):o)
  }
  for(const slide of b.slides||[]){if(slide.bg)slide.bg=map.get(slide.bg);if(slide.pdf)slide.pdf=map.get(slide.pdf)}
  // Goes to the shelf with the book, see main.js
  const {cover,made,pdf}=b;delete b.cover;delete b.made;delete b.pdf
  b.id=uid();b.index=0;b.shelf={...cover&&{cover:clean(cover,b.id)},...made>0&&made<=Date.now()&&{made},...pdf&&{pdf:true}};return b
}
// In-memory cache of open PDF documents and extracted page text for crisp zoom, sharp clips and search
const pdfDocs=new Map(),pdfTexts=new WeakMap()
// The PDFs that are not looked at any more are let go, with all that was read from them
export function closePdfs(but=[]){for(const id of [...pdfDocs.keys()])if(!but.includes(id))dropPdf(id)}
function dropPdf(id){
  const p=pdfDocs.get(id)
  if(p){pdfDocs.delete(id);p.then(d=>d.destroy()).catch(()=>{})}
}
function openPdfDoc(id){
  if(pdfDocs.has(id)){const p=pdfDocs.get(id);pdfDocs.delete(id);pdfDocs.set(id,p);return p}
  while(pdfDocs.size>=3){const old=pdfDocs.keys().next().value;dropPdf(old)}
  const p=(async()=>{
    const raw=new Uint8Array(await (await blob(id)).arrayBuffer())
    const pdf=await feature('pdfReader')
    return pdf.getDocument({data:raw}).promise
  })()
  p.catch(()=>{if(pdfDocs.get(id)===p)pdfDocs.delete(id)})
  pdfDocs.set(id,p)
  return p
}
async function drawPdfPage(id,num,width,make=canvas){
  const doc=await openPdfDoc(id),page=await doc.getPage(num),base=page.getViewport({scale:1})
  const viewport=page.getViewport({scale:Math.min(3800/Math.max(base.width,base.height),Math.max(200,width)/base.width)}),c=make(Math.ceil(viewport.width),Math.ceil(viewport.height))
  // Drawn in ordinary memory: what the graphics chip draws it keeps for long, up to a gigabyte after many pages
  await page.render({canvas:c,canvasContext:plainCtx(c),viewport}).promise
  page.cleanup();return c
}
export async function renderPdfPage(id,num,width,type='image/jpeg',quality=.9){
  const c=await drawPdfPage(id,num,width),out=await encode(c,type,quality);c.width=0;return out
}
export async function renderPdfClip(id,num,{x,y,w,h}){
  const doc=await openPdfDoc(id),page=await doc.getPage(num),base=page.getViewport({scale:1})
  const scale=Math.min(3600/Math.max(base.width,base.height),2800/base.width)
  const vp=page.getViewport({scale}),cw=Math.max(1,Math.round(w*vp.width)),ch=Math.max(1,Math.round(h*vp.height))
  const c=canvas(cw,ch),ctx=c.getContext('2d')
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cw,ch)
  await page.render({canvas:c,canvasContext:ctx,viewport:vp,transform:[1,0,0,1,-x*vp.width,-y*vp.height]}).promise
  const out=await encode(c,'image/png');c.width=0;page.cleanup();return out
}
// Draw a page of a PDF anew for a size that its stored picture is too coarse for. Says whether there is a better one now
export async function loadPdfSharp(p,px){
  if(!p?.pdf||!p.num||!p.bg)return false
  const target=Math.min(3400,Math.ceil(px)),had=thumbs.get(p.bg)?.width||0
  if(had>=target*.92)return false
  const c=await drawPdfPage(p.pdf,p.num,target),im=await createImageBitmap(c);c.width=0
  return cacheImage(p.bg,im,im.width)
}
export const foldText=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase()
export async function searchPdf(id,query,pages=null,stale=()=>false){
  const q=foldText(query).trim();if(!q)return []
  const doc=await openPdfDoc(id)
  let texts=pdfTexts.get(doc)
  if(!texts){texts=new Map();pdfTexts.set(doc,texts)}
  const out=[],order=pages??Array.from({length:doc.numPages},(_,i)=>i+1)
  for(const [idx,num] of order.entries()){
    if(stale())return []
    if(!Number.isInteger(num)||num<1||num>doc.numPages)continue
    // Share pending work between queries, but allow retry after a read error.
    if(!texts.has(num)){
      const task=pageText(doc,num)
      texts.set(num,task)
      task.catch(()=>texts.delete(num))
    }
    const item=await texts.get(num)
    const at=item.fold.indexOf(q)
    if(at>=0){
      const start=Math.max(0,at-24),end=Math.min(item.raw.length,at+q.length+36)
      out.push({index:idx,snippet:(start>0?'…':'')+item.raw.slice(start,end)+(end<item.raw.length?'…':'')})
    }
  }
  return out
}
async function pageText(doc,num){
  const page=await doc.getPage(num)
  try{
    const tc=await page.getTextContent()
    const raw=tc.items.map(it=>it.str||'').join(' ').replace(/\s+/g,' ').trim()
    return {raw,fold:foldText(raw)}
  }finally{page.cleanup()}
}
// A PDF that is only read, never written to. `print` tells it from other files, wherever it lies and whatever its name
export const most=800,heaviest=120e6
export async function openPdf(file){
  // Use the bundled parser directly for local file URLs (no CDN or server).
  // The PDF itself is kept with the book, to stay sharp when enlarged, to be searched and to be exported as it is. A very
  // large one is not: saving and sending the book would suffer from it
  const pdf=await feature('pdfReader'),raw=await file.arrayBuffer(),original=raw.byteLength<=heaviest?new Blob([raw],{type:'application/pdf'}):null
  const task=pdf.getDocument({data:new Uint8Array(raw)})
  let doc
  try{doc=await task.promise}catch(e){await task.destroy().catch(()=>{});throw e}
  return {
    n:doc.numPages,origin:{name:file.name.slice(0,200),print:(doc.fingerprints[0]||'')+':'+doc.numPages},
    close:()=>task.destroy(),chapters:()=>chapters(doc).catch(e=>{console.warn(e);return []}),
    // Pictures of the pages with these numbers, counted from 1. Each notes its number, so that others can join it in order
    // `known` is the PDF as this book has it already
    async pages(list,report,known){
      const out=[];let whole=known
      for(const [i,n] of list.entries()){
        report(i+1,list.length)
        const page=await doc.getPage(n),base=page.getViewport({scale:1})
        if(base.height/base.width>5||base.height/base.width<.2)throw Error('Tỉ lệ trang PDF nằm ngoài phạm vi hỗ trợ')
        const viewport=page.getViewport({scale:Math.min(2500/Math.max(base.width,base.height),1850/base.width)})
        const c=canvas(viewport.width,viewport.height)
        await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise
        out.push({w:1000,h:Math.round(1000*base.height/base.width),bg:add(await encode(c,'image/jpeg')),paper:'white',objs:[],from:n,...original&&{pdf:whole||=add(original),num:n}})
        c.width=0;page.cleanup()
      }
      return out
    }
  }
}
// Where a link or a line of the contents leads: the number of the page, and how far down it, from 0 to 1
async function placeIn(doc,dest){
  const to=typeof dest==='string'?await doc.getDestination(dest):dest
  if(!Array.isArray(to)||to[0]==null)return null
  const i=Number.isInteger(to[0])?to[0]:await doc.getPageIndex(to[0]);if(!(i>=0&&i<doc.numPages))return null
  const kind=to[1]?.name,y=kind==='XYZ'?to[3]:kind==='FitH'||kind==='FitBH'?to[2]:kind==='FitR'?to[5]:null
  if(!Number.isFinite(y))return {num:i+1,y:0}
  const page=await doc.getPage(i+1),v=page.getViewport({scale:1}),[,t]=v.convertToViewportPoint(0,y)
  return {num:i+1,y:Math.max(0,Math.min(1,t/v.height))}
}
// Everything in the contents of a PDF, as deep as five levels: [{title,level,num,y}]
export async function contentsOf(id){
  const doc=await openPdfDoc(id),out=[]
  const visit=async(items,level)=>{for(const it of items){
    if(out.length>=3000)return
    const at=it.dest?await placeIn(doc,it.dest).catch(()=>null):null
    out.push({title:String(it.title||'').replace(/\s+/g,' ').trim()||'…',level,...at})
    if(level<4&&it.items?.length)await visit(it.items,level+1)
  }}
  await visit(await doc.getOutline()||[],0);return out.some(c=>c.num)?out:[]
}
// The links on a page, with their place on it in parts of its size: [{x,y,w,h,url}] or [{x,y,w,h,num,at}]
export async function linksOf(id,num){
  const doc=await openPdfDoc(id),page=await doc.getPage(num),v=page.getViewport({scale:1}),out=[]
  for(const a of await page.getAnnotations()){
    if(a.subtype!=='Link'||!a.rect||out.length>=600)continue
    const [p,q,r,s]=v.convertToViewportRectangle(a.rect),x=Math.min(p,r)/v.width,y=Math.min(q,s)/v.height,w=Math.abs(r-p)/v.width,h=Math.abs(s-q)/v.height
    if(!(w>0&&h>0))continue
    if(a.url){if(/^(https?|mailto):/i.test(a.url))out.push({x,y,w,h,url:a.url});continue}
    const to=a.dest?await placeIn(doc,a.dest).catch(()=>null):null;if(to)out.push({x,y,w,h,num:to.num,at:to.y})
  }
  return out
}
// A PDF that is only read: nothing is drawn in advance and only the file itself is kept
export const longest=5000
export async function openForReading(file,report){
  // Copied first, as the parser takes the bytes away
  const raw=await file.arrayBuffer(),original=new Blob([raw],{type:'application/pdf'}),lib=await feature('pdfReader'),task=lib.getDocument({data:new Uint8Array(raw)})
  try{
    const doc=await task.promise,sizes=[];if(doc.numPages>longest)throw Error('PDF này quá dài để mở')
    for(let n=1;n<=doc.numPages;n++){
      if(n%100===0)report(n,doc.numPages)
      const {width,height}=(await doc.getPage(n)).getViewport({scale:1});if(!(width>0&&height>0))throw Error('Không đọc được PDF này');sizes.push([width,height])
    }
    const pdf=add(original)
    return {origin:{name:file.name.slice(0,200),print:(doc.fingerprints[0]||'')+':'+doc.numPages},slides:sizes.map(([w,h],i)=>({w:1000,h:Math.max(1,Math.round(1000*h/w)),from:i+1,pdf,num:i+1}))}
  }finally{await task.destroy().catch(()=>{})}
}
// The table of contents, two levels deep: [{title,level,first,last}]
async function chapters(doc){
  let top=await doc.getOutline()||[]
  // Often there is one entry for the whole book, and the chapters lie in it
  while(top.length===1&&top[0].items?.length)top=top[0].items
  const list=[]
  const visit=async(items,level)=>{for(const it of items){
    if(list.length>=600)return
    try{
      const to=typeof it.dest==='string'?await doc.getDestination(it.dest):it.dest
      if(Array.isArray(to)&&to[0]!=null){
        const i=Number.isInteger(to[0])?to[0]:await doc.getPageIndex(to[0])
        // How far down its page it begins
        const y=to[1]?.name==='XYZ'?to[3]:to[1]?.name==='FitH'||to[1]?.name==='FitBH'?to[2]:null
        let low=false;if(Number.isFinite(y)){const [,b,,t]=(await doc.getPage(i+1)).view;low=y<t-(t-b)*.25}
        if(i>=0&&i<doc.numPages)list.push({title:String(it.title||'').replace(/\s+/g,' ').trim()||`Trang ${i+1}`,level,first:i+1,low})
      }
    }catch{}
    if(level<1&&it.items?.length)await visit(it.items,level+1)
  }}
  await visit(top,0)
  // One ends where the next of its kind begins, or on the same page if that begins further down
  return list.map((c,k)=>{
    const next=list.slice(k+1).find(d=>d.level<=c.level)
    return {title:c.title,level:c.level,first:c.first,last:Math.max(c.first,next?next.first-(next.low?0:1):doc.numPages)}
  })
}
export async function exportPdf(b,render,report,opts={}){
  const {PDFDocument,BlendMode}=await feature('pdfWriter')
  const doc=await PDFDocument.create(),srcDocs=new Map()
  const indices=opts.pages||b.pages.map((_,i)=>i)
  const loadSrc=async id=>{
    if(!srcDocs.has(id)){
      // One locked against changes is refused here, and its pages go in as pictures: copied, they would be empty
      try{srcDocs.set(id,await PDFDocument.load(await (await blob(id)).arrayBuffer()))}
      catch{srcDocs.set(id,null)}
    }
    return srcDocs.get(id)
  }
  for(let k=0;k<indices.length;k++){
    const i=indices[k]
    report(k+1,indices.length)
    const p=await peek(b,b.pages[i])
    let done=false
    // Keep original vector PDF page intact whenever available, laying only transparent ink/annotations on top
    if(p.pdf&&p.num&&!opts.rasterOnly){
      const src=await loadSrc(p.pdf)
      if(src&&p.num<=src.getPageCount()){
        const orig=src.getPage(p.num-1),rot=((orig.getRotation()?.angle||0)%360+360)%360
        if(rot===0){
          try{
            const [copied]=await doc.copyPages(src,[p.num-1])
            doc.addPage(copied)
            if(p.objs.length&&opts.overlay){
              const box=copied.getCropBox()||copied.getMediaBox(),kx=box.width/p.w,ky=box.height/p.h
              for(const {el,blend,area:a={x:0,y:0,w:p.w,h:p.h}} of await opts.overlay(p,opts.compact?1.6:2.4)){
                const png=await doc.embedPng(await (await encode(el,'image/png')).arrayBuffer());el.width=0
                copied.drawImage(png,{x:box.x+a.x*kx,y:box.y+box.height-(a.y+a.h)*ky,width:a.w*kx,height:a.h*ky,...blend&&{blendMode:BlendMode[blend]}})
              }
            }
            done=true
          }catch(e){console.warn('Vector PDF copy fallback:',e)}
        }
      }
    }
    if(!done){
      const target=opts.plain&&!p.bg?{...p,paper:'white'}:p
      const scale=opts.compact?Math.min(1.4,2200/p.h):Math.min(2,3200/p.h)
      const c=await render(target,scale),w=.595*p.w,h=.595*p.h
      const lossless=!opts.compact&&!p.bg&&!p.objs.some(o=>o.kind==='image')
      const image=lossless
        ?await doc.embedPng(await (await encode(c,'image/png')).arrayBuffer())
        :await doc.embedJpg(await (await encode(c,'image/jpeg',opts.compact?.8:.92)).arrayBuffer())
      doc.addPage([w,h]).drawImage(image,{x:0,y:0,width:w,height:h})
      c.width=0
    }
  }
  const bytes=await doc.save({useObjectStreams:true})
  if(opts.returnBytes)return bytes
  download(new Blob([bytes],{type:'application/pdf'}),`${opts.name||b.title}.pdf`)
}
// A board becomes one large PDF page made of tiles, so only one tile is in memory at a time
export async function exportBoard(b,area,list,render,report){
  const {PDFDocument,rgb}=await feature('pdfWriter')
  const p=b.pages[0],back=grounds[p.ground]
  const doc=await PDFDocument.create(),k=Math.min(.595,14000/Math.max(area.w,area.h)),page=doc.addPage([area.w*k,area.h*k])
  // Tiles with nothing on them are left out, so the colour of the board lies below
  if(back)page.drawRectangle({x:0,y:0,width:area.w*k,height:area.h*k,color:rgb(...[1,3,5].map(i=>parseInt(back.slice(i,i+2),16)/255))})
  for(const [i,t] of list.entries()){
    report(i+1,list.length)
    // One unit of overlap hides the seams
    const a={...t,w:t.w+1,h:t.h+1,flat:true},c=await render(p,a,2)
    const image=await doc.embedJpg(await (await encode(c,'image/jpeg')).arrayBuffer());c.width=0
    page.drawImage(image,{x:(a.x-area.x)*k,y:(area.y+area.h-a.y-a.h)*k,width:a.w*k,height:a.h*k})
  }
  download(new Blob([await doc.save()],{type:'application/pdf'}),b.title+'.pdf')
}
export async function formula(source,color){
  await feature('math')
  const mj=window.MathJax
  await mj.startup.promise
  if(!source.trim()||source.length>1500||/\\(href|require|class|style|cssId|html|includegraphics|unicode|def|newcommand|renewcommand)/.test(source))throw Error('Kiểm tra cú pháp công thức')
  const node=await mj.tex2svgPromise(source,{display:true})
  const svg=node.querySelector('svg')
  if(!svg||svg.querySelector('[data-mml-node="merror"]'))throw Error('Công thức LaTeX không hợp lệ')
  svg.style.color=color;svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
  // The lines of a table are drawn by the page's style, which a picture leaves behind
  for(const l of svg.querySelectorAll('rect[data-frame],line[data-line]')){l.setAttribute('fill','none');l.setAttribute('stroke-width','70')}
  return svg
}
export async function formulaImage(svg){
  const box=svg.getAttribute('viewBox').split(/\s+/).map(Number)
  const w=Math.max(14,Math.min(800,box[2]*.034)),h=Math.max(10,w*box[3]/box[2])
  if(!isFinite(h)||h>1000)throw Error('Công thức quá cao')
  svg.setAttribute('width',Math.ceil(w*3));svg.setAttribute('height',Math.ceil(h*3))
  const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
  await im.decode()
  const c=canvas(w*3,h*3);c.getContext('2d').drawImage(im,0,0,c.width,c.height)
  const img=add(await encode(c));await load(img)
  return {w,h,img}
}
