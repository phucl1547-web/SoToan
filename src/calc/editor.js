import {check} from './numbers.js'
import {sup} from './display.js'

const slots={frac:['a','b'],mixed:['w','a','b'],sqrt:['a'],root:['n','a'],sup:['a'],abs:['a'],log:['b','a'],
  int:['a','lo','hi'],diff:['a','at'],sum:['a','lo','hi'],prod:['a','lo','hi'],dots:['a']}
export const digit=k=>typeof k==='string' && /^[0-9]$/.test(k)
export const variable=k=>typeof k==='string' && /^[A-FMxyz]$/.test(k)
const fields=o=>o.fixed?[]:o.cube?['a']:slots[o.t]||[]
const op=k=>['+','−','×','÷','÷R','nPr','nCr',',',':','=','∠','·','<','>','≤','≥','≠'].includes(k)
const open=k=>typeof k==='string' && k.endsWith('(')
const post=k=>k?.t==='sup' || ['!','%','°'].includes(k)
export const continues=k=>op(k) || post(k) || ['sq','cube','inv','pow','root','frac','^(','⌟','²','³','⁻¹'].includes(k) || typeof k==='string' && /^[~@]/.test(k)
export function editor(row=[],pos=row.length) {
  return {row:structuredClone(row),pos,path:[]}
}
export function goto(e,error) {
  e.path=[]
  let row=e.row
  for (const [i,k] of error.path||[]) {
    const node=row[i]
    if (!node || !fields(node).includes(k)) break
    e.path.push([i,k])
    row=node[k]
  }
  e.pos=Math.max(0,Math.min(row.length,error.pos??row.length))
}
function locate(e) {
  let row=e.row, parent
  for (const [i,key] of e.path) {
    parent=row
    row=row[i][key]
  }
  return {parent,row}
}
export function render(e,cursor=true) {
  const target=cursor?locate(e).row:null
  function draw(row) {
    const r=[]
    for (let i=0;i<=row.length;i++) {
      if (target===row && i===e.pos) r.push({t:'cursor'})
      const o=row[i]
      if (o==='×10') r.push({t:'small',a:[o]})
      else if (o==='~r' || o==='~g') r.push(sup(o[1]))
      else if (o==='nPr' || o==='nCr') r.push(o[1])
      else if (typeof o==='string') r.push(o.replace(/^[#~@$]/,'').replace('﹣','−'))
      else if (o) {
        const node={t:o.t}
        for (const k of slots[o.t]) node[k]=draw(o[k])
        r.push(node)
      }
    }
    if (!row.length && row!==e.row) r.push({t:'box'})
    return r
  }
  return draw(e.row)
}
function move(e,k,jump) {
  const {row,parent}=locate(e), left=k==='left', vertical=k==='up'||k==='down'
  const end=left?0:row.length
  if (!vertical && !jump && e.pos!==end) {
    const index=e.pos-(left?1:0), o=row[index], keys=fields(o)
    if (!keys.length) e.pos+=left?-1:1
    else {
      const key=left?keys.at(-1):keys[0]
      e.path.push([index,key])
      e.pos=left?o[key].length:0
    }
  } else if (parent) {
    const [index,key]=e.path.at(-1), o=parent[index], keys=fields(o)
    const reversed=vertical && ['sum','prod','int'].includes(o.t)
    const back=vertical?(reversed?k==='down':k==='up'):left
    const next=keys[keys.indexOf(key)+(back?-1:1)]
    if (next && !jump) {
      e.path.at(-1)[1]=next
      e.pos=back || vertical?o[next].length:0
    } else if (!vertical || jump) {
      e.path.pop()
      e.pos=index+(left?0:1)
    }
  } else if (!vertical) e.pos=jump?end:row.length-end
}
function before(row,i) {
  while (i && post(row[i-1])) i--
  const k=row[i-1]
  if (!i || op(k) || open(k) || k==='﹣') return i
  if (k===')') {
    let depth=1
    while (--i>0 && depth) {
      if (row[i-1]===')') depth++
      if (open(row[i-1])) depth--
    }
    return i
  }
  if (digit(k) || k==='.') {
    while (i && (digit(row[i-1]) || row[i-1]==='.')) i--
    const j=i-(['−','﹣','+'].includes(row[i-1])?1:0)
    if (row[j-1]==='×10') {
      i=j-1
      while (digit(row[i-1]) || row[i-1]==='.') i--
    }
    return i
  }
  return i-1
}
function after(row,i) {
  let j=i,depth=0
  if (open(row[j])) {
    do {
      if (open(row[j])) depth++
      if (row[j]===')') depth--
      j++
    } while (depth && j<row.length)
  } else if (digit(row[j]) || row[j]==='.') {
    while (digit(row[j]) || row[j]==='.') j++
  } else if (j<row.length && !op(row[j])) j++
  if (row[j]==='×10') {
    j++
    if (['−','﹣','+'].includes(row[j])) j++
    while (digit(row[j])) j++
  }
  while (post(row[j])) j++
  return j
}
export function edit(e,k,jump=false,line=false) {
  if (line && k==='dots') return
  if (k==='undo') {
    if (e.undo) {
      const {undo,...snapshot}=e
      Object.assign(e,undo,{undo:snapshot})
    }
    return
  }
  if (k==='ins') {
    if (line) e.overwrite=!e.overwrite
    else e.ins=true
    return
  }
  if (['left','right','up','down'].includes(k)) return move(e,k,jump)
  const {undo,...snapshot}=e
  const saved=structuredClone(snapshot)
  const {row,parent}=locate(e)
  const i=e.pos
  if (k==='del') {
    if (i || e.overwrite) {
      row.splice(e.overwrite?i:--e.pos,1)
    } else if (parent) {
      const [idx]=e.path.pop(), o=parent[idx]
      parent.splice(idx,1,...fields(o).flatMap(key=>o[key]))
      e.pos=idx
    } else row.shift()
  } else {
    check(JSON.stringify(e.row).length<2500 && e.path.length<24,'Stack')
    if (line) k=({frac:'⌟',mixed:'⌟',sqrt:'√(',cbrt:'³√(',pow:'^(',root:'x√(',log:'log(',exp10:'10^(',expE:'e^(',
      int:'∫(',diff:'d/dx(',sum:'Σ(',prod:'Π(',abs:'Abs(',sq:'²',cube:'³',inv:'⁻¹'})[k]||k
    if (k==='exp') k='×10'
    if (['exp10','expE'].includes(k)) {
      const prefix=k==='expE'?['e']:['1','0']
      row.splice(i,0,...prefix)
      e.pos+=prefix.length
      k='sup'
    }
    if (['sq','cube','inv'].includes(k)) {
      const n={sq:'2',cube:'3',inv:'−1'}[k]
      row.splice(e.pos++,0,{...sup(n),fixed:true})
    } else if (slots[k] || k==='pow' || k==='cbrt') {
      const t=k==='pow'?'sup':k==='cbrt'?'root':k
      const node={t}
      for (const key of slots[t]) node[key]=[]
      if (k==='cbrt') Object.assign(node,{cube:true,n:['3']})
      const keys=fields(node)
      let first=keys[0]
      if (e.ins) {
        node.a=row.splice(e.pos,after(row,e.pos)-e.pos)
        if (t==='frac') first='b'
      } else if (['frac','mixed','root'].includes(k)) {
        const start=before(row,i)
        if (start<i) {
          node[first]=row.splice(start,i-start)
          first=keys[1]
          e.pos=start
        }
      }
      row.splice(e.pos,0,node)
      e.path.push([e.pos,first])
      e.pos=node[first].length
    } else row.splice(e.pos++,e.overwrite?1:0,k)
  }
  e.ins=false
  e.undo=saved
}
const normal={frac:'frac',sqrt:'sqrt',sq:'sq',pow:'pow',logb:'log',ln:'ln(',neg:'﹣',dms:'°',inv:'inv',sin:'sin(',cos:'cos(',tan:'tan(',
  int:'int',x:'x',lp:'(',rp:')',mul:'×',div:'÷',add:'+',sub:'−',dot:'.',exp:'exp',ans:'Ans'}
const shifted={int:'diff',x:'sum',frac:'mixed',sqrt:'cbrt',sq:'cube',pow:'root',logb:'exp10',ln:'expE',neg:'log(',inv:'!',
  sin:'sin⁻¹(',cos:'cos⁻¹(',tan:'tan⁻¹(',lp:'abs',rp:',',mul:'nPr',div:'nCr',add:'Pol(',sub:'Rec(',0:'Rnd(',dot:'Ran#',exp:'π',ans:'%'}
export function token(id,shift,alpha) {
  if (alpha) return ({sqrt:'dots',x:'prod',mul:'GCD(',div:'LCM(',add:'Int(',sub:'Intg(',dot:'RanInt#('})[id]||alpha
  return (shift && shifted[id]) || normal[id] || (digit(id)?id:null)
}
