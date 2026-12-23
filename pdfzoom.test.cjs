// The PDF beside a notebook and the notebook are each enlarged on their own, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{PDFDocument}=require('pdf-lib')
const shot=process.argv[2]
;(async()=>{
  const doc=await PDFDocument.create();for(let i=1;i<=4;i++){const g=doc.addPage([600,800]);g.drawText('Page '+i,{x:60,y:700,size:40});g.drawText('x^2 - 4x + 3 = 0',{x:60,y:400,size:30})}
  const file={name:'Lesson.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())}
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const c=await browser.newContext({viewport:{width:1500,height:900},hasTouch:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    // Whatever the app lets through enlarges the whole window
    await p.addInitScript(()=>{window.leaked=0;addEventListener('wheel',e=>{if(e.ctrlKey&&!e.defaultPrevented)leaked++})})
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    const look=()=>p.evaluate(()=>{const s=document.querySelector('#slides'),a=s.children[0].getBoundingClientRect(),l=document.querySelector('.leaf').getBoundingClientRect();return {pdf:Math.round(a.width),note:Math.round(l.width),room:s.clientWidth-32,said:document.querySelector('[data-c=refFit]').innerText,saidNote:document.querySelector('#zoom [data-c=fit]').innerText,x:s.scrollLeft,y:s.scrollTop,noteY:document.querySelector('#stage').scrollTop,leaked}})
    // On macOS Ctrl-wheel is a pinch, which reaches the zoom limit sooner.
    const modifier=await p.evaluate(()=>navigator.platform.includes('Mac')?'Meta':'Control')
    const mid=async(q,x=.5,y=.5)=>{const r=await p.locator(q).boundingBox();return [r.x+r.width*x,r.y+r.height*y]},wheel=async(q,d,x,y)=>{await p.mouse.move(...await mid(q,x,y));await p.keyboard.down(modifier);await p.mouse.wheel(0,d);await p.keyboard.up(modifier);await wait(150)}
    // Where on the first page of the PDF a point of the window is
    const spot=(x,y)=>p.evaluate(([x,y])=>{const r=document.querySelector('.slide').getBoundingClientRect();return [(x-r.left)/r.width,(y-r.top)/r.height]},[x,y]),near=(a,b,by,m)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<by,`${m}: ${a} ≠ ${b}`))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),p.click('#splitView')]);await ch.setFiles(file);await p.waitForSelector('.slide.active');await p.waitForFunction(()=>document.querySelector('.slide img').naturalWidth);await ready();await wait(300)
    const a=await look();assert.equal(a.pdf,a.room);assert.equal(a.said,'100%')
    // The wheel over the PDF: the point below the pointer stays, and the notebook does not move
    const at=await mid('#slides',.3,.4),before=await spot(...at);await wheel('#slides',-300,.3,.4);let b=await look();assert(b.pdf>a.pdf*1.7&&b.note===a.note&&b.noteY===a.noteY&&b.saidNote==='100%',JSON.stringify([a,b]));assert.equal(b.said,Math.round(b.pdf/a.pdf*100)+'%');near(await spot(...at),before,.004,'below the pointer');assert(shot?await p.screenshot({path:shot+'-large.png'}):true)
    // The wheel over the notebook leaves the PDF alone, and neither enlarges the window
    await wheel('#stage',-200);let d=await look();assert(d.note>b.note*1.3&&d.pdf===b.pdf&&d.x===b.x&&d.y===b.y,JSON.stringify([b,d]));assert.equal(d.leaked,0)
    await wheel('#readerBar',-100);let e=await look();assert(e.pdf>d.pdf&&e.note===d.note&&e.leaked===0,'over its bar too')
    // Keys go to the side below the pointer
    await p.mouse.move(...await mid('#slides'));await p.keyboard.press('Control+0');await wait(120);let f=await look();assert(f.pdf===a.pdf&&f.note===e.note);await p.keyboard.press('Control+=');await wait(120);f=await look();assert.equal(f.said,'120%');assert.equal(f.note,e.note)
    await p.mouse.move(...await mid('#stage'));await p.keyboard.press('Control+0');await wait(120);f=await look();assert.equal(f.saidNote,'100%');assert.equal(f.said,'120%')
    // Buttons
    await click('refIn');await click('refIn');assert.equal((await look()).said,'173%');await click('refOut');await click('refFit');f=await look();assert(f.said==='100%'&&f.note===a.note);for(let i=0;i<12;i++)await click('refOut');assert.equal((await look()).said,'40%');for(let i=0;i<16;i++)await click('refIn');assert.equal((await look()).said,'500%')
    // The mouse moves an enlarged PDF about without choosing a page
    await click('refFit');await click('refIn');await click('refIn');await wait(100);const [x,y]=await mid('#slides',.5,.6),g=await look(),held=await spot(x,y);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-60,y-90,{steps:6});await p.mouse.up();await wait(80);const h=await look();near(await spot(x-60,y-90),held,.004,'held');assert(h.x>g.x&&h.y>g.y&&h.noteY===g.noteY)
    // Two fingers: the same, and what lies between them follows
    const cdp=await c.newCDPSession(p),touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))}),between=await spot(x,y),was=await look()
    await touch('touchStart',[[x-60,y],[x+60,y]]);for(let i=1;i<=8;i++)await touch('touchMove',[[x-60-6*i,y+3*i],[x+60+6*i,y+3*i]]);await touch('touchEnd',[]);await wait(150);const n=await look();assert(Math.abs(n.pdf/was.pdf-216/120)<.03,`${n.pdf/was.pdf}`);near(await spot(x,y+24),between,.01,'between the fingers');assert.equal(n.note,was.note);assert.equal(await p.evaluate(()=>visualViewport.scale),1)
    // A cut from an enlarged page is the part that was framed
    await click('refFit');await click('refIn');await p.locator('#slides').evaluate(s=>{s.scrollTop=0;s.scrollLeft=0});await wait(150);await click('refCut');const s=await p.locator('.slide').first().boundingBox();await p.mouse.move(s.x+40,s.y+120);await p.mouse.down();await p.mouse.move(s.x+340,s.y+220,{steps:5});await p.mouse.up();const box=await p.locator('.clipBox').boundingBox();assert(Math.abs(box.width-300)<3&&Math.abs(box.height-100)<3);await click('insertClip');await ready();await wait(300)
    // It is kept with the notebook
    assert.equal((await look()).said,'120%');await wait(500);await ready();await p.reload();await ready();await wait(300);const r=await look();assert.equal(r.said,'120%');assert(Math.abs(r.pdf-a.pdf*1.2)<2)
    // In a narrow window the size can still be read
    await p.setViewportSize({width:375,height:760});await wait(300);assert(await p.locator('[data-c=refFit]').isVisible());if(shot)await p.screenshot({path:shot+'-narrow.png'})
    assert.deepEqual(errors,[]);console.log('Passed PDF and notebook, each enlarged on its own')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
