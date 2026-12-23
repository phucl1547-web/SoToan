// Quits the real app shortly after the pen is lifted and opens it again: is every stroke on the disk? quit.cjs [checkout]
// Uses a test build with a storage of its own. The app is told to quit the way the menu does it.
const {execFileSync,spawnSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path')
const repo=path.resolve(process.argv[2]||path.join(__dirname,'..')),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sotoan-quit-'))
fs.cpSync(path.join(repo,'mac-metal'),tmp+'/src',{recursive:true,filter:f=>!f.endsWith('.app')})
const own=path.join(__dirname,'..','split-audit');fs.writeFileSync(tmp+'/src/smoke.js',fs.readFileSync(own+'/scenario.js','utf8')+fs.readFileSync(own+'/quit.js','utf8'))
fs.copyFileSync(path.join(__dirname,'instrument.py'),tmp+'/src/instrument.py')
execFileSync('python3',['instrument.py'],{cwd:tmp+'/src'});execFileSync('bash',['build.sh',repo,tmp+'/qa'],{cwd:tmp+'/src',env:{...process.env,SOTOAN_METAL_TEST:'quit'},stdio:['ignore','ignore','inherit']})
const app=tmp+'/qa/SoToan Metal.app';let count=0
const run=(job,sec)=>{const log=tmp+`/log-${++count}.txt`;const r=spawnSync('open',['-g','-n','-W','--env','QA_QUIT='+JSON.stringify(job),'--stderr',log,app],{timeout:sec*1000});const text=fs.readFileSync(log,'utf8')
  if(r.error)spawnSync('pkill',['-f',app+'/Contents/MacOS'])
  const get=k=>{const m=[...text.matchAll(new RegExp('TEST '+k+' (.*)','g'))].at(-1);return m&&JSON.parse(m[1])};return {found:get('FOUND'),expect:get('EXPECT'),end:get('END'),refused:/TEST REFUSED/.test(text),stayed:!!r.error,text}}
const cases=[];for(const side of ['right','left'])for(const metal of [true,false]){cases.push({side,metal,who:'guest',after:100,kinds:['notebook','notebook']},{side,metal,who:'both',after:0,kinds:['notebook','board']})}
for(const after of [55,125])cases.push({side:'right',metal:true,who:'guest',after,kinds:['board','notebook']})
cases.push({side:'left',metal:true,who:'host',after:20,kinds:['notebook','notebook']},{side:'right',metal:true,who:'both',after:0,twist:'folded',kinds:['notebook','notebook']})
const never=[{side:'right',metal:true,who:'guest',after:50,twist:'disk error',kinds:['notebook','notebook']},{side:'left',metal:true,who:'guest',after:50,twist:'no answer',kinds:['notebook','notebook']}]
let bad=0,last=null;const say=(ok,name,more='')=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+name+(ok?'':'  '+more))}
const name=c=>`${c.who} written, frame ${c.side}, ${c.metal?'Metal':'Canvas'}, quit after ${c.after} ms`+(c.twist?', '+c.twist:'')
const check=(c,want,found)=>{const ids=Object.keys(want.kept),n=o=>o?.objs.map(t=>JSON.parse(t).length).join('+');say(want.unsaved.some(Boolean)&&ids.every(id=>JSON.stringify(found?.[id]?.objs)===JSON.stringify(want.kept[id].objs)),name(c),`main ${n(want.kept[ids[0]])} -> ${n(found?.[ids[0]])}, frame ${n(want.kept[ids[1]])} -> ${n(found?.[ids[1]])}, unsaved ${want.unsaved}`)}
for(const c of [...cases,null]){
  const r=run({look:last?Object.keys(last.want.kept):null,write:c},20)
  if(last)check(last.c,last.want,r.found)
  last=null;if(!c)break
  if(!r.expect||r.stayed||r.refused)say(false,name(c),r.refused?'refused to quit':JSON.stringify(r.end)||'did not quit');else last={c,want:r.expect}
}
// Where saving cannot be confirmed the app must ask, not quit
for(const c of never){const r=run({write:c},c.twist==='no answer'?22:9);say(r.expect&&r.refused&&r.stayed,name(c)+': asks first',JSON.stringify({refused:r.refused,stayed:r.stayed,end:r.end}))}
console.log(bad?bad+' failed':'All kept');fs.rmSync(tmp,{recursive:true,force:true});process.exit(bad?1:0)
