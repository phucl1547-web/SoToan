// Paper lying on its side: one page or all, content kept on the page, undo, long notebooks, PDF pages and export
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs'),os=require('os'),{PDFDocument}=require('pdf-lib')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),wait=t=>new Promise(r=>setTimeout(r,t))
  try{
    const c=await browser.newContext({viewport:{width:1500,height:900}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
    const ready=async()=>{await wait(450);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))},run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    const saved=async()=>{await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),q=r=>new Promise(k=>r.onsuccess=()=>k(r.result)),s=()=>db.transaction('books').objectStore('books'),info=(await q(db.transaction('info').objectStore('info').getAll())).sort((a,b)=>b.at-a.at),b=await q(s().get(info[0].id)),out=[]
      for(const g of b.pages)out.push({w:g.w,h:g.h,bg:!!g.bg,objs:b.split?await q(s().get(b.id+'/'+g.key)):g.objs});db.close();return out})}
    const draw=async(y,n=1)=>{const b=await p.locator('#paper').boundingBox();for(let i=0;i<n;i++){await p.mouse.move(b.x+120,b.y+y+i*30);await p.mouse.down();await p.mouse.move(b.x+320,b.y+y+12+i*30,{steps:6});await p.mouse.move(b.x+420,b.y+y+i*30,{steps:4});await p.mouse.up()}}
    const turn=async k=>{if(await p.locator('#pop').isHidden())await p.locator('#pageBar [data-c=paper]').click();await p.click(k==="all-wide"?'#pop [data-c=lieAll]':`#pop [data-lie="${k==="one-wide"?"1":""}"]`);await wait(500)},size=g=>g.w+'x'+g.h
    const low=g=>Math.max(...g.objs.flatMap(o=>o.pts.map(q=>q[1]))),far=g=>Math.max(...g.objs.flatMap(o=>o.pts.map(q=>q[0])))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await run('add');await wait(300);await draw(200,3)
    // One page: what fits stays exactly as it was
    let a=await saved();await turn('one-wide');let b=await saved();assert.deepEqual(b.map(size),['1000x1294','1600x1236','1000x1294']);assert.deepEqual(b[1].objs,a[1].objs)
    const paper=await p.locator('#paper').boundingBox();assert(Math.abs(paper.width/paper.height-1600/1236)<.01)
    // Ink still lands under the pen
    await p.mouse.click(1490,890);await draw(400);b=await saved();const k=paper.width/1600,last=b[1].objs.at(-1).pts[0];assert(Math.hypot(last[0]*k-120,last[1]*k-400)<1.5,last.join())
    // Too long for the page: all of it gets smaller, and turning back brings it back exactly
    await turn('one-tall');await p.mouse.click(1490,890);await p.evaluate(()=>document.querySelector('#stage').scrollBy(0,700));await wait(300);await draw(1350);a=await saved();assert(low(a[1])>1236)
    await turn('one-wide');b=await saved();assert(low(b[1])<=1236&&b[1].objs.length===a[1].objs.length&&b[1].objs[0].size<a[1].objs[0].size)
    await turn('one-tall');b=await saved();assert.deepEqual(b,a)
    await run('undo');await run('undo');assert.deepEqual(await saved(),a);console.log('one page ok')
    // All of a long notebook, most of whose pages rest on the disk
    for(let i=0;i<24;i++){await run('add');await wait(60)}await draw(200);await saved();await p.reload();await ready()
    const before=await saved();await turn('all-wide');b=await saved();assert.equal(b.length,27);assert(b.every(g=>size(g)==='1600x1236'));assert(b.every((g,i)=>g.objs.length===before[i].objs.length));assert(low(b[1])<=1236)
    await run('add');b=await saved();assert.equal(b.length,28);assert(b.every(g=>g.w===1600));await run('undo');await run('undo');await wait(300);assert.deepEqual(await saved(),before)
    await p.reload();await ready();assert.deepEqual(await saved(),before);console.log('long notebook ok')
    // PDF pages keep their shape; an exported page lies as it does on the screen, and one of a PDF is the original
    const dir=fs.mkdtempSync(os.tmpdir()+'/st-'),doc=await PDFDocument.create();doc.addPage([400,560]);fs.writeFileSync(dir+'/a.pdf',await doc.save())
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await ch.setFiles(dir+'/a.pdf');await p.waitForFunction(()=>document.querySelectorAll('#pages canvas').length===1,null,{timeout:20000});await saved()
    await run('add');await wait(200);await turn('one-wide');b=await saved();assert.deepEqual(b.map(size),['1000x1400','1600x1236']);await run('prev');await wait(300);await p.mouse.click(1490,890);await p.locator('#pageBar [data-c=paper]').click();assert.equal(await p.locator('[data-lie]').count(),0)
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),run('pdf')]);await d.saveAs(dir+'/b.pdf');const made=await PDFDocument.load(fs.readFileSync(dir+'/b.pdf')),[x,y]=made.getPages().map(g=>g.getSize())
    assert(x.width===400&&x.height===560&&Math.round(y.width)===952&&Math.round(y.height)===735,JSON.stringify([x,y]));assert.deepEqual(errors,[]);console.log('pdf ok')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
