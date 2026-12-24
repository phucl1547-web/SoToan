// The start on the shelf and the way back to the work, the page of settings, the buttons that are shown, and the bars that
// dissolve below the pen. In Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),url=pathToFileURL(resolve('app/index.html')).href,errors=[]
  const c=await browser.newContext({viewport:{width:1280,height:820}});let p
  // A new start of the app: another window with the same data
  const start=async()=>{if(p)await p.close();p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));await p.goto(url);await ready()}
  const wait=t=>p.waitForTimeout(t),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),seen=q=>p.locator(q).first().isVisible(),names=()=>p.locator('.tab .name').allInnerTexts(),line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:8});await p.mouse.up()}
  const strokes=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return Object.fromEntries(b.filter(b=>b.pages).map(b=>[b.title,b.pages.reduce((n,g)=>n+g.objs.length,0)]))})
  const make=async n=>{await p.click('#openTab');await p.click('#pop [data-c=newBoard]');await p.fill('#name',n);await p.click('#ok');await wait(500);await ready()}
  try{
    await start();await p.waitForSelector('#shelf .item');assert.equal(await p.locator('#shelf .book').count(),1);await p.click('#shelf .resume');assert(!await seen('#shelf'));await make('A');await make('B');await line(500,300,640,330);await wait(900);await ready()
    // Two side by side: the shelf comes first, and going on brings back tabs and halves
    await p.keyboard.press('Meta+Backslash');await p.keyboard.press('Control+Backslash').catch(()=>{});await wait(400);if(!await seen('#pane')){await p.locator('#pop [data-c^=beside-]',{hasText:/^A/}).click()}await p.waitForSelector('#pane');await wait(1200);const open=await names()
    await start();await p.waitForSelector('#shelf .item');assert(!await p.locator('#pane').count(),'the halves wait');assert.match(await p.locator('.resume').innerText(),/ \| .*3 tab/);await p.keyboard.press('b');assert(await seen('#shelf'))
    await p.click('#shelf .resume');await p.waitForSelector('#pane');await wait(900);assert.deepEqual(await names(),open);assert(!await seen('#shelf'))
    // Asked for in the other half, the page of settings is still that of the whole window, and what is set there holds in both
    const half=()=>p.frames().find(f=>f!==p.mainFrame()),kept=k=>half().evaluate(k=>JSON.parse(localStorage.getItem('so-toan:pen:v1')||'{}')[k],k);await half().evaluate(()=>{const b=document.createElement('button');b.dataset.c='settings';document.body.append(b);b.click();b.remove()});await p.waitForSelector('#setup #strength');assert(!await half().locator('#setup').isVisible());await p.click('#setup [data-c=predict]');assert.equal(await kept('foresee'),false);await p.click('#setup [data-c=predict]');await p.keyboard.press('Escape')
    // Loading the page again is no new start. Closed on the shelf, nothing is forgotten
    await p.reload();await ready();await wait(500);assert(!await seen('#shelf'));await start();await start();await p.keyboard.press('Escape');await p.waitForSelector('#pane');assert.deepEqual(await names(),open)
    // A book from the shelf opens itself, the tabs are still there
    await start();await p.locator('#shelf .item',{hasText:'Sổ tay'}).locator('.face').click();await wait(700);assert(!await seen('#shelf')&&!await seen('#pane'));assert.match(await p.locator('.tab.on').innerText(),/Sổ tay/);assert.equal((await names()).length,3)
    assert.equal((await strokes()).B,1);console.log('start ok')
    // ---- Settings
    assert(!await seen('#bar [data-c=laser]')&&!await seen('#actions [data-c=import]')&&await seen('#bar [data-c=formula]'));const at=await p.evaluate(()=>['#shelves','#gear','#plain'].map(q=>document.querySelector(q).getBoundingClientRect().x));assert(at[0]<at[1]&&at[1]<at[2]&&at[0]>1100,'top right, side by side')
    await p.click('#bar [data-c=more]');await p.click('#pop [data-c=laser]');await p.keyboard.press('b')
    await p.click('#gear');for(const k of ['general','look','bar','pen','steady','force','touch','keys']){await p.click(`[data-c=cat-${k}]`);assert(await p.locator('.fields').evaluate(e=>e.scrollWidth<=e.clientWidth&&e.innerText.length>40),k)}
    await p.click('[data-c=cat-bar]');await p.click('[data-full=laser]');await p.click('[data-full=text]');await p.keyboard.press('e');await p.keyboard.press('Escape');assert(!await seen('#setup'));assert(await seen('#bar [data-c=laser]')&&!await seen('#bar [data-c=text]'));assert.equal(await p.locator('nav .on').getAttribute('data-c'),'pen','keys do nothing behind it')
    await p.keyboard.press(process.platform==='darwin'?'Meta+Comma':'Control+Comma');assert(await seen('#setup'));await p.click('[data-c=cat-general]');await p.click('[data-start=last]');await p.click('[data-view=simple]');assert(await p.evaluate(()=>document.body.classList.contains('simple')));await p.mouse.click(8,800);assert(!await seen('#setup'),'a press beside it closes it')
    await start();await wait(400);assert(!await seen('#shelf'),'starts with the work');await p.click('#gear');await p.click('[data-c=cat-general]');await p.click('[data-start=shelf]');await p.click('[data-c=cat-bar]');await p.click('#setup [data-side=right]');assert.equal(await p.locator('#float').getAttribute('data-side'),'right');await p.click('#setup [data-side=left]')
    // Moving a slider or picking a colour leaves the icons on the floating bar
    const bare=()=>p.evaluate(()=>[...document.querySelectorAll('#float .strip button')].filter(b=>!b.querySelector('svg')).map(b=>b.dataset.c||'grip')),slide=(q,v)=>p.locator(q).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v)
    assert.deepEqual(await bare(),[]);for(const v of ['20','95','70']){await slide('#clear',v);assert.deepEqual(await bare(),[],'icons at '+v)}assert.equal(await p.locator('#float').evaluate(e=>e.style.getPropertyValue('--clear')),'0.7')
    await p.click('#setup [data-kind=case]');const own=await bare();await slide('#dye','#336699');assert.deepEqual(await bare(),own,'icons on the case');await p.click('#setup [data-kind=glass]');assert.deepEqual(await bare(),[]);await p.click('[data-c=setupClose]')
    console.log('settings ok')
    // ---- The bar dissolves below the pen, and one can write on there
    await p.locator('.tab .name',{hasText:/^A$/}).click();await wait(500);if(await seen('#pane')){await p.click('#splitView');await wait(600)}
    await p.keyboard.press('b');const b=await p.locator('#float .strip').boundingBox(),shown=()=>p.locator('#float .strip').evaluate(e=>+getComputedStyle(e).opacity),x=b.x+b.width/2,y=b.y+b.height/2,n=Object.values(await strokes()).reduce((a,b)=>a+b),total=async()=>{await wait(700);await ready();return Object.values(await strokes()).reduce((a,b)=>a+b)}
    await line(b.x+400,y,b.x+250,y);assert.equal(await shown(),1,'far away it stays')
    await p.mouse.move(x+200,y);await p.mouse.down();await p.mouse.move(x,y,{steps:8});await wait(450);assert.equal(await shown(),0);await p.mouse.up();await line(x-10,y+30,x+20,y+60);await wait(300);assert.equal(await shown(),0,'while one writes there')
    await wait(1800);assert.equal(await shown(),1,'back');assert.equal(await total(),n+3);await p.locator('#float [data-c=erase]').click();assert.equal(await p.locator('#float .on').getAttribute('data-c'),'erase');assert.equal(await total(),n+3)
    // Switched off it stays
    await p.keyboard.press('b');await p.click('#gear');await p.click('[data-c=cat-general]');await p.click('[data-c=melt]');await p.keyboard.press('Escape');await p.mouse.move(x+200,y+90);await p.mouse.down();await p.mouse.move(x,y+90,{steps:8});await wait(450);assert.equal(await shown(),1);await p.mouse.up();console.log('dissolving ok')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
