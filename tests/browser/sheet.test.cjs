// Pages on their side, in Edge: the room they take, their ink, long notebooks, PDF pages, and the simple view
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{PDFDocument}=require('pdf-lib'),fs=require('fs')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(w=1920,h=970)=>{
    const c=await browser.newContext({viewport:{width:w,height:h},acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    // The book in view as it is stored, with the ink of all pages
    const book=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),st=db.transaction('books').objectStore('books'),get=k=>new Promise(r=>st.get(k).onsuccess=e=>r(e.target.result)),id=document.querySelector('.tab.on').dataset.id,b=await get(id);if(b.split)for(const q of b.pages)q.objs=await get(id+'/'+q.key);db.close();return b})}
    const box=q=>p.locator(q).first().boundingBox(),leaf=i=>p.evaluate(i=>{const r=document.querySelectorAll('.leaf')[i].getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},i),stage=()=>p.evaluate(()=>{const s=document.querySelector('#stage');return {w:s.clientWidth,x:s.getBoundingClientRect().x,over:s.scrollWidth-s.clientWidth-2*Math.round(s.clientWidth/2)}})
    const line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:12});await p.mouse.up();await wait(60)}
    const fresh=async lie=>{await p.click('#openTab');await p.click('#pop [data-c=new]');if(lie)await p.selectOption('#lie','1');await p.click('#ok');await p.waitForFunction(()=>!document.querySelector('#modal[open],dialog[open]'));await wait(200);await ready()}
    const lay=async k=>{await p.locator(`#pop [data-lie="${k}"]`).click();await wait(250);await ready()}
    return {p,wait,ready,click,book,box,leaf,stage,line,fresh,lay,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const one=async()=>{
    const {p,wait,ready,click,book,box,leaf,stage,line,fresh,lay,snap,done}=await open();await fresh()
    assert.equal(Math.round((await leaf(0)).w),1070,'upright as ever');await p.keyboard.press('b');let l=await leaf(0);await line(l.x+100,300,l.x+900,320);const before=(await book()).pages[0]
    await click('paper');await snap('-menu');await lay('1');await snap('-lying');l=await leaf(0);const s=await stage();assert(Math.abs(l.w-(s.w-40))<2&&s.over<=0,JSON.stringify([l,s]));assert(Math.abs(l.w/l.h-1600/1236)<.01)
    // Ink is about as large as before, and lines go on to the right where there was no paper
    assert(Math.abs(l.w/1600-1.07)<.06);let q=(await book()).pages[0];assert.deepEqual([q.w,q.h],[1600,1236]);assert.deepEqual(q.objs,before.objs);await p.keyboard.press('Escape')
    await line(l.x+l.w-300,400,l.x+l.w-30,420);q=(await book()).pages[0];assert.equal(q.objs.length,2);assert(q.objs[1].pts.at(-1)[0]>1550)
    // A page added after it lies as well, and so it all is after opening again
    await click('add');await wait(200);assert.deepEqual((await book()).pages.map(q=>q.w),[1600,1600]);await p.reload();await ready();await wait(300);assert(Math.abs((await leaf(0)).w-(s.w-40))<2);assert.equal((await book()).pages[0].objs.length,2)
    // Upright again: the long line is made to fit, and one step back brings all back
    await click('p0');await wait(200);await click('page');await click('turn');await wait(400);q=(await book()).pages[0];assert.equal(q.w,1000);assert(q.shrunk<.66&&q.objs.every(o=>o.pts.every(v=>v[0]<=1000)));assert.equal(Math.round((await leaf(0)).w),1070);assert(Math.abs((await leaf(1)).w-(s.w-40))<2,'each its own width');await snap('-mixed')
    await p.keyboard.press('Control+z');await wait(300);q=(await book()).pages[0];assert.deepEqual([q.w,q.shrunk,q.objs.length],[1600,undefined,2]);assert(q.objs[1].pts.at(-1)[0]>1550)
    // The mouse still draws where it points, also enlarged
    await click('plus');await wait(200);l=await leaf(0);const x=700,y=Math.max(260,l.y+120);await line(x,y,x+200,y);q=(await book()).pages[0].objs.at(-1).pts[0];l=await leaf(0);assert(Math.abs(q[0]-(x-l.x)/l.w*1600)<1.5&&Math.abs(q[1]-(y-l.y)/l.h*1236)<1.5,JSON.stringify([q,l]))
    // On paper: both as large as they are, in the units of a page
    await click('export');const [f]=await Promise.all([p.waitForEvent('download'),p.locator('#pop [data-c=pdf]').click()]),pdf=await PDFDocument.load(fs.readFileSync(await f.path()));assert.deepEqual(pdf.getPages().map(g=>[Math.round(g.getWidth()),Math.round(g.getHeight())]),[[952,735],[952,735]]);await done();console.log('one ok')
  }
  const all=async()=>{
    const {p,wait,ready,click,book,leaf,fresh,lay,snap,done}=await open(1500,900);await fresh()
    // Sixty pages; every third is full to the lower edge, and one is a page of a PDF
    await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),id=document.querySelector('.tab.on').dataset.id,st=db.transaction('books','readwrite').objectStore('books'),b=await new Promise(r=>st.get(id).onsuccess=e=>r(e.target.result))
      b.split=undefined;b.index=0;b.pages=Array.from({length:60},(_,i)=>({paper:'lines',w:1000,h:i===5?700:1294,...i===5?{bg:'11111111-1111-4111-8111-111111111111'}:{},objs:[{kind:'stroke',color:'#183750',size:2,smooth:true,pts:[[100,100+i,1],[400,150,1],[700,i%3?600:1285,1]]}]}))
      await new Promise(r=>{const t=db.transaction('books','readwrite');t.objectStore('books').put(b,id);t.oncomplete=r});db.close()})
    await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=200;c.height=140;const g=c.getContext('2d');g.fillStyle='#eee';g.fillRect(0,0,200,140);const blob=await new Promise(r=>c.toBlob(r)),db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),t=db.transaction('img','readwrite');t.objectStore('img').put(blob,'11111111-1111-4111-8111-111111111111');await new Promise(r=>t.oncomplete=r);db.close()})
    await p.reload();await ready();await wait(500);const was=await book();assert.equal(was.pages.length,60)
    // The whole book can be turned right away from either menu; with pages of both kinds either way is offered
    const both=()=>p.evaluate(()=>['lieAll','standAll'].map(k=>!!document.querySelector(`#pop [data-c=${k}]`)))
    await click('page');assert.deepEqual(await both(),[true,false]);await snap('-dots');await p.keyboard.press('Escape');await click('paper');assert.deepEqual(await both(),[true,false]);await snap('-paper');await lay('1');assert.deepEqual(await both(),[true,true]);await p.keyboard.press('Escape');await click('page');assert.deepEqual(await both(),[true,true]);const t=Date.now();await click('lieAll');await p.waitForFunction(()=>/59|58/.test(document.querySelector('#toast').innerText));const ms=Date.now()-t
    let b=await book();assert(b.pages.every((q,i)=>i===5?q.w===1000&&q.h===700:q.w===1600));assert(b.pages.every((q,i)=>i===5||q.objs[0].pts.every(v=>v[1]<=1236)),'nothing below the edge');assert(b.pages[4].shrunk===undefined&&b.pages[6].shrunk<1);assert.deepEqual(b.pages[4].objs,was.pages[4].objs)
    await click('page');assert.deepEqual(await both(),[false,true]);await p.keyboard.press('Escape');await p.keyboard.press('Control+z');await wait(400);b=await book();assert(b.pages.every((q,i)=>q.w===(i?1000:1600)),'the others stand again');b.pages.slice(1).forEach((q,i)=>assert.deepEqual(q.objs,was.pages[i+1].objs,'page '+(i+2)))
    await p.keyboard.press('Control+z');await wait(400);b=await book();assert.deepEqual(b.pages.map(q=>[q.w,q.h,q.objs]),was.pages.map(q=>[q.w,q.h,q.objs]))
    // A page of a PDF offers no turning
    await click('p5');await wait(300);await click('paper');assert.equal(await p.locator('#pop [data-lie]').count(),0);await p.keyboard.press('Escape');await click('page');assert.equal(await p.locator('#pop [data-c=turn]').count(),0);await done();console.log('all ok',ms+' ms')
  }
  const slim=async()=>{
    const {p,wait,ready,click,book,box,leaf,stage,line,fresh,snap,done}=await open();await p.click('#plain');await wait(400);await fresh(true);assert.equal((await book()).pages[0].w,1600)
    // Clear of the floating bar on whichever side it stands
    let bar=await box('#float .strip'),l=await leaf(0),s=await stage();assert(bar.x<60&&l.x>=bar.x+bar.width,'beside the bar '+JSON.stringify([bar,l]));assert(s.over<=0&&l.w>s.w-140);await snap('-slim')
    await p.keyboard.press('b');await line(l.x+l.w-300,500,l.x+l.w-20,520);assert((await book()).pages[0].objs[0].pts.at(-1)[0]>1560)
    const g=await box('#float .grip');await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();await p.mouse.move(960,930,{steps:14});await p.mouse.up();await wait(700);l=await leaf(0);assert(Math.abs(l.w-(s.w-40))<3,'the whole width with the bar below '+JSON.stringify(l))
    // Seen upright in the same book, an added page keeps to the middle
    await p.locator('#float [data-c=more]').click();await p.locator('#pop [data-c=add]').click();await wait(300);await p.locator('#float [data-c=more]').click();await p.locator('#pop [data-c=paper]').click();await p.locator('#pop [data-lie=""]').click();await wait(400);l=await leaf(1);assert.equal(Math.round(l.w),1070);assert(Math.abs(l.x+l.w/2-s.x-s.w/2)<3);await done();console.log('slim ok')
  }
  try{const bad=(await Promise.allSettled([one(),all(),slim()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed sheets on their side')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
