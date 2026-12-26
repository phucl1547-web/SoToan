import assert from 'node:assert/strict'
import {createCalculator} from '../../src/calc/engine.js'
import {keys} from '../../src/calc/keys.js'

let count=0
function press(c,str) {
  for (const id of str.trim().split(/\s+/).flatMap(k=>/^\d+$/.test(k)?[...k]:[k])) {
    assert(keys.some(k=>k.id===id),id)
    assert.equal(typeof c.press(id).did,'string')
  }
  return c
}
const calc=str=>press(createCalculator({random:()=>.625}),str)
const screen=str=>calc(str).view()
const flat=o=>JSON.stringify(o)
function same(a,b,label) {
  count++
  assert.deepEqual(a,b,label)
}
function value(str,n) {
  const c=calc(str),v=c.answer()?.value
  count++
  assert(typeof v==='number' && Math.abs(v-n)<=1e-10*Math.max(1,Math.abs(n)),str+' '+flat(c.view()))
}
function contains(str,text) {
  count++
  const v=flat(screen(str))
  assert(v.includes(text),str+' '+v)
}
const result=(str,r)=>same(screen(str).result,r,str)
for (const [str,n] of [
  ['13 add 4 mul 9',49],['65 sub 18 div 3',59],['neg 4 sq',-16],['lp neg 5 rp sq',25],
  ['24 div 3 lp 2 add 2',2],['6 lp 8 sub 5',18],['2 pow 6',64],['shift sqrt neg 64',-4],
  ['4 shift pow 81',3],['2 shift sq',8],['5 inv',.2],['7 shift inv',5040],['9 shift mul 2',72],
  ['12 shift div 4',495],['shift lp neg 17',17],['logb 3 right 81',4],['shift neg 1000',3],
  ['ln alpha exp',1],['shift ln 2',Math.E**2],['shift logb 4',1e4],['4 exp neg 3',.004],
  ['sin 90',1],['cos 120',-.5],['tan 45',1],['shift sin 1',90],['shift tan 1',45],
  ['shift menu 2 3 cos 100',0],['shift menu 2 2 shift cos 0',Math.PI/2],['optn 1 1 2',Math.sinh(2)],
  ['optn 1 3 0',0],['optn 1 4 3',Math.asinh(3)],['optn 1 6 0',0],['optn 1 5 2',Math.acosh(2)],
  ['120 optn 2 3',108],['3 optn 3 6',3000],['11 shift ans',.11],['shift dot',.625],
  ['alpha dot 3 shift rp 10',8],['alpha add neg 8 dot 4',-8],['alpha sub neg 8 dot 4',-9],
  ['alpha mul 84 shift rp 66',6],['alpha div 14 shift rp 18',126],['41 alpha frac 7',5],
  ['shift 7 1 3',299792458],['shift 7 down 1 1',9.80665],['3 shift 8 1 1',7.62],
  ['212 shift 8 down down 1 1',100],['shift add 5 shift rp 12',13],['shift sub 8 shift rp 60',4],
  ['shift x x sq right 2 right 4',29],['alpha x x right 2 right 6',720],
  ['int x sq right 1 right 4',21],['shift int x shift sq right 4',48],['1 div 3 mul 3',1],
  ['0 dot 1 add 0 dot 2',.3],['0 dot 1 alpha sqrt 6',1/6],['shift frac 4 right 2 down 5',4.4],
  ['shift menu 1 3 2 frac 3',2/3],['14 dms 15 dms 0 dms',14.25],['5 eq sq',25],
  ['7 eq 22',22],['3 eq add 6 eq',15],['14 sto neg ac alpha neg',14],['21 sto x ac x',21],
  ['15 mplus 3 shift mplus ac shift sto mplus',12],['4 eq 8 eq alpha ans',4],['19 del alpha del',19],
  ['19 del alpha del alpha del',1],['alpha 5 add 3',8],['8 eq left del 6',6],['3 eq right 2',23],
  ['1 eq 6 eq up',1],['5 alpha int 12 eq',12],['shift menu 3 1 2 shift 0 4 div 3',1.33]
]) value(str+' eq',n)
value('x sq calc 9 eq',81)
value('x sq add alpha rp calc 4 eq 7 eq eq',23)
value('alpha rp alpha calc 2 x add alpha neg shift calc 18 eq 3 eq 4 eq up eq',7)
value('x sq sub 49 shift calc 6 eq',7)
value('2 x alpha calc 12 shift calc 0 eq',6)
result('3 frac 4 eq',[{t:'frac',a:['3'],b:['4']}])
result('sqrt 72 eq',['6',{t:'sqrt',a:['2']}])
result('sin 60 eq',[{t:'frac',a:[{t:'sqrt',a:['3']}],b:['2']}])
result('shift exp div 3 eq',[{t:'frac',a:['1'],b:['3']},'π'])
result('0 dot 1 add 0 dot 2 eq',[{t:'frac',a:['3'],b:['10']}])
result('5 div 9 eq sd',['0.',{t:'dots',a:['5']}])
result('5 div 9 shift eq',['0.5555555556'])
result('11 div 4 eq shift sd',[{t:'mixed',w:['2'],a:['3'],b:['4']}])
result('shift menu 3 3 2 1 div 7000000 shift eq',['0.0000001428571429'])
result('1 div 7000000 eq',[{t:'frac',a:['1'],b:['7000000']}])
result('1 div 7000000 shift eq',['1.428571429',{t:'small',a:['×10']},{t:'sup',a:['−7']}])
result('shift menu 3 1 3 11 div 8 shift eq',['1.375'])
result('shift menu 3 2 3 5432 eq',['5.43',{t:'small',a:['×10']},{t:'sup',a:['3']}])
result('31 dot 5 eq dms',['31°30′0″'])
result('48 eq shift dms',['2',{t:'sup',a:['4']},'×','3'])
result('45000 eq eng',['45',{t:'small',a:['×10']},{t:'sup',a:['3']}])
same(screen('3 frac 4 left del').input,[{t:'cursor'},'3','4'])
value('25 right shift del sqrt eq',5)
same(screen('shift').marks.S,true)
same(screen('alpha').marks.A,true)
same(screen('sto').marks.STO,true)
same(screen('shift ac').kind,'off')
same(screen('menu').items.length,12)
same(screen('shift menu down').top,4)
same(screen('5 eq 8 eq up down').result,['8'])
same(screen('1 div 0 eq left').input,['1',{t:'cursor'},'÷','0'])
for (const [str,msg] of [['2 div 0 eq','Math ERROR'],['5 add eq','Syntax ERROR'],['tan 90 eq','Math ERROR'],
  ['71 shift inv eq','Math ERROR'],['alpha mul 3 eq','Argument ERROR'],['6 shift calc','Variable ERROR'],
  ['x sq add 3 shift calc 2 eq','Cannot Solve'],['shift x x right 1 right 999999999 eq','Time Out'],
  ['lp '.repeat(35)+'4 eq','Stack ERROR'],['sqrt neg 4 eq','Math ERROR']]) contains(str,msg)
