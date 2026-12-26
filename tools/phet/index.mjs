// Writes what the app reads first, app/labs/index.js: the list of simulations with their names, subjects, packs and older
// versions, from labs/catalog.json, labs/curves.json, own-names.json and the packed.json that pack.mjs left beside the packs.
//   node tools/phet/index.mjs <folder with the packs>
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {root} from './common.mjs'
const out=resolve(process.argv[2]||join(root,'app/labs')),read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const cat=read(join(root,'labs/catalog.json')),packed=read(join(out,'packed.json')),curves=read(join(root,'labs/curves.json')),ours=read(join(root,'labs/vi.json')),bySlug=new Map(packed.sims.map(s=>[s.slug,s])),parts=read(join(root,'labs/parts.json')),whole=new Map(cat.sims.map(s=>[s.slug,s])),{levels}=read(join(root,'labs/levels.json')),called=read(join(root,'labs/own-names.json'))
const html=cat.sims.filter(s=>s.id[0]==='H'),old=cat.sims.filter(s=>s.id[0]!=='H'),sims=[]
// Our own name for it where the translation is not what schools here say; PhET's stays findable
const nameOf=s=>{const title=ours[`${s.slug.toUpperCase().replace(/-/g,'_')}/${s.slug}.title`]||s.name;if(title!==s.name)s.also=[...s.also||[],s.name];return title}
for(const s of html){
  const part=parts[s.slug],p=bySlug.get(part?.of||s.slug);if(!p)continue
  // One screen of another, where there is no public source for it by itself
  if(part){const w=whole.get(part.of);Object.assign(s,{sha:w.sha,licence:w.licence,of:part.of,query:'screens='+part.screen})}
  const older=old.filter(o=>o.like===s.id).map(({id,name,en,slug,version})=>({id,name,en,slug,version}))
  const title=nameOf(s)
  sims.push({id:s.id,slug:s.slug,title,en:s.en,subjects:s.subjects,topic:s.topic,licence:s.licence,sha:s.sha,version:p.version,packs:p.packs,...s.of&&{of:s.of,query:s.query},...s.also&&{also:s.also},...older.length&&{old:older},...curves[s.slug]&&{curve:curves[s.slug]}})
}
// Older ones that the list of HTML5 versions lacks: a few that PhET's public source does have (`now` is their name there),
// the others written anew (labs/own)
const own=fs.existsSync(join(out,'own.json'))?read(join(out,'own.json')):{sims:[],sums:{}},anew=new Map(own.sims.map(s=>[s.id,s]))
for(const s of old){
  // An own one may be only the part that PhET's newer version lacks. Then it has a name of its own
  const mine=anew.get(s.id),slug=mine?.slug||s.now||s.slug,p=mine||(s.sha?bySlug.get(slug):null);if(!p)continue
  if(sims.some(x=>x.slug===slug))throw Error('Two simulations named '+slug)
  // What is written anew has names of its own, labs/own-names.json. The older ones stay findable; `from` is PhET's name for it
  if(mine&&!called[slug])throw Error('No name in labs/own-names.json: '+slug)
  const before=s.own?s.ownName:nameOf(s),[title,en]=mine?called[slug]:[before,s.en],also=mine?[...new Set([before,s.name,s.en,s.ownEn,...s.also||[]])].filter(n=>n&&n!==title&&n!==en):s.also
  sims.push({id:s.id,slug,title,en,...s.own?{was:s.en,page:s.slug}:mine&&{from:s.en},subjects:s.subjects,topic:s.topic,version:p.version,packs:p.packs,...mine?{own:s.version}:{licence:s.licence,sha:s.sha},...also?.length&&{also}})
  // It can be opened from the newer one that is like it
  const like=sims.find(x=>x.id===s.like)?.old?.find(o=>o.id===s.id);if(like){like.name=title;like.en=en;like.open=slug}
}
Object.assign(packed.sums,own.sums)
// English for what a table of measurements says, only what differs
const namesFile=join(root,'labs/names.en.json'),names=fs.existsSync(namesFile)?Object.fromEntries(Object.entries(read(namesFile)).filter(([k,v])=>k!==v)):{}
// Which schools each is for
for(const s of sims){if(!/^m?h?c?$/.test(levels[s.slug]||'-'))throw Error('No level in labs/levels.json: '+s.slug);s.level=levels[s.slug]}
const used=new Set(sims.flatMap(s=>s.packs)),sums=Object.fromEntries(Object.entries(packed.sums).filter(([k])=>used.has(k)))
fs.writeFileSync(join(out,'index.js'),`labIndex(${JSON.stringify({v:1,date:cat.source.date,sims,sums,names})})\n`)
console.log(`${sims.length} mô phỏng (${sims.filter(s=>s.own).length} viết mới), ${used.size} gói, ${(fs.statSync(join(out,'index.js')).size/1024).toFixed(0)} KB danh mục; chưa có gói: ${html.filter(s=>!bySlug.has(parts[s.slug]?.of||s.slug)).map(s=>s.id+' '+s.slug).join(', ')||'không'}`)
