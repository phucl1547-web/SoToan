import { PDFDocument,rgb } from 'pdf-lib'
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
  // Every book has its own copies of its pictures
  if(b)for(const i of refs(b)){tx.objectStore('img').delete(i);assets.delete(i);dirty.delete(i)}
  return finished(tx)
}
export const read=id=>query('books','get',id)
export const assets=new Map()
const dirty=new Set(),thumbs=new Map(),natural=new Map()
let pinned=new Set()
export function pin(ps){pinned=new Set(ps.flatMap(p=>[p.bg,...p.objs.map(o=>o.img)]).filter(Boolean))}
export function evict(keep=12){
  for(const [id,im] of thumbs){
    if(thumbs.size<=keep)break
    if(!pinned.has(id)){im.close();thumbs.delete(id)}
  }
}
export const refs=b=>[...new Set([...b.pages.flatMap(p=>[p.bg,...p.objs.map(o=>o.img)]),...(b.slides||[]).map(s=>s.bg)].filter(Boolean))]
const card=b=>({id:b.id,title:b.title,n:b.pages.length,board:!!b.pages[0].board,at:Date.now()})
const renew=(tx,b)=>note(tx,b.id,was=>({made:was?.at||Date.now(),...was,...card(b)}))
// Note that a book was opened, without writing all of it again
export async function touch(b){
  const tx=(await db).transaction('info','readwrite');renew(tx,b)
  return finished(tx)
}
export async function save(b){
  const con=await db
  const tx=con.transaction(['books','img','info'],'readwrite')
  const ids=refs(b).filter(id=>dirty.has(id))
  tx.objectStore('books').put(b,b.id)
  renew(tx,b)
  for(const id of ids)tx.objectStore('img').put(assets.get(id),id)
  return new Promise((ok,no)=>{
    tx.oncomplete=()=>{ids.forEach(id=>dirty.delete(id));ok()}
    tx.onabort=()=>no(tx.error)
  })
}
export async function initAssets(b){
  const ids=refs(b)
  await Promise.all(ids.map(async id=>{if(!assets.has(id)){
    const blob=await query('img','get',id)
    if(!blob)throw Error('Thiếu ảnh của sổ')
    assets.set(id,blob)
  }}))
}
export function add(blob){const id=uid();assets.set(id,blob);dirty.add(id);return id}
export const img=id=>thumbs.get(id)
// Is the decoded picture good enough to show px pixels wide?
export const sharp=(id,px)=>thumbs.has(id)&&thumbs.get(id).width>=Math.min(px,natural.get(id))
// A photo seen from far away is decoded small: the full one can take 50 MB
export async function load(id,px=Infinity){
  if(!sharp(id,px)){
    let im=await createImageBitmap(assets.get(id));natural.set(id,im.width)
    if(px<im.width*.75){
      const small=await createImageBitmap(im,{resizeWidth:Math.max(1,Math.ceil(px)),resizeHeight:Math.max(1,Math.ceil(px*im.height/im.width)),resizeQuality:'medium'})
      im.close();im=small
    }
    thumbs.get(id)?.close();thumbs.set(id,im)
  }
  return img(id)
}
export async function backup(b){
  const {cover,made,pdf}=await about(b.id)||{}
  const plain={...b,cover,made,pdf,pages:b.pages.map(p=>p.board?{...p,objs:p.objs.map(unpack)}:p)}
  const files={'book.json':strToU8(JSON.stringify(plain))}
  for(let id of refs(b))files[id]=new Uint8Array(await assets.get(id).arrayBuffer())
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
  if(b.slides!==undefined){
    if(b.pages[0].board||!Array.isArray(b.slides)||!b.slides.length||b.slides.length>800||
      !b.slides.every(s=>s&&valid(s.w)&&valid(s.h)&&typeof s.bg==='string'&&/^[a-f0-9-]{36}$/.test(s.bg)))throw Error('Tài liệu tham chiếu không hợp lệ')
    const r=b.reader||{}
    b.reader={open:r.open!==false,linkedScroll:r.linkedScroll===true,ratio:r.ratio>=25&&r.ratio<=70?+r.ratio:45,index:Number.isInteger(r.index)&&b.slides[r.index]?r.index:0}
  }else delete b.reader
  for(let p of b.pages){
    if(!Number.isInteger(p.slide)||!b.slides?.[p.slide])delete p.slide
    if(!valid(p.w)||!valid(p.h)||!Array.isArray(p.objs))throw Error('Trang không hợp lệ')
    if(p.rule!==undefined&&!(p.rule>=.2&&p.rule<=5))delete p.rule
    if(p.ground!==undefined&&!(p.board&&Object.hasOwn(grounds,p.ground)))delete p.ground
    for(let o of p.objs){
      if(!['stroke','geo','graph','text','formula','image'].includes(o.kind)||!/^#[a-f0-9]{6}$/i.test(o.color))throw Error('Đối tượng không hợp lệ')
      if(o.kind==='graph')curves(o.expr)
      if(p.board&&(o.kind==='stroke'?!Array.isArray(o.pts)||!o.pts.length||!o.pts.every(q=>q.length===3&&q.every(Number.isFinite)):![o.x,o.y,o.w,o.h].every(Number.isFinite)))throw Error('Đối tượng không hợp lệ')
      if(o.kind==='geo'&&(!(Object.hasOwn(shapes,o.type)||o.size>0&&['poly','pill'].includes(o.type)||o.type==='sketch')||o.pts.length>150||o.aux.length>250||!sound(o)))throw Error('Hình không hợp lệ')
      if(o.angle!==undefined&&!Number.isFinite(o.angle)||o.pen!==undefined&&!valid(o.pen))throw Error('Đối tượng không hợp lệ')
      if(o.lead!==undefined&&!(o.lead>=0&&o.lead<=1))throw Error('Đối tượng không hợp lệ')
    }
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
export async function pdfPages(file,report){
  // Use the bundled parser directly for local file URLs (no CDN or server).
  const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),useWasm:false,isEvalSupported:false,useSystemFonts:true})
  try{
    const doc=await task.promise, out=[]
    if(doc.numPages>300)throw Error('Hãy tách PDF thành từng phần tối đa 300 trang')
    for(let n=1;n<=doc.numPages;n++){
      report(n,doc.numPages)
      const page=await doc.getPage(n),base=page.getViewport({scale:1})
      if(base.height/base.width>5||base.height/base.width<.2)throw Error('Tỉ lệ trang PDF nằm ngoài phạm vi hỗ trợ')
      const viewport=page.getViewport({scale:Math.min(2500/Math.max(base.width,base.height),1850/base.width)})
      const c=canvas(viewport.width,viewport.height)
      await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise
      out.push({w:1000,h:Math.round(1000*base.height/base.width),bg:add(await encode(c,'image/jpeg')),paper:'white',objs:[]})
      c.width=0;page.cleanup()
    }
    return out
  }finally{await task.destroy()}
}
export async function exportPdf(b,render,report){
  const doc=await PDFDocument.create()
  for(let i=0;i<b.pages.length;i++){
    report(i+1,b.pages.length)
    const p=b.pages[i],c=await render(p),w=595,h=595*p.h/p.w
    const image=await doc.embedJpg(await (await encode(c,'image/jpeg')).arrayBuffer())
    doc.addPage([w,h]).drawImage(image,{x:0,y:0,width:w,height:h})
    c.width=0
  }
  download(new Blob([await doc.save()],{type:'application/pdf'}),b.title+'.pdf')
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
