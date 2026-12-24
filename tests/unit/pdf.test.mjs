import assert from 'node:assert/strict'
import {PDFDocument} from 'pdf-lib'

// pdfjs-dist browser build checks DOMMatrix on module load in Node
globalThis.DOMMatrix??=class DOMMatrix{constructor(v){const a=Array.isArray(v)?v:[1,0,0,1,0,0];[this.a,this.b,this.c,this.d,this.e,this.f]=a}}
// Browsers have these; Node does not yet
Uint8Array.prototype.toHex??=function(){return Buffer.from(this).toString('hex')}
const pdfjs=await import('pdfjs-dist/build/pdf.mjs')
await import('pdfjs-dist/build/pdf.worker.mjs')
// In the app these come as scripts of their own, see feature() in files.js
const parts={pdfReader:pdfjs,pdfWriter:await import('pdf-lib')}
globalThis.window=globalThis
globalThis.document={createElement:()=>({}),head:{append(s){const name=s.src.replace('.js','');window[name]=parts[name];s.onload()}}}
const {add,refs,foldText,searchPdf,exportPdf}=await import('../../src/files.js')
const {ranges}=await import('../../src/pdfpick.js')

// Concurrent thumbnail and page loads must share one bitmap and retry failed decodes.
const {load,evict}=await import('../../src/files.js')
const prior=globalThis.createImageBitmap
let calls=0
globalThis.createImageBitmap=async(src,opts)=>{
  if(++calls===1)throw Error('decode')
  return {width:opts?.resizeWidth??1200,height:800,close(){this.width=0}}
}
try{
  const id=add(new Blob(['image']))
  await assert.rejects(load(id),/decode/)
  const images=await Promise.all([load(id),load(id),load(id,260)])
  assert.equal(calls,2)
  assert(images.every(im=>im===images[0]&&im.width===1200))
  evict(0)
  assert.equal((await load(id,260)).width,260)
  assert.equal((await load(id)).width,1200)
}finally{evict(0);globalThis.createImageBitmap=prior}

// 1. Page range parsing
assert.deepEqual(ranges('1-3, 5',6),[1,2,3,5])
assert.deepEqual(ranges('4; 2-3; 2',5),[2,3,4])
assert.deepEqual(ranges('1',1),[1])
for(const bad of ['','0','7','5-2','abc','1-3-5'])assert.throws(()=>ranges(bad,6),bad)

// 2. Vietnamese accent folding
assert.equal(foldText('Phương trình bậc hai ĐƯỜNG THẲNG'),'phuong trinh bac hai duong thang')

// 3. Build a real 3-page vector PDF
const src=await PDFDocument.create()
const lines=[
  'Bai 1: Phuong trinh bac hai x^2 - 4x + 3 = 0',
  'Bai 2: Hinh chop S.ABCD co day la hinh vuong',
  'Bai 3: Tich phan va phuong trinh luong giac'
]
for(const text of lines){
  const g=src.addPage([600,800])
  g.drawText(text,{x:50,y:700,size:20})
}
const rawPdf=await src.save()
const pdfId=add(new Blob([rawPdf],{type:'application/pdf'}))

// 4. Text search over original PDF (with accent-insensitive matching & custom page mapping)
// Count actual PDF.js page reads for simultaneous searches of a subset.
const probe=await pdfjs.getDocument({data:rawPdf.slice(),useWasm:false}).promise
const proto=Object.getPrototypeOf(await probe.getPage(1)),getText=proto.getTextContent
await probe.destroy()
const reads=[]
proto.getTextContent=function(...args){reads.push(this.pageNumber);return getText.apply(this,args)}
try{
  const [one,two]=await Promise.all([searchPdf(pdfId,'chop',[2,2]),searchPdf(pdfId,'vuong',[2])])
  assert.deepEqual(one.map(r=>r.index),[0,1])
  assert.equal(two.length,1)
  assert.deepEqual(reads,[2])
  await searchPdf(pdfId,'bai',null,()=>true)
  assert.deepEqual(reads,[2])
}finally{proto.getTextContent=getText}
const h1=await searchPdf(pdfId,'Phương trình')
assert.deepEqual(h1.map(x=>x.index),[0,2],'accent-insensitive search matches pages 1 and 3')
const h2=await searchPdf(pdfId,'Hinh chop')
assert.deepEqual(h2.map(x=>x.index),[1],'matches page 2')
assert.deepEqual(await searchPdf(pdfId,'khong co tu nay'),[],'no false positives')
const h3=await searchPdf(pdfId,'phuong trinh',[3,2])
assert.deepEqual(h3.map(x=>x.index),[0],'respects custom page order mapping')

// 5. refs() tracks pdf asset IDs cleanly without duplication
const book={
  id:'b1',title:'DeToan',
  pages:[
    {w:1000,h:1333,bg:'bg-1',pdf:pdfId,num:1,paper:'white',objs:[{kind:'stroke',color:'#183750',size:3,pts:[[10,10,1],[50,50,1]]}]},
    {w:1000,h:1333,bg:'bg-2',pdf:pdfId,num:2,paper:'white',objs:[]},
    {w:1000,h:1333,bg:'bg-3',pdf:pdfId,num:3,paper:'white',objs:[]}
  ],
  slides:[{w:1000,h:1333,bg:'sb-1',pdf:pdfId,num:1}]
}
assert.equal(refs(book).filter(id=>id===pdfId).length,1,'pdfId deduplicated in refs()')

// 6. Hybrid vector-preserving PDF export keeps searchable vector text & overlays transparent PNG only when annotated
// Minimal valid 1x1 transparent PNG
const tinyPng=new Blob([Uint8Array.from([
  137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,6,0,0,0,31,21,196,137,
  0,0,0,13,73,68,65,84,120,156,99,96,0,0,0,2,0,1,226,33,188,51,0,0,0,0,73,69,78,68,174,66,96,130
])],{type:'image/png'})
let rasterCalled=0,overlayCalled=0
const mockCanvas=()=>({width:10,toBlob:cb=>cb(tinyPng)})
const exported=await exportPdf(
  book,
  async()=>{rasterCalled++;return mockCanvas()},
  ()=>{},
  {pages:[0,2],overlay:async()=>{overlayCalled++;return [{el:mockCanvas(),blend:'Darken',area:{x:10,y:10,w:200,h:30}},{el:mockCanvas()}]},returnBytes:true}
)
assert.equal(rasterCalled,0,'did not fall back to full-page raster for vector PDF pages')
assert.equal(overlayCalled,1,'rendered transparent overlay only for the annotated page')

const outDoc=await PDFDocument.load(exported)
assert.equal(outDoc.getPageCount(),2,'exported selected page range [1, 3]')

// Verify exported PDF still contains crisp searchable vector text!
const parsed=await pdfjs.getDocument({data:new Uint8Array(exported),useWasm:false,isEvalSupported:false}).promise
try{
  const t1=(await (await parsed.getPage(1)).getTextContent()).items.map(i=>i.str).join(' ')
  const t2=(await (await parsed.getPage(2)).getTextContent()).items.map(i=>i.str).join(' ')
  assert(t1.includes('Phuong trinh bac hai'),'page 1 kept vector text: '+t1)
  assert(t2.includes('Tich phan'),'page 3 kept vector text: '+t2)
}finally{await parsed.destroy()}

console.log('Passed PDF page ranges, text search, asset refs and vector-preserving export tests')
