// Export, and searching the text of a PDF
import * as F from '../files.js'
import {ranges as pageRanges} from '../pdfpick.js'
import {extent,render,renderArea,renderOverlay,tiles} from '../render.js'
import {$,all,book,dialog,escape,idx,list,pg} from './state.js'
import {modal,toast} from './panels.js'
import {show} from './leaves.js'
import {job} from './opening.js'
export function exportPdfDialog(){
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
export function searchBookPdf(){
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
export function exportBoard(id){
  job(async()=>{
    if(!list().length)throw Error('Bảng chưa có gì để xuất')
    const p=pg(),a=extent(p)
    if(id!=='png')return F.exportBoard(id==='pdf'?book:{...book,pages:[{...p,ground:undefined}]},a,tiles(p,a),renderArea,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0))
    const k=Math.min(2,Math.sqrt(16e6/a.w/a.h),12000/Math.max(a.w,a.h))
    F.download(await F.encode(await renderArea(p,a,k)),book.title+'.png')
  })
}
