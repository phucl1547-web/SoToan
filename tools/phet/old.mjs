// What the old Java and Flash simulations offered, for comparing them with their HTML5 versions (groups B1 and B5 of the
// plan). The old programs are never run: only the words of their screens and the names of their parts are read out of the
// files PhET offers for download, and set beside the same from the source of the HTML5 version.
//   node tools/phet/old.mjs <folder> [ID …]      makes <folder>/old/<ID>.md, <folder>/new/<slug>.md and <folder>/rows.json
import fs from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {root,work,pool} from './common.mjs'
const {unzipSync,strFromU8}=createRequire(join(root,'package.json'))('fflate'),[out,...only]=process.argv.slice(2)
if(!out){console.error('node tools/phet/old.mjs <folder> [ID …]');process.exit(1)}
const cat=JSON.parse(fs.readFileSync(join(root,'labs/catalog.json'),'utf8')).sims,byId=new Map(cat.map(s=>[s.id,s]))
// Some old ones have to be held against more than the one the plan names, and the four without a source of their own are
// screens of quantum-bound-states
const more={J6:['H1279'],J5:['H1279'],J4:['H1279'],F67:['H217','H226'],J125:['H171','H170'],J52:['J52']},rows=cat.filter(s=>only.length?s.id[0]!=='H'&&only.includes(s.id):/^B[15]$/.test(s.group))
for(const d of ['old','new'])fs.mkdirSync(join(out,d),{recursive:true})

const words=t=>t.replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\\r?\n\s*/g,'').split(/\r?\n/).filter(l=>/^[^#!\s][^=]*=\s*\S/.test(l)).map(l=>l.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())
async function old(s){
  const base=`https://phet.colorado.edu/sims/${s.project}/`,tried=[]
  for(const f of [`${s.slug}_en.jar`,`${s.project}_en.jar`,`${s.project}_all.jar`]){
    const r=await fetch(base+f).catch(()=>null);tried.push(f);if(!r?.ok)continue
    const zip=unzipSync(new Uint8Array(await r.arrayBuffer()),{filter:f=>/\.(properties|xml|class|as)$/i.test(f.name)&&f.originalSize<2e6}),names=Object.keys(zip)
    const text=names.filter(n=>/strings(_en)?\.(properties|xml)$/i.test(n)&&!/phetcommon|piccolo-phet|common-strings|jmol|flash-launcher|java-common/i.test(n)),parts=[...new Set(names.filter(n=>/\.class$/.test(n)&&n.startsWith('edu/colorado/phet/')&&!/\$\d|edu\/colorado\/phet\/(common|shared|scalacommon)/.test(n)).map(n=>n.slice(18,-6).replace(/\$/g,'.')))].sort()
    const body=text.map(n=>`### ${n}\n${(/xml$/i.test(n)?[...strFromU8(zip[n]).matchAll(/<string\s+key="([^"]+)"\s+value="([^"]*)"/g)].map(m=>`${m[1]} = ${m[2]}`):words(strFromU8(zip[n]))).join('\n')}`)
    fs.writeFileSync(join(out,'old',s.id+'.md'),`# ${s.id} ${s.en} (${s.slug}, version ${s.version}, project ${s.project})\nRead from ${base+f}\n\n## Words on its screens\n${body.join('\n\n')||'(none found)'}\n\n## Names of its parts\n${parts.slice(0,500).join('\n')||'(none found)'}\n`)
    return {file:f,words:body.join('\n').split('\n').length,parts:parts.length}
  }
  return {error:'none of '+tried.join(', ')}
}
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?typeof v.value==='string'?[`${p}${k} = ${v.value.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()}`]:/^a11y$/.test(k)?[]:flat(v,`${p}${k}.`):[])
function now(h){
  const slug=h.now||h.slug,dir=join(work,slug),f=join(out,'new',slug+'.md');if(fs.existsSync(f)||!fs.existsSync(dir))return
  const own=fs.readdirSync(dir).find(n=>/-strings_en\.(json|yaml)$/.test(n)&&n.startsWith(slug)),js=fs.readdirSync(join(dir,'js'),{recursive:true}).map(n=>n.replaceAll('\\','/')).filter(n=>/\.(ts|js)$/.test(n)).sort(),main=js.find(n=>/-main\.(ts|js)$/.test(n)),doc=join(dir,'doc/model.md')
  const strings=own?.endsWith('json')?flat(JSON.parse(fs.readFileSync(join(dir,own),'utf8'))):own?fs.readFileSync(join(dir,own),'utf8').split('\na11y:')[0].split('\n'):[]
  fs.writeFileSync(f,`# ${h.id} ${h.en} (${slug}, version ${h.version}, commit ${h.sha})\n\n## Start\n${main?fs.readFileSync(join(dir,'js',main),'utf8').replace(/^\/\/.*$|^import .*$|\/\*[\s\S]*?\*\//gm,'').replace(/\n{2,}/g,'\n').slice(0,3000):''}\n\n## Words on its screens\n${strings.join('\n')}\n\n## Files\n${js.join('\n')}\n\n## The model, in the words of its makers\n${fs.existsSync(doc)?fs.readFileSync(doc,'utf8').slice(0,14000):'(no document)'}\n`)
}
const list=[];await pool(rows,4,async s=>{
  const like=more[s.id]||[s.like];for(const id of like)if(byId.get(id)?.sha)now(byId.get(id))
  const got=await old(s);list.push({id:s.id,slug:s.slug,name:s.name,en:s.en,version:s.version,group:s.group,like,with:like.map(i=>byId.get(i)?.now||byId.get(i)?.slug),check:s.check||byId.get(like[0])?.check,old:got});if(got.error)console.log(s.id,s.slug,got.error)
})
list.sort((a,b)=>cat.findIndex(s=>s.id===a.id)-cat.findIndex(s=>s.id===b.id));fs.writeFileSync(join(out,'rows.json'),JSON.stringify(list,null,1))
console.log(`${list.length} bản cũ, ${list.filter(r=>r.old.words>1).length} có chữ, ${fs.readdirSync(join(out,'new')).length} bản mới`)
