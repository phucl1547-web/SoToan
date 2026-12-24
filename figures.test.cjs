// The palette of lines and shapes, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve,join}=require('path'),fs=require('fs'),os=require('os')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(width=1300)=>{
    const c=await browser.newContext({viewport:{width,height:900},acceptDownloads:true}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).first().click(),pick=async k=>{await click('line');await click('fig-'+k)}
    const objs=async()=>{await p.waitForTimeout(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const all=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();const b=all.find(b=>b.title===document.querySelector('#title input').value);return b.pages[b.index].objs.map(({q,...o})=>o)})}
    const path=async(pts)=>{const b=await p.locator('#live').boundingBox(),k=Math.min(1.07,b.width/1000),at=([x,y])=>[b.x+x*k,b.y+y*k];await p.mouse.move(...at(pts[0]));await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...at(q),{steps:5});await p.mouse.up()}
    const dark=(x,y)=>p.evaluate(([x,y])=>{const c=document.querySelector('#sheet'),k=c.width/c.getBoundingClientRect().width*Math.min(1.07,c.getBoundingClientRect().width/1000);const d=c.getContext('2d').getImageData(Math.round(x*k),Math.round(y*k),1,1).data;return d[0]<90},[x,y])
    return {c,p,errors,ready,click,pick,objs,path,dark,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const all=async()=>{
    const {p,click,pick,objs,path,dark,ready,done}=await open();await click('add')
    // The tool opens the palette; its key only selects the tool
    await click('line');const keys=await p.locator('#pop .figures button').evaluateAll(a=>a.map(b=>b.dataset.c.slice(4)));assert.equal(keys.length,35);assert.equal(await p.locator('#pop .on').getAttribute('data-c'),'fig-line');if(shot)await p.screenshot({path:shot+'-menu.png'})
    await p.keyboard.press('Escape');await click('pen');await p.keyboard.press('l');assert(!await p.locator('#pop').isVisible())
    const drawn=keys.filter(k=>k!=='text')
    for(const [i,k] of drawn.entries()){await pick(k);const x=40+i%7*135,y=30+Math.floor(i/7)*130;await path([[x,y],[x+100,y+80]])}
    const o=await objs();assert.equal(o.length,34);if(shot)await p.screenshot({path:shot+'-all.png'})
    assert.deepEqual(o.slice(0,6).map(v=>[v.kind,v.dash||'',v.tip||'']),[['stroke','',''],['stroke','dash',''],['stroke','dashdot',''],['stroke','','end'],['stroke','','both'],['stroke','','ring']])
    assert(o.slice(6).every(v=>v.kind==='geo'&&v.size===3&&!v.labels));assert.equal(o.filter(v=>v.fill).length,14)
    for(const [i,v] of o.entries())if(v.kind==='geo'&&v.type!=='poly')assert.equal(await dark(v.x+v.w/2,v.y+v.h/2),!!v.fill,drawn[i])
    // Undo one by one, and the same after a reload
    await click('undo');assert.equal((await objs()).length,33);await click('redo');await p.reload();await ready();assert.deepEqual(await objs(),o)
    await p.keyboard.press('l');await click('line');assert.equal(await p.locator('#pop .on').getAttribute('data-c'),'fig-star-fill','remembers the shape')
    await click('fig-text');assert(await p.locator('dialog #source').isVisible());await click('undo').catch(()=>{});await p.locator('#cancel').click()
    await done();console.log('palette ok')
  }
  const edit=async()=>{
    const {p,click,pick,objs,path,dark,done}=await open();await click('add')
    // A shape around a word: tapping inside takes the word, tapping the edge takes the shape
    await click('pen');await path([[300,300],[360,310]]);await pick('rect');await path([[200,200],[500,400]]);await click('select');await path([[330,305],[330,305]]);await p.keyboard.press('Delete');let o=await objs();assert.deepEqual(o.map(v=>v.kind),['geo'])
    await path([[350,350],[350,350]]);assert.equal(await p.locator('[data-c=remove]').count(),0);await path([[200,300],[200,300]]);assert.equal(await p.locator('[data-c=remove]').count(),1)
    // Move from inside its frame, pull a corner, change its line, resize
    await path([[350,320],[380,340]]);o=await objs();assert(Math.abs(o[0].x-230)<1.5&&Math.abs(o[0].y-220)<1.5)
    await path([[230,220],[180,180]]);let q=(await objs())[0];assert(Math.abs(q.x+q.pts[0][0]*q.w-180)<2&&Math.abs(q.pts[2][0]-1)<1e-9,'corner moved')
    await click('style-dash');assert.equal((await objs())[0].dash,'dash');await click('undo');await click('undo')
    // Eraser takes it by the edge, not from the middle
    await click('erase');await path([[350,330],[360,335]]);assert.equal((await objs()).length,1);await path([[225,300],[240,300]]);assert.equal((await objs()).length,0);await click('undo')
    // Small shapes move instead of losing their corners; a tap draws nothing; Shift makes it even
    await pick('tri');await path([[600,200],[630,226]]);await path([[700,500],[700,500]]);await click('select');await path([[615,200],[615,200]]);assert.equal(await p.locator('[data-c=remove]').count(),1);const t=(await objs()).at(-1);await path([[602,224],[652,224]]);const m=(await objs()).at(-1);assert(Math.abs(m.x-t.x-50)<1.5);assert.deepEqual(m.pts,t.pts)
    await pick('ellipse');await p.keyboard.down('Shift');await path([[600,400],[700,430]]);await p.keyboard.up('Shift');const e=(await objs()).at(-1);assert.equal(e.w,e.h);assert.equal((await objs()).length,3)
    // A loop takes shapes with the ink next to them
    await click('select');await path([[570,170],[770,170],[770,540],[570,540],[570,180]]);assert.match(await p.locator('#dock').innerText(),/Đã chọn 2/)
    await done();console.log('editing ok')
  }
  const board=async()=>{
    const {p,click,pick,objs,path,dark,ready,done}=await open(1024),dir=fs.mkdtempSync(join(os.tmpdir(),'sotoan-fig-'))
    await click('openTab');await click('newBoard');await p.fill('#name','Hình');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()
    await pick('arrows');await path([[100,150],[300,150]]);assert(await p.evaluate(()=>{const d=document.querySelector('#dock');return d.scrollWidth-d.clientWidth})<=0,'toolbar fits')
    await pick('star-fill');await path([[400,100],[600,300]]);await pick('pill');await click('style-dot');await path([[650,100],[850,200]]);let o=await objs();assert.equal(o.length,3);assert.equal(o[0].tip,'both');assert.equal(o[2].dash,'dot')
    // Scrolling repaints arrowheads and shapes exactly
    const px=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=window.old;window.old=d;if(!o)return 0;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-o[i])>3)n++;return n})
    await p.mouse.move(500,500);for(const [x,y] of [[150,60],[-170,-100],[90,33],[-70,7]]){await p.mouse.wheel(x,y);await p.waitForTimeout(80)}
    await px();await p.setViewportSize({width:1025,height:900});await p.waitForTimeout(100);await p.setViewportSize({width:1024,height:900});await p.waitForTimeout(150);assert(await px()<20,'scrolling leaves traces')
    if(shot)await p.screenshot({path:shot+'-board.png'})
    await click('export');const [f]=await Promise.all([p.waitForEvent('download'),click('backup')]);await f.saveAs(join(dir,'a.sotoan'));await p.waitForTimeout(300);o=await objs()
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await ch.setFiles(join(dir,'a.sotoan'));await p.waitForTimeout(700);assert.match(await p.textContent('#toast'),/Đã xong/);assert.deepEqual((await objs()).map(v=>[v.kind,v.type,v.tip,v.fill,v.dash]),o.map(v=>[v.kind,v.type,v.tip,v.fill,v.dash]))
    fs.rmSync(dir,{recursive:true});await done();console.log('board and files ok')
  }
  try{await Promise.all([all(),edit(),board()]);console.log('Passed the palette of lines and shapes')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
