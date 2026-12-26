// The whole laboratory from public source to app/labs, in one go:      npm run labs
//   node tools/phet/build.mjs                  everything (needs git, the network, about 6 GB of disk and patience the first time)
//   node tools/phet/build.mjs ohms-law …       only these simulations
//   … --offline                                the source is already in the workspace; nothing is fetched
//   … --out <folder>                           elsewhere than app/labs
//   … --no-check                               without opening every simulation in a browser afterwards. The pictures in the
//                                              list come from that check, so those of an earlier one are kept
// Each step leaves its work in the workspace (PHET_WORK, or labs/.work), so that running it again goes on from there.
import fs from 'node:fs'
import {join,resolve,delimiter} from 'node:path'
import {spawn} from 'node:child_process'
import {root,work,readLock} from './common.mjs'
const args=process.argv.slice(2),flag=n=>{const i=args.indexOf(n);return i<0?false:(args.splice(i,1),true)},option=n=>{const i=args.indexOf(n);return i<0?null:args.splice(i,2)[1]}
const offline=flag('--offline'),check=!flag('--no-check'),out=resolve(option('--out')||join(root,'app/labs')),slugs=args,lock=readLock(),here=f=>join(root,'tools/phet',f),began=Date.now()
for(const s of slugs)if(!lock.sims[s]?.sha)throw Error('Không có trong labs/sources.lock.json: '+s)
const run=(what,cmd,argv,{cwd=root,env={}}={})=>new Promise((ok,no)=>{console.log(`[${Math.round((Date.now()-began)/1000)} s] ${what}`);const p=spawn(cmd,argv,{cwd,stdio:'inherit',env:{...process.env,PHET_WORK:work,...env},shell:cmd==='npm'&&process.platform==='win32'});p.on('error',no);p.on('close',c=>c?no(Error(`${what}: mã lỗi ${c}`)):ok())})
const node=(what,argv,o)=>run(what,process.execPath,argv,o),tsx=join(work,'perennial-alias/node_modules/tsx/dist/cli.mjs')
// PhET's tools are written for an older Node: see compat.cjs
const env={NODE_OPTIONS:`--require "${here('compat.cjs').replaceAll('\\','/')}" --disable-warning=DEP0205 --disable-warning=DEP0190`}

if(!offline)await node('Tải mã nguồn công khai',[here('fetch.mjs'),...slugs])
for(const r of ['perennial-alias','chipper'])if(!fs.existsSync(join(work,r,'node_modules')))await run(`Cài công cụ dựng của ${r}`,'npm',['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:join(work,r)})
const sims=slugs.length?slugs:Object.values(lock.sims).filter(s=>s.sha).map(s=>s.slug),repos=[...sims,...Object.keys(lock.shared).filter(r=>r!=='perennial')].filter(r=>fs.existsSync(join(work,r,'js')))
await node(`Dịch mã của ${repos.length} kho`,[tsx,'../chipper/js/grunt/tasks/transpile.ts','--repos='+repos.join(',')],{cwd:join(work,sims[0]),env})
fs.mkdirSync(out,{recursive:true})
await node('Đóng gói mô phỏng của PhET',[tsx,here('pack.mjs'),out,...slugs],{env})
if(fs.existsSync(here('own.mjs'))&&!slugs.length)await node('Đóng gói mô phỏng viết mới',[here('own.mjs'),out])
await node('Danh mục',[here('index.mjs'),out]);await node('Giấy phép',[here('licences.mjs'),out])
if(check){
  const found=join(work,'.check');fs.rmSync(found,{recursive:true,force:true})
  const need={NODE_PATH:[join(root,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(delimiter)}
  await Promise.all([1,2,3,4].map(i=>node(`Mở thử từng mô phỏng, phần ${i}/4`,[here('check.cjs'),out,found,`${i}/4`,...slugs],{env:need})))
  await node('Ảnh nhỏ cho danh mục',[here('thumbs.cjs'),found,out],{env:need})
}
if(!fs.existsSync(join(out,'thumbs.js')))fs.writeFileSync(join(out,'thumbs.js'),'labThumbs({})\n')
await node('Kiểm danh mục và gói',[join(root,'tests/unit/labs-catalog.test.mjs'),out])
console.log(`Xong sau ${Math.round((Date.now()-began)/1000)} giây: ${out}`)
