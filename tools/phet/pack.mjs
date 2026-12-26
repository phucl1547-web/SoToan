// Turns the PhET source in the workspace into the packs Sổ Toán opens. PhET's own build makes one self-contained page for
// each simulation, with all shared code in each; this uses the same transpiled code, strings, preloads and start-up, and
// keeps shared code once. Edge does not let a sandboxed frame load files from the disk, so a pack is a small script that
// hands the page a compressed text, and the page passes that on to the frame:
//   app/labs/p/<name>.js        labPack("<name>","<the script, gzip, base64>")
//   Run by build.mjs, through tsx, in the workspace's chipper folder:  pack.mjs <out> [slug …]
import fs from 'node:fs'
import {join,posix} from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import patches from '../../labs/patches.mjs'
import {root,work,readLock,pool} from './common.mjs'

const require=createRequire(join(root,'package.json')),esbuild=require('esbuild')
const from=async f=>{const m=await import(pathToFileURL(join(work,f)));return m.default?.default??m.default??m}
const [out,...names]=process.argv.slice(2),lock=readLock()
// Finding the strings each simulation uses is slow, so it is done by several of these at once, and remembered
const cache=join(work,'.strings'),stringsOf=s=>join(cache,`${s.slug}-${s.key}.json`)
if(out==='--strings'){
  process.chdir(join(work,'chipper'));const getStringMap=await from('chipper/js/grunt/getStringMap.ts'),getPhetLibs=await from('chipper/js/grunt/getPhetLibs.ts')
  for(const s of JSON.parse(fs.readFileSync(names[0],'utf8')))fs.writeFileSync(stringsOf(s),JSON.stringify(getStringMap(s.slug,['en','vi'],getPhetLibs(s.slug,'adapted-from-phet'),s.used)))
  process.exit()
}
const brand='adapted-from-phet',began=Date.now()
const sims=Object.values(lock.sims).filter(s=>s.sha&&(!names.length||names.includes(s.slug)))
const say=t=>console.log(`${((Date.now()-began)/1000).toFixed(0).padStart(4)} s  ${t}`)
process.chdir(join(work,'chipper'))
const getPreloads=await from('chipper/js/grunt/getPreloads.ts')
const thirdParty=await from('chipper/js/grunt/getAllThirdPartyEntries.ts'),licenceOf=await from('chipper/js/common/getLicenseEntry.ts')
const encoding=await from('chipper/js/common/stringEncoding.ts'),globals=await from('chipper/js/common/webpackGlobalLibraries.ts'),titleKey=await from('chipper/js/grunt/getTitleStringKey.ts')
const localeData=JSON.parse(fs.readFileSync('../babel/localeData.json','utf8'))

