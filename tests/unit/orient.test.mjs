// Turning a sheet, without a browser: nothing that could be seen is lost, and turning back restores it
import assert from 'node:assert/strict'
import {turned,wide,upright,lying} from '../../src/orient.js'
globalThis.DOMMatrix??=class{};globalThis.indexedDB??={open:()=>({})}
const warn=console.warn;console.warn=()=>{};const {bounds,transform}=await import('../../src/render.js');console.warn=warn
const box=o=>{const b=bounds(o),m=(o.size||0)/2;return {x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m}},turn=(p,lie)=>turned(p,lie,box,transform)
const line=(...pts)=>({kind:'stroke',color:'#183750',size:3,pts:pts.map(([x,y])=>[x,y,1])}),page=(...objs)=>({paper:'lines',...upright,objs,key:'k',mark:{id:'m'}})
const inside=p=>p.objs.map(box).every(b=>b.x>=-.01&&b.y>=-.01&&b.x+b.w<=p.w+.01&&b.y+b.h<=p.h+.01)
// What fits stays as it is, and all else about the page too
const small=page(line([100,100],[900,1200])),a=turn(small,true)
assert(wide(a)&&!wide(small)&&a.objs===small.objs&&a.key==='k'&&a.mark.id==='m'&&a.shrunk===undefined&&a.rule===undefined);assert.deepEqual(turn(a,false),small)
// Ink at the lower edge
const full=page(line([20,20],[960,1290]),{kind:'text',text:'x',color:'#183750',size:26,x:80,y:1200,w:300,h:60}),frozen=JSON.stringify(full),b=turn(full,true)
assert(inside(b)&&b.shrunk>.94&&b.shrunk<1&&Math.abs(b.rule-b.shrunk)<1e-9,'ruling goes with the ink');assert.equal(JSON.stringify(full),frozen,'the page itself is not touched')
const same=(p,q)=>{assert.equal(p.objs.length,q.objs.length);p.objs.forEach((o,i)=>{const m=box(o),n=box(q.objs[i]);for(const k in m)assert(Math.abs(m[k]-n[k])<.02,k);assert(Math.abs(o.size-q.objs[i].size)<.001)})}
const back=turn(b,false);same(back,full);assert(back.shrunk===undefined&&back.rule===undefined&&back.w===1000)
// Lines as long as a lying sheet, upright and back, as often as one likes
let p={...page(),...lying,rule:1.45,objs:[line([10,30],[1590,1230]),line([1500,40],[1595,60])]};const first=p
for(let i=0;i<6;i++){p=turn(p,false);assert(inside(p)&&!wide(p)&&Math.abs(p.objs[0].size-3*p.shrunk)<1e-6);p=turn(p,true)}
same(p,first);assert(Math.abs(p.rule-1.45)<1e-6&&p.shrunk===undefined)
// Written on in between: it grows only as far as there is room
const grown=turn(first,false);const more=turn({...grown,objs:[...grown.objs,line([500,700],[990,900])]},true);assert(inside(more)&&more.shrunk>grown.shrunk&&more.shrunk<1)
// What hung over the edge before does not make the rest smaller, and an empty page is simply turned
assert.equal(turn(page(line([900,50],[1400,60])),true).shrunk,undefined);assert.deepEqual(turn(page(),true).objs,[])
console.log('Passed turning sheets')
