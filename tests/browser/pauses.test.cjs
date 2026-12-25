// The log of pauses: what stood still is there afterwards, without anything of what was written
const {test,assert}=require('../lib/app.cjs')
test('a pause is recorded with its tool, kept over a new start, and cleared',{prepare:()=>localStorage.setItem('so-toan:app:v1',JSON.stringify({start:'last'}))},async({p,run,wait,start})=>{
  const log=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('so-toan:pauses:v1')||'[]')),hold=ms=>p.evaluate(ms=>new Promise(ok=>setTimeout(()=>{for(const t=performance.now();performance.now()-t<ms;);requestAnimationFrame(()=>setTimeout(ok))})),ms)
  await wait(4200);await run('marker');await hold(40);await hold(260);await wait(3400)
  const q=await log();assert.equal(q.length,1,JSON.stringify(q));assert(q[0].took>=250&&q[0].took<900);assert.equal(q[0].tool,'marker');assert.equal(q[0].after,'marker')
  assert(!Object.keys(q[0]).some(k=>/^(title|text|pts|name|objs)$/.test(k)),'nothing of the notebook')
  await start();await run('cat-general');assert.match(await p.locator('#stalls').innerText(),/Đã ghi 1 lần/)
  await p.locator('[data-stalls=clear]').click();assert.match(await p.locator('#stalls').innerText(),/Chưa ghi/);await wait(100);assert.deepEqual(await log(),[])
})
