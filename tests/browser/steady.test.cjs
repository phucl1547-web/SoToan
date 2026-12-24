// Stabilisation while writing in Edge: every combination, the live picture, settings and preview
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async dpr=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},deviceScaleFactor:dpr}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    return {c,p,errors,ready,click:k=>p.locator(`#dock [data-c="${k}"], #setup [data-c="${k}"], #pop [data-c="${k}"], aside [data-c="${k}"]`).first().click(),
      menu:async()=>{await p.locator('#dock [data-c=settings]').click();await p.locator('#setup [data-c=steady]').click()}}
  }
  // Write with a simulated pen, compare what is shown while writing with the page after lifting it
  const write=(p,y0)=>p.evaluate(async y0=>{
    const live=document.querySelector('#live'),base=document.querySelector('#sheet'),stage=document.querySelector('#stage');stage.setPointerCapture=()=>{}
    const r=live.getBoundingClientRect(),copy=Object.assign(document.createElement('canvas'),{width:base.width,height:base.height}).getContext('2d',{willReadFrequently:true})
    // Read from a copy: canvases that are read again and again change the way they draw, in the middle of the comparison
    copy.globalCompositeOperation='copy';const px=c=>{copy.drawImage(c,0,0);return copy.getImageData(0,0,c.width,c.height).data}
    const ev=(t,x,y)=>live.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'pen',pressure:.5,button:t==='pointerdown'?0:-1,buttons:1,clientX:r.left+x,clientY:r.top+y}))
    const wait=ms=>new Promise(f=>setTimeout(f,ms)),before=px(base),t0=performance.now();let x=90,y=y0,slowest=[]
    ev('pointerdown',x,y)
    for(let t=0;t<600;){await wait(4);t=performance.now()-t0;x=90+t*.3+.7*Math.sin(t/16);y=y0+22*Math.sin(t/70);const a=performance.now();ev('pointermove',x,y);slowest.push(performance.now()-a)}
    await wait(110);const wet=px(upper());ev('pointerup',x,y);const after=px(base),left=px(upper()).some(v=>v)
    let inked=0,jump=0
    for(let i=0;i<wet.length;i+=4){if(!wet[i+3]&&after[i]===before[i])continue
      inked++;const a=wet[i+3]/255;if(Math.abs(before[i]*(1-a)+wet[i]*a-after[i])>60)jump++}
    slowest.sort((a,b)=>a-b)
    return {inked,jump,left,ms:slowest[Math.floor(slowest.length*.95)],tip:[x*1000/r.width,y*1000/r.width]}
  },y0)
  const last=p=>p.evaluate(async()=>{await new Promise(r=>setTimeout(r,450));const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return b.pages[b.index].objs.at(-1)})
  const combos=async(avg,dpr)=>{
    const {c,p,errors,click,menu}=await open(dpr);await click('add');let y=70
    for(const pre of ['none','deadzone','inertia']){
      await menu();await p.selectOption('#avg',avg);await p.selectOption('#pre',pre);await p.keyboard.press('Escape');await p.mouse.click(5,840)
      const r=await write(p,y),o=await last(p);y+=70
      assert(!r.left);assert(r.jump<=r.inked*.02,JSON.stringify([avg,pre,r]));assert(o.smooth&&o.pts.length>30&&o.pts.every(q=>q.length===3&&q.every(Number.isFinite)))
      assert(Math.hypot(o.pts.at(-1)[0]-r.tip[0],o.pts.at(-1)[1]-r.tip[1])<1.2,'must end at the pen');assert(r.ms<8,'slow '+r.ms)
      console.log(avg,pre,JSON.stringify({inked:r.inked,jump:r.jump,ms:+r.ms.toFixed(1)}))
    }
    assert.deepEqual(errors,[]);await c.close()
  }
  const settings=async()=>{
    const {c,p,errors,click,menu,ready}=await open(1);await menu()
    const val=k=>p.inputValue('#'+k),trial=()=>p.evaluate(()=>document.querySelector('#trial').toDataURL())
    assert.deepEqual([await val('avg'),await val('pre'),await val('window')],['gauss','inertia','60'])
    if(process.argv[2])await p.screenshot({path:process.argv[2]})
    const first=await trial()
    await p.locator('#window').evaluate(e=>{e.value=150;e.dispatchEvent(new Event('input'))});assert.equal(await p.textContent('#windowValue'),'150 ms');assert.notEqual(await trial(),first)
    await p.selectOption('#pre','deadzone');assert.equal(await p.locator('#mass').count(),0);await p.locator('#radius').evaluate(e=>{e.value=9;e.dispatchEvent(new Event('input'))})
    await p.selectOption('#avg','mean');assert.equal(await p.locator('#sigma').count(),0);await p.uncheck('#corners')
    if(process.argv[3])await p.screenshot({path:process.argv[3]})
    await p.reload();await ready();await menu()
    assert.deepEqual([await val('avg'),await val('pre'),await val('window'),await val('radius'),await p.isChecked('#corners')],['mean','deadzone','150','9',false])
    await p.click('#best');assert.equal(await trial(),first);assert.equal(await val('mass'),'5')
    // Turning smoothing off keeps every point as written
    await p.mouse.click(5,840);await click('settings');await click('smooth');await p.keyboard.press('Escape');await click('add');await write(p,200);const o=await last(p)
    assert.equal(o.smooth,false);assert.deepEqual(errors,[]);await c.close();console.log('settings ok')
  }
  try{await Promise.all([combos('none',1),combos('mean',1.5),combos('gauss',2),settings()]);console.log('Passed stabilisation while writing')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
