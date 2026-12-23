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
  const tab=id=>p.locator(`.tab[data-id="${id}"]`)
  const drag=async(i,x,y,drop=true)=>{const t=await (typeof i==='string'?tab(i):p.locator('.tab').nth(i)).boundingBox();await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move((t.x+x)/2,200,{steps:4});await p.mouse.move(x,y,{steps:5});await wait(60);if(drop)await p.mouse.up()}
  const make=async name=>{await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name',name);await p.click('#ok');await ready()}
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
  // One book alone: a new one comes beside it, and after that the one read last
  {
    const c2=await browser.newContext({viewport:{width:1300,height:850}}),q=await c2.newPage();q.setDefaultTimeout(9000);await q.goto(pathToFileURL(resolve('app/index.html')).href);await q.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    const pull=async()=>{const t=await q.locator('.tab').first().boundingBox();await q.mouse.move(t.x+50,t.y+14);await q.mouse.down();await q.mouse.move(700,200,{steps:4});await q.mouse.move(1000,400,{steps:5});await wait(60);assert(await q.locator('#zone').isVisible());await q.mouse.up();await q.waitForFunction(()=>document.querySelector('#pane')&&document.querySelectorAll('.tab.pair').length===2);await wait(500)}
    await pull();assert.deepEqual(await q.locator('.tab').allInnerTexts(),['Sổ mới','Sổ tay Toán học'])
    const shut=q.locator('.tab',{hasText:'Sổ mới'}).locator('button').last();await shut.click();await q.waitForFunction(()=>!document.querySelector('#pane')&&document.querySelectorAll('.tab').length===1);await wait(300)
    await pull();assert.equal((await q.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),n=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return n})).length,2);await c2.close()
  }
  await make('Hai');await make('Ba');const [a,b,t]=await ids(),n=(await objs(a)).length
  // Let go in the strip again it is only moved
  await drag(0,1000,400,false);assert(await p.locator('#zone').isVisible());assert.equal(await p.locator('#carried').innerText(),'Sổ tay Toán học');await snap('-zone');await p.mouse.move(60,15,{steps:4});assert(!await p.locator('#zone').isVisible());await p.mouse.up();assert.equal(await p.locator('#pane').count(),0);assert.deepEqual(await ids(),[a,b,t])
  // Dropped on the right half
  await drag(0,1000,400);await two();assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});await snap('-two')
  // The two share one tab, joined without a gap, in the order in which they stand
  const joined=async(l,r)=>{const [u,v]=[await tab(l).boundingBox(),await tab(r).boundingBox()];assert(Math.abs(u.x+u.width-v.x)<1.5,`joined: ${u.x+u.width} ${v.x}`);assert.equal(await p.locator('.tab.pair').count(),2)};await joined(t,a);assert.deepEqual(await ids(),[b,t,a])
  const f=await p.locator('#pane').boundingBox();assert(Math.abs(f.x-655)<12&&f.x+f.width>1298&&f.y<40,JSON.stringify(f));assert(await p.locator('#float').isVisible());assert(!await pane().locator('#float').isVisible(),'one bar')
  // The line between them passes below the tabs, wherever it stands
  {const d=await p.locator('#divide').boundingBox();for(const [q,name] of [['.tab','tab'],['#openTab','plus']])for(const b of await p.locator(q).all()){const r=await b.boundingBox();if(r.x>d.x+d.width||r.x+r.width<d.x)continue;assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).closest('#tabs,#divide')?.id,[Math.max(r.x,d.x)+2,r.y+r.height/2]),'tabs',name)}
    await p.mouse.move(d.x+5,500);await p.mouse.down();await p.mouse.move(420,500,{steps:5});await p.mouse.up();await wait(200);const e=await p.locator('#divide').boundingBox();assert.equal(await p.evaluate(x=>document.elementFromPoint(x,18).closest('#tabs,#divide')?.id,e.x+5),'tabs','over the line');await snap('-line');await p.locator('#divide').dblclick();await wait(200)}
  // Written in at once, both of them, and the bar goes along
  await line(900,560,1100,600);await wait(250);assert(await pane().locator('#float').isVisible());assert(!await p.locator('#float').isVisible());await ready();await wait(400);assert.equal((await objs(a)).length,n+1,'right');assert.equal((await objs(t)).length,0)
  await line(250,400,450,430);await ready();assert.equal((await objs(t)).length,1,'left');assert.equal((await objs(a)).length,n+1);assert(await p.locator('#float').isVisible());assert(!await pane().locator('#float').isVisible())
  // The ink lies under the pen in both halves, also with low latency, and after the line between them has moved
  {
    const send=await c.newCDPSession(p),at=async(x0,y0,n)=>{const e=(type,x,y,buttons)=>send.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons,clickCount:1,pointerType:'pen',force:.5});await e('mousePressed',x0,y0,1);for(let i=1;i<=12;i++){const all=[];for(let j=1;j<=5;j++)all.push(e('mouseMoved',x0+(i*5+j-5)*2,y0+(i*5+j-5)*.5,1));await Promise.all(all);await wait(12)}await e('mouseReleased',x0+120,y0+30,0);await ready();await wait(400)}
    const exact=async(id,x,y,w)=>{const was=(await objs(id)).length;await at(x,y);const l=await objs(id);assert.equal(l.length,was+1);const f=w.host?p:pane(),r=await f.evaluate(()=>{const b=document.querySelector('#paper').getBoundingClientRect();return [b.left,b.top,b.width/1000]}),o=w.host?{x:0,y:0}:await p.locator('#pane').boundingBox(),pts=l.at(-1).pts,xs=pts.map(q=>o.x+r[0]+q[0]*r[2]),ys=pts.map(q=>o.y+r[1]+q[1]*r[2]);for(const [n,v,want] of [['left',Math.min(...xs),x],['right',Math.max(...xs),x+120],['top',Math.min(...ys),y],['bottom',Math.max(...ys),y+30]])assert(Math.abs(v-want)<3.5,`${w.tag} ${n}: ${v} ≠ ${want}`)
      await K.press('Control+z');await ready();await wait(300);assert.equal((await objs(id)).length,was)}
    const all=async tag=>{const x=(await p.locator('#pane').boundingBox()).x;await exact(a,x+170,480,{tag:tag+' frame'});await exact(t,x>100?250:x+(await p.locator('#pane').boundingBox()).width+170,480,{tag:tag+' window',host:true})}
    await all('plain');await p.mouse.click(300,700);await K.press('Control+z');await p.locator('#float [data-c=pen]').click();await p.click('#dock [data-c=settings]');await p.click('#pop [data-c=fast]');await K.press('Escape');await wait(200);await all('fast')
    await p.locator('.tab.pair.aside').locator('.name').hover();{const u=await tab(a).boundingBox();await p.mouse.move(u.x+50,u.y+14);await p.mouse.down();await p.mouse.move(400,200,{steps:4});await p.mouse.move(150,400,{steps:4});await p.mouse.up();await wait(400)}assert.equal((await where()).left,'Sổ tay Toán học');await all('fast, other side')
    const d=await p.locator('#divide').boundingBox();await p.mouse.move(d.x+5,400);await p.mouse.down();await p.mouse.move(d.x-120,400,{steps:5});await p.mouse.up();await wait(300);await all('fast, narrower');await p.locator('#divide').dblclick();await drag(a,1000,400);await wait(400);assert.equal((await where()).right,'Sổ tay Toán học')
    await p.mouse.click(300,700);await K.press('Control+z');await p.locator('#float [data-c=pen]').click();await p.click('#dock [data-c=settings]');await p.click('#pop [data-c=fast]');await K.press('Escape');await p.mouse.click(300,700);await K.press('Control+z');await ready()
  }
  // Undo is about the half in use
  await K.press('Control+z');await ready();assert.equal((await objs(t)).length,0);assert.equal((await objs(a)).length,n+1);await K.press('Control+y');await ready()
  // The same pen and colour in both
  await p.locator('#float [data-c=pen]').click();await p.click('#dock [data-c="#dc473e"]');await wait(150);await line(900,640,1100,660);await wait(700);let l=(await objs(a)).at(-1);assert.equal(l.color,'#dc473e');await K.press('m');await wait(100);await line(250,500,450,500);await ready();l=(await objs(t)).at(-1);assert.equal(l.marker,true,'the tool chosen there');await K.press('b');await wait(100)
  // The tab of the other half goes there instead of opening the book again
  await tab(a).locator('.name').click();await wait(200);assert(await pane().locator('#float').isVisible());assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'})
  // Another tab is shown alone; choosing one of the two brings both back, as they were, with their undo steps
  const alone=async()=>{assert(!await p.locator('#divide').isVisible());assert(!await p.locator('#pane').isVisible());assert.equal(await p.locator('.tab.live').count(),0);assert.equal(await p.locator('.tab.pair').count(),2,'still joined')}
  await line(900,560,1100,600);await wait(600);const m=(await objs(a)).length;await tab(b).locator('.name').click();await ready();await alone();assert(await p.locator('header').isVisible(),'the full view, alone');assert.equal(await p.locator('.tab.on').getAttribute('data-id'),b);await line(600,500,800,520);await ready();assert.equal((await objs(b)).length,1);assert.equal((await objs(a)).length,m);assert((await p.locator('main').boundingBox()).width>1290)
  await tab(a).locator('.name').click();await two();assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});assert(await p.locator('#divide').isVisible());assert(await pane().locator('#float').isVisible(),'the one chosen is in use');await K.press('Control+z');await wait(700);assert.equal((await objs(a)).length,m-1,'its undo steps are still there');await K.press('Control+y');await wait(700)
  await tab(b).locator('.name').click();await ready();await tab(t).locator('.name').click();await two();assert(await p.locator('#float').isVisible());await line(250,560,450,560);await ready()
  // Quickly there and back again
  await tab(b).locator('.name').click();await tab(a).locator('.name').click();await tab(b).locator('.name').click();await wait(1500);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),b);await alone();await tab(t).locator('.name').click();await two()
  // Dragged onto a half another book takes the place of the one there, which goes back to its own tab
  await drag(b,1000,400);await two();await wait(400);assert.deepEqual(await where(),{left:'Ba',right:'Hai'});await line(900,500,1100,500);await wait(700);assert.equal((await objs(b)).length,2)
  await drag(a,250,400);await ready();await wait(300);assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Hai'});const m2=(await objs(a)).length;assert.equal(m2,m);await line(200,600,400,600);await ready();assert.equal((await objs(a)).length,m2+1,'nothing written there is lost')
  // Ctrl + Tab leaves them, too
  await line(900,550,1100,550);await wait(600);await K.press('Control+Tab');await ready();await wait(300);await alone();assert.equal(await p.locator('.tab.on').getAttribute('data-id'),t)
  // A second pair beside the first is a workspace of its own
  await make('Bốn');const q=await p.locator('.tab.on').getAttribute('data-id');await drag(t,1000,400);await two();await wait(300);assert.equal(await p.locator('.tab.pair').count(),4);assert.equal(await p.locator('.tab.live').count(),2);await tab(a).locator('.name').click();await two();await wait(500);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.tab.live')].map(x=>x.innerText.trim())),['Sổ tay Toán học','Hai']);await line(900,600,1100,600);await wait(700);assert.equal((await objs(b)).length,4)
  await tab(q).locator('.name').click();await two();await wait(500);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.tab.live')].map(x=>x.innerText.trim())),['Bốn','Ba'])
  // Closing one of a pair leaves the other alone. Back to the first two for the rest
  await tab(q).locator('.shut').click();await p.waitForFunction(()=>document.querySelectorAll('.tab').length===3);await ready();assert.equal(await p.locator('.tab.on').getAttribute('data-id'),t);assert.equal(await p.locator('.tab.live').count(),0);await tab(a).locator('.name').click();await two();await drag(t,1000,400);await two();await wait(400);assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'})
  // The sides change places
  await joined(a,t);await drag(t,200,400);await wait(250);assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});assert((await p.locator('#pane').boundingBox()).x<5);await joined(t,a);await drag(t,1000,400);await wait(250);assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'})
  // Also by dragging one half of the tab over the other
  {const u=await tab(a).boundingBox(),v=await tab(t).boundingBox();await p.mouse.move(v.x+60,v.y+14);await p.mouse.down();await p.mouse.move(u.x+30,v.y+14,{steps:10});await p.mouse.up();await wait(300);assert.deepEqual(await where(),{left:'Ba',right:'Sổ tay Toán học'});await joined(t,a);await drag(t,1000,400);await wait(250);await joined(a,t)}
  // Pulled apart they are two books again
  {const v=await tab(b).boundingBox(),o=await ids(),end=o[0]===b;const u=await tab(end?t:a).boundingBox();await p.mouse.move(u.x+60,u.y+14);await p.mouse.down();await p.mouse.move(end?v.x+20:v.x+v.width-20,u.y+14,{steps:14});await p.mouse.up();await wait(900);assert.equal(await p.locator('.tab.pair').count(),0);assert(!await p.locator('#divide').isVisible());await ready();assert.equal(await p.locator('.tab.on').getAttribute('data-id'),a)}
  await drag(t,1000,400);await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'})
  // The line between them
  const d=await p.locator('#divide').boundingBox();await p.mouse.move(d.x+5,400);await p.mouse.down();await p.mouse.move(860,400,{steps:6});await p.mouse.up();await wait(300);assert(Math.abs((await p.locator('#pane').boundingBox()).x-865)<8)
  // Closed and opened again, all is as it was
  await p.reload();await ready();await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Ba'});assert(Math.abs((await p.locator('#pane').boundingBox()).x-865)<8)
  // Renamed from the shelf while it is open there
  await p.keyboard.press('Escape');await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=shelf]');await wait(400);await p.locator(`[data-c="bk-menu-${t}"]`).click();await p.locator(`[data-c="bk-name-${t}"]`).click();await p.fill('#name','Ba mới');await p.click('#ok');await wait(900);await p.keyboard.press('Escape');assert.equal((await where()).right,'Ba mới')
  await line(1000,500,1200,520);await wait(800);assert.equal(await p.evaluate(async id=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(id).onsuccess=e=>r(e.target.result));db.close();return b.title},t),'Ba mới','the name stays')
  // Closing its tab ends the split, right after writing, and saves
  const k=(await objs(t)).length;await line(1000,380,1200,400);await tab(t).locator('.shut').click();await p.waitForFunction(()=>!document.querySelector('#pane'));await ready();assert.equal((await objs(t)).length,k+1,'saved before it went');assert.equal((await ids()).length,2);assert(await p.locator('header').isVisible(),'the full view is back');assert(!await p.locator('#divide').isVisible())
  // The line pushed to the edge closes the half that it was pushed over, whichever that is
  const push=async x=>{const d=await p.locator('#divide').boundingBox();await p.mouse.move(d.x+5,400);await p.mouse.down();await p.mouse.move(x,400,{steps:8});await p.mouse.up();await p.waitForFunction(()=>!document.querySelector('#pane'));await ready();await wait(300)}
  await drag(b,1000,400);await two();await push(1290);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),a);await drag(b,1000,400);await two();await push(10);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),b);assert.equal(await p.locator('.tab.pair').count(),0);await p.reload();await ready();await wait(400);assert.equal(await p.locator('#pane').count(),0,'stays closed');await tab(a).locator('.name').click();await ready()
  // Left while one book is shown alone, it opens so, and the two are found again
  await make('Năm');const n5=await p.locator('.tab.on').getAttribute('data-id');await tab(a).locator('.name').click();await ready();await drag(b,1000,400);await two();await tab(n5).locator('.name').click();await ready();await p.reload();await ready();await wait(400);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),n5);assert.equal(await p.locator('#pane').count(),0);assert.equal(await p.locator('.tab.pair').count(),2);await tab(b).locator('.name').click();await two();assert(await pane().locator('#float').isVisible());assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Hai'});await tab(b).locator('.shut').click();await ready();await tab(n5).locator('.shut').click();await ready()
  // The book in use, dragged itself: it stays on that side and its neighbour comes beside it
  await make('Sáu');await tab(a).locator('.name').click();await ready();await drag(a,200,400);await two();assert.deepEqual(await where(),{left:'Sổ tay Toán học',right:'Sáu'})
  assert.deepEqual(errors,[]);await browser.close();console.log('split ok')
})().catch(e=>{console.error(e);process.exit(1)})
