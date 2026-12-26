// Compares PhET's public list of simulations with labs/catalog.json:
//   node tools/phet/sync.mjs                 fetches the list and reports what was added, renamed, changed or gone
//   node tools/phet/sync.mjs <file.json>     the same with a list saved earlier
//   … --write                                also takes the new names and versions into labs/catalog.json
// An ID once in the catalogue is never removed: notebooks may refer to it.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {root} from './common.mjs'
export const url='https://phet.colorado.edu/services/metadata/1.3/simulations?format=json'
const letters={2:'H',0:'J',1:'F'},subjects=[['physics','Lý'],['chemistry','Hóa'],['biology','Sinh'],['earth-and-space','Đất'],['math-and-statistics','Toán']]
const one=t=>t.replace(/\s+/g,' ').trim()
export function rows(data){
  const names=Object.fromEntries(Object.values(data.categories).map(c=>[c.id,c.name])),of=s=>subjects.filter(([k])=>(s.subjects||[]).some(i=>names[i]===k)).map(x=>x[1])
  return data.projects.flatMap(p=>p.simulations.map(s=>({id:letters[p.type]+s.id,slug:s.name,project:p.name,version:p.version?.string||'',name:one(s.localizedSimulations.vi?.title||s.localizedSimulations.en?.title||s.name),en:one(s.localizedSimulations.en?.title||s.name),subjects:of(s)})))
}
// IDs that only the list of categories knows
export const orphans=data=>{const known=new Set(data.projects.flatMap(p=>p.simulations.map(s=>s.id)));return [...new Set(Object.values(data.categories).flatMap(c=>c.simulationIds))].filter(i=>!known.has(i)).sort((a,b)=>a-b)}
export function compare(old,now){
  const was=new Map(old.map(r=>[r.id,r])),is=new Map(now.map(r=>[r.id,r])),both=now.filter(r=>was.has(r.id))
  return {added:now.filter(r=>!was.has(r.id)),gone:old.filter(r=>!is.has(r.id)),renamed:both.filter(r=>was.get(r.id).name!==r.name||was.get(r.id).slug!==r.slug).map(r=>({id:r.id,from:was.get(r.id).name,to:r.name,slug:r.slug})),changed:both.filter(r=>was.get(r.id).version!==r.version).map(r=>({id:r.id,slug:r.slug,from:was.get(r.id).version,to:r.version}))}
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.dirname,'sync.mjs')){
  const file=process.argv.slice(2).find(a=>!a.startsWith('--')),raw=file?fs.readFileSync(file):Buffer.from(await (await fetch(url)).arrayBuffer())
  const data=JSON.parse(raw),at=path.join(root,'labs/catalog.json'),cat=JSON.parse(fs.readFileSync(at,'utf8')),now=rows(data),d=compare(cat.sims,now),lost=orphans(data)
  const sum=createHash('sha256').update(raw).digest('hex')
  console.log(`${now.length} mô phỏng, sha256 ${sum}${sum===cat.source.sha256?' (đúng bản đã khóa)':' (khác bản đã khóa '+cat.source.date+')'}`)
  for(const [k,n] of [['added','Thêm'],['renamed','Đổi tên'],['changed','Đổi phiên bản'],['gone','Biến mất']])console.log(`${n}: ${d[k].length}`,d[k].length?JSON.stringify(d[k].slice(0,40)):'')
  console.log('ID mồ côi:',lost.join(', ')||'không',JSON.stringify(lost)===JSON.stringify(cat.orphans)?'(như cũ)':'(đã khác)')
  if(process.argv.includes('--write')){
    const is=new Map(now.map(r=>[r.id,r]));for(const r of cat.sims){const n=is.get(r.id);if(n)Object.assign(r,n);else r.gone=true}
    for(const r of d.added)cat.sims.push({...r,group:'mới',topic:'Mới'});cat.orphans=lost;cat.source={url,date:new Date().toISOString().slice(0,10),sha256:sum}
    fs.writeFileSync(at,JSON.stringify(cat,null,1)+'\n');console.log('Đã ghi labs/catalog.json')
  }
}
