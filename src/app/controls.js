// The bar with the options of the tool or the selection, and the menus of pens and paper
import {hasLab} from '../setup.js'
import {icon} from '../figures.js'
import {axisNames,thickness} from '../geo.js'
import {onGround,tone} from '../ground.js'
import {still as calm} from '../motion.js'
import {wide} from '../orient.js'
import {hardness} from '../pencil.js'
import {readable,reads} from '../readtext.js'
import {handwritten} from '../beautify.js'
import {ink,parts,spacing} from '../render.js'
import {smooth} from '../smooth.js'
import {averaging,preprocessors,ranges,recommended,stabilize} from '../stabilizer.js'
import {$,all,amp,app,board,book,broad,btn,busy,catching,clamp,color,colors,construction,dialing,dock,fast,flair,foresee,hand,ico,inks,lead,leadSize,
  leaves,limits,lineStyle,list,markers,merging,mode,neat,nibSize,only,onlyColor,papers,penAfter,penOnly,pg,picks,pressure,put,rotate,row,rubber,rubbers,
  scratch,selected,sep,silky,size,sound,stage,steady,straight,strength,style,styleRow,tapping,tinted,tools,update,waveBack,wipe,writer,zoomDial,theme} from './state.js'
import {close,popup,toast} from './panels.js'
import {changed,dirty,record,thumbSoon} from './history.js'
import {draw,overlay} from './canvas.js'
import {mini,upright} from './camera.js'
import {pages,refresh} from './leaves.js'
import {editable} from './books.js'
import {cursor,savePen} from './tool.js'
import {choices,float,floating,highlight,simple} from './simple.js'
import {fillSetup} from './settings.js'
import {sheetChoice,turnPages} from './turning.js'
import {chosen} from './inserts.js'
import {reader} from './reading.js'
import {job} from './opening.js'
import {forceOf,weigh,wipeAll} from './writing.js'
import {offer} from './selecting.js'
import {erasable} from './erasing.js'
import {dress} from './start.js'
import {stand} from './beside.js'
import {meanings} from '../theme.js'
export function controls(){
  stage.classList.toggle('upright',upright());mini.show(app.mini&&!!book&&!reader.only&&stage.clientWidth>380);mini.move()
  for(const b of all('[data-c=mini]:not(.onoff)')){b.classList.toggle('on',app.mini);b.setAttribute('aria-pressed',app.mini)}
  floating();for(const b of all('[data-c=upright]')){b.classList.toggle('on',upright());b.setAttribute('aria-pressed',upright())}
  for(const el of all('nav button'))el.classList.toggle('on',el.dataset.c===mode)
  for(const b of all('nav [data-c=line]'))b.innerHTML=icon(chosen())
  let html=choices()
  if(document.body.classList.contains('focus'))html+=btn('focus','minimize-2','Trở về')
  if(selected){
    const o=selected
    if(o.solid)html+=btn('rotate','rotate-3-d','Xoay',true,rotate)
    if(o.kind==='geo'){
      if(!o.round&&o.pts.length>1){
        html+=btn('construct','triangle',construction?'Hủy dựng':'Dựng',true,!!construction)
        if(construction==='dec:plane'&&picks.length>=3)html+=btn('finishPlane','check','Khép thiết diện',true,true)
      }
      if(o.type==='axes')html+=btn('geoNames','type','Tên trục',true)
      if(o.type!=='axes'||axisNames(o).some(Boolean))html+=btn('labels',o.labels?'eye':'eye-off',o.type==='axes'?'Hiện tên trục':'Tên điểm',false,o.labels)
    }
    if(o.type==='sketch')html+=btn('split','ungroup','Tách nét',true)
    if(offer(o))html+=btn('join','triangle','Tạo hình',true)
    if(['formula','graph','text'].includes(o.kind))html+=btn('edit','pen-line','Sửa',true)
    if(o.lab&&hasLab)html+=btn('labOpen','flask-conical','Mở lại thí nghiệm',true)
    if(parts(o).some(handwritten))html+=btn('beautify','feather','Làm đẹp chữ',true)
    if(parts(o).some(q=>q.inkSource))html+=btn('originalInk','rotate-ccw','Khôi phục nét gốc',true)
    if(reads()&&readable(o))html+=btn('toText','type','Chuyển thành chữ',true)
    if(o.kind==='group')html+=`<small>Đã chọn ${o.items.length}</small>`
    const tinted=paintable(o),strokes=stylable(o)
    if(tinted.length)html+=`<input id="paint" type="color" title="Màu" value="${tone(tinted[0].color)}">`
    if(strokes.length)html+=sep+styleRow(strokes.every(s=>s.dash===strokes[0].dash)?strokes[0].dash||'solid':'')
    const lined=inked(o);if(lined.length){const v=Math.round(widthOf(lined[0])*10)/10;html+=sep+`<input type="range" min="1" max="14" step="0.5" value="${v}" id="thick" title="Độ dày"><small id="width">${v}</small>`}
    html+=sep+row([['copy','copy','Nhân đôi'],['remove','trash-2','Xóa'],['done','check','Xong']])
  }else if(mode==='space'){
    html+='<small>Kéo xuống để chèn, kéo lên để thu</small>'+btn('done','check','Xong',true)
  }else if(mode==='tape'){
    html+='<small>Kéo để che, chạm để mở</small>'+sep+row([['bare','eye','Mở hết',true],['shut','eye-off','Che hết',true]])
  }else if(inks(mode)){
    let high=mode==='marker',v=tinted(),wide=high?broad:mode==='fountain'?nibSize:mode==='pencil'?leadSize:size
    const named=high&&theme.gifts?.includes('names')
    for(const k of high?markers:mode==='pencil'?['#3b3f45',...colors.slice(1)]:colors)
      html+=`<button class="swatch ${v===k?'on':''}" data-c="${k}" aria-label="Màu ${k}" ${named&&k?`title="${meanings[markers.indexOf(k)]}"`:''} style="--col:${tone(k)};background:${tone(k)}">${v===k?ico('check'):''}</button>`
    if(named&&markers.includes(v))html+=`<small id="means">${meanings[markers.indexOf(v)]}</small>`
    html+=`<input id="paint" type="color" title="Màu khác" value="${tone(v)}">${sep}<input type="range" min="${high?8:1}" max="${high?60:14}" step="0.5" value="${wide}" id="thick" title="Độ dày"><small id="width">${wide}</small>`+(high?sep+btn('merging','blend','Gộp chỗ chồng nhau',true,merging)+sep:mode==='fountain'?`${sep}<small>Thanh đậm</small><input type="range" min="0" max="200" step="5" value="${flair}" id="flair" title="Độ chênh giữa nét thanh và nét đậm. Quá nửa là để viết tiêu đề">${sep}`:mode==='pencil'?`${sep}<small>Độ đậm</small><input type="range" min="0" max="100" value="${lead}" id="lead" title="Độ đậm nhạt của ruột chì"><small id="leadName">${hardness(lead)}</small>${sep}`+'':sep+styleRow(mode==='line'?lineStyle:style)+sep)+btn('sound',sound?'volume-2':'volume-x',sound?'Tắt tiếng bút':'Bật tiếng bút')+btn('settings','settings-2','Cài đặt bút',simple())
  }else if(mode==='erase'){
    html+=row(Object.entries(rubbers).map(([k,[i,n]])=>['rub-'+k,i,n,true,rubber===k]))
    if(rubber==='part')html+=sep+`<input type="range" min="4" max="40" value="${wipe}" id="wipe" title="Cỡ tẩy"><small id="width">${wipe}</small>`
    html+=sep+`<select id="only" title="Tẩy những nét nào">${Object.entries(limits).map(([k,n])=>`<option value="${k}" ${only===k?'selected':''}>${n}</option>`).join('')}</select>`
    // The full view has it in its top row
    if(simple()||document.body.classList.contains('focus')||!app.bar.includes('clearPage'))html+=sep+btn(...wipeAll(),true)
    if(only==='color'){
      const used=usedColors();if(!used.includes(onlyColor))put.onlyColor=used.includes(color)?color:used[0]||color
      for(const k of used.length?used:[onlyColor])html+=`<button class="swatch ${onlyColor===k?'on':''}" data-c="only-${k}" aria-label="Chỉ tẩy màu ${k}" title="Chỉ tẩy màu này" style="--col:${tone(k)};background:${tone(k)}">${onlyColor===k?ico('check'):''}</button>`
    }
  }else html+=btn(...tools.find(t=>t[0]===writer),true)+(mode==='select'?btn('penAfter',penAfter?'check':'minus','Chọn xong về bút',true,penAfter):'')+sep+row([...board()?[]:[['prev','chevron-left','Trang trước'],['next','chevron-right','Trang sau']],['settings','settings-2','Cài đặt bút']])
  const tall=simple()&&float.open&&dock.offsetHeight
  dock.innerHTML=html;update()
  if(simple()){float.seat();if(tall&&dock.offsetHeight!==tall&&!calm())dock.animate([{height:tall+'px'},{height:dock.offsetHeight+'px'}],{duration:200,easing:'cubic-bezier(.3,1,.4,1)'})}else trimDock()
  highlight()
  if($('#wipe')){$('#wipe').oninput=e=>{put.wipe=+e.target.value;$('#width').textContent=wipe;cursor()};$('#wipe').onchange=savePen}
  if($('#only'))$('#only').onchange=e=>{put.only=e.target.value;controls()}
  if($('#paint'))$('#paint').onchange=e=>recolor(e.target.value)
  if($('#thick')&&selected){
    let begun=false
    $('#thick').oninput=e=>{
      const v=+e.target.value;if(!begun){editable();begun=true}
      for(const o of inked(selected))if(o.kind==='geo'&&!o.size)o.pen=v;else o.size=v
      $('#width').textContent=v;overlay();dirty()
    }
    $('#thick').onchange=()=>{begun=false;changed()}
    return
  }
  if($('#thick'))$('#thick').oninput=e=>{let val=+e.target.value;if(mode==='marker')put.broad=val;else if(mode==='fountain')put.nibSize=val;else if(mode==='pencil')put.leadSize=val;else put.size=val;$('#width').textContent=val}
  if($('#thick'))$('#thick').onchange=savePen
  if($('#lead')){$('#lead').oninput=e=>{put.lead=+e.target.value;$('#leadName').textContent=hardness(lead)};$('#lead').onchange=savePen}
  if($('#flair'))$('#flair').oninput=e=>{put.flair=+e.target.value;savePen()}
}
// The colours that can be erased on this page, the most used first
function usedColors(){
  const n=new Map();for(const o of list())if(erasable(o))n.set(o.color,(n.get(o.color)||0)+1)
  return [...n].sort((a,b)=>b[1]-a[1]).slice(0,8).map(q=>q[0])
}
// Recolouring handwriting must not turn the highlighter over it into ink
function paintable(o){
  const all=parts(o).filter(q=>!q.img),plain=all.filter(q=>!q.marker&&q.kind!=='tape')
  return plain.length?plain:all
}
const inked=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker||q.kind==='geo'),widthOf=o=>o.kind==='geo'?thickness(o):o.size
const stylable=o=>parts(o).filter(q=>q.kind==='stroke'&&!q.marker&&!q.nib&&q.lead===undefined||q.kind==='geo'&&q.size)
export function restyle(v){
  if(selected){
    for(const o of stylable(editable())){if(v==='solid')delete o.dash;else o.dash=v}
    changed()
  }else{if(mode==='line')put.lineStyle=v;else put.style=v;savePen()}
  controls()
}
export function recolor(v){
  if(selected){for(const o of paintable(editable())){o.color=v;delete o.tint}changed()}
  else if(mode==='marker')put.marker=v
  else if(mode==='pencil')put.leadColor=v
  else put.color=v
  if(!selected)savePen()
  controls();cursor()
}
// Settings that are on or off. Their menu stays open, so several can be changed in one go.
const switches={smooth:()=>silky,pressure:()=>pressure,predict:()=>foresee,fast:()=>fast,neat:()=>neat,touch:()=>!penOnly,straight:()=>straight,catch:()=>catching,scratch:()=>scratch,tapping:()=>tapping,dialing:()=>dialing,zoomDial:()=>zoomDial,waveBack:()=>waveBack,penAfter:()=>penAfter,melt:()=>app.melt,ahead:()=>app.ahead,grow:()=>app.grow,mini:()=>app.mini,session:()=>app.session,days:()=>app.days}
export const flag=(id,name,say='')=>`<button data-c="${id}" class="onoff" role="switch" aria-checked="${switches[id]()}"><span>${name}${say?`<small>${say}</small>`:''}</span><i></i></button>`
export function flip(){
  for(const b of all('#setup .onoff'))b.setAttribute('aria-checked',switches[b.dataset.c]())
  if($('#neatLevel'))$('#neatLevel').hidden=!neat
  const level=silky?strength:0;if($('#strength')){$('#strength').value=level;$('#percent').textContent=level+'%'}
}
// A shaky sample (loops, a slow line, sharp corners) for trying the settings without a pen
const shaky=(()=>{
  const pts=[];let seed=7
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647-.5)*1.1
  for(let t=0;t<1500;t+=6){
    const u=t-900,k=Math.abs(u/75%2-1)
    const [x,y]=t<900?[24+t*.1-13*Math.sin(t/38),30-15*Math.cos(t/38)]:[132+u*.18,15+30*k]
    pts.push([x+rnd()+.7*Math.sin(t/17),y+rnd()+.7*Math.sin(t/15),1,t])
  }
  return pts
})()
const units={window:' ms',sigma:' px',radius:' px',mass:'',drag:'%'}
export function steadyFields(){
  const s=steady,choose=(k,name,all)=>`<label>${name}<select id="${k}">${Object.entries(all).map(([v,n])=>`<option value="${v}" ${s[k]===v?'selected':''}>${n}</option>`).join('')}</select></label>`
  const bar=(k,name)=>`<label for="${k}">${name} <output id="${k}Value" for="${k}">${s[k]+units[k]}</output></label><input id="${k}" type="range" min="${ranges[k][0]}" max="${ranges[k][1]}" value="${s[k]}">`
  return `<div class="smoothing steady">
    <canvas id="trial" width="540" height="240" aria-label="Xem trước: nét gốc ở trên, nét đã làm mượt ở dưới"></canvas>
    <small>${silky?'Trên: nét rung gốc. Dưới: sau khi làm mượt.':'Đang tắt. Bật Làm mượt khi viết để áp dụng cho nét mới.'}</small></div>
    <div class="smoothing steady">${choose('pre','Tiền xử lý',preprocessors)}
    ${s.pre==='deadzone'?bar('radius','Bán kính'):s.pre==='inertia'?bar('mass','Khối lượng')+bar('drag','Lực cản'):''}</div>
    <div class="smoothing steady">${choose('avg','Trung bình',averaging)}
    ${s.avg==='none'?'':bar('window','Cửa sổ')}${s.avg==='gauss'?bar('sigma','Độ rộng Gauss'):''}</div>
    <div class="smoothing steady"><label><span>Giữ góc nhọn</span><input id="corners" type="checkbox" ${s.corners?'checked':''}></label></div>
    <button id="best">${ico('check-check')}<span>Dùng mức khuyên dùng</span></button>`
}
export function steadyWire(){
  const trial=()=>onGround(null,()=>{
    const c=$('#trial').getContext('2d'),o={kind:'stroke',size:2.4,color:'#8a9aa6',pts:shaky}
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,270,120);ink(c,o);c.translate(0,60)
    const pts=stabilize(shaky,steady)
    ink(c,{...o,color,smooth:true,crisp:true,pts:smooth(pts,{scale:1,level:strength,times:pts.map(p=>p[3])}).pts})
  })
  const change=(k,v,redraw)=>{put.steady={...steady,[k]:v};savePen();if(redraw){fillSetup();$('#'+k).focus()}else trial()}
  for(const k of ['pre','avg'])$('#'+k).onchange=e=>change(k,e.target.value,true)
  for(const k in ranges)if($('#'+k))$('#'+k).oninput=e=>{const v=e.target.valueAsNumber;$('#'+k+'Value').textContent=v+units[k];change(k,v)}
  $('#corners').onchange=e=>change('corners',e.target.checked)
  $('#best').onclick=()=>{put.steady={...recommended};savePen();fillSetup()}
  trial()
}
// How strongly the pressure of a pen counts, with a place to try it
export const forceFields=()=>`<div class="smoothing steady">
    <canvas id="trial" width="540" height="240" aria-label="Viết thử ở đây"></canvas><div id="meter"><i></i></div>
    <small id="reading">Viết thử bằng bút của bạn vào ô trên.</small></div>
    <div class="smoothing steady"><label for="amp">Khuếch đại <output for="amp">${amp}%</output></label><input id="amp" type="range" min="100" max="300" step="5" value="${amp}">
    <small>Càng cao, nhấn nhẹ càng mảnh và nhấn mạnh càng đậm.</small></div>
    <div class="smoothing steady"><label for="hand">Lực tay <output for="hand">${handName()}</output></label><input id="hand" type="range" min="-100" max="100" step="5" value="${hand}">
    <small>Kéo sang trái nếu nhấn mãi nét vẫn mảnh, sang phải nếu nét dễ bị quá đậm.</small></div>
    <button id="best">${ico('check-check')}<span>Về mặc định</span></button>${pressure?'':'<div class="smoothing steady"><small>Nhận lực nhấn đang tắt trong mục Bút, nên nét viết sẽ đều.</small></div>'}`
