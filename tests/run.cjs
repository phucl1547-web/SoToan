// npm test                    everything, a few at a time, in at most five minutes
// npm test -- split tabs      only these files
// npm test -- tools:pointer   only cases of tools whose name has this in it
// npm test -- --unit          only what needs no browser, in a second or two
// npm test -- --failed        what failed the last time, or was not reached before the five minutes were over
// npm test -- --show tools    with a window, slowly, to look on
// What a failed test had on its pages is left in test-results/. A test that fails while others keep the machine busy gets
// one more try by itself; if it passes then, that is said at the end, not hidden.
const {spawn}=require('child_process'),fs=require('fs'),{join,basename}=require('path')
const root=join(__dirname,'..'),out=join(root,'test-results'),memory=join(out,'last.json'),limit=300000,began=Date.now()
const args=process.argv.slice(2),flag=f=>args.includes('--'+f),pick=args.filter(a=>!a.startsWith('--')),wide=flag('show')?1:+(process.env.WORKERS||4)
const alone=['latency','labs-pen'] // The time a stroke takes to appear needs a quiet machine
const name=f=>basename(f).replace(/\.test\.[cm]js$/,''),seconds=t=>Math.round((Date.now()-t)/1000)
const past=(()=>{try{return JSON.parse(fs.readFileSync(memory))}catch{return {took:{},failed:[]}}})()
const files=['unit','browser'].flatMap(d=>fs.readdirSync(join(__dirname,d)).filter(f=>/\.test\.[cm]js$/.test(f)).map(f=>({unit:d==='unit',file:join('tests',d,f),name:name(f)})))
const env={...process.env,NODE_PATH:[process.env.NODE_PATH,join(root,'node_modules')].filter(Boolean).join(process.platform==='win32'?';':':')}
const running=new Set()
// One node process: what it said, and whether it went well
const start=(args,more={})=>new Promise(done=>{
  const p=spawn(process.execPath,args,{cwd:root,env:{...env,...more}});let said='';running.add(p);for(const s of [p.stdout,p.stderr])s.on('data',d=>said+=d)
  p.on('close',code=>{running.delete(p);done({ok:code===0,said})})
})
// Files made with lib/app.cjs run case by case, side by side
async function jobs(){
  const list=[]
  await Promise.all(files.map(async f=>{
    const want=pick.filter(p=>p.split(':')[0]===f.name),part=want.map(p=>p.split(':')[1]).filter(Boolean);if(pick.length&&!want.length||flag('unit')&&!f.unit)return
    if(f.unit||!fs.readFileSync(join(root,f.file),'utf8').includes("lib/app.cjs')"))return void list.push(f)
    const {said}=await start([f.file],{LIST:'1'});let cases;try{cases=JSON.parse(said)}catch{throw Error(f.file+' does not start\n'+said)}
    // A file that only lends a few functions from the lib has no cases
    if(!cases.length)return void list.push(f)
    cases.forEach((c,i)=>{if(!part.length||part.some(q=>c.includes(q)))list.push({...f,name:`${f.name}: ${c}`,nth:String(i)})})
  }))
  return flag('failed')?list.filter(j=>past.failed.includes(j.name)):list
}
;(async()=>{
  fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out)
  let todo=await jobs();if(!todo.length)throw Error(flag('failed')?'Nothing failed the last time':'No such test')
  const total=todo.length,bad=[],again=[],shaky=[],took={...past.took}
  // Each worker keeps one browser for all its tests. Starting one takes about as long as a short test
  const {chromium}=require(require.resolve('playwright',{paths:env.NODE_PATH.split(process.platform==='win32'?';':':')})),servers=[]
  const browser=async i=>flag('show')?null:servers[i]??=await chromium.launchServer({channel:'msedge',headless:true})
  const write=()=>fs.writeFileSync(memory,JSON.stringify({took,failed:[...bad,...again.map(j=>j.name)]}))
  const under=new Set(),stop=setTimeout(()=>{for(const p of running)p.kill();const rest=[...new Set([...under,...again,...todo].map(j=>j.name))];bad.push(...rest);write();console.log('\nSTOPPED after five minutes. Not finished: '+rest.join(', ')+'\nGo on with these: npm test -- --failed');Promise.all(servers.filter(Boolean).map(s=>s.close())).finally(()=>process.exit(1))},limit)
  const run=async(j,i,second)=>{
    const server=j.unit||second?null:await browser(i),t=Date.now(),left=join(out,j.name.replace(/[^\w-]+/g,'-')),args=j.unit?[j.file]:['-r','./tests/lib/start.cjs',j.file,...j.name==='panes'?['short']:[]]
    under.add(j);const r=await start(args,{LEFT:left,...j.nth&&{CASE_INDEX:j.nth},...server&&{BROWSER:server.wsEndpoint()},...flag('show')&&{SHOW:'1'},...j.name.startsWith('home')&&{SOTOAN_FRESH:'1'}})
    under.delete(j);if(r.ok){took[j.name]=seconds(t);for(const f of fs.readdirSync(out))if(f.startsWith(basename(left)+'-'))fs.rmSync(join(out,f));console.log(`ok    ${j.name}  ${seconds(t)} s${second?', second try':''}`)}
    return r
  }
  // The longest first, so that none is left over at the end
  todo.sort((a,b)=>(took[b.name]??(b.unit?0:20))-(took[a.name]??(a.unit?0:20)))
  const quiet=todo.filter(j=>alone.includes(j.name));todo=todo.filter(j=>!quiet.includes(j))
  await Promise.all(Array.from({length:wide},async(_,i)=>{while(todo.length){const j=todo.shift();const r=await run(j,i);if(!r.ok){j.said=r.said.slice(-1200);again.push(j)}}}))
  for(const j of quiet){const r=await run(j,0);if(!r.ok){j.said=r.said.slice(-1200);again.push(j)}}
  while(again.length){const j=again[0],r=await run(j,0,true);again.shift();if(r.ok){shaky.push(j.name);console.log(`      The first try of ${j.name} said:\n${j.said}`)}else{bad.push(j.name);console.log(`FAIL  ${j.name}\n${r.said.slice(-2500)}`)}}
  clearTimeout(stop);write();await Promise.all(servers.filter(Boolean).map(s=>s.close()))
  if(shaky.length)console.log('\nPassed only on the second try: '+shaky.join(', '))
  console.log(`\n${total-bad.length} of ${total} passed in ${seconds(began)} s`+(bad.length?'. Failed: '+bad.join(', ')+'\nPictures and messages: test-results/. Only these again: npm test -- --failed':''));process.exit(bad.length?1:0)
})().catch(e=>{console.error(e.message);process.exit(1)})
