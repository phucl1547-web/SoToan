// Packs the simulations written for Sổ Toán (labs/own) the way tools/phet/pack.mjs packs PhET's.
//   node tools/phet/own.mjs <out>
// makes <out>/p/own-*.js and <out>/own.json, whose sims and sums go into the list of all simulations.
import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import vm from 'node:vm'
const root=join(dirname(fileURLToPath(import.meta.url)),'..','..'),from=join(root,'labs/own'),out=process.argv[2]
if(!out){console.error('node tools/phet/own.mjs <out>');process.exit(1)}
const esbuild=createRequire(join(root,'package.json'))('esbuild'),rows=JSON.parse(fs.readFileSync(join(root,'labs/catalog.json'),'utf8')),list=Array.isArray(rows)?rows:rows.sims
fs.mkdirSync(join(out,'p'),{recursive:true})
const sums={};let total=0
function write(name,code){
  const text=esbuild.transformSync(code,{minify:true,target:'chrome126',legalComments:'none'}).code,zip=gzipSync(text,{level:9});total+=zip.length
  // The same text zips to other bytes on another system. What says the same as before is left alone
  const at=join(out,'p',name+'.js'),was=fs.existsSync(at)&&Buffer.from(fs.readFileSync(at,'utf8').match(/,"([^"]*)"\)$/)?.[1]||'','base64');let same=false;try{same=!!was&&gunzipSync(was).toString()===text}catch{}
  sums[name]=createHash('sha256').update(same?was:zip).digest('hex').slice(0,16);if(!same)fs.writeFileSync(join(out,'p',name+'.js'),`labPack(${JSON.stringify(name)},"${zip.toString('base64')}")`)
}
const kit=fs.readFileSync(join(from,'kit.js'),'utf8'),sims=[];write('own-kit',kit)
for(const file of fs.readdirSync(from).filter(f=>f.endsWith('.js')&&!/^(kit|lib-.*)\.js$/.test(f)).sort()){
  const slug=file.slice(0,-3),code=fs.readFileSync(join(from,file),'utf8'),row=list.find(r=>r.own===slug)||list.find(r=>r.slug===slug&&/^[JF]/.test(r.id)&&!r.own);if(!row)throw Error('Not in the list: '+slug)
  // The first line may name shared parts: // uses: lib-push
  const uses=code.match(/^\/\/ uses: ([\w-]+(?:, [\w-]+)*)$/m)?.[1].split(', ')||[];for(const u of uses)if(!sums['own-'+u])write('own-'+u,fs.readFileSync(join(from,u+'.js'),'utf8'))
  // Run without a page once: a description that cannot be read stops the packing
  const c=vm.createContext({console});for(const t of [kit,...uses.map(u=>fs.readFileSync(join(from,u+'.js'),'utf8')),code])vm.runInContext(t,c);const spec=c.kit.made;if(spec?.slug!==slug||!spec.screens?.length)throw Error(file+' does not describe '+slug)
  write('own-'+slug,code);sims.push({slug,id:row.id,title:row.own?row.ownName:row.name,en:row.own?row.ownEn:row.en,version:spec.version,packs:['own-kit',...uses.map(u=>'own-'+u),'own-'+slug]})
}
fs.writeFileSync(join(out,'own.json'),JSON.stringify({sims,sums}))
console.log(`${sims.length} simulations, ${(total/1024).toFixed(0)} KB packed`)