// ---- Every module that a simulation reaches, as a function that runs the first time something asks for it
const dist='chipper/dist/js/',mods=new Map
// Brand.js is picked by name while the page starts. Here there is one brand
const brandImport=/import\(\s*(?:\/\*.*?\*\/\s*)?`[^`]*brand[^`]*`\s*\)/s
const small={minify:true,target:'chrome126',legalComments:'none',define:{assert:'false',assertSlow:'false',sceneryLog:'false'}}
function resolve(id,want){
  if(!want.startsWith('.'))throw Error(`${id} wants ${want}`)
  let to=posix.normalize(posix.join(posix.dirname(id),want))
  for(const f of [to,to.replace(/\.tsx?$/,'.js')])if(fs.existsSync(join(work,dist,f)))return f
  // A few plain scripts are not transpiled
  if(fs.existsSync(join(work,to)))return to
  throw Error(`${id} wants ${want}: not found`)
}
const swapped=new Set
const fileOf=id=>fs.existsSync(join(work,dist,id))?dist+id:id
async function read(id){
  const path=fileOf(id);let code=await fs.promises.readFile(join(work,path),'utf8')
  for(const p of patches)if(p.in===id){if(code.split(p.from).length!==2)throw Error(`${id}: the text to correct is not there once (${p.why})`);code=code.replace(p.from,()=>p.to)}
  // A picture of our own in the place of one whose use is not free (labs/pictures, drawn by pictures.mjs)
  const picture=id.match(/^([^/]+)\/images\/(\w+)_(?:png|svg)\.js$/),mine=picture&&join(root,'labs/pictures',picture[1],picture[2]+'.svg')
  if(mine&&fs.existsSync(mine)){const was=/'data:image\/[^']+'|`data:image\/[^`]+`/g;if(code.match(was)?.length!==1)throw Error(`${id}: its picture is not there once`);code=code.replace(was,`'data:image/svg+xml;base64,${fs.readFileSync(mine).toString('base64')}'`);swapped.add(id)}
  const strings=/import \w+(Strings|Fluent) from/.test(code)&&!path.endsWith('Fluent.js')
  if(!/affirm\.js$/.test(id))code=code.replace(/ affirm\(/g,' assert && affirm(')
  if(id==='joist/js/simLauncher.js'){if(!brandImport.test(code))throw Error('simLauncher.js no longer imports the brand this way');code=code.replace(brandImport,`Promise.resolve().then(()=>require('../../brand/${brand}/js/Brand.js'))`).replace(/import\(\s*(?:\/\*.*?\*\/\s*)?['"][^'"]*phetioEngine\.js['"]\s*\)/s,'Promise.reject()')}
  const made=await esbuild.transform(code,{...small,format:'cjs',loader:'js',sourcefile:id}),needs=[]
  // esbuild keeps every module name of an import as require("…"); it becomes the full name of the module
  const text=made.code.replace(/\brequire\("([^"\\]+)"\)/g,(all,want)=>{const to=resolve(id,want);needs.push(to);return `require(${JSON.stringify(to)})`})
  return {id,path,text,needs,strings}
}
async function reach(entry){
  const seen=new Set,todo=[entry]
  while(todo.length){
    const batch=[...new Set(todo.splice(0))].filter(i=>!seen.has(i));for(const i of batch)seen.add(i)
    await Promise.all(batch.map(i=>mods.get(i)??(()=>{const p=read(i);mods.set(i,p);return p})()))
    for(const i of batch)todo.push(...(await mods.get(i)).needs.filter(n=>!seen.has(n)))
  }
  return seen
}
const uses=new Map
for(const s of sims){s.mods=await reach(`${s.slug}/js/${s.slug}-main.js`);for(const m of s.mods)uses.set(m,(uses.get(m)||0)+1)}
for(const [k,p] of mods)mods.set(k,await p)
say(`${mods.size} modules in ${sims.length} simulations, ${swapped.size} pictures of our own`)

// ---- Which file each module goes into: what most simulations use together, what several use by repository, the rest alone
const every=Object.values(lock.sims).filter(s=>s.sha).length,repoOf=id=>id.split('/')[0]
const place=id=>uses.get(id)===1&&sims.length>1?null:uses.get(id)>=sims.length*.6?'core':repoOf(id)
fs.mkdirSync(join(out,'p'),{recursive:true})
// Two libraries are also used by name, as if they were loaded by themselves
const known=new Map(Object.entries(globals).map(([name,id])=>[id,name]))
const wrap=m=>`${JSON.stringify(m.id)}(require,module,exports){"use strict";${m.text.trim()}${known.has(m.id)?`;self.${known.get(m.id)}=module.exports`:''}\n}`
const file=list=>`__lab({${list.sort((a,b)=>a.id<b.id?-1:1).map(wrap).join(',\n')}});\n`
const libs=new Map;for(const m of mods.values()){const to=place(m.id);if(to)(libs.get(to)??libs.set(to,[]).get(to)).push(m)}
const sums={},write=(name,text)=>{const zip=gzipSync(text,{level:9}),made=`labPack(${JSON.stringify(name)},"${zip.toString('base64')}")`;sums[name]=createHash('sha256').update(zip).digest('hex').slice(0,16);fs.writeFileSync(join(out,'p',name+'.js'),made);return made.length}
let total=0;for(const [name,list] of libs)total+=write('lib-'+name,file(list))
say(`${libs.size} shared files, ${(total/1048576).toFixed(1)} MB`)

// ---- Plain scripts that run before the modules. The ones every simulation has are one file
const common=getPreloads(sims[0].slug,brand,true).filter(p=>sims.every(s=>getPreloads(s.slug,brand,true).includes(p)))
const plain=p=>{const t=fs.readFileSync(p,'utf8');return `;${esbuild.transformSync(t,{...small,loader:'js'}).code}`}
// The loader: a module is run once, when first required, as the browser would run it
const loader=`(()=>{const all={},done={};self.__lab=list=>{Object.assign(all,list)};self.__labRun=id=>{let m=done[id];if(m)return m.exports;const run=all[id];if(!run)throw Error('Missing module '+id);m=done[id]={exports:{}};run(self.__labRun,m,m.exports);return m.exports}})();`
const adapter=esbuild.transformSync(fs.readFileSync(join(root,'src/labs/adapter.js'),'utf8'),{minify:true,target:'chrome126'}).code
const startup=esbuild.transformSync(fs.readFileSync('templates/chipper-startup.js','utf8'),small).code
const analytics=/google-analytics/
const splash=(await from('chipper/js/common/loadFileAsDataURI.ts'))(`../brand/${brand}/images/splash.svg`)
write('before',`window.phet={};window.phet.chipper={};window.PHET_SPLASH_DATA_URI=${JSON.stringify(splash)};`)
write('first',common.filter(p=>!analytics.test(p)).map(plain).join('\n')+loader)
write('adapter',adapter);write('startup',startup)
const extra=new Set(sims.flatMap(s=>getPreloads(s.slug,brand,true).filter(p=>!common.includes(p))))
const extraName=p=>'x-'+posix.basename(p,'.js').replace(/[^\w.-]/g,'-');for(const p of extra)write(extraName(p),plain(p))

// ---- The strings, English and Vietnamese
const hash=createHash('sha1').update(lock.shared.babel.sha).digest('hex').slice(0,8);fs.mkdirSync(cache,{recursive:true})
for(const s of sims){s.used=[...s.mods].map(i=>mods.get(i)).filter(m=>m.strings).map(m=>m.path);const h=createHash('sha1').update(hash);for(const u of s.used)h.update(u+fs.statSync('../'+u).size);s.key=h.digest('hex').slice(0,12)}
const missing=sims.filter(s=>!fs.existsSync(stringsOf(s))),teams=6
await Promise.all(Array.from({length:Math.min(teams,missing.length)},(_,i)=>new Promise((ok,no)=>{
  const f=join(cache,`team${i}.json`);fs.writeFileSync(f,JSON.stringify(missing.filter((_,n)=>n%teams===i).map(({slug,key,used})=>({slug,key,used}))))
  spawn(process.execPath,[...process.execArgv,join(work,'perennial-alias/node_modules/tsx/dist/cli.mjs'),fileURLToPath(import.meta.url),'--strings',f],{stdio:'inherit'}).on('close',c=>c?no(Error('strings failed')):ok())
})))
say(`strings (${missing.length} new)`)

// ---- One page and one script for each simulation
const licences={},report=[],fieldsFile=join(root,'labs/fields.json'),fields=fs.existsSync(fieldsFile)?JSON.parse(fs.readFileSync(fieldsFile,'utf8')):{}
const ours=JSON.parse(fs.readFileSync(join(root,'labs/vi.json'),'utf8'))
await pool(sims,1,async s=>{
  const pkg=JSON.parse(fs.readFileSync(`../${s.slug}/package.json`,'utf8')),list=[...s.mods].map(i=>mods.get(i))
  const {stringMap,stringMetadata}=JSON.parse(fs.readFileSync(stringsOf(s),'utf8')),title=stringMap.vi[titleKey(s.slug)]
  // Words that PhET's Vietnamese translation leaves in English or that schools here call otherwise
  for(const k in stringMap.en)if(ours[k])stringMap.vi[k]=`\u202a${ours[k]}\u202c`
  const own=list.filter(m=>!place(m.id)),shared=[...new Set(list.map(m=>place(m.id)).filter(Boolean))].sort((a,b)=>(b==='core')-(a==='core')||(a<b?-1:1))
  const media={images:{},sounds:{},mipmaps:{}};for(const m of list){const kind=m.id.split('/')[1];if(media[kind]&&/_(png|jpg|jpeg|svg|cur|wav|mp3|ogg|webp|gif)\.js$/.test(m.id)){const p=m.id.replace(/_(\w+)\.js$/,'.$1');try{media[kind][m.id]=licenceOf(`../${p}`)}catch{}}}
  for(const [k,v] of Object.entries(thirdParty(s.slug,brand,media)))Object.assign(licences[k]??={},v)
  for(const m of list)if(swapped.has(m.id)&&licences.images?.[m.id])licences.images[m.id]={text:['Vẽ riêng cho Sổ Toán, thay hình của PhET / Drawn for Sổ Toán in the place of a PhET picture'],projectURL:'',license:'GPL-3.0'}
  const data={project:s.slug,version:pkg.version,buildTimestamp:'',brand,locale:'vi',localeData:{en:localeData.en,vi:localeData.vi},dependencies:{},buildInfo:{name:s.slug,version:pkg.version,date:'',totalitySHA:s.sha,babelSHA:lock.shared.babel.sha,dependencyDirectories:[]},stringMetadata,isDebugBuild:false,allowLocaleSwitching:true,packageObject:pkg}
  const mine=fields[s.slug]||{},lab=Array.isArray(mine)?{fields:mine}:mine
  const size=write(`${s.slug}.data`,`Object.assign(phet.chipper,${JSON.stringify(data)});phet.chipper.lab=${JSON.stringify(lab)};phet.chipper.strings=${encoding.encodeStringMapToJS({en:stringMap.en,vi:stringMap.vi})};`)
    +write(s.slug,`${file(own)}phet.chipper.runWebpack=()=>__labRun(${JSON.stringify(`${s.slug}/js/${s.slug}-main.js`)});`)
  const pre=getPreloads(s.slug,brand,true).filter(p=>!common.includes(p)).map(extraName)
  // The page's own data comes before the preloads, which read it; the modules come after them
  const packs=['before','licences',`${s.slug}.data`,'first',...pre,...shared.map(l=>'lib-'+l),s.slug,'adapter','startup']
  report.push({slug:s.slug,id:s.id,title,en:stringMap.en[titleKey(s.slug)],version:pkg.version,size,modules:list.length,packs})
})
fs.copyFileSync(join(root,'src/labs/frame.html'),join(out,'frame.html'))

write('licences',`window.phet.chipper.thirdPartyLicenseEntries=${JSON.stringify(licences)};`)
fs.writeFileSync(join(out,'packed.json'),JSON.stringify({sims:report,sums}))
say('done')
