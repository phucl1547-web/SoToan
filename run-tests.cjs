// npm test: every test file, a few at a time, in at most five minutes. `node run-tests.cjs split tabs` runs only those.
// One by itself is run the same way: its start is prepared by tests-start.cjs.
// A browser test that fails while others keep the machine busy gets one more try by itself. If it passes then, that is
// said at the end, not hidden.
const {spawn}=require('child_process'),fs=require('fs'),limit=300000,began=Date.now(),pick=process.argv.slice(2)
const files=fs.readdirSync(__dirname).filter(f=>/\.test\.[cm]js$/.test(f)&&f!=='mac.test.cjs').concat('check.cjs')
// The longest first, so that none is left over at the end. The time it takes a stroke to appear needs a quiet machine
const long=['split','panes','select','hold','wheel','simple','far','ground','figures','board','boardpdf','beside','orient'],alone=['latency']
const name=f=>f.replace(/\.(test\.)?[cm]js$/,''),rank=f=>{const i=long.indexOf(name(f));return f.endsWith('.mjs')?99:i<0?50:i}
let jobs=files.filter(f=>!pick.length||pick.includes(name(f))).sort((a,b)=>rank(a)-rank(b));if(!jobs.length)throw Error('No such test')
const args=f=>f==='panes.test.cjs'?[f,'short']:[f],running=new Set(),again=[],bad=[],shaky=[]
const run=f=>new Promise(done=>{
  const t=Date.now(),p=spawn(process.execPath,['-r','./tests-start.cjs',...args(f)],{cwd:__dirname,env:{...process.env,...f==='home.test.cjs'&&{SOTOAN_FRESH:'1'}}});let out='';running.add(p);for(const s of [p.stdout,p.stderr])s.on('data',d=>out+=d)
  p.on('close',code=>{running.delete(p);done({f,ok:code===0,out,s:Math.round((Date.now()-t)/1000)})})
})
const stop=setTimeout(()=>{for(const p of running)p.kill();console.log('\nSTOPPED after five minutes. Not finished: '+[...jobs,...again].join(' '));process.exit(1)},limit)
;(async()=>{
  const quiet=jobs.filter(f=>alone.includes(name(f))),total=jobs.length;jobs=jobs.filter(f=>!quiet.includes(f))
  await Promise.all([0,1,2,3].map(async()=>{while(jobs.length){const r=await run(jobs.shift());if(r.ok)console.log(`ok    ${r.f}  ${r.s} s`);else again.push(r.f)}}))
  for(const f of quiet){const r=await run(f);if(r.ok)console.log(`ok    ${f}  ${r.s} s`);else again.push(f)}
  while(again.length){const f=again[0],r=await run(f);again.shift();if(r.ok){shaky.push(f);console.log(`ok    ${f}  ${r.s} s, second try`)}else{bad.push(f);console.log(`FAIL  ${f}\n${r.out.slice(-1500)}`)}}
  clearTimeout(stop)
  if(shaky.length)console.log('\nPassed only on the second try: '+shaky.join(' '))
  console.log(`\n${total-bad.length} of ${total} passed in ${Math.round((Date.now()-began)/1000)} s`+(bad.length?'. Failed: '+bad.join(' '):''));process.exit(bad.length?1:0)
})()
