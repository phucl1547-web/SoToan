// Cutting a region out of the PDF beside the notes: with an unsteady hand, let go anywhere over the notes, and several
// times in a row. `node cut.test.cjs folder` tries another build and only reports
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{PDFDocument,rgb}=require('pdf-lib'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url'),dir=process.argv[2]||'app',only=!!process.argv[2]
;(async()=>{
  const doc=await PDFDocument.create();for(let i=0;i<4;i++){const g=doc.addPage([600,840]);g.drawRectangle({x:60,y:500,width:480,height:240,color:rgb(.1,.5,.8)});g.drawText('Practice '+(i+1),{x:60,y:780})}
  const file={name:'Practice.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())},browser=await chromium.launch({channel:'msedge',headless:true}),bad=[]
  const run=async(flat,small)=>{
    const c=await browser.newContext({viewport:{width:1400,height:880},reducedMotion:'reduce'}),p=await c.newPage(),errors=[],wait=t=>p.waitForTimeout(t);p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message))
    const press=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),name=(flat?'board':'pages')+(small?' simple':'')
    await p.goto(pathToFileURL(resolve(dir,'index.html')).href);await wait(900);if(flat){await press('newBoard');await p.click('#ok');await wait(700)}
    const [f]=await Promise.all([p.waitForEvent('filechooser'),press('besidePdf')]);await f.setFiles(file);await p.waitForSelector('.slide.active');await wait(1200);if(small){await press('plain');await wait(500)}
    const cdp=await c.newCDPSession(p),pen=(type,x,y)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'left':'left',buttons:type==='mouseReleased'?0:1,clickCount:1,pointerType:'pen',force:.5})
    const drag=async(a,b)=>{await pen('mousePressed',...a);for(let i=1;i<=6;i++)await pen('mouseMoved',a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6);await pen('mouseReleased',...b);await wait(60)}
    const stage=()=>p.locator('#stage').boundingBox(),here=()=>p.locator('.clipBox').count(),kept=()=>p.evaluate(async flat=>{const g=r=>new Promise(ok=>r.onsuccess=()=>ok(r.result)),db=await g(indexedDB.open('SoToanOffline')),all=await g(db.transaction('books').objectStore('books').getAll());db.close();return all.filter(b=>b.slides&&!!b.pages[0].board===flat).flatMap(b=>b.pages.flatMap(q=>q.objs.filter(o=>o.kind==='image'))).length},!!flat),
      // The book is written to disk a moment later, longer on a busy machine. What is there must also stay so
      count=async want=>{const t=Date.now();while(await kept()!==want&&Date.now()-t<6000)await wait(100);await wait(700);return kept()}
    const region=async()=>{await p.keyboard.press('Escape');await wait(60);if(!await p.locator('#slides.cutting').count())await press('refCut');const v=await p.locator('.slide').first().boundingBox();await drag([v.x+60,v.y+110],[v.x+220,v.y+220]);return p.locator('.clipBox').boundingBox()}
    const check=async(what,f)=>{let ok=false;try{ok=await f()}catch(e){ok=false;if(!only)console.error(e)}console.log(ok?'ok  ':'FAIL',name,what);if(!ok)bad.push(name+' '+what)}
    let n=await count(0);const lands=async(what,to,from)=>check(what,async()=>{const b=await region(),a=from?from(b):[b.x+30,b.y+30];await drag(a,await to());const now=await count(n+1),ok=now===n+1;n=now;return ok&&await here()===0})
    await check('a tap beside the region keeps it',async()=>{const b=await region();await pen('mousePressed',b.x+b.width+60,b.y+60);await pen('mouseReleased',b.x+b.width+60,b.y+60);await wait(80);return await here()===1&&(await p.locator('.clipBox').boundingBox()).width===b.width})
    await check('a drag taken away keeps it',async()=>{const b=await region();await pen('mousePressed',b.x+30,b.y+30);await pen('mouseMoved',b.x+80,b.y+80);await p.evaluate(()=>{const s=document.querySelector('#slides');for(let i=0;i<20;i++)if(s.hasPointerCapture(i))s.releasePointerCapture(i)});await pen('mouseMoved',b.x+90,b.y+80);await pen('mouseReleased',b.x+90,b.y+80);await wait(80);return await here()===1&&await p.locator('.clipGhost').count()===0})
    await check('another region takes its place',async()=>{const b=await region();await drag([b.x+20,b.y+b.height+60],[b.x+120,b.y+b.height+130]);const a=await p.locator('.clipBox').boundingBox();return await here()===1&&a.y>b.y+100&&await p.locator('#clipBar .primary').isVisible()})
    const mid=async()=>{const s=await stage();return [s.x+s.width/2,s.y+s.height*.5]}
    await lands('let go on the paper',mid);await lands('taken by its edge',mid,b=>[b.x-7,b.y+40]);await lands('let go at the side',async()=>{const s=await stage();return [s.x+5,s.y+s.height*.6]})
    await lands('let go on a bar',async()=>{for(const q of ['#dock','#zoom','#float']){const b=await p.locator(q).boundingBox().catch(()=>null);if(b?.width&&b.width>30){const s=await stage(),x=b.x+b.width/2,y=b.y+b.height/2;if(x>s.x&&x<s.x+s.width&&y>s.y&&y<s.y+s.height)return [x,y]}}return mid()})
    if(!flat)await lands('let go between two pages',async()=>{await p.evaluate(()=>{const s=document.querySelector('#stage'),l=document.querySelectorAll('.leaf')[0];s.scrollTop=l.offsetTop+l.offsetHeight-s.clientHeight/2+4});await wait(300);const l=await p.locator('.leaf').first().boundingBox();return [l.x+l.width/2,l.y+l.height+4]})
    for(let i=0;i<3;i++)await lands('again '+(i+1),mid)
    await check('undo takes one away',async()=>{await p.keyboard.press('Escape');await p.keyboard.press('Control+z');const now=await count(n-1),ok=now===n-1;n=now;return ok})
    if(errors.length)bad.push(name+' '+errors);await c.close()
  }
  try{await Promise.all([run(0,0),run(1,0),run(0,1),run(1,1)]);console.log(bad.length?bad.length+' failed':'Passed cutting out of a PDF');if(!only)assert.deepEqual(bad,[])}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
