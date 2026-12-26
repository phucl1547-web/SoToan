// Long PDFs, in Edge: which part to take, chapters from the table of contents, and more pages of the same PDF later,
// as a notebook, beside notes and beside a board
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{PDFDocument,PDFName,PDFNumber,PDFHexString,rgb}=require('pdf-lib'),{resolve,join}=require('path'),{pathToFileURL}=require('url'),fs=require('fs'),os=require('os')
const dir=fs.mkdtempSync(join(os.tmpdir(),'pick-'))
async function make(name,n,parts,note){
  const doc=await PDFDocument.create();doc.setTitle(name+note);for(let i=1;i<=n;i++){const g=doc.addPage([300,400]);g.drawText('Trang '+i+note,{x:30,y:330,size:26,color:rgb(.1,.2,.4)})}
  if(parts){
    // [title, page, how far up it begins, sections]
    const c=doc.context,tie=(list,up)=>{const refs=list.map(()=>c.nextRef());list.forEach(([t,p,y,sub],i)=>{const d=c.obj({Title:PDFHexString.fromText(t),Parent:up,Dest:[doc.getPage(p-1).ref,PDFName.of('XYZ'),PDFNumber.of(0),PDFNumber.of(y??400),PDFNumber.of(0)]});if(i)d.set(PDFName.of('Prev'),refs[i-1]);if(refs[i+1])d.set(PDFName.of('Next'),refs[i+1]);if(sub){const s=tie(sub,refs[i]);d.set(PDFName.of('First'),s[0]);d.set(PDFName.of('Last'),s.at(-1));d.set(PDFName.of('Count'),PDFNumber.of(sub.length))}c.assign(refs[i],d)});return refs}
    const root=c.nextRef(),r=tie(parts,root);c.assign(root,c.obj({Type:'Outlines',First:r[0],Last:r.at(-1),Count:r.length}));doc.catalog.set(PDFName.of('Outlines'),root)
  }
  const f=join(dir,name+'.pdf');fs.writeFileSync(f,await doc.save());return f
}
;(async()=>{
  const {ranges}=await import('../../src/pdfpick.js')
  assert.deepEqual(ranges('3 - 5, 9;12',20),[3,4,5,9,12]);assert.deepEqual(ranges('18-, 1',20),[1,18,19,20]);assert.deepEqual(ranges('5,4-6',9),[4,5,6])
  for(const bad of ['','7-3','x','21','0-2','1-99','-'])assert.throws(()=>ranges(bad,20),undefined,bad)
  const [short,long,other]=await Promise.all([make('Ngan',100,null,''),make('Giao trinh',130,[['Chương 1 <b>Hàm số</b>',1,400,[['1.1 Giới hạn',1],['1.2 Đạo hàm',4]]],['Chương 2',8,400],['Chương 3',12,120],['Chương 4',20,400]],''),make('Khac',130,null,' khac')]),before=fs.readFileSync(long)
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1280,height:850},reducedMotion:'reduce',acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.stack))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    const book=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=k=>new Promise(r=>db.transaction(k).objectStore(k).getAll().onsuccess=e=>r(e.target.result)),info=(await all('info')).sort((a,b)=>b.at-a.at)[0],b=(await all('books')).find(b=>b.id===info.id);db.close();return {title:b.title,from:b.pages.map(p=>p.from||0),slide:b.pages.map(p=>p.slide??null),slides:b.slides?.map(s=>s.from),index:b.reader?.index,origin:b.origin,bgs:new Set([...b.pages,...b.slides||[]].map(p=>p.bg).filter(Boolean)).size}})
    // A hundred pages take about eleven seconds in a browser without a window
    const settle=async()=>{await wait(200);await p.waitForFunction(()=>!/Đang (nhập|đọc)/.test(document.querySelector('#toast').hidden?'':document.querySelector('#toast').innerText),null,{timeout:30000});await wait(250);await ready();await wait(200)}
    // While a file is still being opened the app takes no command, so it is asked again
    const give=async(f,k='import')=>{let fc;for(let i=0;i<12&&!fc;i++)[fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:1500}).catch(e=>{if(i>10)throw e}),run(k)]);await fc.setFiles(f)}
    const ask=()=>p.waitForSelector('dialog.picking[open]'),way=k=>p.click(`dialog [data-way=${k}]`),says=()=>p.locator('#taken').innerText(),ok=async()=>{await p.click('#ok');await p.waitForSelector('dialog[open]',{state:'detached'}).catch(()=>{});await settle()},range=async t=>{await way('range');await p.fill('#which',t)}
    const drop=f=>p.evaluate(async({b,n})=>{const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n,{type:'application/pdf'}));const s=document.querySelector('#stage');for(const t of ['dragover','drop'])s.dispatchEvent(new DragEvent(t,{bubbles:true,cancelable:true,dataTransfer:d}))},{b:fs.readFileSync(f).toString('base64'),n:f.split('/').pop()})
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    return {c,p,errors,wait,ready,run,book,settle,give,ask,way,says,ok,range,drop}
  }
  const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
  const asBook=async()=>{
    const {c,p,errors,run,ready,wait,book,settle,give,ask,way,says,ok,range}=await open()
    // Closed without an answer: nothing happens
    const was=await book();await give(long);await ask();assert.equal(await p.locator('dialog [data-way]').count(),3);assert.equal(await says(),'Sẽ nhập 130 trang');await p.keyboard.press('Escape');await wait(300);assert.deepEqual(await book(),was);assert(await p.locator('#toast').isHidden())
    // Chapters
    await give(long);await ask();await way('parts')
    const rows=await p.locator('.part').allInnerTexts();assert.deepEqual(rows.map(r=>r.replace(/\s*\n\s*/g,'|')),['Chương 1 <b>Hàm số</b>|1–7','1.1 Giới hạn|1–3','1.2 Đạo hàm|4–7','Chương 2|8–12','Chương 3|12–19','Chương 4|20–130'])
    await p.click('#ok');assert.match(await p.locator('#error').innerText(),/ít nhất một chương/)
    if(process.argv[2])await p.screenshot({path:process.argv[2]})
    await p.click('.part:nth-child(1)');assert.equal(await says(),'Sẽ nhập 7 trang');await p.click('.part:nth-child(2)');assert.equal(await says(),'Sẽ nhập 4 trang');await p.click('.part:nth-child(4)');assert.equal(await says(),'Sẽ nhập 9 trang');await ok()
    let b=await book();assert.equal(b.title,'Giao trinh');assert.deepEqual(b.from,seq(4,12));assert.equal(b.origin.name,'Giao trinh.pdf')
    // Another PDF is refused
    await give(other,'morePdf');await p.waitForFunction(()=>/PDF khác/.test(document.querySelector('#toast').innerText));assert.deepEqual((await book()).from,seq(4,12))
    // More of the same one, in its order; what is there is not taken again
    await give(long,'morePdf');await ask();assert.match(await p.locator('.about').innerText(),/9 trang đã có/);await way('parts');assert(await p.locator('.part:nth-child(4) input').isDisabled());await range('2-5, 200');assert.match(await says(),/chỉ có 130/);await p.click('#ok');assert(await p.locator('dialog[open]').count());await range('1-5, 40');assert.equal(await says(),'Sẽ nhập 4 trang');await ok()
    const full=[1,2,3,...seq(4,12),40];b=await book();assert.deepEqual(b.from,full);assert.equal(b.bgs,13)
    await run('undo');await wait(900);await ready();assert.deepEqual((await book()).from,seq(4,12));await run('redo');await wait(900);await ready();assert.deepEqual((await book()).from,full)
    await p.reload();await ready();assert.deepEqual((await book()).from,full);assert.equal(await p.locator('.leaf').count(),13)
    // Out as .sotoan and in again: it still knows its PDF
    const [d]=await Promise.all([p.waitForEvent('download'),run('backup')]);const f=join(dir,'x.sotoan');await d.saveAs(f);await give(f);await wait(900);await ready();b=await book();assert.deepEqual(b.from,full);assert.equal(b.origin.name,'Giao trinh.pdf')
    await give(long,'morePdf');await ask();await range('13');await ok();assert.deepEqual((await book()).from,[...seq(1,13),40])
    // Notes for it know the numbers too
    await run('reading');await wait(1500);await ready();b=await book();assert.deepEqual(b.slides,[...seq(1,13),40]);assert.equal(b.origin.name,'Giao trinh.pdf')
    assert.deepEqual(errors,[]);await c.close();console.log('as a notebook ok')
  }
  const direct=async()=>{
    // A hundred pages are opened at once, a hundred and thirty can be had whole
    const {c,p,errors,book,settle,give,ask,ok}=await open()
    await give(short);await p.waitForFunction(()=>/Đang nhập/.test(document.querySelector('#toast').innerText));assert.equal(await p.locator('dialog[open]').count(),0);await settle();assert.deepEqual((await book()).from,seq(1,100))
    await give(long);await ask();await ok();assert.deepEqual((await book()).from,seq(1,130));assert.deepEqual(errors,[]);await c.close();console.log('short and whole ok')
  }
  const besideNotes=async()=>{
    const {c,p,errors,run,ready,wait,book,give,ask,says,ok,range,drop}=await open()
    await drop(long);await ask();await range('10-12');await ok();let b=await book();assert.deepEqual(b.slides,[10,11,12]);assert.deepEqual(b.slide,[0,1,2]);assert.match(await p.locator('#slideNumber option').first().innerText(),/tr\. 10/)
    // Read page 11, then add some before and after. The place read and the notes stay with their pages
    await p.selectOption('#slideNumber','1');await wait(900);await ready();const m=await p.locator('.leaf').first().boundingBox();await run('pen');await p.mouse.move(m.x+100,m.y+200);await p.mouse.down();await p.mouse.move(m.x+260,m.y+230,{steps:6});await p.mouse.up();await wait(900);await ready()
    const inked=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return b.filter(b=>b.slides).flatMap(b=>b.pages.map(p=>p.objs?.length||0))});const ink=await inked();assert(ink[0]>0)
    await give(long,'morePdf');await ask();await range('5, 11, 90-91');assert.equal(await says(),'Sẽ nhập 3 trang');await ok()
    b=await book();assert.deepEqual(b.slides,[5,10,11,12,90,91]);assert.deepEqual(b.slide,[0,1,2,3,4,5]);assert.equal(b.index,2);assert.equal(await p.locator('.slide').count(),6)
    assert.deepEqual(await inked(),[0,...ink,0,0],'what is written stays with its page')
    await run('undo');await wait(900);await ready();b=await book();assert.deepEqual(b.slides,[10,11,12]);assert.deepEqual(b.slide,[0,1,2]);assert.deepEqual(errors,[]);await c.close()
    // Beside a board
    const q=await open();await q.run('newBoard');await q.wait(300);await q.p.click('#ok');await q.wait(600);await q.give(long,'besidePdf');await q.ask();await q.range('20-21');await q.ok();assert.deepEqual((await q.book()).slides,[20,21])
    await q.give(long,'morePdf');await q.ask();await q.range('1');await q.ok();const e=await q.book();assert.deepEqual(e.slides,[1,20,21]);assert.equal(e.from.length,1);assert.deepEqual(q.errors,[]);await q.c.close();console.log('beside notes and a board ok')
  }
  const bad=(await Promise.allSettled([asBook(),direct(),besideNotes()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);await browser.close()
  assert(fs.readFileSync(long).equals(before),'the PDF is as it was');fs.rmSync(dir,{recursive:true,force:true});process.exit(bad.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
