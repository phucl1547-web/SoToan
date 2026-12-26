// Puts a correction to PhET's own code into packs that are already made, without the whole build and its 6 GB: it fetches only
// the files that labs/patches.mjs corrects, at the commit in labs/sources.lock.json, turns them into script as PhET and
// pack.mjs do, and changes them in the packs. What labs/fields.json and labs/vi.json say goes in as well.
//   npm install --no-save @swc/core@1.10.1        the compiler PhET uses, once (or SWC=<folder that has it>)
//   node tools/phet/mend.mjs [folder]             app/labs unless another is given; then repack.mjs [folder]
// It says which files came out differently. After a build with the same corrections there are none.
import fs from 'node:fs'
import {join,resolve,posix} from 'node:path'
import {createRequire} from 'node:module'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import esbuild from 'esbuild'
import patches from '../../labs/patches.mjs'
import {root,readLock} from './common.mjs'
const swc=createRequire(join(process.env.SWC||root,'package.json'))('@swc/core'),out=resolve(process.argv[2]||join(root,'app/labs')),lock=readLock()
const index=join(out,'index.js'),list=JSON.parse(fs.readFileSync(index,'utf8').trim().slice('labIndex('.length,-1))
const file=n=>join(out,'p',n+'.js'),open=n=>gunzipSync(Buffer.from(fs.readFileSync(file(n),'utf8').match(/,"([^"]+)"\)\s*$/)[1],'base64')).toString()
const close=(n,text)=>{const zip=gzipSync(text,{level:9});fs.writeFileSync(file(n),`labPack(${JSON.stringify(n)},"${zip.toString('base64')}")`);list.sums[n]=createHash('sha256').update(zip).digest('hex').slice(0,16)}
const packs=new Map,packOf=id=>{
  const repo=id.split('/')[0]
  for(const n of ['lib-'+repo,repo,'lib-core'])if(fs.existsSync(file(n))){if(!packs.has(n))packs.set(n,open(n));if(packs.get(n).includes(`${JSON.stringify(id)}(require,module,exports){`))return n}
  throw Error(id+' is in no pack')
}
const small={minify:true,target:'chrome126',legalComments:'none',define:{assert:'false',assertSlow:'false',sceneryLog:'false'}}
async function made(id){
  const repo=id.split('/')[0],sha=(lock.sims[repo]||lock.shared[repo]).sha,at=`https://raw.githubusercontent.com/phetsims/${repo}/${sha}/${id.slice(repo.length+1)}`
  let from=await fetch(at.replace(/\.js$/,'.ts'));if(!from.ok)from=await fetch(at);if(!from.ok)throw Error(`${at}: ${from.status}`)
  let {code}=await swc.transform(await from.text(),{configFile:false,swcrc:false,filename:id,isModule:true,sourceMaps:false,jsc:{parser:{syntax:'typescript'},target:'es2016',loose:true,externalHelpers:false,keepClassNames:true}})
  for(const p of patches)if(p.in===id){if(code.split(p.from).length!==2)throw Error(`${id}: the text to correct is not there once (${p.why})`);code=code.replace(p.from,()=>p.to)}
  code=code.replace(/ affirm\(/g,' assert && affirm(')
  const text=(await esbuild.transform(code,{...small,format:'cjs',loader:'js',sourcefile:id})).code
  return text.replace(/\brequire\("([^"\\]+)"\)/g,(all,want)=>`require(${JSON.stringify(posix.normalize(posix.join(posix.dirname(id),want)).replace(/\.tsx?$/,'.js'))})`).trim()
}
let changed=0
for(const id of new Set(patches.map(p=>p.in))){
  const n=packOf(id),all=packs.get(n),head=`${JSON.stringify(id)}(require,module,exports){"use strict";`,a=all.indexOf(head)+head.length,b=a+all.slice(a).search(/\n\}(,\n"|\}\);)/),was=all.slice(a,b),now=await made(id)
  if(was===now)continue
  packs.set(n,all.slice(0,a)+now+all.slice(b));changed++;console.log(`${id}  ${was.length} → ${now.length}, in ${n}`);close(n,packs.get(n))
}
const ours=JSON.parse(fs.readFileSync(join(root,'labs/vi.json'),'utf8')),fields=JSON.parse(fs.readFileSync(join(root,'labs/fields.json'),'utf8'))
for(const s of list.sims)if(!s.own&&!s.of&&fs.existsSync(file(s.slug+'.data'))){
  const mine=fields[s.slug]||{},lab=`phet.chipper.lab=${JSON.stringify(Array.isArray(mine)?{fields:mine}:mine)};phet.chipper.strings=`,was=open(s.slug+'.data');let now=was.replace(/phet\.chipper\.lab=.*?;phet\.chipper\.strings=/s,()=>lab)
  // Our Vietnamese words that the pack was made before are laid over its own
  const w={phet:{chipper:{}}};w.window=w;vm.runInNewContext(was,w);const {en,vi}=w.phet.chipper.strings,add={}
  for(const k in en)if(ours[k]&&vi[k]!==`\u202a${ours[k]}\u202c`)add[k]=`\u202a${ours[k]}\u202c`
  if(Object.keys(add).length)now=now.trimEnd()+`Object.assign(phet.chipper.strings.vi,${JSON.stringify(add)});`
  if(now!==was){close(s.slug+'.data',now);changed++;console.log(`${s.slug}: fields or words`)}
}
fs.writeFileSync(index,`labIndex(${JSON.stringify(list)})\n`)
console.log(changed?`${changed} changed`:'nothing to change')
