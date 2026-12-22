// Two notebooks side by side: opened by dragging a tab, both written in, never one book in both, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),c=await browser.newContext({viewport:{width:1300,height:800},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
  const wait=ms=>p.waitForTimeout(ms),ready=async()=>{await wait(430);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))},K=p.keyboard,snap=n=>shot&&p.screenshot({path:shot+n+'.png'})
  const pane=()=>p.frames().find(f=>f.url().includes('pane=')),two=async()=>{await p.waitForSelector('#pane');for(let i=0;i<60;i++){if(await pane()?.evaluate(()=>document.querySelector('#status').innerText.includes('✓')).catch(()=>false))break;await wait(100)}await wait(200)}
  const ids=()=>p.evaluate(()=>[...document.querySelectorAll('.tab')].map(t=>t.dataset.id)),where=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.tab')].filter(t=>t.dataset.side).map(t=>[t.dataset.side,t.innerText.trim()])))
  const objs=id=>p.evaluate(async id=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(id).onsuccess=e=>r(e.target.result));db.close();return b.pages[b.index].objs},id)
  const line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:8});await p.mouse.up()}
  const drag=async(i,x,y,drop=true)=>{const t=await p.locator('.tab').nth(i).boundingBox();await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move((t.x+x)/2,200,{steps:4});await p.mouse.move(x,y,{steps:5});await wait(60);if(drop)await p.mouse.up()}
  const make=async name=>{await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name',name);await p.click('#ok');await ready()}
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
  // One book alone cannot be split
  await drag(0,1000,400,false);assert(!await p.locator('#zone').isVisible());await p.mouse.up();await p.click('#twin');await wait(200);assert.equal(await p.locator('#pane').count(),0)
  await make('Hai');await make('Ba');const [a,b,t]=await ids(),n=(await objs(a)).length
  // Let go in the strip again it is only moved
  await drag(0,1000,400,false);assert(await p.locator('#zone').isVisible());assert.equal(await p.locator('#carried').innerText(),'Sổ tay Toán học');await snap('-zone');await p.mouse.move(60,15,{steps:4});assert(!await p.locator('#zone').isVisible());await p.mouse.up();assert.equal(await p.locator('#pane').count(),0);assert.deepEqual(await ids(),[a,b,t])
  // Dropped on the right half
  await drag(0,1000,400);await two();assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});await snap('-two')
  const f=await p.locator('#pane').boundingBox();assert(Math.abs(f.x-655)<12&&f.x+f.width>1298&&f.y<40,JSON.stringify(f));assert(await p.locator('#float').isVisible());assert(!await pane().locator('#float').isVisible(),'one bar')
  // Written in at once, both of them, and the bar goes along
  await line(900,560,1100,600);await wait(250);assert(await pane().locator('#float').isVisible());assert(!await p.locator('#float').isVisible());await ready();await wait(400);assert.equal((await objs(a)).length,n+1,'right');assert.equal((await objs(t)).length,0)
  await line(250,400,450,430);await ready();assert.equal((await objs(t)).length,1,'left');assert.equal((await objs(a)).length,n+1);assert(await p.locator('#float').isVisible());assert(!await pane().locator('#float').isVisible())
  // Undo is about the half in use
  await K.press('Control+z');await ready();assert.equal((await objs(t)).length,0);assert.equal((await objs(a)).length,n+1);await K.press('Control+y');await ready()
  // The same pen and colour in both
  await p.locator('#float [data-c=pen]').click();await p.click('#dock [data-c="#dc473e"]');await wait(150);await line(900,640,1100,660);await wait(700);let l=(await objs(a)).at(-1);assert.equal(l.color,'#dc473e');await K.press('m');await wait(100);await line(250,500,450,500);await ready();l=(await objs(t)).at(-1);assert.equal(l.marker,true,'the tool chosen there');await K.press('b');await wait(100)
  // The tab of the other half goes there instead of opening the book again
  await p.locator('.tab').nth(0).locator('.name').click();await wait(200);assert(await pane().locator('#float').isVisible());assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'})
  // Another tab opens in the half in use, and the book that was there may then be opened on the left, with all that was written
  await p.locator('.tab').nth(1).locator('.name').click();await two();await wait(300);assert.deepEqual(await where(),{left:'Ba',right:'Hai'});await line(900,500,1100,500);await wait(700);assert.equal((await objs(b)).length,1)
  await p.mouse.click(300,650);await ready();await p.locator('.tab').nth(0).locator('.name').click();await ready();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Hai'});const m=(await objs(a)).length;await line(200,600,400,600);await ready();assert.equal((await objs(a)).length,m+1,'nothing written there is lost');assert.equal(m,n+2)
  // Ctrl + Tab from the frame, too
  await line(900,550,1100,550);await wait(600);await K.press('Control+Tab');await two();await wait(300);assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'})
  // The sides change places
  await drag(2,200,400);await wait(250);assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});assert((await p.locator('#pane').boundingBox()).x<5);await drag(2,1000,400);await wait(250);assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'})
  // The line between them
  const d=await p.locator('#divide').boundingBox();await p.mouse.move(d.x+5,400);await p.mouse.down();await p.mouse.move(860,400,{steps:6});await p.mouse.up();await wait(300);assert(Math.abs((await p.locator('#pane').boundingBox()).x-865)<8)
  // Closed and opened again, all is as it was
  await p.reload();await ready();await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'});assert(Math.abs((await p.locator('#pane').boundingBox()).x-865)<8)
  // Renamed from the shelf while it is open there
  await p.keyboard.press('Escape');await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=shelf]');await wait(400);await p.locator(`[data-c="bk-menu-${t}"]`).click();await p.locator(`[data-c="bk-name-${t}"]`).click();await p.fill('#name','Ba mới');await p.click('#ok');await wait(900);await p.keyboard.press('Escape');assert.equal((await where()).right,'Ba mới')
  await line(1000,500,1200,520);await wait(800);assert.equal(await p.evaluate(async id=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(id).onsuccess=e=>r(e.target.result));db.close();return b.title},t),'Ba mới','the name stays')
  // Closing its tab ends the split, right after writing, and saves
  const k=(await objs(t)).length;await line(1000,380,1200,400);await p.locator('.tab').nth(2).locator('.shut').click();await p.waitForFunction(()=>!document.querySelector('#pane'));await ready();assert.equal((await objs(t)).length,k+1,'saved before it went');assert.equal((await ids()).length,2);assert(await p.locator('header').isVisible(),'the full view is back');assert(!await p.locator('#divide').isVisible())
  // The button does the same, there and back
  await p.click('#twin');await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Hai'});await p.click('#twin');await p.waitForFunction(()=>!document.querySelector('#pane'));await p.reload();await ready();await wait(400);assert.equal(await p.locator('#pane').count(),0,'stays closed')
  // The book in use, dragged itself: it stays on that side and its neighbour comes beside it
  await drag(0,200,400);await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Hai'})
  assert.deepEqual(errors,[]);await browser.close();console.log('split ok')
})().catch(e=>{console.error(e);process.exit(1)})
