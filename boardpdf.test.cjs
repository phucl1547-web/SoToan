// A PDF beside the endless board: from the button, from the list, by drop; writing, cutting, undo, saving
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{PDFDocument,rgb}=require('pdf-lib')
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),shot=process.argv[2]
;(async()=>{
  const doc=await PDFDocument.create()
  for(let i=0;i<4;i++){const g=doc.addPage([600,840]);g.drawRectangle({x:60,y:500,width:480,height:240,color:rgb(.1,.5,.8)});g.drawText('Practice '+(i+1),{x:60,y:780})}
  const buffer=Buffer.from(await doc.save()),file={name:'Practice.pdf',mimeType:'application/pdf',buffer}
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1400,height:880},acceptDownloads:true,reducedMotion:'reduce'}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=async()=>{await p.waitForTimeout(500);await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))}
    const t={c,p,errors,ready,click:k=>p.locator(`[data-c="${k}"]`).first().click(),
      board:async()=>{await t.click('openTab');await t.click('newBoard');await p.fill('#name','Bảng');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()},
      books:async()=>{await p.waitForTimeout(1000);await ready();return p.evaluate(async()=>{const get=r=>new Promise(ok=>r.onsuccess=()=>ok(r.result)),db=await get(indexedDB.open('SoToanOffline')),all=await get(db.transaction('books').objectStore('books').getAll());db.close();return all.filter(b=>b.pages[0].board).map(b=>({slides:b.slides?.length,open:b.reader?.open,pages:b.pages.length,slide:b.pages[0].slide,cam:b.pages[0].cam,objs:b.pages[0].objs.map(o=>({kind:o.kind,x:o.x,y:o.y,w:o.w,h:o.h}))}))})},
      pick:async go=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),go()]);await f.setFiles(file);await p.waitForSelector('.slide.active');await ready()},
      stroke:async(x,y)=>{const r=await p.locator('#stage').boundingBox();await p.mouse.move(r.x+x,r.y+y);await p.mouse.down();await p.mouse.move(r.x+x+120,r.y+y+40,{steps:8});await p.mouse.up();await p.waitForTimeout(150)}}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();return t
  }
  const alone=async()=>{
    const t=await open(),{p,click}=t;await t.board()
    // Other books are open, so there is a list. The PDF is in it, as it is for a notebook.
    await p.click('#splitView');assert(await p.locator('[data-c^="beside-"]').count()>=1,'open tabs are offered')
    await t.pick(()=>click('besidePdf'))
    const a=await p.locator('#reference').boundingBox(),s=await p.locator('#stage').boundingBox()
    assert(a.width>300&&s.width>300&&s.x>=a.x+a.width,'side by side');assert.equal(await p.locator('.slide').count(),4)
    assert(!await p.locator('[data-c=refSync]').isVisible()&&!await p.locator('[data-c=refAdd]').isVisible(),'nothing about pages on a board')
    // Ink lands under the pen, and only there
    await click('pen');await t.stroke(200,150);let [b]=await t.books();assert.equal(b.pages,1);assert.equal(b.slide,undefined);assert.equal(b.slides,4);assert.equal(b.objs.length,1)
    const near=(v,w,m,by=5)=>assert(Math.abs(v-w)<by,`${m}: ${v} ≠ ${w}`)
    near(b.objs[0].x-b.cam[0],200,'ink x');near(b.objs[0].y-b.cam[1],150,'ink y')
    // Each side moves on its own
    const cam=b.cam;await p.mouse.move(a.x+a.width/2,a.y+400);await p.mouse.wheel(0,500);await p.waitForTimeout(200)
    assert(await p.locator('#slides').evaluate(e=>e.scrollTop)>200);[b]=await t.books();assert.deepEqual(b.cam,cam,'board stays')
    await p.mouse.move(s.x+300,s.y+300);await p.mouse.wheel(60,90);await p.waitForTimeout(200);[b]=await t.books();near(b.cam[0]-cam[0],60,'board moves');near(b.cam[1]-cam[1],90,'board moves')
    // A piece cut from the PDF goes where it is let go, also when the board is zoomed
    await click('plus');await p.locator('#slides').evaluate(e=>e.scrollTop=0);await p.waitForTimeout(200);await click('refCut');const v=await p.locator('.slide.active').boundingBox(),top=v.y+90
    const drag=async(x,y,u,w)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,w,{steps:8});await p.mouse.up()}
    await drag(v.x+40,top+30,v.x+240,top+150);await drag(v.x+140,top+90,s.x+350,s.y+420);await p.waitForTimeout(500)
    ;[b]=await t.books();const im=b.objs.at(-1),z=b.cam[2];assert.equal(im.kind,'image');assert(z>1);near((im.x+im.w/2-b.cam[0])*z,350,'piece x');near((im.y+im.h/2-b.cam[1])*z,420,'piece y')
    // It is the blue of the PDF that was cut out
    const blue=await p.evaluate(()=>[...document.querySelectorAll('#paper canvas')].map(c=>[...c.getContext('2d').getImageData(350,420,1,1).data]));assert(blue.some(c=>c[3]>250&&c[2]>170&&c[0]<60),'blue on the board '+JSON.stringify(blue))
    // The button of the bar puts one in view
    await click('refCut');await drag(v.x+40,top+30,v.x+240,top+150);await click('insertClip');await p.waitForTimeout(500);[b]=await t.books();const two=b.objs.at(-1),mid=(two.x+two.w/2-b.cam[0])*z;assert.equal(b.objs.length,3);near(mid,s.width/2,'in the middle')
    if(shot)await p.screenshot({path:shot+'-full.png'})
    // Hidden and shown again; it is still there the next time
    await p.click('#splitView');assert(!await p.locator('#reference').isVisible());near((await p.locator('#stage').boundingBox()).width,1400,'whole window again')
    await p.click('#splitView');assert(await p.locator('#reference').isVisible())
    await t.books();await p.reload();await t.ready();await p.waitForSelector('.slide.active');assert(await p.evaluate(()=>document.body.classList.contains('board')&&document.body.classList.contains('reading')))
    // A copy as a file keeps both
    await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]),path=await d.path(),copy=fs.readFileSync(path)
    const [f]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await f.setFiles({name:'Bang.sotoan',mimeType:'application/octet-stream',buffer:copy})
    await p.waitForFunction(()=>document.querySelector('#toast').textContent==='Đã xong');const all=await t.books();assert.equal(all.length,2);for(const b of all){assert.equal(b.slides,4);assert.equal(b.objs.length,3)}
    // The simple view has it too
    if(!await p.evaluate(()=>document.body.classList.contains('simple')))await click('plain')
    await p.waitForTimeout(300);const q=await p.locator('#stage').boundingBox();assert(q.x>300&&q.width>300);if(shot)await p.screenshot({path:shot+'-simple.png'})
    assert.deepEqual(t.errors,[]);await t.c.close();console.log('list ok')
  }
  const dropped=async()=>{
    const t=await open(),{p,click}=t;await t.board()
    // With no other tab the button asks for a PDF at once
    await p.evaluate(()=>{for(const b of [...document.querySelectorAll('.tab:not(.on) [data-c^="shut-"]')])b.click()});await p.waitForFunction(()=>document.querySelectorAll('.tab').length===1);await t.ready()
    const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('#splitView')]);assert(f)
    await p.evaluate(data=>{const d=new DataTransfer();d.items.add(new File([new Uint8Array(data)],'Practice.pdf',{type:'application/pdf'}));for(const k of ['dragover','drop'])document.querySelector('#stage').dispatchEvent(new DragEvent(k,{bubbles:true,cancelable:true,dataTransfer:d}))},[...buffer])
    await p.waitForSelector('.slide.active');await t.ready();let [b]=await t.books();assert.equal(b.slides,4);assert.equal(b.pages,1)
    await click('undo');[b]=await t.books();assert.equal(b.slides,undefined);assert(!await p.locator('#reference').isVisible());await click('redo');[b]=await t.books();assert.equal(b.slides,4);assert(await p.locator('#reference').isVisible())
    assert.deepEqual(t.errors,[]);await t.c.close();console.log('drop and undo ok')
  }
  const all=await Promise.allSettled([alone(),dropped()]);await browser.close();for(const r of all)if(r.status==='rejected')throw r.reason
})().catch(e=>{console.error(e);process.exitCode=1})
