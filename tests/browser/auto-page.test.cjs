// Real wheel, drag and touch events in a private Edge context.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1300,height:850},hasTouch:true}),errors=[]
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000)
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))
    const count=()=>p.locator('.leaf').count()
    const expectPages=n=>p.waitForFunction(n=>document.querySelectorAll('.leaf').length===n&&+document.querySelector('#count').textContent===n,n)
    const stage=p.locator('#stage'),top=()=>stage.evaluate(s=>s.scrollTop)
    const end=async(gap=0)=>{await stage.evaluate((s,d)=>s.scrollTop=s.scrollHeight-s.clientHeight-d,gap);await p.waitForTimeout(120)}
    const wheel=async dy=>{await p.mouse.move(700,450);await p.mouse.wheel(0,dy)}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    // Something on the last page. An empty one at the end is enough, and no other follows it
    const write=async()=>{await end();await p.keyboard.press('b');const r=await p.locator('.leaf').last().boundingBox();const y=Math.max(r.y+20,380);await p.mouse.move(r.x+r.width*.35,y);await p.mouse.down();await p.mouse.move(r.x+r.width*.5,y+30,{steps:5});await p.mouse.up();await p.waitForTimeout(80)}
    await write();await end();const bottom=await top()
    assert.equal(await count(),2,'navigation alone must not grow the notebook')
    await wheel(-90);await p.waitForTimeout(200);assert.equal(await count(),2)
    await wheel(120);await expectPages(3)
    assert(Math.abs(await top()-bottom)<2,'no jump when a page is added')
    for(let k=0;k<5;k++)await wheel(900)
    await p.waitForTimeout(450);assert.equal(await count(),3,'one page per continuous wheel gesture')
    await p.keyboard.press('Control+z');await expectPages(2)
    await p.keyboard.press('Control+y');await expectPages(3)
    await end();await ready()
    const last=p.locator('.leaf').last(),r=await last.boundingBox()
    await p.mouse.move(r.x+r.width*.35,400);await p.mouse.down()
    await p.mouse.move(r.x+r.width*.55,450,{steps:6});await p.mouse.up()
    await p.waitForTimeout(550);await ready();await p.reload();await ready()
    await expectPages(3)
    const saved=await p.evaluate(async()=>{
      const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result))
      const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]))
      db.close();return b.pages.map(q=>[q.paper,q.w,q.h,q.rule,q.objs.length])
    })
    assert.deepEqual(saved[2].slice(0,4),saved[1].slice(0,4));assert.equal(saved[2][4],1,'ink saved on new page')
    await stage.evaluate(s=>s.scrollTop=0);await p.waitForTimeout(200)
    await wheel(10000);await expectPages(4);await p.keyboard.press('Control+z');await expectPages(3)
    assert(await stage.evaluate(s=>s.scrollHeight-s.clientHeight-s.scrollTop<2),'undo stays at the end after a large wheel step')
    await end();const M=process.platform==='darwin'?'Meta':'Control';await p.keyboard.down(M);await wheel(500);await p.keyboard.up(M)
    await p.waitForTimeout(300);assert.equal(await count(),3,'zoom must not add a page');await p.keyboard.press(M+'+0');await p.waitForTimeout(400)
    // A drag reaches the edge, then a second swipe coasts there after release.
    const cdp=await p.context().newCDPSession(p)
    const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:700,y}]})
    await end(50);await touch('touchStart',620)
    for(let y=590;y>=220;y-=30)await touch('touchMove',y)
    await touch('touchEnd');await expectPages(4);await p.waitForTimeout(350);assert.equal(await count(),4)
    await end();await wheel(120);await p.waitForTimeout(500);assert.equal(await count(),4,'an empty last page is enough');await write()
    await end(235);await touch('touchStart',600)
    for(let y=570;y>=420;y-=30)await touch('touchMove',y)
    assert.equal(await count(),4);await touch('touchEnd');await expectPages(5)
    // A single landscape page fits and has no scroll range.
    await p.click('#openTab');await p.click('#pop [data-c=new]');await p.selectOption('#lie','1');await p.click('#ok')
    await expectPages(1);await ready();await p.setViewportSize({width:850,height:1100});await p.waitForTimeout(300)
    assert(await stage.evaluate(s=>s.scrollHeight===s.clientHeight));assert.equal(await count(),1);await write()
    await wheel(100);await expectPages(2)
    for(let k=0;k<3;k++)await wheel(600)
    await p.waitForTimeout(450);assert.equal(await p.locator('.leaf.wide').count(),2,'a new scrollbar must not start a second gesture')
    await write();await wheel(100);await expectPages(3)
    assert.deepEqual(errors,[])
    console.log('Auto pages: wheel, momentum, undo, redo, writing, reload, zoom and landscape OK')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
