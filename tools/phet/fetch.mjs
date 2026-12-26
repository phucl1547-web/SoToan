// Gets the public PhET source into a workspace outside this project, each repository at the one commit named in
// labs/sources.lock.json.
//   node tools/phet/fetch.mjs --lock      work out the commits of the shared code, once
//   node tools/phet/fetch.mjs [slug …]    get the shared code and these simulations (all of them without a name)
// The workspace is PHET_WORK, or labs/.work, which git leaves alone.
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join} from 'node:path'
import {root,work,readLock,writeLock,pool} from './common.mjs'

const run=promisify(execFile),env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}
const git=(dir,...a)=>run('git',['-c','core.autocrlf=false','-c','core.longpaths=true',...a],{cwd:dir,env,maxBuffer:1<<26,timeout:240000}).then(r=>r.stdout.trim())
const url=repo=>`https://github.com/phetsims/${repo}.git`
// The build tools expect the repository "perennial" under this name
const folder=repo=>repo==='perennial'?'perennial-alias':repo

async function at(repo,sha,depth=1){
  const dir=join(work,folder(repo))
  if(!fs.existsSync(join(dir,'.git'))){fs.mkdirSync(dir,{recursive:true});await git(dir,'init','-q');await git(dir,'remote','add','origin',url(repo))}
  if(sha&&await git(dir,'rev-parse','-q','--verify','HEAD').catch(()=>'')===sha)return sha
  for(let i=0;;i++)try{await git(dir,'fetch','-q','--depth',String(depth),'origin',sha||'HEAD');break}catch(e){if(i===2)throw e}
  const to=sha||await newest(dir)
  await git(dir,'-c','advice.detachedHead=false','checkout','-q','-f',to)
  return to
}
// PhET emptied its public repositories in October 2026, some of them twice. The commit before that is the last with code
async function newest(dir){
  const log=(await git(dir,'log','-8','--format=%H%x09%s','FETCH_HEAD')).split('\n').map(l=>l.split('\t')),last=log.find(l=>!/sunset/i.test(l[1]))
  if(!last)throw Error('No commit with code: '+dir)
  return last[0]
}

const lock=readLock(),args=process.argv.slice(2)
if(args.includes('--lock')){
  const shared=new Set(['chipper','perennial','babel','phet-info',...lock.shared?Object.keys(lock.shared):[]]),done={}
  const take=async repo=>{const sha=await at(repo,lock.shared?.[repo]?.sha,8);done[repo]={sha,date:await git(join(work,folder(repo)),'log','-1','--format=%cI',sha)}}
  await pool(Object.values(lock.sims).filter(s=>s.sha),12,s=>at(s.slug,s.sha))
  await pool([...shared],8,take)
  // What each simulation says it is made of, and what every simulation is made of
  const common=JSON.parse(fs.readFileSync(join(work,'chipper/build.json'),'utf8')).common.phetLibs
  for(let more=[...common];more.length;){
    more=[...new Set(more)].map(r=>r==='perennial-alias'?'perennial':r).filter(r=>!done[r]&&!lock.sims[r]?.sha);await pool(more,8,take);more=[]
    for(const s of Object.values(lock.sims))if(s.sha)for(const lib of JSON.parse(fs.readFileSync(join(work,s.slug,'package.json'),'utf8')).phet.phetLibs||[])if(!done[lib]&&!lock.sims[lib]?.sha)more.push(lib)
  }
  lock.shared=Object.fromEntries(Object.entries(done).sort((a,b)=>a[0]<b[0]?-1:1));writeLock(lock)
  console.log(Object.keys(done).length+' shared repositories locked')
}else{
  const names=args.filter(a=>!a.startsWith('-')),sims=Object.values(lock.sims).filter(s=>s.sha&&(!names.length||names.includes(s.slug)))
  await pool(Object.entries(lock.shared),8,([repo,s])=>at(repo,s.sha));await pool(sims,12,s=>at(s.slug,s.sha))
  console.log(`${Object.keys(lock.shared).length} shared and ${sims.length} simulations in ${work}`)
}
