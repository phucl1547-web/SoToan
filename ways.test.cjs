// Small ways about: from writing on a PDF to reading it and back, a closed tab that returns, hints that stop, and ink under
// the pen at once after the window was divided
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{paper}=require('./readtab.test.cjs')
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true}),errors=[];try{
  const p=await b.newPage({viewport:{width:1300,height:800},reducedMotion:'reduce'});p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),tab=()=>p.locator('.tab.on .name').innerText(),count=()=>p.locator('.tab').count(),toast=()=>p.locator('#toast').isVisible()
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(700);await run('fit')
  // Written on: read it at the same page, and back
  {const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles({name:'Dai so.pdf',mimeType:'application/pdf',buffer:await paper(9)})}
  await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===9);await wait(900);await p.evaluate(()=>document.querySelector('#pages [data-c=p4]').click());await wait(700)
  const q=await p.locator('#paper').boundingBox();await p.mouse.move(q.x+200,Math.max(q.y,100)+200);await p.mouse.down();await p.mouse.move(q.x+400,Math.max(q.y,100)+240,{steps:8});await p.mouse.up();await wait(900)
  await p.click('#bar [data-c=readPdf]');await p.locator('.slide').first().waitFor();await wait(700);assert.equal(await p.locator('.slide').count(),9);assert(!await p.locator('#stage').isVisible());assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.slide')].findIndex(e=>e.classList.contains('active'))),4);assert.equal(await count(),3)
  await p.click('[data-c=refWrite]');await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===9);await wait(500);assert.equal(await tab(),'Dai so');assert(!await p.locator('[data-c=undo]').first().isDisabled(),'the ink is there')
  // The second time it is the same tab
  await p.click('#bar [data-c=readPdf]');await p.locator('.slide').first().waitFor();await wait(500);assert.equal(await count(),3)
  // A closed tab
  await p.keyboard.press('Control+w');await wait(700);assert.equal(await count(),2);await p.keyboard.press('Control+Shift+T');await wait(900);assert.equal(await count(),3);assert.equal(await tab(),'Dai so · Đọc');await p.keyboard.press('Control+Shift+T');await wait(300);assert.equal(await count(),3)
  // The hint is told twice; a menu takes away what is still said
  await run('new');await wait(200);await p.click('#ok');await wait(600);for(const seen of [true,true,false]){await p.evaluate(()=>document.querySelector('#toast').hidden=true);await run('select');await wait(60);assert.equal(await toast(),seen);await run('pen')}
  // Two halves, and a stroke straight away: it begins where the pen came down
  const other=p.locator('.tab:not(.on)').first(),at=await other.getAttribute('data-id');await run('beside-'+at);await p.waitForSelector('#pane',{state:'attached'})
  const off=await p.evaluate(async()=>{
    const stage=document.querySelector('#stage'),s=stage.getBoundingClientRect(),paper=()=>document.querySelector('#paper').getBoundingClientRect()
    // The same as a change of the room that nothing has told the app of yet
    document.querySelector('#writing').style.paddingRight='40px'
    const x=s.left+s.width/2,y=s.top+s.height/2,ev=(t,b)=>stage.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,button:0,buttons:b,pointerType:'mouse',bubbles:true,isPrimary:true}))
    try{ev('pointerdown',1)}catch{}const a=paper();await new Promise(r=>setTimeout(r,300));const c=paper();ev('pointerup',0);document.querySelector('#writing').style.paddingRight='';return [a.width-c.width,a.left-c.left]
  });assert(off.every(v=>Math.abs(v)<1.1),'the paper had its size at the first touch '+off)
  // The plate under the tool in the hand follows the bar when the window gets narrower
  await run('splitView');await wait(900);await run('pen');for(const w of [900,1300]){await p.setViewportSize({width:w,height:800});await wait(400);const d=await p.evaluate(()=>{const c=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2},on=document.querySelector('#bar [data-c=pen]'),m=[...document.querySelectorAll('nav *')].find(e=>!e.dataset.c&&!e.closest('button')&&getComputedStyle(e).position==='absolute'&&e.offsetWidth>20&&e.offsetWidth<60);return m?c(m)-c(on):null});assert(d!==null&&Math.abs(d)<2,w+' plate off by '+d)}
  assert.deepEqual(errors,[]);console.log('Passed the small ways')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
