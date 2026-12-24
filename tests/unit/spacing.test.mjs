import assert from 'node:assert/strict'
import {gapAt,applyGap} from '../../src/spacing.js'

const box=o=>o,move=(o,from,dx,dy)=>o.y=from.y+dy
const line=y=>({kind:'stroke',size:3,y,h:20})
const head=line(12),label={kind:'text',y:140,h:26},tail=line(138),mid=line(74)
const page={w:150,h:180,slide:3,paper:'lines',rule:1.2,objs:[head,tail,mid,label]}
const gap=gapAt(page,55,box)
assert.equal(gap.below.size,3)
assert.equal(gapAt(page,179,box),null)
assert.equal(gapAt({...page,objs:[]},55,box),null)
assert.equal(gapAt(page,79,box).cut,71)
assert.equal(gapAt(page,90,box).cut,97)
assert.equal(gap.plan(-1000).dy,-30)
const [a,b]=applyGap(page,gap,gap.plan(40),move)
assert.equal(a.objs[0],head)
assert.equal(a.objs[1].y,114)
assert.deepEqual(b.objs.map(o=>o.kind),['stroke','text'])
assert.equal(b.objs[1].y-b.objs[0].y,2)
assert.equal(b.slide,page.slide)
assert.equal(b.rule,page.rule)
assert.equal(mid.y,74)
assert.equal(page.objs.length,4)
for(let d=1;d<400;d++){
  const out=applyGap(page,gap,gap.plan(d),move)
  assert.equal(out.flatMap(p=>p.objs).length,4)
  for(const p of out)for(const o of p.objs)assert(o.y>=0&&o.y+o.h<=p.h)
}
const pdf={...page,bg:'example'}
const result=applyGap(pdf,gap,gap.plan(100),move)
assert.equal(result[0].bg,pdf.bg)
assert(!result[1].bg)
console.log('Spacing: intact rows, contraction, overflow, links and immutable history OK')
