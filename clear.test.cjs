// The button that takes everything off a page or a board: it asks once more, and can be undone, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const {PDFDocument}=require('pdf-lib'),browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(size={width:1300,height:900})=>{
    const c=await browser.newContext({viewport:size}),_=await require('./tests-bar.cjs')(c),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),K=p.keyboard
    const go=async()=>{await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()};await go()
    const click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    const drag=async(...q)=>{const o=await p.locator('#live').boundingBox();await p.mouse.move(o.x+q[0][0],o.y+q[0][1]);await p.mouse.down();for(const [x,y] of q.slice(1))await p.mouse.move(o.x+x,o.y+y,{steps:6});await p.mouse.up();await wait(40)}
    // Dark ink on the page being edited
    const ink=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]<90&&d[i+2]<130)n++;return n})
    const until=async(f,m)=>{for(let i=0;i<60;i++){if(await f())return;await wait(50)}assert(await f(),m)}
    // The edge of a stroke differs by a few dots when the whole page is drawn again
    const like=async n=>Math.abs(await ink()-n)<=Math.max(9,n*.02)
    const asked=()=>p.evaluate(()=>document.querySelector('dialog').open),head=()=>p.locator('dialog h2').textContent(),body=()=>p.locator('#body p').textContent(),yes=()=>p.click('#ok')
    const pages=()=>p.locator('.leaf').count(),toast=()=>p.evaluate(()=>document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent)
    return {c,p,K,wait,ready,go,click,drag,ink,until,like,asked,head,body,yes,pages,toast,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const page=async()=>{
    const {p,K,wait,ready,go,click,drag,ink,until,like,asked,head,body,yes,pages,toast,done}=await open();await click('add');await ready()
    // Nothing there: say so instead of asking
    await click('clearPage');assert(!await asked());assert.match(await toast(),/đang trống/)
    await click('pen');await drag([200,200],[420,205]);await drag([200,320],[420,330]);const n=await ink(),count=await pages();assert(n>300)
    // Asking takes nothing away, and neither do Enter, Escape, the cross or the button that says no
    for(const no of [()=>K.press('Enter'),()=>K.press('Escape'),()=>p.click('#cancel'),()=>p.click('#keep')]){
      await click('clearPage');assert(await asked());assert.match(await head(),/^Xóa hết nội dung trang 2\?$/);assert.match(await body(),/Nền giấy và các trang khác giữ nguyên/);if(shot){await wait(300);await p.screenshot({path:shot+'-ask.png'})}
      await no();await until(async()=>!await asked(),'closed');assert.equal(await ink(),n)
    }
    // Saying yes empties this page alone; the pen stays in the hand
    await click('clearPage');await yes();await until(async()=>await ink()===0,'empty');assert.equal(await pages(),count);assert.match(await toast(),/Đã xóa hết nội dung trang 2/);assert(await p.locator('nav [data-c=pen].on').count());if(shot){await wait(300);await p.screenshot({path:shot+'-gone.png'})}
    await p.click('#toast button');await until(()=>like(n),'back again');await K.press('Control+y');await until(async()=>await ink()===0,'redone');await K.press('Control+z');await until(()=>like(n),'undone')
    // With something selected no frame is left behind
    await K.press('v');const o=await p.locator('#live').boundingBox();await p.mouse.click(o.x+300,o.y+202.5);await wait(80);assert(await p.locator('#dock [data-c=remove]').count());await click('clearPage');await yes();await until(async()=>await ink()===0,'empty');assert.equal(await p.locator('#dock [data-c=remove]').count(),0)
    assert.equal(await p.evaluate(()=>{const c=document.querySelector('#live');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)}),false,'nothing on the upper canvas')
    // It is stored, the page before it is as it was, and writing goes on
    await wait(500);await ready();await go();assert.equal(await pages(),count);await click('p0');await wait(200);assert(await ink()>300,'the sample page');await click('p1');await wait(200);assert.equal(await ink(),0)
    await click('pen');await drag([200,200],[420,205]);assert(await ink()>100);await done()
  }
  const board=async()=>{
    const {p,K,wait,ready,click,drag,ink,until,like,asked,head,body,yes,toast,done}=await open();await click('openTab');await click('newBoard');await p.click('#ok');await wait(300);await ready()
    await click('pen');await drag([300,300],[600,310]);const n=await ink();assert(n>300)
    // What is out of sight goes too, and the question says so
    await p.mouse.move(600,450);for(let i=0;i<4;i++)await p.mouse.wheel(0,500);await wait(150);assert.equal(await ink(),0);await drag([300,300],[600,330]);const m=await ink();assert(m>300)
    await click('clearPage');assert.match(await head(),/bảng này/);assert.match(await body(),/ngoài màn hình/);await K.press('Enter');await until(async()=>!await asked(),'closed');assert.equal(await ink(),m)
    await click('clearPage');await yes();await until(async()=>await ink()===0,'empty');await click('clearPage');assert(!await asked());assert.match(await toast(),/Bảng này đang trống/)
    await K.press('Control+z');await until(()=>like(m),'back again');await click('overview');await until(async()=>await ink()>20,'all of it');await done()
  }
  const simple=async()=>{
    const {p,K,wait,ready,click,drag,ink,until,asked,yes,done}=await open();await click('add');await ready();await click('plain');await wait(300)
    const write=async()=>{await K.press('b');await drag([250,200],[420,205]);await wait(260);assert(await ink()>100)},gone=async()=>{assert(await asked());await yes();await until(async()=>await ink()===0,'empty')}
    await write();await p.click('#float [data-c=more]');if(shot){await wait(250);await p.screenshot({path:shot+'-more.png'})}await p.click('#pop [data-c=clearPage]');await gone()
    // In the panel of the eraser
    await write();await K.press('e');await wait(250);await p.click('#float [data-c=erase]');await wait(250);if(shot)await p.screenshot({path:shot+'-panel.png'});await p.click('#dock [data-c=clearPage]');await gone()
    // On the bar itself for whoever wants it there, and it is remembered
    assert.equal(await p.locator('#float [data-c=clearPage]').count(),0);await p.click('#float [data-c=more]');await p.click('#pop [data-c=dress]');await p.click('#setup [data-pick=clearPage]');await click('setupClose');await write();await p.click('#float [data-c=clearPage]');await gone();if(shot){await wait(250);await p.screenshot({path:shot+'-bar.png'})}
    await wait(500);await ready();await p.reload();await ready();assert.equal(await p.locator('#float [data-c=clearPage]').count(),1);await done()
  }
  // The page of a PDF keeps its picture
  const pdf=async()=>{
    const d=await PDFDocument.create(),q=d.addPage([595,842]);q.drawRectangle({x:60,y:400,width:300,height:200});const {p,wait,ready,click,drag,ink,until,body,yes,done}=await open()
    await click('import');await p.setInputFiles('#file',{name:'de.pdf',mimeType:'application/pdf',buffer:Buffer.from(await d.save())});await p.waitForFunction(()=>document.querySelectorAll('.tab').length===2);await wait(500);await ready()
    let n=await ink();await until(async()=>{const m=await ink(),same=m>5000&&m===n;n=m;return same},'drawn');await click('pen');await drag([200,60],[420,65]);assert(await ink()>n+100);await click('clearPage');assert.match(await body(),/Trang PDF bên dưới/);await yes();await until(async()=>await ink()===n,'only the ink is gone');await done()
  }
  // One more button must still fit in the top row
  const narrow=async()=>{for(const w of [1090,821,820,600,480,390,360]){
    const {c,p}=await open({width:w,height:740}),r=await p.evaluate(()=>{const b=[...document.querySelectorAll('header button')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect()),n=document.querySelector('nav');return {right:Math.max(...b.slice(-5).map(q=>q.right)),nav:n.clientWidth,all:n.scrollWidth,over:document.documentElement.scrollWidth}})
    assert(r.right<=w+1&&r.over<=w,JSON.stringify([w,r]));if(process.env.SHOW)console.log(w,r);await c.close()
  }}
  try{
    const all=await Promise.allSettled([page(),board(),simple(),pdf(),narrow()]);let bad=0;all.forEach((r,i)=>{if(r.status==='rejected'){bad++;console.error(['page','board','simple','pdf','narrow'][i],r.reason)}})
    if(bad)process.exitCode=1;else console.log('Passed clearing a page and a board')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