const saved=calc('shift menu 3 1 2 11 sto sin').save()
const restored=createCalculator({saved:JSON.parse(flat(saved))})
same(press(restored,'alpha sin eq').view().result,['11.00'])
same(createCalculator({saved:{s:{io:4}}}).view().marks.math,true)
value('8 sto neg shift 9 2 eq ac alpha neg eq',0)
same(calc('1 frac 4 eq').answer().result,'\\frac{1}{4}')
const last=str=>screen(str).lines.at(-1).row
const poly='menu 9 2 '
same(screen(poly+'4').cells[0].length,5)
const quad=poly+'2 1 eq neg 7 eq 12 eq eq'
same(last(quad),['4'])
same(last(quad+' down'),['3'])
same(last(quad+' eq eq'),[{t:'frac',a:['7'],b:['2']}])
same(last(poly+'2 1 eq 0 eq 9 eq eq'),['3','i'])
contains(poly+'2 1 eq 0 eq neg 7 eq eq','sqrt')
const cubic=poly+'3 1 eq neg 6 eq 11 eq neg 6 eq eq'
same(last(cubic),['1'])
same(last(cubic+' down'),['3'])
same(last(cubic+' down down'),['2'])
contains(cubic+' down down down','Max')
contains(cubic+' down down down down down','Min')
const quart=poly+'4 1 eq 0 eq neg 13 eq 0 eq 36 eq eq'
same(last(quart),['3'])
same(last(quart+' down down down'),['−3'])
const simul='menu 9 1 2 '
same(last(simul+'1 eq 1 eq 9 eq 1 eq neg 1 eq 3 eq eq'),['6'])
contains(simul+'1 eq 1 eq 1 eq 2 eq 2 eq 3 eq eq','No Solution')
contains(simul+'eq','Infinite')
for (const n of [3,4]) {
  let seq='menu 9 1 '+n+' '
  for (let i=0;i<n;i++) for (let j=0;j<=n;j++) seq+=(j===n?i+5:Number(i===j))+' eq '
  same(last(seq+'eq'+' down'.repeat(n-1)),[String(n+4)])
}
const tab='menu 8 x sq eq x add 5 eq neg 2 eq 2 eq 1 eq eq'
same(screen(tab).cells[0],[['−2'],['4'],['3']])
same(screen(tab+' down down right').line,['0'])
same(screen(tab+' down 4 eq').cells[1],[['4'],['16'],['9']])
same(screen(tab+' ac').kind,'lines')
contains('menu 8 x eq eq 1 eq 31 eq 1 eq eq','Range ERROR')
same(screen('shift menu down down 1 1 menu 8 x eq 1 eq 45 eq 1 eq eq').cells.length,45)
const ineq='menu neg '
same(last(ineq+'2 2 1 eq 0 eq neg 25 eq eq'),['−5','<','x','<','5'])
same(last(ineq+'2 4 1 eq eq'),['x=','0'])
contains(ineq+'2 1 1 eq 0 eq 4 eq eq','All Real Numbers')
contains(ineq+'2 2 1 eq 0 eq 4 eq eq','No Solution')
same(last(ineq+'3 3 1 eq eq'),['0','≤','x'])
same(screen(ineq+'4 1 1 eq 0 eq neg 10 eq 0 eq 9 eq eq').lines.length,4)
const cm='menu 2 '
result(cm+'eng sq eq',['−1'])
result(cm+'4 add 5 eng eq',['4','+','5','i'])
result(cm+'lp 3 add eng rp mul lp 3 sub eng rp eq',['10'])
result(cm+'optn 2 6 sub 7 eng eq',['6','+','7','i'])
result(cm+'sqrt neg 16 eq',['4','i'])
result(cm+'3 shift eng 90 eq',['3','i'])
result(cm+'3 add 4 eng optn down 1 eq',['5','∠','53.13010235'])
result(cm+'eng eq mul eng eq',['−1'])
value(cm+'shift lp 8 add 15 eng eq',17)
value(cm+'optn 1 neg 1 add eng eq',135)
value(cm+'optn 3 7 add 9 eng eq',7)
value(cm+'optn 4 7 add 9 eng eq',9)
same(calc(cm+'eng eq').answer().value,null)
const stat='menu 6 1 4 eq 9 eq 11 eq '
contains(stat+'optn 3','x̄=')
value(stat+'ac optn down 2 2 eq',8)
value(stat+'ac optn down 1 2 eq',24)
value(stat+'ac optn down 3 3 eq',9)
value('shift menu down 3 1 menu 6 1 2 eq 6 eq up up right 3 eq 1 eq ac optn down 2 2 eq',3)
for (const [type,y,b] of [[2,'3 eq 5 eq 9',2],[3,'2 eq 5 eq 17',0],[4,'1 eq 2 eq 3',1/Math.LN2],
  [5,'2 eq 4 eq 16',Math.LN2],[6,'2 eq 4 eq 16',2],[7,'1 eq 4 eq 16',2],[8,'4 eq 2 eq 1',4]]) {
  const str='menu 6 '+type+' 1 eq 2 eq 4 eq up up up right '+y+' eq '
  contains(str+'optn 4','b=')
  value(str+'ac optn down 4 2 eq',b)
}
same(last('menu inv 1 4 eq 7 eq 21 eq eq'),['12'])
same(last('menu inv 2 4 eq 7 eq 12 eq eq'),['21'])
contains('menu inv 1 0 eq eq','Math ERROR')
const va='menu 5 1 3 3 eq 0 eq 4 eq '
const vb=va+'optn 1 2 3 0 eq 1 eq 0 eq ac '
value(va+'ac shift lp optn 3 eq',5)
value(vb+'optn 3 optn down 2 optn 4 eq',0)
same(screen(vb+'optn 3 mul optn 4 eq').cells[0],[['−4'],['0'],['3']])
same(screen(vb+'optn 3 add optn 4 eq').cells[0],[['3'],['1'],['4']])
value(vb+'optn down 3 optn 3 shift rp optn 4 eq',90)
same(screen(va+'ac optn down 4 optn 3 eq').cells[0][0],['0.6'])
contains('menu 5 ac optn 3 eq','Dimension ERROR')
const ma='menu 4 1 2 2 2 eq 3 eq 1 eq 2 eq ac '
value(ma+'optn down 2 optn 3 eq',1)
same(screen(ma+'optn 3 inv eq').cells,[[['2'],['−3']],[['−1'],['2']]])
same(screen(ma+'optn 3 sq eq').cells[0],[['7'],['12']])
same(screen(ma+'optn down 3 optn 3 eq').cells[1],[['3'],['2']])
same(screen(ma+'optn down 4 3 eq').cells[1],[['0'],['1'],['0']])
same(screen(ma+'optn 3 eq sto dms ac optn 4 eq').cells[1],[['1'],['2']])
same(screen(ma+'optn 3 eq mul optn 3 eq').cells[1],[['4'],['7']])
contains('menu 4 1 2 3 ac optn 3 sq eq','Dimension ERROR')
contains('menu 4 1 2 2 ac optn 3 inv eq','Math ERROR')
const dist='menu 7 '
same(last(dist+'1 0 eq 1 eq 0 eq eq'),['0.3989422804'])
same(last(dist+'2 neg 1 eq 1 eq 1 eq 0 eq eq'),['0.6826894921'])
same(last(dist+'3 0 dot 975 eq 1 eq 0 eq eq'),['1.959963985'])
same(last(dist+'4 2 2 eq 5 eq 0 dot 5 eq eq'),['0.3125'])
same(last(dist+'5 2 2 eq 5 eq 0 dot 5 eq eq'),['0.5'])
same(last(dist+'6 2 0 eq 1 eq eq'),['0.3678794412'])
same(last(dist+'7 2 1 eq 1 eq eq'),['0.7357588823'])
same(screen(dist+'4 1 1 eq 2 eq eq 3 eq 0 dot 5 eq eq').cells[0][1],['0.375'])
const bn='menu 3 '
result(bn+'255 eq pow',['FF'])
result(bn+'pow neg tan eq sq',['175'])
result(bn+'logb 1111 optn 3 110 eq',['110'])
result(bn+'logb 101 optn 4 1000 eq',['1101'])
result(bn+'logb 111 optn 5 101 eq',['10'])
result(bn+'logb 110 optn 6 110 eq',['1111111111111111'])
result(bn+'ln 77 eq sq',['63'])
result(bn+'pow optn 2 0 eq',['FFFFFFFF'])
result(bn+'optn 1 37 eq',['−37'])
result(bn+'17 div 4 eq',['4'])
contains(bn+'logb 2 eq','Syntax ERROR')
const verify='menu dms '
for (const [s,ok] of [['7 mul 9 optn 1 63',true],['12 optn 2 12',false],['3 optn 3 1',true],
  ['0 optn 4 2 optn 6 2',true],['4 optn 5 5',false],['0 dot 1 add 0 dot 2 optn 1 0 dot 3',true]]) {
  result(verify+s+' eq',[ok?'True':'False'])
}
contains(verify+'1 optn 4 2 optn 3 1 eq','Syntax ERROR')
same(screen(verify+'6 optn 1 3 mul 2 eq eq').input,['3','×','2','=',{t:'cursor'}])
value('83 alpha frac 9 eq ac alpha cos eq',9)
value('83 alpha frac 9 eq ac alpha tan eq',2)
value('83 alpha frac 9 sto tan ac alpha tan eq',9)
result('8 add 43 alpha frac 6 eq',['15'])
same(screen('sqrt 2 div 0 eq left').input,[{t:'sqrt',a:['2',{t:'cursor'},'÷','0']}])
same(screen('x sq calc ac').input,[{t:'cursor'}])
same(screen('shift menu up 1 2 menu').items[0].name,'Tính toán')
same(screen('1 div 3 eq 2 frac 3 eq up').result,[{t:'frac',a:['1'],b:['3']}])
result('sqrt 3 add 2 sqrt 2 eq',['1','+',{t:'sqrt',a:['2']}])
result('1 div lp sqrt 2 right add sqrt 3 right rp eq',[{t:'sqrt',a:['3']},'−',{t:'sqrt',a:['2']}])
result('shift sqrt 27 right div 4 eq',[{t:'frac',a:['3'],b:['4']}])
result('shift menu 4 1 3400000 eq eng',['3400','k'])
result('shift menu 1 3 shift logb 3 eq',['1000'])
result('shift menu 1 3 shift ln 0 eq',['1'])
result('shift menu down down 2 2 2 div 9 eq sd',['0.2222222222'])
result('shift menu down down 4 1 1234567 eq',['1 234 567'])
result('shift menu down down 3 2 2 dot 6 shift eq',['2,6'])
result('shift menu 1 2 5 div 8 eq',['0.625'])
result('shift menu down 1 1 13 div 6 eq',[{t:'mixed',w:['2'],a:['1'],b:['6']}])
contains(poly+'4 1 eq 2 eq neg 1 eq neg 2 eq 1 eq eq sd','sqrt')
contains('shift menu down 4 2 '+poly+'2 1 eq 0 eq 1 eq eq','No Real Roots')
value(quad+' sto neg menu 1 alpha neg eq',4)
same(calc('shift').press('sq').did,'x³')
same(calc(bn.trim()).press('logb').did,'BIN')
same(calc(cm.trim()).press('eng').did,'i')
const independent=calc('sqrt 7 eq')
independent.view().result[0].a[0]='3'
same(independent.view().result[0].a[0],'7')
const large=calc('shift x x sq right 1 right 999999')
const began=performance.now()
large.press('eq')
same(large.view().lines[0].row,['Time Out'])
assert(performance.now()-began<2500)
console.log(count,'examples passed')

