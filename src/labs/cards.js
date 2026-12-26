// What a picture from a simulation remembers in the notebook, so that the same experiment can be opened again: which
// one, at which screen, with which settings, and the numbers read then. The picture itself is an ordinary one: without
// this, or without the simulation, everything about it still works.
import {inputs,readings} from './protocol.js'
import {parse} from '../math.js'
export const card=(sim,{screen,inputs:put},read,version)=>clean({v:1,id:sim.id,slug:sim.slug,sha:sim.sha||'',version,screen,locale:'vi',title:sim.title,inputs:put,readings:read})
// From a file or the clipboard anything may come: what is not understood is left out, and the picture stays
export function clean(c){
  if(!c||typeof c!=='object'||c.v!==1||typeof c.id!=='string'||!/^[HJF]\d{1,5}$/.test(c.id)||typeof c.slug!=='string'||!/^[a-z0-9-]{1,80}$/.test(c.slug))return null
  const out={v:1,id:c.id,slug:c.slug,sha:/^[a-f0-9]{40}$/.test(c.sha)?c.sha:'',version:typeof c.version==='string'&&/^[\w.-]{1,40}$/.test(c.version)?c.version:'',screen:Number.isInteger(c.screen)&&c.screen>=-1&&c.screen<12?c.screen:0,locale:'vi',
    title:typeof c.title==='string'?c.title.slice(0,120):c.slug,inputs:inputs(c.inputs),readings:readings(c.readings)}
  return JSON.stringify(out).length>60000?{...out,inputs:{}}:out
}
const tex=s=>String(s).replace(/[\\{}$&#^_%~]/g,c=>c==='\\'?'\\backslash ':c==='~'?'\\sim ':c==='^'?'\\wedge ':'\\'+c)
export const number=v=>typeof v==='number'?String(v).replace('.',',').replace(/e\+?(-?\d+)$/,' · 10^$1'):String(v)
const cell=v=>typeof v==='number'?number(v).replace(',','{,}').replace(/ · 10\^(-?\d+)$/,'\\cdot10^{$1}'):`\\text{${tex(v)}}`
// The numbers written down, as a table the notebook can edit like any other formula
export function table(rows){
  const heads=[];for(const r of rows)for(const {name,unit} of r)if(!heads.some(h=>h.name===name))heads.push({name,unit})
  const line=c=>c.join(' & ')+' \\\\ \\hline'
  return `\\begin{array}{|${'c|'.repeat(heads.length+1)}}\\hline ${line(['\\text{Lần}',...heads.map(h=>`\\text{${tex(h.name)}${h.unit?` (${tex(h.unit)})`:''}}`)])} ${rows.map((r,i)=>line([i+1,...heads.map(h=>{const x=r.find(q=>q.name===h.name);return x?cell(x.value):''})])).join(' ')}\\end{array}`
}
// Curves that follow from the numbers written down, in one graph and so at one scale: {expr:"[tan({Góc}*pi/180)]x-…",
// needs:[{name,value,says}], x:[0,"Tầm xa"], y:[0,"Độ cao lớn nhất"]}. They are only given where what the formula takes for
// granted really holds
export function graph(def,rows){
  const of=(r,n)=>r.find(q=>q.name===n)?.value,all=[]
  for(const r of rows){
    for(const n of def.needs||[])if(of(r,n.name)!==n.value)throw Error(n.says)
    const e=def.expr.replace(/\{([^}]+)\}/g,(_,n)=>{const v=of(r,n);if(typeof v!=='number')throw Error('Chưa đọc được '+n.toLowerCase()+'.');return `(${v})`})
      // What stands in brackets is worked out, so that the graph bears plain numbers
      .replace(/\[([^\]]+)\]/g,(_,e)=>String(+parse(e)(0).toPrecision(5)))
    if(!all.includes(e))all.push(e)
  }
  if(!all.length)throw Error('Hãy ghi số liệu trước.')
  if(all.length>4)throw Error('Mỗi đồ thị vẽ được nhiều nhất 4 đường. Hãy bỏ bớt dòng.')
  const span=([lo,hi])=>[lo,typeof hi==='number'?hi:Math.max(...rows.map(r=>of(r,hi)||0))*1.12||1]
  return {expr:all.join('; '),x:span(def.x),...def.y&&{y:span(def.y)}}
}
