// Axes are put in bare and named after the exercise, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const c=await browser.newContext({viewport:{width:1300,height:900},acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000)
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const wait=ms=>p.waitForTimeout(ms),ready=async()=>{await wait(430);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))}
    const click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click(),snap=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png'})}
    const read=async()=>{await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),q=k=>new Promise(r=>{const g=db.transaction('books').objectStore('books')[k]();g.onsuccess=()=>r(g.result)});const v=await q('getAll');db.close();return v.filter(b=>b.pages).flatMap(b=>b.pages.flatMap(x=>x.objs||[])).filter(o=>o.type==='axes')})}
    const field=i=>p.locator(`[data-axis="${i}"]`),fields=()=>Promise.all([0,1,2].map(i=>field(i).inputValue()))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await p.click('#openTab');await p.click('#pop [data-c=new]');if(await p.locator('#name').isVisible().catch(()=>false)){await p.fill('#name','Truc');await p.click('#ok')}await ready()
    const start=(await read()).length
    await click('shapes');await click('two');await wait(200);await snap('menu');await click('shape-axes');let all=await read(),o=all.at(-1);assert.equal(all.length,start+1);assert.deepEqual(o.tags,['','',''])
    assert.equal(await p.locator('#dock [data-c=labels]').count(),0,'no names, nothing to hide');assert.match(await p.locator('#tip').innerText(),/Tên trục/);await snap('bare')
    // One press fills in the usual names, and each can be changed
    await click('geoNames');assert.deepEqual(await fields(),['','','']);await p.locator('[data-pair]').filter({hasText:'Otv'}).click();assert.deepEqual(await fields(),['t','v','O']);await field(1).fill('v (m/s)');await snap('dialog');await p.click('#ok');o=(await read()).at(-1);assert.deepEqual(o.tags,['t','v (m/s)','O']);await snap('named')
    await p.keyboard.press('Control+z');assert.deepEqual((await read()).at(-1).tags,['','','']);await p.keyboard.press('Control+y');assert.deepEqual((await read()).at(-1).tags,['t','v (m/s)','O'])
    // Changing one's mind keeps what was there
    const again=async()=>{const b=await p.locator('#live').boundingBox(),k=b.width/1000;await p.keyboard.press('Escape');await click('select');await p.mouse.click(b.x+(o.x+o.w*.3)*k,b.y+(o.y+o.h/2)*k)}
    await again();await click('geoNames');assert.deepEqual(await fields(),['t','v (m/s)','O']);await field(0).fill('<b>');await p.click('#cancel');assert.deepEqual((await read()).at(-1).tags,['t','v (m/s)','O'])
    await click('geoNames');await field(0).fill('<b>&"');await p.click('#ok');assert.equal((await read()).at(-1).tags[0],'<b>&"');await click('geoNames');assert.equal(await field(0).inputValue(),'<b>&"');await p.fill('[data-axis="0"]','thời gian t (giây) dài');assert((await field(0).inputValue()).length<=16);await p.click('#ok')
    await click('labels');assert.equal((await read()).at(-1).labels,false);await click('labels');assert.equal((await read()).at(-1).labels,true);await snap('long')
    // To a file and back
    const d=p.waitForEvent('download');await p.keyboard.press('Control+s');const file=await (await d).path(),name='truc.sotoan',buffer=require('fs').readFileSync(file),ch=p.waitForEvent('filechooser');await p.keyboard.press('Control+o');await (await ch).setFiles({name,mimeType:'application/octet-stream',buffer});await wait(900);all=await read();assert.equal(all.filter(q=>q.tags?.[1]==='v (m/s)').length,2,'opened from a file')
    // Axes of an old notebook still say x, y and O, and can be renamed too
    await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),tx=db.transaction('books','readwrite'),s=tx.objectStore('books'),v=await new Promise(r=>s.getAll().onsuccess=e=>r(e.target.result));for(const b of v)if(b.pages)for(const q of b.pages)for(const o of q.objs||[])if(o.type==='axes'){delete o.tags;o.names=['O'];o.labels=true}for(const b of v)if(b.pages)s.put(b,b.id);await new Promise(r=>tx.oncomplete=r);db.close()})
    await p.reload();await ready();await wait(400);await again();await snap('old');await click('geoNames');assert.deepEqual(await fields(),['x','y','O']);await field(0).fill('u');await p.click('#ok');assert((await read()).some(q=>q.tags?.join()==='u,y,O'));await snap('renamed')
    assert.deepEqual(errors,[]);console.log('Passed the names of axes')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
