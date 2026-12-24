// Constructions on figures: names, picked corners, planes
import {axisNames,commands,decorCommands,mesh,nameAxes,pointNames,setPointName} from '../geo.js'
import {all,color,construction,dialog,escape,holding,list,picks,put,selected} from './state.js'
import {hint,modal,toast} from './panels.js'
import {changed,record} from './history.js'
import {overlay} from './canvas.js'
import {setMode} from './tool.js'
import {controls} from './controls.js'
export function constructionHint(){
  if(construction.startsWith('dec:')){
    const kind=construction.slice(4)
    if(kind==='plane')return hint(picks.length<3?`Chọn các đỉnh thiết diện (≥ 3) · ${picks.length}`:`Đã chọn ${picks.length} đỉnh · Chạm lại đỉnh đầu hoặc bấm Khép thiết diện`)
    const n=decorCommands[kind][1],msg=kind==='right'?'Chọn đỉnh góc vuông trước, rồi hai điểm trên hai cạnh':'Chọn hai đầu đoạn thẳng (chọn lại để đổi 1–3 gạch)'
    return hint(msg+' · '+picks.length+'/'+n)
  }
  const n=commands[construction][1]
  const msgs={
    mid:'Chọn hai điểm',join:'Chọn hai điểm cần nối',reflect:'Chọn điểm trước, rồi tâm đối xứng',
    foot:'Chọn điểm trước, rồi hai điểm trên đường thẳng',parallel:'Chọn điểm trước, rồi hai điểm xác định phương song song',
    symLine:'Chọn điểm trước, rồi hai điểm trên trục đối xứng',
    bisect:'Chọn đỉnh góc trước, rồi hai điểm trên hai cạnh',
    centroid:'Chọn ba đỉnh tam giác',circum:'Chọn ba đỉnh tam giác',ortho:'Chọn ba đỉnh tam giác',
    meet:'Chọn hai điểm mỗi đường thẳng'
  }
  hint((msgs[construction]||'Chọn điểm')+' · '+picks.length+'/'+n)
}
export function finishPlane(){
  if(construction!=='dec:plane'||picks.length<3||!selected)return
  const o=structuredClone(selected);o.decor??=[]
  if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
  o.decor.push({kind:'plane',ids:picks.slice(),color})
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}
// The usual pairs, across and up
const usual=[['x','y'],['t','x'],['t','v'],['V','p']]
function renameAxes(target){
  const now=axisNames(target)
  modal('Tên trục',`<p>Để trống ô nào thì chỗ đó không ghi tên.</p><div class="pt-grid">${['Trục ngang','Trục dọc','Gốc'].map((n,i)=>`<div class="pt-item"><small>${n}</small><input maxlength="16" data-axis="${i}" aria-label="${n}" value="${escape(now[i])}"></div>`).join('')}</div><div class="sym-pad">${usual.map(([a,b],i)=>`<button type="button" data-pair="${i}">O${a}${b}</button>`).join('')}<button type="button" data-pair="">Không ghi tên</button></div>`,()=>{
    const o=structuredClone(target),at=list().indexOf(target);nameAxes(o,all('[data-axis]').map(i=>i.value.trim()))
    if(at>=0){record();list()[at]=o;setMode(holding(),o);changed()}
  },'Lưu tên')
  for(const b of all('[data-pair]'))b.onclick=()=>{const p=usual[b.dataset.pair];all('[data-axis]').forEach((i,k)=>i.value=p?[...p,'O'][k]:'')}
}
export function renameGeoPoints(){
  if(!selected||selected.kind!=='geo')return
  if(selected.type==='axes')return renameAxes(selected)
  const target=selected,pts=pointNames(target)
  if(!pts.length)return toast('Hình này không có điểm để đặt tên')
  modal('Đổi tên các điểm',`<p>Sửa tên đỉnh hoặc để trống để ẩn riêng điểm đó.</p><div class="pt-grid">${pts.map((p,k)=>`<div class="pt-item"><small>${p.aux?'Điểm dựng':'Đỉnh'} ${k+1}</small><input maxlength="8" data-pt="${p.index}" value="${escape(p.name)}" placeholder="Ẩn"></div>`).join('')}</div>`,()=>{
    const o=structuredClone(target)
    for(const inp of all('[data-pt]'))setPointName(o,+inp.dataset.pt,inp.value.trim())
    o.labels=true
    record();const at=list().indexOf(target);if(at>=0){list()[at]=o;setMode(holding(),o);changed()}
  },'Lưu tên điểm')
  dialog.className='wide'
}
export function undoGeoPart(part){
  if(!selected||selected.kind!=='geo')return
  const o=structuredClone(selected)
  if(part==='decor'){
    if(!o.decor?.length)return
    o.decor.pop();if(!o.decor.length)delete o.decor
  }else{
    if(!o.aux.length)return
    const gone=o.aux.pop()
    if(gone.mode!=='join'){
      const max=o.pts.length+o.aux.filter(a=>a.mode!=='join').length
      if(o.decor){o.decor=o.decor.filter(d=>d.ids.every(i=>i<max));if(!o.decor.length)delete o.decor}
      if(o.wires)o.wires=o.wires.filter(([i,j])=>i<max&&j<max)
    }
  }
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}
export function pickVertex(i){
  if(i<0)return
  if(construction==='dec:plane'){
    if(picks.length>=3&&i===picks[0])return finishPlane()
    if(picks.includes(i))return
    picks.push(i);controls();constructionHint();overlay();return
  }
  if(picks.includes(i))return
  picks.push(i);constructionHint();overlay()
  if(construction.startsWith('dec:')){
    const kind=construction.slice(4)
    if(picks.length!==decorCommands[kind][1])return
    const o=structuredClone(selected);o.decor??=[]
    if(kind==='tick'){
      const [a,b]=picks[0]<picks[1]?picks:[picks[1],picks[0]]
      const at=o.decor.findIndex(d=>d.kind==='tick'&&d.ids[0]===a&&d.ids[1]===b)
      if(at>=0){
        const next=(o.decor[at].n||1)+1
        if(next>3){o.decor.splice(at,1);toast('Đã bỏ đánh dấu cạnh',1600)}
        else{o.decor[at].n=next;toast(`Đã đánh dấu ${next} gạch`,1600)}
      }else{
        if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
        o.decor.push({kind:'tick',ids:[a,b],n:1})
      }
    }else if(kind==='right'){
      const [v,a,b]=picks
      const at=o.decor.findIndex(d=>d.kind==='right'&&d.ids[0]===v&&(d.ids[1]===a&&d.ids[2]===b||d.ids[1]===b&&d.ids[2]===a))
      if(at>=0){o.decor.splice(at,1);toast('Đã bỏ ký hiệu góc vuông',1600)}
      else{
        if(o.decor.length>=100)return toast('Hình đã có 100 ký hiệu.')
        o.decor.push({kind:'right',ids:[v,a,b]})
      }
    }
    if(!o.decor.length)delete o.decor
    record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed();return
  }
  if(picks.length!==commands[construction][1])return
  const o=structuredClone(selected)
  const names=mesh(o).names
  let name=[...'MNPQHIJKOLTUVXYZ'].find(s=>!names.includes(s))||'M'+o.aux.length
  o.aux.push({mode:construction,ids:picks.slice(),name})
  if(!mesh(o).points.at(-1)&&construction!=='join'){put.picks=[];constructionHint();overlay();return toast('Không xác định được điểm dựng. Kiểm tra các điểm đã chọn.')}
  if(o.aux.length>100)return toast('Hình đã có 100 phép dựng.')
  record();list()[list().indexOf(selected)]=o;setMode(holding(),o);changed()
}
