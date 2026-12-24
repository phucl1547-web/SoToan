// Waving in the air with another tool takes the pen again, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),p=await browser.newPage({viewport:{width:1280,height:820}}),errors=[],wait=ms=>p.waitForTimeout(ms),{mouse:M,keyboard:K}=p;p.on('pageerror',e=>errors.push(e.stack))
  const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
  const is=async(m,why)=>assert.equal(await p.evaluate(()=>[...document.querySelectorAll('nav [data-c].on')].map(b=>b.dataset.c).join()),m,why)
  // To and fro by `far` px, each way in about `ms`
  const wave=async({far=220,ms=60,ways=6,up=false}={})=>{await wait(300);await M.move(500,400);for(let i=0;i<ways;i++){const t=Date.now(),d=i%2?0:far;for(let k=1;k<=4;k++){const v=i%2?far*(1-k/4):d*k/4;await M.move(500+(up?0:v),400+(up?v:0));await wait(Math.max(0,ms*k/4-(Date.now()-t)))}}await wait(80)}
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await run('pen')
  for(const m of ['pan','select','erase','marker']){await run(m);await is(m);await wave({up:m==='erase'});await is('pen',m+' waved')}
  // The pen that was used last
  await run('fountain');await wave();await is('fountain','a pen stays');await run('erase');await wave();await is('fountain');await run('pen')
  // Not by crossing over once, slowly, in small movements, or with something held
  await run('select');await wave({ways:2});await is('select','there and back');await wave({ms:420,ways:5});await is('select','slowly');await wave({far:40,ways:12});await is('select','small')
  await run('pan');await M.move(500,400);await M.down();await wave();await M.up();await is('pan','pressed');await K.down('Shift');await wave();await K.up('Shift');await is('pan','key held')
  await run('pen');await K.down('h');await wait(20);await wave();await is('pan','H is held');await K.up('h');await is('pen')
  // Off, and still off the next time
  await run('cat-touch');await p.locator('#setup [data-c=waveBack]').click();await K.press('Escape');await run('select');await wave();await is('select','off');await wait(300);await p.reload();await ready();await run('select');await wave();await is('select','off after opening again')
  assert.deepEqual(errors,[]);await browser.close();console.log('wave ok')
})().catch(e=>{console.error(e);process.exit(1)})
