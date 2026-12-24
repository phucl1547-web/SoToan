import { PDFDocument,rgb,BlendMode} from 'pdf-lib'
import * as pdf from 'pdfjs-dist/build/pdf.mjs'
import 'pdfjs-dist/build/pdf.worker.mjs'
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import {curves} from './math.js'
import {shapes} from './geo.js'
import {pack,unpack} from './pack.js'
import {clean} from './covers.js'
import {grounds} from './ground.js'

export const uid=()=>crypto.randomUUID()
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)})
export const encode=(c,type='image/png',quality=.94)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Không tạo được ảnh')),type,quality))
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
export const books=async()=>(await records()).filter(b=>b.kind!=='folder')
export const folders=async()=>(await records()).filter(b=>b.kind==='folder').sort((a,b)=>a.title.localeCompare(b.title,'vi'))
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
  // Every book has its own copies of its pictures and PDFs
  if(b)for(const i of refs(b)){tx.objectStore('img').delete(i);assets.delete(i);dirty.delete(i);dropPdf(i)}
  tx.objectStore('books').delete(cells(id))
  return finished(tx)
}
// A long notebook is kept page by page: its own record holds only what the pages look like, and what is written on
// each lies beside it under `book/page`. So a stroke writes one page instead of all of them, and only the pages
// round the one being read have to be in memory. The others are `away`, with nothing on them that could be changed.
const long=20,nothing=Object.freeze([]),cells=id=>IDBKeyRange.bound(id+'/',id+'/\uffff')
const paged=b=>b.split||b.pages.length>long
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
export const assets=new Map()
const dirty=new Set(),thumbs=new Map(),natural=new Map()
let pinned=new Set()
export function pin(ps){pinned=new Set(ps.flatMap(p=>[p.bg,...p.objs.map(o=>o.img)]).filter(Boolean))}
export function evict(keep=12){
  for(const [id,im] of thumbs){
    if(thumbs.size<=keep)break
    if(!pinned.has(id)){im.close();thumbs.delete(id);natural.delete(id)}
  }
}
export const refs=b=>[...new Set([...b.pages.flatMap(p=>[p.bg,p.pdf,...imgs(p)]),...(b.slides||[]).flatMap(s=>[s.bg,s.pdf])].filter(Boolean))]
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
  const ids=refs(b).filter(id=>dirty.has(id))
  const all=tx.objectStore('books'),news=[]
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
  return new Promise((ok,no)=>{
    tx.oncomplete=()=>{ids.forEach(id=>{dirty.delete(id);if(b.split)assets.delete(id)});for(const [k,v] of news)ledger(b).was.set(k,v);ok()}
    tx.onabort=()=>no(tx.error)
  })
}
// The pictures of a long notebook are fetched when they are to be shown
export async function initAssets(b){
  if(b.split)return
  const ids=refs(b)
  await Promise.all(ids.map(async id=>{if(!assets.has(id)){
    const blob=await query('img','get',id)
    if(!blob)throw Error('Thiếu ảnh của sổ')
    assets.set(id,blob)
  }}))
}
export function add(blob){const id=uid();assets.set(id,blob);dirty.add(id);return id}
// Write pictures at once, also those no page holds any more: the other half finds them on the disk
export async function keep(ids){
  const fresh=ids.filter(id=>dirty.has(id));if(!fresh.length)return
  const tx=(await db).transaction('img','readwrite');for(const id of fresh)tx.objectStore('img').put(assets.get(id),id)
  return finished(tx)
}
export const img=id=>thumbs.get(id)
export async function blob(id){const b=assets.get(id)||await query('img','get',id);if(!b)throw Error('Thiếu ảnh của sổ');return b}
// Is the decoded picture good enough to show px pixels wide?
export const sharp=(id,px)=>thumbs.has(id)&&thumbs.get(id).width>=Math.min(px,natural.get(id))
// A photo seen from far away is decoded small: the full one can take 50 MB
const decoding=new Map()
function cacheImage(id,im,width){
  const old=img(id)
  // A late preview must never replace a sharper image.
  if(old&&old.width>=im.width){im.close();return false}
  old?.close();thumbs.set(id,im);natural.set(id,width)
  return true
}
async function decode(id,px){
  const full=await createImageBitmap(await blob(id)),width=full.width
  if(px>=width*.75)return cacheImage(id,full,width)
  try{
    const small=await createImageBitmap(full,{resizeWidth:Math.max(1,Math.ceil(px)),resizeHeight:Math.max(1,Math.ceil(px*full.height/width)),resizeQuality:'medium'})
    cacheImage(id,small,width)
  }finally{full.close()}
}
export async function load(id,px=Infinity){
  // The sidebar and the editing canvas can request the same image together.
  while(!sharp(id,px)){
    let task=decoding.get(id)
    if(!task){
      task=decode(id,px).finally(()=>decoding.delete(id))
      decoding.set(id,task)
    }
    await task
  }
  return img(id)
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
  if(o.decor!==undefined&&(!Array.isArray(o.decor)||o.decor.length>200||!o.decor.every(d=>d&&['right','tick','plane'].includes(d.kind)&&ids(d.ids)&&(d.kind==='right'?d.ids.length===3:d.kind==='tick'?d.ids.length===2&&(d.n===undefined||[1,2,3].includes(d.n)):d.ids.length>=3&&d.ids.length<=20)&&(d.color===undefined||hex(d.color)))))return false
  if(o.type!=='sketch'&&!o.wires&&!o.tint)return true
  return o.solid===true&&o.pts.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))&&o.names.length===o.pts.length&&(o.pen===undefined||valid(o.pen))
    &&[o.yaw,o.pitch].every(Number.isFinite)&&o.faces.every(f=>ids(f)&&f.length>2&&f.every(i=>i<o.pts.length))&&o.aux.every(a=>ids(a.ids)&&(a.mode!=='on'||Number.isFinite(a.t)))
    &&(o.wires||[]).length<=500&&(o.wires||[]).every(w=>ids(w.slice(0,2))&&w.length===3&&['','dash','dot','dashdot'].includes(w[2]))&&Object.values(o.tint||{}).every(hex)
}
const valid=n=>Number.isFinite(n)&&n>0&&n<=20000
// One object as it comes from outside. With `strict` every place and size is looked at as well: on a board they are all there is
export function vet(o,strict=false){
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
  return o
}
export async function restore(file){
  let total=0
  const data=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
    total+=f.originalSize
    if(total>360e6||!/^(book\.json|[a-f0-9-]{36})$/.test(f.name))throw Error('Tệp sổ không hợp lệ')
    return true
  }})
  const b=JSON.parse(strFromU8(data['book.json']))
  if(!b.pages?.length||b.pages.length>800||typeof b.title!=='string')throw Error('Tệp sổ không hợp lệ')
  if(b.pages.length>1&&b.pages.some(p=>p.board))throw Error('Tệp sổ không hợp lệ')
  delete b.split
  const uuid=/^[a-f0-9-]{36}$/
  if(b.slides!==undefined){
    if(b.pages[0].board||!Array.isArray(b.slides)||!b.slides.length||b.slides.length>800||
      !b.slides.every(s=>s&&valid(s.w)&&valid(s.h)&&typeof s.bg==='string'&&uuid.test(s.bg)&&(s.pdf===undefined||typeof s.pdf==='string'&&uuid.test(s.pdf)&&Number.isInteger(s.num)&&s.num>=1&&s.num<=300)))throw Error('Tài liệu tham chiếu không hợp lệ')
    const r=b.reader||{}
    b.reader={open:r.open!==false,linkedScroll:r.linkedScroll===true,ratio:r.ratio>=25&&r.ratio<=70?+r.ratio:45,zoom:r.zoom>=.4&&r.zoom<=5?+r.zoom:1,index:Number.isInteger(r.index)&&b.slides[r.index]?r.index:0}
  }else delete b.reader
  for(let p of b.pages){
    delete p.key;delete p.pics;delete p.away
    if(!Number.isInteger(p.slide)||!b.slides?.[p.slide])delete p.slide
    if(p.pdf!==undefined&&!(typeof p.pdf==='string'&&uuid.test(p.pdf)&&Number.isInteger(p.num)&&p.num>=1&&p.num<=300)){delete p.pdf;delete p.num}
    if(!valid(p.w)||!valid(p.h)||!Array.isArray(p.objs))throw Error('Trang không hợp lệ')
    if(p.rule!==undefined&&!(p.rule>=.2&&p.rule<=5))delete p.rule
    if(p.shrunk!==undefined&&!(p.shrunk>.01&&p.shrunk<1))delete p.shrunk
    const sane=m=>m&&/^[a-z0-9-]{1,40}$/i.test(m.id)&&typeof m.name==='string'&&m.name.length<=60&&/^#[a-f0-9]{6}$/i.test(m.color)
    if(p.mark!==undefined&&(p.board||!sane(p.mark)))delete p.mark
    if(p.marks!==undefined)p.marks=p.board&&Array.isArray(p.marks)?p.marks.filter(m=>sane(m)&&[m.x,m.y,m.z].every(Number.isFinite)&&m.z>0).slice(0,500):undefined
    if(p.ground!==undefined&&!(p.board&&Object.hasOwn(grounds,p.ground)))delete p.ground
    for(const o of p.objs)vet(o,p.board)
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
  for(const slide of b.slides||[]){slide.bg=map.get(slide.bg);if(slide.pdf)slide.pdf=map.get(slide.pdf)}
  // Goes to the shelf with the book, see main.js
  const {cover,made,pdf}=b;delete b.cover;delete b.made;delete b.pdf
  b.id=uid();b.index=0;b.shelf={...cover&&{cover:clean(cover,b.id)},...made>0&&made<=Date.now()&&{made},...pdf&&{pdf:true}};return b
}
// In-memory cache of open PDF documents and extracted page text for crisp zoom, sharp clips and search
const pdfDocs=new Map(),pdfTexts=new WeakMap()
function dropPdf(id){
  const p=pdfDocs.get(id)
  if(p){pdfDocs.delete(id);p.then(d=>d.destroy()).catch(()=>{})}
}
function openPdfDoc(id){
  if(pdfDocs.has(id)){const p=pdfDocs.get(id);pdfDocs.delete(id);pdfDocs.set(id,p);return p}
  while(pdfDocs.size>=3){const old=pdfDocs.keys().next().value;dropPdf(old)}
  const p=(async()=>{
    const raw=new Uint8Array(await (await blob(id)).arrayBuffer())
    return pdf.getDocument({data:raw,useWasm:false,isEvalSupported:false,useSystemFonts:true}).promise
  })()
  p.catch(()=>{if(pdfDocs.get(id)===p)pdfDocs.delete(id)})
  pdfDocs.set(id,p)
  return p
}
export async function renderPdfPage(id,num,width,type='image/jpeg',quality=.9){
  const doc=await openPdfDoc(id),page=await doc.getPage(num),base=page.getViewport({scale:1})
  const scale=Math.min(3800/Math.max(base.width,base.height),Math.max(400,width)/base.width)
  const viewport=page.getViewport({scale}),c=canvas(viewport.width,viewport.height)
  await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise
  const out=await encode(c,type,quality);c.width=0;page.cleanup();return out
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
export async function loadPdfSharp(p,px){
  if(!p?.pdf||!p.num||!p.bg)return false
  const target=Math.min(3400,Math.ceil(px))
  if(thumbs.has(p.bg)&&thumbs.get(p.bg).width>=target*.92)return false
  const b=await renderPdfPage(p.pdf,p.num,target,'image/jpeg',.92)
  const im=await createImageBitmap(b)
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
export function parsePageRanges(spec,total){
  const s=String(spec||'').trim()
  if(!s)throw Error('Hãy nhập khoảng trang, ví dụ: 1-3, 5')
  const seen=new Set()
  for(const part of s.split(/[,;]+/)){
    const t=part.trim();if(!t)continue
    const m=/^(\d+)(?:\s*-\s*(\d+))?$/.exec(t)
    if(!m)throw Error('Khoảng trang không hợp lệ (ví dụ: 1-3, 5)')
    const a=+m[1],b=m[2]?+m[2]:a
    if(a<1||b<1||a>total||b>total||a>b)throw Error(`Trang phải nằm trong khoảng 1 đến ${total}`)
    for(let k=a;k<=b;k++)seen.add(k-1)
  }
  if(!seen.size)throw Error('Không có trang nào được chọn')
  return [...seen].sort((a,b)=>a-b)
}
export async function pdfPages(file,report){
  const raw=new Uint8Array(await file.arrayBuffer())
  // Use the bundled parser directly for local file URLs (no CDN or server).
  const task=pdf.getDocument({data:raw.slice(),useWasm:false,isEvalSupported:false,useSystemFonts:true})
  try{
    const doc=await task.promise, out=[]
    if(doc.numPages>300)throw Error('Hãy tách PDF thành từng phần tối đa 300 trang')
    const pdfId=add(new Blob([raw],{type:'application/pdf'}))
    for(let n=1;n<=doc.numPages;n++){
      report(n,doc.numPages)
      const page=await doc.getPage(n),base=page.getViewport({scale:1})
      if(base.height/base.width>5||base.height/base.width<.2)throw Error('Tỉ lệ trang PDF nằm ngoài phạm vi hỗ trợ')
      // Lighter base preview JPEG (~3x faster import); original vector PDF is kept for crisp zoom, search and export
      const viewport=page.getViewport({scale:Math.min(1650/Math.max(base.width,base.height),1200/base.width)})
      const c=canvas(viewport.width,viewport.height)
      await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise
      out.push({w:1000,h:Math.round(1000*base.height/base.width),bg:add(await encode(c,'image/jpeg',.85)),pdf:pdfId,num:n,paper:'white',objs:[]})
      c.width=0;page.cleanup()
    }
    return out
  }finally{await task.destroy()}
}
export async function exportPdf(b,render,report,opts={}){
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
