import assert from 'node:assert/strict'
import {palette,makeFigure,rim,touches,inside,shortest,icon,pattern,ends} from '../../src/figures.js'
const pen={color:'#123456',size:3},keys=Object.keys(palette);assert.equal(keys.length,35)
for(const k of keys){assert(icon(k).startsWith('<svg'));assert(!/NaN|undefined/.test(icon(k)),k)}
for(const k of keys.filter(k=>k!=='text'&&!(k.split('-')[0] in ends)))for(const [dx,dy] of [[200,120],[-200,120],[200,-120],[-90,-300],[50,0]]){
  const o=makeFigure(k,500,400,500+dx,400+dy,pen),p=rim(o),even=/^(circle|pent|hex|hept|oct|non|star)/.test(k)
  if(even)assert.equal(o.w,o.h)
  // Inside its frame, which starts where the drag started
  for(const [x,y] of p)assert(x>=o.x-1e-6&&x<=o.x+o.w+1e-6&&y>=o.y-1e-6&&y<=o.y+o.h+1e-6,k)
  assert(Math.abs((dx<0?o.x+o.w:o.x)-500)<1e-6&&Math.abs((dy<0?o.y+o.h:o.y)-400)<1e-6,k)
  if(!dy)continue
  const c=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];assert(inside(p,...c),k)
  assert.equal(touches(o,...c,3),!!o.fill,'only a filled shape is touched in the middle: '+k);assert(touches(o,...p[0],3));assert(!touches(o,o.x-30,o.y-30,3))
  assert.equal(!!o.fill,k.endsWith('-fill'))
}
// Regular means regular; nearly square is square; a right angle follows the drag
for(const [k,n] of [['pent',5],['hex',6],['hept',7],['oct',8],['non',9]]){const o=makeFigure(k,0,0,100,70,pen),p=rim(o),d=p.map((a,i)=>Math.hypot(a[0]-p[(i+1)%n][0],a[1]-p[(i+1)%n][1]));assert.equal(p.length,n);assert(Math.max(...d)-Math.min(...d)<1e-9);assert(Math.abs(shortest(o)-d[0])<1e-9)}
assert.equal(makeFigure('rect',0,0,100,97,pen).h,100);assert.equal(makeFigure('rect',0,0,100,80,pen).h,80);assert.equal(makeFigure('rect',0,0,100,20,pen,true).h,100)
assert.deepEqual(rim(makeFigure('right',0,0,30,20,pen))[2],[0,20]);assert.deepEqual(rim(makeFigure('right',0,0,-30,20,pen))[2],[0,20]);assert.deepEqual(rim(makeFigure('right',0,20,30,0,pen))[2],[0,0])
for(const dash of ['dash','dot','dashdot'])assert.equal(pattern({dash,size:3}).length%2,0);assert.equal(pattern({size:3}),null)
console.log('Passed lines and shapes')
