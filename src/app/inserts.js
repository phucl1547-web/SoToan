// Text read from handwriting, figures, formulas and other things put on the paper by a dialog
import {icon,palette} from '../figures.js'
import * as F from '../files.js'
import {geometry,is3,makeGeo,shapes} from '../geo.js'
import {onGround} from '../ground.js'
import {curves,graph} from '../math.js'
import {readWriting} from '../readtext.js'
import {textObj} from '../render.js'
import {$,all,board,btn,busy,clamp,color,covered,dialog,escape,figure,gesture,lineStyle,list,pg,put,readingText,selected} from './state.js'
import {modal,popup,toast} from './panels.js'
import {changed,record} from './history.js'
import {place} from './books.js'
import {savePen,setMode} from './tool.js'
// Lines and shapes to draw by dragging
export const chosen=()=>figure==='line'&&lineStyle!=='solid'?'line-'+lineStyle:figure
export function figureMenu(el){
  popup(el,`<div class="figures">${Object.entries(palette).map(([k,n])=>`<button data-c="fig-${k}" title="${n}" aria-label="${n}" class="${k===chosen()?'on':''}">${icon(k)}</button>`).join('')}</div>`)
}
export function chooseFigure(k){
  if(k==='text')return editor(k)
  const [name,extra]=k.split('-')
  put.figure=name==='line'?name:k;put.lineStyle=name==='line'&&extra||'solid'
  savePen();setMode('line')
}
export function shapeMenu(el,three){
  const types=Object.keys(shapes).filter(t=>is3(t)===three)
  popup(el,`<div class="row">${btn('two','','Hình phẳng',true,!three)+btn('three','','Không gian',true,three)}</div><div class="grid">${types.map(t=>`<button data-c="shape-${t}"><canvas width="128" height="128"></canvas>${shapes[t]}</button>`).join('')}</div>`)
  all('#pop canvas').forEach((c,i)=>{
    const g=makeGeo(types[i],0,0,124,'#216959');g.labels=false
    const a=c.getContext('2d');a.translate(2,(128-g.h)/2);onGround(null,()=>geometry(a,g))
  })
}
export async function toText(){
  const o=selected,p=pg();if(!o||readingText)return
  put.readingText=true;const slow=setTimeout(()=>toast('Đang đọc chữ…',0),250);let r
  try{r=await readWriting(o)}catch(e){r=e}
  clearTimeout(slow);put.readingText=false;$('#toast').hidden=true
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
// What was read, or why not, to be corrected before `use` gets it as typed text
export function offerText(r,none,label,use){
  if(r instanceof Error)return void toast(r.message.replace(/^Error invoking.*?: /,''),4000)
  if(!r)return void toast(none,3500)
  const [least,most]=board()?[.1,2000]:[10,120],size=Math.round(clamp(r.size,least,most)*10)/10
  modal('Chuyển thành chữ',`<div id="preview"></div><label>Chữ đọc được. Hãy sửa dấu nếu cần, công thức thì không đọc được</label><textarea id="source" maxlength="3000">${escape(r.text)}</textarea><label>Cỡ chữ</label><input id="font" type="number" step="any" min="${least}" max="${most}" value="${size}"><label><input type="checkbox" id="bold"> In đậm</label>`,()=>{
    const v=$('#source').value.trim();if(!v)throw Error('Chưa có chữ nào')
    const t=textObj(v,0,0,clamp(+$('#font').value||size,least,most),color,$('#bold').checked)
    if(!board()&&t.w>pg().w-12)throw Error('Dòng quá dài. Hãy xuống dòng hoặc giảm cỡ chữ.')
    use(t)
  },label)
  $('#preview').replaceChildren(r.picture);return true
}
export function editor(kind,old){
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
