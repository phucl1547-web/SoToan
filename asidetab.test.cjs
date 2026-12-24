// Beside a PDF that is only read: another tab that has no partner yet, or else a new notebook, board or PDF
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{paper}=require('./readtab.test.cjs'),shot=process.argv[2]
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true}),errors=[];try{
  for(const kind of ['sideNew','sideBoard','sidePdf']){
    const c=await b.newContext({viewport:{width:1400,height:850},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(kind+' '+e.message))
    const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    const open=async(id,name,n)=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),id==='import'?run(id):p.click(`#pop [data-c=${id}]`)]);await f.setFiles({name,mimeType:'application/pdf',buffer:await paper(n)});await p.click('.ways [data-way=read]')}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(600);await p.evaluate(()=>{const k='so-toan:app:v1';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),pdf:'ask'}))});await p.reload();await wait(700)
    await open('import','Mot.pdf',6);await p.locator('.slide').first().waitFor();await wait(500)
    // One free tab: it is offered, and nothing else
    await p.click('#splitView');assert.equal(await p.locator('#pop .book').count(),1);assert.equal(await p.locator('#pop [data-c^=side],#pop [data-c=besidePdf]').count(),0);await p.keyboard.press('Escape')
    // None: a new one is made beside it
    await p.locator('.tab:not(.on) [data-c^=shut]').first().click();await wait(500);assert.equal(await p.locator('.tab').count(),1)
    await p.click('#splitView');assert.equal(await p.locator('#pop [data-c^=side]').count(),3);if(shot&&kind==='sideNew')await p.screenshot({path:shot+'-ask.png'})
    if(kind==='sidePdf')await open(kind,'Hai.pdf',4);else await p.click(`#pop [data-c=${kind}]`)
    await p.waitForSelector('#pane');await wait(1600);assert.equal(await p.locator('.tab').count(),2);assert.equal(await p.locator('.slide').count(),6,'the first PDF stays');const f=p.frames().find(f=>f!==p.mainFrame())
    if(kind==='sidePdf')assert.equal(await f.locator('.slide').count(),4);else{assert(await f.locator('#stage').isVisible());assert.equal(await f.evaluate(()=>document.body.classList.contains('board')),kind==='sideBoard')}
    if(shot)await p.screenshot({path:`${shot}-${kind}.png`})
    // A third tab is on its own; the two that are together are not offered to it
    if(kind==='sidePdf'){await open('import','Ba.pdf',3);await wait(1500);assert.equal(await p.locator('.tab').count(),3);await p.click('#splitView');assert.equal(await p.locator('#pop .book').count(),0);assert.equal(await p.locator('#pop [data-c^=side]').count(),3)}
    // Closed again, also after a new start
    else{await wait(800);await p.reload();await wait(1800);assert.equal(await p.locator('#pane').count(),1);await p.click('#splitView');await wait(700);assert.equal(await p.locator('#pane').count(),0);assert.equal(await p.locator('.tab').count(),2)}
    await c.close()
  }
  assert.deepEqual(errors,[]);console.log('Passed a new tab beside a PDF')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
