// The laboratory's list: every simulation of the plan is in it once, with a fixed public source, a licence and readings;
// what the app reads agrees with it, and every pack it names is there and unchanged.
//   node tests/unit/labs-catalog.test.mjs [folder with the packs]      without packs, only the list itself is checked
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {graph} from '../../src/labs/cards.js'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),cat=read('labs/catalog.json'),lock=read('labs/sources.lock.json'),fields=read('labs/fields.json'),curves=read('labs/curves.json'),done=[]
const part=(name,f)=>{f();done.push(name)}

part('Tên số đo nào cũng có tiếng Anh',()=>{
  const en=read('labs/names.en.json'),none=new Set
  for(const o of Object.values(fields))for(const f of Array.isArray(o)?o:o.fields||[])for(const n of [f.name,f.unit,...Object.values(f.words||{})])if(n&&/[\u0300-\u036f]|đ/i.test(n.normalize('NFD'))&&!en[n])none.add(n)
  assert.deepEqual([...none],[])
})
part('255 ID, không trùng, đủ các đợt',()=>{
  assert.equal(cat.sims.length,255);assert.equal(new Set(cat.sims.map(s=>s.id)).size,255)
  const n=l=>cat.sims.filter(s=>s.id[0]===l).length;assert.deepEqual([n('H'),n('J')+n('F')],[128,127])
  const groups=Object.groupBy(cat.sims,s=>s.group);assert.deepEqual(Object.keys(groups).sort(),['A1','A10','A11','A2','A3','A4','A5','A6','A7','A8','A9','B1','B2','B3','B4','B5'])
  for(const s of cat.sims){assert.match(s.id,/^[HJF]\d+$/);assert.match(s.slug,/^[a-z0-9-]+$/);assert(s.name&&s.en&&s.version&&s.subjects.length,s.id)}
  const h=cat.sims.filter(s=>s.id[0]==='H');assert.equal(new Set(h.map(s=>s.slug)).size,h.length,'HTML5 slugs are unique')
  for(const s of cat.sims)if(s.like&&s.like!=='—')assert(h.some(x=>x.id===s.like),`${s.id} names ${s.like}`)
})
part('mỗi mô phỏng thuộc ít nhất một cấp học',()=>{
  const {levels}=read('labs/levels.json'),known=new Set(cat.sims.flatMap(s=>[s.slug,s.now,s.own]));assert.equal(Object.keys(levels).length,184)
  for(const [slug,l] of Object.entries(levels)){assert(known.has(slug),slug);assert.match(l,/^(?=.)m?h?c?$/,slug)}
  for(const k of 'mhc')assert(Object.values(levels).filter(l=>l.includes(k)).length>50,k)
})
part('mỗi bản HTML5 có commit nguồn và giấy phép',()=>{
  const h=cat.sims.filter(s=>s.id[0]==='H')
  for(const s of h.filter(s=>s.sha)){assert.match(s.sha,/^[0-9a-f]{40}$/,s.id);assert(s.licence&&s.licence!=='X',s.id);const l=lock.sims[s.slug];assert.equal(l?.sha,s.sha,s.slug);assert.equal(l.id,s.id)}
  // Four have no public source of their own that says how it may be used
  assert.deepEqual(h.filter(s=>!s.sha).map(s=>s.id).sort(),['H1280','H1281','H1282','H1283'])
  for(const [k,v] of Object.entries(lock.shared))assert.match(typeof v==='string'?v:v.sha,/^[0-9a-f]{40}$/,k)
})
part('số đọc được khai báo đúng dạng',()=>{
  const slugs=new Set(cat.sims.flatMap(s=>[s.slug,s.now]))
  for(const [slug,x] of Object.entries(fields)){const list=Array.isArray(x)?x:x.fields
    assert(slugs.has(slug),slug);assert(Array.isArray(list)&&list.length&&list.length<=40,slug)
    for(const f of list){assert(f.path&&f.name&&typeof f.name==='string',slug);assert(f.digits===undefined||Number.isInteger(f.digits)&&f.digits>=0&&f.digits<=8,`${slug} ${f.name}`)}
  }
})
part('đường vẽ từ số liệu: hai góc phụ nhau cho cùng tầm xa',()=>{
  const row=(a,drag='tắt')=>[['Độ cao đầu',0],['Tốc độ đầu',15],['Góc',a],['g',9.81],['Cản không khí',drag],['Tầm xa',15**2/9.81*Math.sin(2*a*Math.PI/180)],['Độ cao lớn nhất',(15*Math.sin(a*Math.PI/180))**2/19.62]].map(([name,value])=>({name,value,unit:''}))
  const g=graph(curves['projectile-motion'],[row(30),row(60)]),f=g.expr.split('; ').map(e=>e.match(/^([\d.]+)x-([\d.]+)x\^2$/).slice(1).map(Number))
  assert.equal(f.length,2);const [a,b]=f.map(([p,q])=>p/q);assert(Math.abs(a-19.863)<.01&&Math.abs(b-19.863)<.01,`${a} ${b}`)
  assert(g.x[1]>19.87&&g.y[1]>8.6);assert.throws(()=>graph(curves['projectile-motion'],[row(30,'bật')]),/cản không khí/i)
})

const dir=process.argv[2]||'app/labs'
if(!fs.existsSync(join(dir,'index.js')))console.log(`(chưa có gói trong ${dir}: chỉ kiểm danh mục)`)
else part('mọi gói có mặt, đúng tổng kiểm, đọc được và không trỏ ra mạng',()=>{
  let index;globalThis.labIndex=i=>index=i;(0,eval)(fs.readFileSync(join(dir,'index.js'),'utf8'))
  const names=new Set(index.sims.flatMap(s=>s.packs)),ids=index.sims.map(s=>s.id);assert.equal(new Set(ids).size,ids.length)
  for(const s of index.sims){const c=cat.sims.find(c=>c.id===s.id);assert(c,s.id);assert.equal(s.slug,c.own||c.now||c.slug);if(c.id[0]==='H'&&!c.sha)assert(s.mine||s.of,`${s.id} has no source that may be shipped`);else if(c.sha)assert.equal(s.sha,c.sha);assert(s.title&&s.subjects.length&&s.topic,s.id)}
  assert.equal(new Set([...names].map(n=>n.toLowerCase())).size,names.size,'two packs would share one file on Windows and Mac')
  // A script that sets out to load something from elsewhere would find the door shut (frame.html), but it should not be there
  const calls=/(?:\bimport\s*\(\s*|\.src\s*=\s*|fetch\(\s*|importScripts\(\s*)["'`]https?:\/\//
  for(const n of names){
    assert.match(n,/^[A-Za-z0-9._-]+$/);const text=fs.readFileSync(join(dir,'p',n+'.js'),'utf8'),m=text.match(/^labPack\("([^"]+)","([A-Za-z0-9+/=]+)"\)$/);assert(m&&m[1]===n,n)
    const zip=Buffer.from(m[2],'base64');assert.equal(createHash('sha256').update(zip).digest('hex').slice(0,16),index.sums[n],`${n} was changed`)
    const code=gunzipSync(zip).toString('utf8');assert(code.length>10,n);if(!n.endsWith('.data'))assert(!calls.test(code),`${n} loads from the network: ${code.match(calls)?.[0]}`)
  }
  done.push(`${index.sims.length} mô phỏng, ${names.size} gói`)
})
for(const d of done)console.log('✓ '+d)