export function forceWire(){
  const el=$('#trial'),c=el.getContext('2d');let pts=null,done=[]
  const wavy=()=>({kind:'stroke',size:3,color,smooth:true,crisp:true,pts:Array.from({length:60},(_,i)=>[22+i*3.85,60+16*Math.sin(i/5),weigh(i/59)])})
  const paint=()=>onGround(null,()=>{c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,270,120);for(const q of done.length||pts?done:[wavy()])ink(c,{...q,pts:q.raw?q.raw.map(([x,y,f])=>[x,y,weigh(f)]):q.pts});if(pts)ink(c,{kind:'stroke',size:3,color,pts:pts.map(([x,y,f])=>[x,y,weigh(f)])})})
  const at=e=>{const r=el.getBoundingClientRect(),felt=forceOf(e),f=felt??.533;$('#meter i').style.width=f*100+'%'
    $('#reading').textContent=felt!==null?`Lực bút báo về ${Math.round(f*100)}% · nét dày ${Math.round(weigh(f)*100)}%`:'Chuột và ngón tay không báo lực nhấn. Hãy thử bằng bút.'
    return [(e.clientX-r.left)*270/r.width,(e.clientY-r.top)*120/r.height,f]}
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pts=[at(e)];paint()}
  el.onpointermove=e=>{if(!pts)return;for(const v of e.getCoalescedEvents?.()||[e])pts.push(at(v));paint()}
  el.onpointerup=el.onpointercancel=()=>{if(!pts)return;done=[...done,{kind:'stroke',size:3,color,raw:pts}].slice(-6);pts=null;paint()}
  $('#amp').oninput=e=>{put.amp=e.target.valueAsNumber;$('output[for=amp]').textContent=amp+'%';savePen();paint()}
  $('#hand').oninput=e=>{put.hand=e.target.valueAsNumber;$('output[for=hand]').textContent=handName();savePen();paint()}
  $('#best').onclick=()=>{put.amp=100;put.hand=0;savePen();fillSetup()}
  paint()
}
const handName=()=>!hand?'Vừa':(hand<0?'Nhẹ tay ':'Mạnh tay ')+Math.abs(hand)
// Paper: its kind, and how far apart the ruling is
export const sizes={small:['Nhỏ',.7],medium:['Vừa',1],large:['Lớn',1.45]}
const mm=.21,gapOf=(p,k=p.rule||1)=>spacing({...p,rule:k})*mm
export const faces={'':'Giấy trắng',green:'Bảng phấn xanh',black:'Bảng phấn đen'}
export function paperMenu(el){
  const p=pg(),now=p.rule||1,least=Math.ceil(gapOf(p,.35)*2)/2,most=Math.floor(gapOf(p,4)*2)/2,vi=v=>String(+v.toFixed(1)).replace('.',',')
  popup(el,(board()?'':sheetChoice(p))+(board()?`<strong>Mặt bảng</strong><div class="faces">${Object.entries(faces).map(([k,n])=>`<button data-ground="${k}" class="${(p.ground||'')===k?'on':''}"><i></i>${n}</button>`).join('')}</div>`:'')+`<strong>${board()?'Đường kẻ':'Nền giấy'}</strong>`+Object.entries(papers).map(([k,n])=>btn('paper-'+k,p.paper===k?'check':'grid-2x2',board()&&k==='white'?'Không kẻ':n,true)).join('')+(p.paper==='white'?'':
    `<div class="smoothing ruler"><label for="gap">${p.paper==='dots'?'Khoảng cách chấm':p.paper==='grid'?'Cỡ ô':'Khoảng cách dòng'} <output for="gap">${vi(gapOf(p))} mm</output></label>
    <div class="seg">${Object.entries(sizes).map(([k,[n,v]])=>`<button data-size="${k}" class="${Math.abs(now-v)<.004?'on':''}">${n}</button>`).join('')}</div>
    <input id="gap" type="range" min="${least}" max="${most}" step="0.1" value="${gapOf(p)}">
    <label for="exact">Tự nhập <span><input id="exact" type="number" min="${least}" max="${most}" step="0.1" value="${+gapOf(p).toFixed(1)}"> mm</span></label></div>`)
    +(board()?'':`<button id="everywhere">${ico('book-open')}<span>Dùng nền này cho cả sổ</span></button>`))
  // The menu stays, to choose the ruling as well
  const lay=to=>job(()=>turnPages(to),'').then(()=>{if(!board()&&!busy)paperMenu(el)})
  for(const b of all('#pop [data-lie]'))b.onclick=()=>{if(!!b.dataset.lie!==wide(p))lay(!!b.dataset.lie)}
  for(const b of all('#pop [data-ground]'))b.onclick=()=>{
    record();if(b.dataset.ground)p.ground=b.dataset.ground;else delete p.ground
    dress();draw();cursor();controls();dirty();for(const q of all('#pop [data-ground]'))q.classList.toggle('on',q===b)
  }
  let begun=false
  const set=(k,from)=>{
    if(!begun){record();begun=true}
    k=clamp(k,.2,5);if(Math.abs(k-1)<.002)delete p.rule;else p.rule=k
    $('output[for=gap]').textContent=vi(gapOf(p))+' mm';if(from!=='gap')$('#gap').value=gapOf(p);if(from!=='exact')$('#exact').value=+gapOf(p).toFixed(1)
    for(const b of all('#pop [data-size]'))b.classList.toggle('on',Math.abs((p.rule||1)-sizes[b.dataset.size][1])<.004)
    draw();dirty();thumbSoon()
  }
  for(const b of all('#pop [data-size]'))b.onclick=()=>set(sizes[b.dataset.size][1])
  if($('#gap')){
    const unit=gapOf(p,1);$('#gap').oninput=e=>set(e.target.valueAsNumber/unit,'gap')
    $('#exact').oninput=e=>{const v=e.target.valueAsNumber;if(v>=least&&v<=most)set(v/unit,'exact')}
    $('#exact').onchange=e=>{e.target.value=+gapOf(p).toFixed(1)}
  }
  if($('#everywhere'))$('#everywhere').onclick=()=>{
    close();record();let n=0
    // Pages of a PDF have their own background
    const own=(p.rule||1)/(p.shrunk||1)
    for(const q of book.pages)if(!q.bg){const k=own*(q.shrunk||1);q.paper=p.paper;if(Math.abs(k-1)>.002)q.rule=k;else delete q.rule;n++}
    for(const l of leaves)l.drawn=null
    draw();refresh();pages();dirty();toast(`Đã đổi nền ${n} trang`,3000,true)
  }
}
// ---- The two bars at the bottom of the full view. The panel of the tool is centred on the paper as long as that leaves
// room for the zoom bar at the right, then in what is free beside it. Too narrow for both, the zoom bar stands above. That
// is decided by the panel of the pens, the widest of all, so that nothing jumps when another tool is taken
export function seatBars(){
  if(simple())return
  const zoom=$('#zoom'),w=zoom.offsetWidth;if(!w)return
  const home=dock.offsetParent||zoom.offsetParent;if(!home)return
  const h=home.getBoundingClientRect(),s=stage.getBoundingClientRect(),pens=innerWidth<=1150?560:700,gap=12,left=s.left-h.left,right=h.right-s.right
  const beside=w+20+gap,stacked=s.width<pens+beside+gap,spare=s.width-beside-pens
  document.body.classList.toggle('stacked',stacked)
  document.body.style.setProperty('--paper-l',left+'px')
  document.body.style.setProperty('--free-l',left+(stacked?gap:Math.max(gap,Math.min(beside,spare)))+'px')
  document.body.style.setProperty('--free-r',right+(stacked?gap:beside)+'px')
  trimDock()
}
// Too long for its place, the panel keeps only the icons of what is not chosen, rather than being cut off
export function trimDock(){
  if(simple())return
  if(selected)dock.classList.add('by');dock.classList.remove('tight');if(dock.scrollWidth>dock.clientWidth+1)dock.classList.add('tight')
  stand()
}
