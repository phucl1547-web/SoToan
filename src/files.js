import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {curves} from './math.js'
import {shapes} from './geo.js'
import {pack,unpack} from './pack.js'
import {clean} from './covers.js'
import {grounds} from './ground.js'

// Share one load across previews and repeated clicks. A failed load can be retried.
const loading=new Map()
function feature(name){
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
export const encode=(c,type='image/png')=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Không tạo được ảnh')),type,.94))
export function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name.replace(/[<>:"/\\|?*]/g,'-');a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const db=new Promise((ok,no)=>{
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
const notebooks=rows=>rows.filter(b=>b.kind!=='folder')
export const books=async()=>notebooks(await records())
export async function shelfItems(){
  const rows=await records()
  return [notebooks(rows),rows.filter(b=>b.kind==='folder').sort((a,b)=>a.title.localeCompare(b.title,'vi'))]
}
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
export async function remove(id){
  const b=await read(id),tx=(await db).transaction(['books','info','img'],'readwrite')
  tx.objectStore('books').delete(id);tx.objectStore('info').delete(id)
  // Every book has its own copies of its pictures
  if(b)for(const i of refs(b)){tx.objectStore('img').delete(i);assets.delete(i);dirty.delete(i)}
  tx.objectStore('books').delete(cells(id))
  return finished(tx)
}
// A long notebook is kept page by page: its own record holds only what the pages look like, and what is written on
// each lies beside it under `book/page`. So a stroke writes one page instead of all of them, and only the pages
// round the one being read have to be in memory. The others are `away`, with nothing on them that could be changed.
const long=20,nothing=Object.freeze([]),cells=id=>IDBKeyRange.bound(id+'/',id+'/\uffff')
// A shorter notebook that is full of ink is kept the same way: copying all of it after every pause would be felt
const heavy=40000,points=b=>b.pages.reduce((n,p)=>n+p.objs.reduce((m,o)=>m+(o.pts?.length||0),0),0)
const paged=b=>b.split||b.pages.length>long||b.pages.length>1&&points(b)>heavy
// How long the last save kept the page busy, in milliseconds
export const effort={last:0}
const imgs=p=>p.objs&&!p.away?p.objs.map(o=>o.img).filter(Boolean):p.pics||[]
// By book: what was last written of each page, and the pages changed since it was opened. Those stay in memory,
// because the undo steps count on what is away being as it was.
const ledgers=new WeakMap(),ledger=b=>{if(!ledgers.has(b))ledgers.set(b,{was:new Map(),kept:new Set()});return ledgers.get(b)}
const same=(a,b)=>a&&a.length===b.length&&a.every((o,i)=>o===b[i])
export async function read(id){
  const b=await query('books','get',id)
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
  const used=new Set(b.pages.map(p=>b.id+'/'+p.key)),left=(await query('books','getAllKeys',cells(b.id))).filter(k=>!used.has(k));if(!left.length)return
  const tx=(await db).transaction('books','readwrite');for(const k of left)tx.objectStore('books').delete(k);return finished(tx)
}
const assets=new Map()
const dirty=new Set(),thumbs=new Map(),natural=new Map()
let pinned=new Set()
export function pin(ps){pinned=new Set(ps.flatMap(p=>[p.bg,...p.objs.map(o=>o.img)]).filter(Boolean))}
export function evict(keep=12){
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
export const refs=b=>[...new Set([...b.pages.flatMap(p=>[p.bg,...imgs(p)]),...(b.slides||[]).map(s=>s.bg)].filter(Boolean))]
const card=b=>({id:b.id,title:b.title,n:b.pages.length,board:!!b.pages[0].board,at:Date.now()})
const renew=(tx,b)=>note(tx,b.id,was=>({made:was?.at||Date.now(),...was,...card(b)}))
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
  const all=tx.objectStore('books'),news=[],from=performance.now()
  if(paged(b)&&!b.pages[0].board){
    const {was,kept}=ledger(b),seen=new Set();b.split=true
    for(const p of b.pages){
      if(!p.key||seen.has(p.key)&&!p.away)p.key=uid()
      seen.add(p.key)
      if(p.away||!touched.has(p)&&same(was.get(p.key),p.objs))continue
      all.put(p.objs,b.id+'/'+p.key);news.push([p.key,[...p.objs]]);if(touched.has(p)||was.has(p.key))kept.add(p.key)
    }
    all.put({...b,pages:b.pages.map(p=>{const {objs,away,...rest}=p;return {...rest,pics:imgs(p)}})},b.id)
  }else all.put(b,b.id)
  renew(tx,b)
  for(const id of ids)tx.objectStore('img').put(assets.get(id),id)
  effort.last=performance.now()-from
  return new Promise((ok,no)=>{
    tx.oncomplete=()=>{ids.forEach(id=>{dirty.delete(id);if(b.split)assets.delete(id)});for(const [k,v] of news)ledger(b).was.set(k,v);ok()}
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
export async function load(id,px=Infinity){
  while(!sharp(id,px)){
    if(decoding.has(id)){await decoding.get(id);continue}
    const job=decode(id,px)
    decoding.set(id,job)
    try{return await job}finally{decoding.delete(id)}
  }
  return img(id)
}
async function decode(id,px){
  let im=await createImageBitmap(await blob(id));natural.set(id,im.width)
  if(px<im.width*.75){
    const full=im
    try{im=await createImageBitmap(full,{resizeWidth:Math.max(1,Math.ceil(px)),resizeHeight:Math.max(1,Math.ceil(px*full.height/full.width)),resizeQuality:'medium'})}
    finally{full.close()}
  }
  thumbs.get(id)?.close();thumbs.set(id,im)
  return im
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
// Figures made of drawn lines carry their own faces and lines, which must refer to points that exist
const sound=o=>{
  const n=o.pts.length+o.aux.length,ids=a=>Array.isArray(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<n),hex=v=>/^#[a-f0-9]{6}$/i.test(v)
  if(o.type!=='sketch'&&!o.wires&&!o.tint)return true
  return o.solid===true&&o.pts.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))&&o.names.length===o.pts.length&&(o.pen===undefined||valid(o.pen))
    &&[o.yaw,o.pitch].every(Number.isFinite)&&o.faces.every(f=>ids(f)&&f.length>2&&f.every(i=>i<o.pts.length))&&o.aux.every(a=>ids(a.ids)&&(a.mode!=='on'||Number.isFinite(a.t)))
    &&(o.wires||[]).length<=500&&(o.wires||[]).every(w=>ids(w.slice(0,2))&&w.length===3&&['','dash','dot','dashdot'].includes(w[2]))&&Object.values(o.tint||{}).every(hex)
}
const valid=n=>Number.isFinite(n)&&n>0&&n<=20000
// What comes from a file or the clipboard has to be something this app can draw
function checked(o,board){
  if(!['stroke','geo','graph','text','formula','image'].includes(o.kind)||!/^#[a-f0-9]{6}$/i.test(o.color))throw Error('Đối tượng không hợp lệ')
  if(o.kind==='graph')curves(o.expr)
  if(board&&(o.kind==='stroke'?!Array.isArray(o.pts)||!o.pts.length||!o.pts.every(q=>q.length===3&&q.every(Number.isFinite)):![o.x,o.y,o.w,o.h].every(Number.isFinite)))throw Error('Đối tượng không hợp lệ')
  if(o.kind==='geo'&&(!(Object.hasOwn(shapes,o.type)||o.size>0&&['poly','pill'].includes(o.type)||o.type==='sketch')||o.pts.length>150||o.aux.length>250||!sound(o)))throw Error('Hình không hợp lệ')
  if(o.angle!==undefined&&!Number.isFinite(o.angle)||o.pen!==undefined&&!valid(o.pen))throw Error('Đối tượng không hợp lệ')
  if(o.lead!==undefined&&!(o.lead>=0&&o.lead<=1))throw Error('Đối tượng không hợp lệ')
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
  delete b.split
  const page=v=>Number.isInteger(v)&&v>0&&v<1e6,o=b.origin;if(o&&typeof o.name==='string'&&typeof o.print==='string')b.origin={name:o.name.slice(0,200),print:o.print.slice(0,200)};else delete b.origin
  for(const p of [...b.pages,...Array.isArray(b.slides)?b.slides:[]])if(p&&p.from!==undefined&&!page(p.from))delete p.from
  if(b.slides!==undefined){
    if(!Array.isArray(b.slides)||!b.slides.length||b.slides.length>800||
      !b.slides.every(s=>s&&valid(s.w)&&valid(s.h)&&typeof s.bg==='string'&&/^[a-f0-9-]{36}$/.test(s.bg)))throw Error('Tài liệu tham chiếu không hợp lệ')
    const r=b.reader||{}
    b.reader={open:r.open!==false,linkedScroll:r.linkedScroll===true,ratio:r.ratio>=25&&r.ratio<=70?+r.ratio:45,zoom:r.zoom>=.4&&r.zoom<=5?+r.zoom:1,index:Number.isInteger(r.index)&&b.slides[r.index]?r.index:0,...Number.isFinite(r.at?.x)&&Number.isFinite(r.at?.y)&&{at:{x:r.at.x,y:r.at.y}}}
  }else delete b.reader
  for(let p of b.pages){
    delete p.key;delete p.pics;delete p.away
    if(p.board||!Number.isInteger(p.slide)||!b.slides?.[p.slide])delete p.slide
    if(!valid(p.w)||!valid(p.h)||!Array.isArray(p.objs))throw Error('Trang không hợp lệ')
    if(p.rule!==undefined&&!(p.rule>=.2&&p.rule<=5))delete p.rule
    if(p.shrunk!==undefined&&!(p.shrunk>.01&&p.shrunk<1))delete p.shrunk
    const sane=m=>m&&/^[a-z0-9-]{1,40}$/i.test(m.id)&&typeof m.name==='string'&&m.name.length<=60&&/^#[a-f0-9]{6}$/i.test(m.color)
    if(p.mark!==undefined&&(p.board||!sane(p.mark)))delete p.mark
    if(p.marks!==undefined)p.marks=p.board&&Array.isArray(p.marks)?p.marks.filter(m=>sane(m)&&[m.x,m.y,m.z].every(Number.isFinite)&&m.z>0).slice(0,500):undefined
    if(p.ground!==undefined&&!(p.board&&Object.hasOwn(grounds,p.ground)))delete p.ground
    for(const o of p.objs)checked(o,p.board)
  }
  const map=new Map()
  for(let id of refs(b)){
    if(!data[id])throw Error('Thiếu ảnh')
    const blob=new Blob([data[id]],{type:data[id][0]===137?'image/png':'image/jpeg'})
    const tmp=await createImageBitmap(blob);tmp.close();map.set(id,add(blob))
  }
  for(const p of b.pages){
    if(p.bg)p.bg=map.get(p.bg);for(const o of p.objs)if(o.img)o.img=map.get(o.img)
    if(p.board)p.objs=p.objs.map(o=>o.kind==='stroke'?pack(o):o)
  }
  for(const slide of b.slides||[])slide.bg=map.get(slide.bg)
  // Goes to the shelf with the book, see main.js
  const {cover,made,pdf}=b;delete b.cover;delete b.made;delete b.pdf
  b.id=uid();b.index=0;b.shelf={...cover&&{cover:clean(cover,b.id)},...made>0&&made<=Date.now()&&{made},...pdf&&{pdf:true}};return b
}
// A PDF that is only read, never written to. `print` tells it from other files, wherever it lies and whatever its name
export const most=800
export async function openPdf(file){
  // Use the bundled parser directly for local file URLs (no CDN or server).
  const pdf=await feature('pdfReader')
  const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),useWasm:false,isEvalSupported:false,useSystemFonts:true})
  let doc
  try{doc=await task.promise}catch(e){await task.destroy().catch(()=>{});throw e}
  return {
    n:doc.numPages,origin:{name:file.name.slice(0,200),print:(doc.fingerprints[0]||'')+':'+doc.numPages},
    close:()=>task.destroy(),chapters:()=>chapters(doc).catch(e=>{console.warn(e);return []}),
    // Pictures of the pages with these numbers, counted from 1. Each notes its number, so that others can join it in order
    async pages(list,report){
      const out=[]
      for(const [i,n] of list.entries()){
        report(i+1,list.length)
        const page=await doc.getPage(n),base=page.getViewport({scale:1})
        if(base.height/base.width>5||base.height/base.width<.2)throw Error('Tỉ lệ trang PDF nằm ngoài phạm vi hỗ trợ')
        const viewport=page.getViewport({scale:Math.min(2500/Math.max(base.width,base.height),1850/base.width)})
        const c=canvas(viewport.width,viewport.height)
        await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise
        out.push({w:1000,h:Math.round(1000*base.height/base.width),bg:add(await encode(c,'image/jpeg')),paper:'white',objs:[],from:n})
        c.width=0;page.cleanup()
      }
      return out
    }
  }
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
        if(i>=0&&i<doc.numPages)list.push({title:String(it.title||'').replace(/\s+/g,' ').trim()||'Trang '+(i+1),level,first:i+1,low})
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
export async function exportPdf(b,render,report){
  const {PDFDocument}=await feature('pdfWriter')
  const doc=await PDFDocument.create()
  for(let i=0;i<b.pages.length;i++){
    report(i+1,b.pages.length)
    const p=await peek(b,b.pages[i]),c=await render(p),w=.595*p.w,h=.595*p.h
    const image=await doc.embedJpg(await (await encode(c,'image/jpeg')).arrayBuffer())
    doc.addPage([w,h]).drawImage(image,{x:0,y:0,width:w,height:h})
    c.width=0
  }
  download(new Blob([await doc.save()],{type:'application/pdf'}),b.title+'.pdf')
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