const slots={cursor:[],box:[],frac:['a','b'],mixed:['w','a','b'],sqrt:['a'],root:['n','a'],sup:['a'],sub:['a'],abs:['a'],
  log:['b','a'],int:['lo','hi','a'],diff:['at','a'],sum:['lo','hi','a'],prod:['lo','hi','a'],dots:['a'],bar:['a'],hat:['a'],small:['a']}
function row(items) {
  assert(Array.isArray(items))
  let cursors=0
  for (const o of items) if (typeof o!=='string') {
    assert(o && Object.hasOwn(slots,o.t),flat(items))
    if (o.t==='cursor') cursors++
    assert.equal(Object.keys(o).length,slots[o.t].length+1)
    for (const k of slots[o.t]) cursors+=row(o[k])
  }
  return cursors
}
function valid(v) {
  assert.equal(v.on,v.kind!=='off')
  const m=v.marks
  assert(['R','G','D'].includes(m.angle))
  assert(['FIX','SCI',null].includes(m.num))
  for (const name of 'S A STO math M up down pause cplx eng'.split(' ')) assert.equal(typeof m[name],'boolean',name)
  switch (v.kind) {
    case 'calc':
      assert.equal(typeof v.more,'boolean')
      assert.equal(row(v.input),Number(v.result===null))
      if (v.result!==null) assert.equal(row(v.result),0)
      break
    case 'icons':
      assert.equal(v.items.length,12)
      assert(v.items[v.at])
      for (const o of v.items) for (const k of ['name','key','icon']) assert.equal(typeof o[k],'string')
      break
    case 'list':
      assert(v.title===null || typeof v.title==='string')
      assert(v.items[v.top] && Number.isInteger(v.rows) && v.rows>0)
      for (const [a,b] of v.items) assert(typeof a==='string' && typeof b==='string')
      break
    case 'grid':
      assert(v.cells[v.top] && v.cells[v.at[0]] && v.at[1]>=0 && v.at[1]<v.cells[v.at[0]].length)
      v.head.forEach(row)
      v.side.forEach(row)
      assert(row(v.line)<=1)
      if (v.form!==null) row(v.form)
      for (const cells of v.cells) {
        assert.equal(cells.length,v.cells[0].length)
        for (const cell of cells) if (cell!==null) row(cell)
      }
      break
    case 'lines':
      assert(v.lines.length>0 && v.lines.filter(l=>!l.same).length<=4)
      for (const line of v.lines) {
        assert.equal(typeof line.right,'boolean')
        row(line.row)
      }
      break
    case 'recall':
      assert.equal(v.items.length,10)
      v.items.forEach(row)
      break
    case 'off': break
    default: assert.fail(flat(v))
  }
  JSON.stringify(v)
}
let seed=791681
function random() {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
}
const starts=['','','pow','1 2 2','1 3','2','2','x sq eq eq','2 3','3 2','','1']
const timings=[]
for (let i=0;i<12;i++) {
  const c=createCalculator({random})
  const begin='menu '+('1 2 3 4 5 6 7 8 9 neg dms inv'.split(' ')[i])+' '+starts[i]
  const pool=keys.map(k=>k.id).filter(id=>id!=='menu' && id!=='on').concat('eq eq eq del up left right down ac shift alpha optn 1 2 3'.split(' '))
  for (let j=0;j<2400;j++) {
    if (j%60===0) press(c,begin)
    const id=pool[Math.floor(random()*pool.length)]
    const start=performance.now()
    const event=c.press(id),v=c.view()
    const ms=performance.now()-start
    timings.push(ms)
    assert(ms<550,'key time '+ms)
    assert.equal(typeof event.did,'string')
    valid(v)
    const answer=c.answer()
    if (answer) {
      for (const k of ['expr','result','tex']) assert.equal(typeof answer[k],'string')
      assert(answer.value===null || Number.isFinite(answer.value))
    }
    if (!v.on) press(c,'on')
    if (v.kind==='lines' && flat(v).includes('ERROR')) press(c,random()<.5?'ac':'left')
    if (j%100===0) {
      const state=JSON.parse(flat(c.save()))
      const copy=createCalculator({saved:state})
      valid(copy.view())
      assert.equal(copy.save().mode,state.mode)
    }
    if (c.save().mode!==i) press(c,begin)
  }
}
timings.sort((a,b)=>a-b)
console.log(timings.length,'seeded keys, p99',timings[Math.floor(.99*timings.length)].toFixed(3),'ms, max',timings.at(-1).toFixed(3),'ms')
