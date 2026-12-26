// Looks through the Vietnamese words of all simulations for places to fill in that the simulation does not know: an older
// translation of a sentence that was since changed shows them raw, as {{a}}. What labs/vi.json says instead counts.
//   node tools/phet/words.mjs [--fix]       --fix takes the English for those that are only signs and numbers
import fs from 'node:fs'
import {join} from 'node:path'
import {root,work} from './common.mjs'
const file=join(root,'labs/vi.json'),ours=JSON.parse(fs.readFileSync(file,'utf8')),dir=join(work,'.strings'),bad=new Map
const holes=t=>new Set([...t.matchAll(/\{\{\s*([\w$]+)\s*\}\}|\{\s*\$?([\w]+)\s*\}/g)].map(m=>m[1]||m[2])),clean=t=>t.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'')
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&!/^team/.test(f))){
  const {stringMap:{en,vi}}=JSON.parse(fs.readFileSync(join(dir,f),'utf8'))
  for(const k in en){const v=clean(ours[k]??vi[k]??''),e=clean(en[k]);if(!v||/\/a11y\./.test(k))continue;const known=holes(e),odd=[...holes(v)].filter(h=>!known.has(h)),lost=[...known].filter(h=>!holes(v).has(h));if(odd.length||lost.length)bad.set(k,{e,v,odd,lost,in:f.replace(/-\w+\.json$/,'')})}
}
let fixed=0
for(const [k,b] of bad){
  if(process.argv.includes('--fix')&&b.odd.length&&!/[a-z]{3}/i.test(b.e.replace(/<[^>]+>|\{[^}]*\}/g,''))){ours[k]=b.e;fixed++;continue}
  console.log(`${b.in}  ${k}\n   Anh:  ${b.e}\n   Việt: ${b.v}${b.odd.length?`\n   lạ: ${b.odd}`:''}${b.lost.length?`\n   thiếu: ${b.lost}`:''}`)
}
if(fixed)fs.writeFileSync(file,JSON.stringify(ours,null,1)+'\n')
console.log(`${bad.size} chỗ lệch, đã sửa ${fixed}`)
