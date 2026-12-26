// A PDF in a tab of its own, only to be read, the way from there to a book and back, and the lock that keeps a page upright
const {test,assert}=require('../lib/app.cjs'),{paper}=require('../lib/paper.cjs')
test('contents, links, search and regions, but no pen; made into a book later',{width:1400,height:900,deviceScaleFactor:2,reducedMotion:'reduce',wait:700},async({p,c,run,wait})=>{
  const file={name:'Giai tich.pdf',mimeType:'application/pdf',buffer:await paper()}
  const pick=async()=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles(file)},at=()=>p.evaluate(()=>+document.querySelector('#slideNumber').value+1),drawn=()=>p.evaluate(()=>[...document.querySelectorAll('.slide canvas')].filter(c=>c.width).map(c=>c.width))
  await p.evaluate(()=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k));delete v.pdf;localStorage.setItem(k,JSON.stringify(v))});await p.reload();await wait(700)
  // Asked how; leaving the question opens nothing
  await pick();await p.locator('.ways').waitFor();await p.keyboard.press('Escape');await wait(300);assert.equal(await p.locator('.slide').count(),0)
  await pick();await p.locator('.ways [data-way=read]').click();await p.locator('.slide').first().waitFor();await wait(900)
  assert.equal(await p.locator('.slide').count(),30);assert.equal(await p.locator('.tab.on .name').innerText(),'Giai tich')
  for(const q of ['#stage','#bar','#divider','#dock','#zoom','[data-c=refSync]','[data-c=refWide]','[data-c=refClose]','[data-c=refAdd]'])assert(!await p.locator(q).first().isVisible(),q+' is not there')
  // As sharp as the screen, and only near the view
  {const w=await drawn(),want=await p.evaluate(()=>Math.round(document.querySelector('.slide').getBoundingClientRect().width*2));assert(w.length>=1&&w.length<=5,'pages drawn '+w.length);assert(Math.abs(w[0]-Math.min(want,3600))<=3,w[0]+' for '+want)}
  // Keys of tools, undo and paste do nothing here
  for(const k of ['b','e','Control+z','Delete','v'])await p.keyboard.press(k);await wait(100);assert.deepEqual(await p.evaluate(()=>[document.querySelector('#stage').checkVisibility({visibilityProperty:true}),document.querySelector('#pop').hidden]),[false,true])
  // Contents
  await p.click('[data-c=refContents]');await p.locator('#contents button').first().waitFor();assert.deepEqual(await p.locator('#contents button').allInnerTexts(),['Mo dau','Chuong 1','Muc 1.1','Phu luc'])
  // One under the other from the top, all of them to be seen
  {const b=await p.evaluate(()=>{const n=document.querySelector('#contents').getBoundingClientRect();return [...document.querySelectorAll('#contents button')].map(e=>{const r=e.getBoundingClientRect();return [r.left-n.left,r.top-n.top,n.right-r.right]})});assert(b[0][1]<20,'starts at the top '+b[0][1]);for(const [i,[l,t,r]] of b.entries())assert(l>=0&&l<20&&r>=0&&(!i||t>b[i-1][1]+20),'entry '+i+' at '+[l,t,r])}
  await p.locator('#contents button',{hasText:'Phu luc'}).click();await wait(500);assert.equal(await at(),25);assert.equal(await p.locator('#contents .on').innerText(),'Phu luc')
  await p.click('[data-c=refBack]');await wait(300);assert.equal(await at(),1);assert(!await p.locator('[data-c=refBack]').isVisible());await p.click('[data-c=refContents]');await wait(200)
  // Links on the page: in the document to the very spot, or out of it
  await p.locator('.pdfLink').first().waitFor();const l=await p.locator('.pdfLink').first().boundingBox();await p.mouse.click(l.x+l.width/2,l.y+l.height/2);await wait(500);assert.equal(await at(),12)
  const off=await p.evaluate(()=>{const s=document.querySelector('#slides'),e=s.children[11];return (s.scrollTop-e.offsetTop)/e.offsetHeight});assert(off>.35&&off<.5,'half-way down the page '+off);await p.click('[data-c=refBack]');await wait(400);assert.equal(await at(),1)
  await p.evaluate(()=>{window.went=[];window.open=u=>{went.push(u)}});const u=await p.locator('.pdfLink').nth(1).boundingBox();await p.mouse.click(u.x+9,u.y+9);assert.deepEqual(await p.evaluate(()=>went),['https://example.com/a'])
  // Dragging from a link moves the page and opens nothing
  await p.mouse.move(l.x+20,l.y+20);await p.mouse.down();await p.mouse.move(l.x+20,l.y-150,{steps:5});await p.mouse.up();await wait(200);assert.equal(await at(),1);assert(await p.locator('#slides').evaluate(s=>s.scrollTop)>120)
  // Search, zoom, page number
  await p.keyboard.press('Control+f');await p.fill('#pdfQuery','lemma');await wait(900);assert.equal(await at(),21);await p.keyboard.press('Escape');await p.selectOption('#slideNumber','4');await wait(300);assert.equal(await at(),5)
  const w=()=>p.locator('.slide').nth(4).evaluate(e=>e.offsetWidth),w0=await w();await p.click('[data-c=refIn]');await wait(500);assert(await w()>w0*1.15);await p.click('[data-c=refFit]')
  // A region is copied
  await p.evaluate(()=>{window.copied=[];navigator.clipboard.write=async i=>{for(const t of i)copied.push((await t.getType('image/png')).size)}});await wait(300);await p.click('[data-c=refCut]');const s=await p.locator('.slide').nth(4).boundingBox();await p.mouse.move(s.x+80,s.y+60);await p.mouse.down();await p.mouse.move(s.x+500,s.y+260,{steps:5});await p.mouse.up();assert.equal(await p.locator('#clipBar .primary').innerText(),'Sao chép');await p.click('#clipBar .primary');await p.waitForFunction(()=>copied[0]>500)
  // Again after a reload: still for reading, at the same page
  await wait(900);await p.reload();await wait(1200);assert.equal(await p.locator('.slide').count(),30);assert.equal(await at(),5);assert(!await p.locator('#stage').isVisible())
  // Another tab lets go of all pages, and this one is as it was
  await run('new');await wait(300);if(await p.locator('dialog[open] #ok').isVisible())await p.click('#ok');await wait(700);assert.equal(await p.locator('.slide').count(),0);assert(await p.locator('#stage').isVisible());assert(await p.locator('#bar').isVisible());await p.locator('.tab',{hasText:'Giai tich'}).locator('.name').click();await wait(900);assert.equal(await at(),5)
  // On the shelf it shows its first page
  await run('shelf');await wait(1500);assert(await p.locator('#shelf .resume').count()||await p.locator('#shelf').isVisible());assert(!await p.locator('#toast').isVisible(),'no error');await p.keyboard.press('Escape');await wait(900);assert.equal(await at(),5)
  // Beside a book: read here, write there
  await p.click('#splitView');await wait(300);await p.locator('#pop .book').first().click();await wait(1500);assert.equal(await p.locator('#pane').count(),1);assert.equal(await p.locator('.slide').count(),30,'the PDF is still there');assert.match(await p.locator('#splitView').innerText(),/Tách/);await p.click('#splitView');await wait(900)
  if(!await p.locator('.slide').count()){await p.locator('.tab',{hasText:'Giai tich'}).locator('.name').click();await wait(900)}
  // To write on
  await p.click('[data-c=refWrite]');await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===30,null,{timeout:20000});await wait(900);assert.equal(await p.locator('.slide').count(),0);assert(await p.locator('#stage').isVisible());assert.equal(await p.locator('.tab.on .name').innerText(),'Giai tich')
  await run('pen');const q=await p.locator('#paper').boundingBox();const y=Math.max(q.y,100);await p.mouse.move(q.x+200,y+200);await p.mouse.down();await p.mouse.move(q.x+400,y+260,{steps:8});await p.mouse.up();await wait(300);assert(!await p.locator('[data-c=undo]').first().isDisabled());await wait(900);await p.reload();await wait(1200);assert.equal(await p.locator('.leaf').count(),30)
})
// From writing on a PDF to reading it and back, a closed tab that returns, hints that stop, and ink under the pen at once
// after the window was divided
test('small ways about',{height:800,reducedMotion:'reduce',wait:700},async({p,run,wait})=>{
  const tab=()=>p.locator('.tab.on .name').innerText(),count=()=>p.locator('.tab').count(),toast=()=>p.locator('#toast').isVisible()
  await run('fit')
  // Written on: read it at the same page, and back
  {const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles({name:'Dai so.pdf',mimeType:'application/pdf',buffer:await paper(9)})}
  await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===9);await wait(900);await p.evaluate(()=>document.querySelector('#pages [data-c=p4]').click());await wait(700)
  const q=await p.locator('#paper').boundingBox();await p.mouse.move(q.x+200,Math.max(q.y,100)+200);await p.mouse.down();await p.mouse.move(q.x+400,Math.max(q.y,100)+240,{steps:8});await p.mouse.up();await wait(900)
  await p.click('#bar [data-c=readPdf]');await p.locator('.slide').first().waitFor();await wait(700);assert.equal(await p.locator('.slide').count(),9);assert(!await p.locator('#stage').isVisible());assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.slide')].findIndex(e=>e.classList.contains('active'))),4);assert.equal(await count(),3)
  await p.click('[data-c=refWrite]');await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===9);await wait(500);assert.equal(await tab(),'Dai so');assert(!await p.locator('[data-c=undo]').first().isDisabled(),'the ink is there')
  // The second time it is the same tab
  await p.click('#bar [data-c=readPdf]');await p.locator('.slide').first().waitFor();await wait(500);assert.equal(await count(),3)
  // A closed tab
  await p.keyboard.press('Control+w');await wait(700);assert.equal(await count(),2);await p.keyboard.press('Control+Shift+T');await wait(900);assert.equal(await count(),3);assert.equal(await tab(),'Dai so · Đọc');await p.keyboard.press('Control+Shift+T');await wait(300);assert.equal(await count(),3)
  // The hint is told twice; a menu takes away what is still said
  await run('new');await wait(200);await p.click('#ok');await wait(600);for(const seen of [true,true,false]){await p.evaluate(()=>document.querySelector('#toast').hidden=true);await run('select');await wait(60);assert.equal(await toast(),seen);await run('pen')}
  // Two halves, and a stroke straight away: it begins where the pen came down
  const other=p.locator('.tab:not(.on)').first(),at=await other.getAttribute('data-id');await run('beside-'+at);await p.waitForSelector('#pane',{state:'attached'})
  const off=await p.evaluate(async()=>{
    const stage=document.querySelector('#stage'),s=stage.getBoundingClientRect(),paper=()=>document.querySelector('#paper').getBoundingClientRect()
    // The same as a change of the room that nothing has told the app of yet
    document.querySelector('#writing').style.paddingRight='40px'
    const x=s.left+s.width/2,y=s.top+s.height/2,ev=(t,b)=>stage.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,button:0,buttons:b,pointerType:'mouse',bubbles:true,isPrimary:true}))
    try{ev('pointerdown',1)}catch{}const a=paper();await new Promise(r=>setTimeout(r,300));const c=paper();ev('pointerup',0);document.querySelector('#writing').style.paddingRight='';return [a.width-c.width,a.left-c.left]
  });assert(off.every(v=>Math.abs(v)<1.1),'the paper had its size at the first touch '+off)
  // The plate under the tool in the hand follows the bar when the window gets narrower
  await run('splitView');await wait(900);await run('pen');for(const w of [900,1300]){await p.setViewportSize({width:w,height:800});await wait(400);const d=await p.evaluate(()=>{const c=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2},on=document.querySelector('#bar [data-c=pen]'),m=[...document.querySelectorAll('nav *')].find(e=>!e.dataset.c&&!e.closest('button')&&getComputedStyle(e).position==='absolute'&&e.offsetWidth>20&&e.offsetWidth<60);return m?c(m)-c(on):null});assert(d!==null&&Math.abs(d)<2,w+' plate off by '+d)}
})
// Whatever moves them; each book and each side has a lock of its own
test('locked, paper and PDF only go up and down',{hasTouch:true,reducedMotion:'reduce',wait:700},async({p,c,run,wait})=>{
  const cdp=await c.newCDPSession(p)
  for(let i=0;i<4;i++)await run('add');await wait(300);for(let i=0;i<3;i++)await run('plus');await wait(400);await p.evaluate(()=>document.querySelector('#stage').scrollTop=900)
  const touch=async(...q)=>{const put=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t.map(([x,y],id)=>({x,y,id}))});await put('touchStart',q[0]);for(let k=1;k<q.length;k++)for(let i=1;i<=6;i++)await put('touchMove',q[k].map(([x,y],n)=>[q[k-1][n][0]+(x-q[k-1][n][0])*i/6,q[k-1][n][1]+(y-q[k-1][n][1])*i/6]));await put('touchEnd',[]);await wait(500)}
  const every=async(what,box,at,free)=>{
    const s=await p.locator(box).boundingBox(),x=s.x+s.width/2,y=s.y+s.height/2,ways={
      wheel:async()=>{await p.mouse.move(x,y);for(let i=0;i<5;i++)await p.mouse.wheel(40,30)},shift:async()=>{await p.mouse.move(x,y);await p.keyboard.down('Shift');await p.mouse.wheel(0,120);await p.keyboard.up('Shift')},
      hand:async()=>{await run('pan');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-90,y-60,{steps:8});await p.mouse.up();await run('pen')},
      H:async()=>{await p.mouse.move(x,y);await p.keyboard.down('h');await p.mouse.move(x-90,y-60,{steps:8});await p.keyboard.up('h')},
      finger:()=>touch([[x,y]],[[x-100,y-70]]),'two fingers':()=>touch([[x-60,y],[x+60,y]],[[x-140,y-70],[x-20,y-70]])}
    for(const [k,f] of Object.entries(ways)){const a=await at();await f();await wait(250);const b=await at(),dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);if(free)assert(dx>5||['two fingers','shift'].includes(k),`${what} ${k} goes sideways when free ${dx}`);else{assert(dx<=(k==='two fingers'?8:1),`${what} ${k} went sideways by ${dx}`);if(k!=='shift')assert(dy>15,`${what} ${k} goes down ${dy}`)}}
  }
  const page=()=>p.evaluate(()=>[document.querySelector('#stage').scrollLeft,document.querySelector('#stage').scrollTop]),lock=()=>p.locator('#zoom [data-c=upright]')
  await every('pages','#stage',page,true);await lock().click();assert.equal(await lock().getAttribute('aria-pressed'),'true');await p.evaluate(()=>document.querySelector('#stage').scrollTop=900);await every('pages','#stage',page)
  // Enlarging still works
  {const z=()=>p.locator('#paper').evaluate(e=>e.offsetWidth),a=await z(),s=await p.locator('#stage').boundingBox();await p.mouse.move(s.x+400,s.y+400);await p.keyboard.down('Control');await p.mouse.wheel(0,-200);await p.keyboard.up('Control');await wait(400);assert(await z()>a*1.2)}
  // Another book is free; this one is still locked, also after a new start
  await run('newBoard');await wait(300);if(await p.locator('dialog[open] #ok').isVisible())await p.click('#ok');await wait(500);assert.equal(await lock().getAttribute('aria-pressed'),'false')
  const grid=()=>p.evaluate(()=>window.cam||[0,0]);await run('pen')
  // A board: the ink drawn on it tells where it is
  const ink=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x=1e9,y=1e9;for(let i=0;i<d.length;i+=4)if(d[i]>150&&d[i+1]<110&&d[i+2]<110&&d[i+3]>200){const n=i/4;x=Math.min(x,n%c.width);y=Math.min(y,Math.floor(n/c.width))}return [x,y]})
  await run('#dc473e');{const s=await p.locator('#stage').boundingBox();await p.mouse.move(s.x+860,s.y+620);await p.mouse.down();await p.mouse.move(s.x+960,s.y+700,{steps:6});await p.mouse.up()}await wait(300)
  await lock().click();await wait(200);await run('done');const was=await ink();assert(was[0]<1e8,'ink is seen')
  {const s=await p.locator('#stage').boundingBox(),x=s.x+500,y=s.y+300;await p.mouse.move(x,y);await p.mouse.wheel(60,50);await wait(200);let q=await ink();assert.deepEqual([q[0]-was[0],q[1]<was[1]-30],[0,true],'wheel on a board '+q+' '+was);await run('pan');await p.mouse.down();await p.mouse.move(x-120,y-60,{steps:6});await p.mouse.up();await wait(300);const r=await ink();assert.deepEqual([r[0]-was[0],r[1]<q[1]-30],[0,true],'hand on a board')}
  await p.locator('.tab').first().locator('.name').click();await wait(500);assert.equal(await lock().getAttribute('aria-pressed'),'true');await wait(700);await p.reload();await wait(1000);assert.equal(await lock().getAttribute('aria-pressed'),'true')
  // The PDF beside it has its own
  await lock().click();const [f]=await Promise.all([p.waitForEvent('filechooser'),run('besidePdf')]);await f.setFiles({name:'a.pdf',mimeType:'application/pdf',buffer:await paper(12)});await p.locator('.slide').first().waitFor();await wait(500);for(let i=0;i<4;i++)await run('refIn');await wait(300);await p.locator('#slides').evaluate(s=>{s.scrollLeft=120;s.scrollTop=500})
  const pdf=()=>p.evaluate(()=>[document.querySelector('#slides').scrollLeft,document.querySelector('#slides').scrollTop]);await every('PDF','#slides',pdf,true);await p.locator('#slides').evaluate(s=>{s.scrollLeft=120;s.scrollTop=900});await p.click('[data-c=refLock]');await wait(100);await every('PDF','#slides',pdf);assert.equal(await lock().getAttribute('aria-pressed'),'false','the notes are free')
})
// A page that fits its view can still be moved aside, unless it is locked
test('a PDF that is only read moves sideways at its usual size',{width:1200,height:800,wait:600},async({p,run,choose,wait})=>{
  await p.evaluate(()=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k)||'{}');v.pdf='read';localStorage.setItem(k,JSON.stringify(v))});await p.reload();await wait(900);await choose('import','a.pdf',await paper(6));await p.locator('.slide').first().waitFor();await wait(500)
  const off=()=>p.evaluate(()=>{const s=document.querySelector('#slides').getBoundingClientRect(),q=document.querySelector('.slide').getBoundingClientRect();return Math.round(q.left+q.width/2-s.left-document.querySelector('#slides').clientWidth/2)}),b=await p.locator('#slides').boundingBox(),x=b.x+b.width/2,y=b.y+300
  const drag=async d=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+d,y-40,{steps:6});await p.mouse.up();await wait(200)}
  assert(Math.abs(await off())<=1,'in the middle at first');await drag(150);assert(Math.abs(await off()-150)<=3,'by hand '+await off())
  await p.mouse.move(x,y);await p.mouse.wheel(-60,0);await wait(250);assert(Math.abs(await off()-210)<=3,'two fingers '+await off())
  await p.click('[data-c=refLock]');const was=await off();await drag(-120);await p.mouse.move(x,y);await p.mouse.wheel(80,40);await wait(250);assert.equal(await off(),was,'locked')
  await p.click('[data-c=refLock]');await drag(-80);const at=await off();assert(at<was-70,'free again');await wait(900);await p.reload();await p.locator('.slide').first().waitFor();await wait(600);assert(Math.abs(await off()-at)<=2,'there again after a new start '+at+' '+await off())
  await run('refFit');await wait(200);assert(Math.abs(await off())<=1,'back in the middle');for(const w of [760,1300,900,1200]){await p.setViewportSize({width:w,height:800});await wait(250);assert(Math.abs(await off())<=2,'in the middle of a window of '+w+' '+await off())}
  await run('refIn');await run('refIn');await run('refOut');await run('refOut');await wait(200);assert(Math.abs(await off())<=1,'and still there after enlarging')
})
// A scanned book keeps each page as one JPEG 2000 picture: here a blue square of 64 dots
test('scanned pages are not white, read or written on',{width:1200,height:800,wait:600},async({p,run,choose,wait})=>{
  const jpx=Buffer.from('/0//UQAvAAAAAABAAAAAQAAAAAAAAAAAAAAAQAAAAEAAAAAAAAAAAAADBwEBBwEBBwEB/1IADAAAAAEBBQQEAAD/XAAjIncedup26na8bwBvAG7iZ0xnTGdkUANQA1BFV9JX0ldh/2QAEQABS2FrYWR1LXY1LjIuMf+QAAoAAAAAADgAAf+Tz+wOCI+dKkbJG8fwDgHNiz5s0FTD7AQIgY7CgICAgICAgICAgICAgICA/9k=','base64')
  const {PDFDocument}=require('pdf-lib'),d=await PDFDocument.create(),im=d.context.register(d.context.stream(jpx,{Type:'XObject',Subtype:'Image',Width:64,Height:64,ColorSpace:'DeviceRGB',BitsPerComponent:8,Filter:'JPXDecode'}))
  for(let i=0;i<2;i++){const g=d.addPage([600,800]);g.node.setXObject(require('pdf-lib').PDFName.of('Scan'),im);g.node.set(require('pdf-lib').PDFName.of('Contents'),d.context.register(d.context.stream('q 600 0 0 800 0 0 cm /Scan Do Q')))}
  const file=Buffer.from(await d.save()),middle=s=>p.locator(s).first().evaluate(c=>{const k=document.createElement('canvas');k.width=k.height=1;const x=k.getContext('2d');x.drawImage(c,c.width/2,c.height/2,1,1,0,0,1,1);return [...x.getImageData(0,0,1,1).data]})
  const blue=q=>q[2]>q[0]+60&&q[0]<90&&q[3]===255
  for(const [way,s] of [['read','.slide canvas'],['write','#sheet']]){
    await p.evaluate(way=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k)||'{}');v.pdf=way;localStorage.setItem(k,JSON.stringify(v))},way);await p.reload();await wait(900)
    await choose('import','scan.pdf',file);await p.locator(s).first().waitFor();await wait(1500);const q=await middle(s);assert(blue(q),way+': the page is '+q)
  }
})
test('every switch in the settings can be pressed, with a page, a PDF that is only read, or the shelf in front',{width:1200,height:900,wait:600},async({p,run,wait})=>{
  const flip=async where=>{
    await run('setup');await p.locator('#setup').waitFor();const cats=await p.evaluate(()=>[...document.querySelectorAll('#setup [data-c^=cat-]')].map(b=>b.dataset.c));assert(cats.length>2);let n=0
    for(const cat of cats){
      await p.locator(`#setup [data-c="${cat}"]`).click();await wait(80)
      for(const id of await p.evaluate(()=>[...document.querySelectorAll('#setup .onoff[data-c]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.c))){
        const b=p.locator(`#setup .onoff[data-c="${id}"]`),was=await b.getAttribute('aria-checked')
        for(const want of [was==='true'?'false':'true',was]){/* the switch itself: other buttons may stand in its row */await b.locator('i').click();await wait(40);assert.equal(await b.getAttribute('aria-checked'),want,`${id} ${where}`)}
        n++
      }
    }
    assert(n>=4,'switches seen '+n);assert(await p.locator('#setup').isVisible());await run('setupClose');await wait(150);return n
  }
  const n=await flip('with a page')
  await p.evaluate(()=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k)||'{}');v.pdf='read';localStorage.setItem(k,JSON.stringify(v))});await p.reload();await wait(700)
  const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles({name:'a.pdf',mimeType:'application/pdf',buffer:await paper()});await p.locator('.slide').first().waitFor();await wait(500)
  assert.equal(await flip('with a PDF'),n);await run('shelf');await p.locator('#shelf .item').first().waitFor();await wait(300);assert.equal(await flip('with the shelf'),n)
})
