// Several books open at once, one tab each: switching, closing, order, memory and files, in Edge
const {chromium}=require('playwright'),{PDFDocument}=require('pdf-lib'),{zipSync,strToU8}=require('fflate'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(opt={})=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},...opt}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms),click=k=>p.locator(`[data-c="${k}"]`).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const names=()=>p.locator('.tab .name').allInnerTexts(),active=()=>p.locator('.tab.on').innerText().then(s=>s.trim()),name=s=>p.locator('.tab .name',{hasText:s})
    const go=async s=>{await name(s).click();await p.waitForFunction(s=>document.querySelector('#title input').value===s,s);await wait(60)}
    const make=async(s,board)=>{await click('openTab');await click(board?'newBoard':'new');await p.fill('#name',s);await p.click('#ok');await p.waitForFunction(s=>document.querySelector('#title input').value===s,s);await ready();await p.waitForFunction(()=>!document.querySelector('dialog').open)}
    const line=async(x,y,u=x+200,v=y+20)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:5});await p.mouse.up()}
    // Everything saved, as "title: strokes per page"
    const stored=async()=>{await wait(420);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return Object.fromEntries(b.map(b=>[b.title,b.pages.map(g=>g.objs.length).join(' ')]))})}
    const can=k=>p.locator(`#actions [data-c="${k}"]`).isEnabled(),leaf=i=>p.evaluate(i=>{const r=document.querySelectorAll('.leaf')[i].getBoundingClientRect();return [r.left,r.top,r.width].map(Math.round)},i)
    const see=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png'})}
    return {c,p,errors,ready,wait,click,names,active,name,go,make,line,stored,can,leaf,see,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const first='Sổ tay Toán học'
  const switching=async()=>{
    const {p,wait,click,names,active,name,go,make,line,stored,can,leaf,see,done}=await open(),start=(await stored())[first]
    assert.deepEqual(await names(),[first]);assert.equal(await p.locator('.shut').count(),0,'the only tab stays')
    await make('Hình học');assert.deepEqual(await names(),[first,'Hình học']);assert.equal(await active(),'Hình học');await line(500,400);await line(500,450);assert(await p.evaluate(()=>[...document.querySelectorAll('.tab .name span')].every(s=>s.scrollWidth<=s.clientWidth)),'whole names while there is room');await see('two')
    // The other book comes up with its own undo steps, and undoing there leaves this one alone
    await go(first);assert.equal(await can('undo'),false);await line(600,500);assert.equal(await can('undo'),true);await go('Hình học');assert.equal(await can('undo'),true);await p.keyboard.press('Control+z');assert.equal(await can('redo'),true);let s=await stored();assert.equal(s['Hình học'],'1');assert.notEqual(s[first],start)
    await go(first);assert.equal(await can('redo'),false);await p.keyboard.press('Control+z');s=await stored();assert.equal(s[first],start);assert.equal(s['Hình học'],'1');await go('Hình học');await p.keyboard.press('Control+y');assert.equal((await stored())['Hình học'],'2')
    // Back at the same place and size
    await go(first);await p.mouse.move(700,500);await p.keyboard.down('Control');await p.mouse.wheel(0,-240);await p.keyboard.up('Control');await wait(200);for(let i=0;i<12;i++)await p.mouse.wheel(0,120);await wait(350);const at=[await leaf(0),await leaf(1)],z=await p.locator('[data-c=fit]').innerText();assert.notEqual(z,'100%');await go('Hình học');assert.equal(await p.locator('[data-c=fit]').innerText(),'100%');await go(first);await wait(200);assert.deepEqual([await leaf(0),await leaf(1)],at);assert.equal(await p.locator('[data-c=fit]').innerText(),z)
    // Written and left at once: nothing is lost, nothing lands in the other book
    await go('Hình học');await line(500,520);await name(first).click();await wait(300);s=await stored();assert.equal(s['Hình học'],'3');assert.equal(s[first],start)
    // Clicking around quickly ends at the last click
    await p.evaluate(()=>{const t=n=>[...document.querySelectorAll('.tab .name')][n].click();t(1);t(0);t(1);t(0);t(1)});await wait(500);assert.equal(await active(),'Hình học');assert.equal(await p.locator('#title input').inputValue(),'Hình học')
    // A new name shows on the tab
    await name('Hình học').dblclick();await p.keyboard.type('bỏ dở');await p.keyboard.press('Escape');assert.equal(await active(),'Hình học','Escape keeps the name');assert.equal(await p.locator('#title input').isVisible(),false);await click('openTab');await click('rename');{const [a,b]=await p.evaluate(()=>['#title input','.tab.on'].map(q=>document.querySelector(q).getBoundingClientRect().toJSON()));assert(a.left>b.left&&a.right<b.right&&a.top>=b.top&&a.bottom<=b.bottom,'typed on the tab')}await see('rename');await p.keyboard.type('Đại số & <b>');await p.keyboard.press('Enter');assert.deepEqual(await names(),[first,'Đại số & <b>']);await p.waitForTimeout(450)
    // Open again after a restart
    await p.reload();await wait(500);assert.deepEqual(await names(),[first,'Đại số & <b>']);assert.equal(await active(),'Đại số & <b>');await click('openTab');await p.locator('#pop .book').first().waitFor();assert.equal(await p.locator('#pop .book').count(),2);await p.locator('#pop .book',{hasText:first}).click();await wait(300);assert.equal(await active(),first);assert.equal((await names()).length,2,'a book has one tab')
    await click('focus');assert.equal(await p.locator('#tabs').isVisible(),false);await done();console.log('switching ok')
  }
  const closing=async()=>{
    const {p,wait,click,names,active,name,go,make,line,stored,see,done}=await open(),key=k=>p.keyboard.press(k)
    for(const n of ['A1','B2','C3','D4'])await make(n);assert.equal((await names()).length,5);await line(500,400)
    // The one being read makes way for its neighbour, another one just goes
    await go('B2');await p.locator('.tab.on .shut').click();await wait(250);assert.deepEqual(await names(),[first,'A1','C3','D4']);assert.equal(await active(),'C3');assert.match(await p.locator('#toast').innerText(),/vẫn còn/);await p.locator('.tab',{hasText:'A1'}).locator('.shut').click();await wait(100);assert.equal(await active(),'C3')
    await name(first).click({button:'middle'});await wait(100);assert.deepEqual(await names(),['C3','D4']);await key('Control+w');await wait(250);assert.deepEqual(await names(),['D4']);assert.equal(await p.locator('.shut').count(),0);{const [a,b]=await p.evaluate(()=>['#strip','.tab'].map(q=>document.querySelector(q).getBoundingClientRect().toJSON()));assert(Math.abs(a.left-b.left)<1&&Math.abs(a.width-b.width)<1&&b.width>200,'a single tab is not cut off')}
    const s=await stored();assert.equal(Object.keys(s).length,5,'closing deletes nothing');assert.equal(s.D4,'1')
    await click('openTab');await p.locator('#pop .book').first().waitFor();await see('menu');await p.locator('#pop .book',{hasText:'A1'}).click();await wait(250);await make('E5');assert.deepEqual(await names(),['D4','A1','E5'])
    // Choosing the tab that is already open must not block the next choice
    await name('E5').click();await wait(150);await name('A1').click();await wait(300);assert.equal(await active(),'A1','can still leave');await name('E5').click();await wait(300);assert.equal(await active(),'E5')
    // The keyboard walks round, also while a name is being typed
    {const names=await p.locator('.tab .name').allInnerTexts(),was=await active();for(const n of [1,3,2,names.length]){await key(String(n));await wait(300);assert.equal(await active(),names[n-1].trim(),'number '+n)}await key('9');await wait(200);assert.equal(await active(),names.at(-1).trim(),'no such tab');await key(String(names.findIndex(t=>t.trim()===was)+1));await wait(300);assert.equal(await active(),was)}
    await key('Control+Tab');await wait(250);assert.equal(await active(),'D4');await key('Control+Shift+Tab');await wait(250);assert.equal(await active(),'E5');await p.locator('.tab.on .name').dblclick();await p.locator('#title input').fill('E6');await key('Control+Tab');await wait(300);assert.deepEqual(await names(),['D4','A1','E6']);assert.equal(await active(),'D4');await key('Control+Tab');await key('Control+Tab');await wait(300);assert.equal(await active(),'E6')
    // Dragging changes the order, which lasts; it does not open the tab
    const b=async s=>{const r=await p.locator('.tab',{hasText:s}).boundingBox();return [r.x+60,r.y+15]},from=await b('D4'),to=await b('E6');await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(to[0]+20,to[1]+3,{steps:10});await see('drag');await p.mouse.up();await wait(150);assert.deepEqual(await names(),['A1','E6','D4']);assert.equal(await active(),'E6');await p.reload();await wait(500);assert.deepEqual(await names(),['A1','E6','D4']);assert.equal(await active(),'E6')
    await done();console.log('closing ok')
  }
  // More books than are kept in memory. A board keeps its view
  const many=async()=>{
    const {p,wait,names,active,go,make,line,stored,can,leaf,see,done}=await open({viewport:{width:1024,height:768}})
    await make('Bảng',true);await line(400,300);await p.mouse.move(500,400);await p.mouse.wheel(0,300);await wait(300);const look=()=>p.evaluate(()=>{const c=document.querySelector('#sheet');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.reduce((a,v,i)=>(a*31+v)|0,7)}),seen=await look()
    await go(first);for(let i=0;i<6;i++)await p.mouse.wheel(0,120);await wait(300);const at=await leaf(0);await line(500,400);const s=(await stored())[first];for(let i=1;i<=8;i++){await make('Sổ số '+i);if(i===2)await line(500,400)}
    assert.equal((await names()).length,10);await see('many');const box=await p.locator('#strip').boundingBox(),on=await p.locator('.tab.on').boundingBox();assert(on.x>=box.x-1&&on.x+on.width<=box.x+box.width+1,'the open tab is in view');assert(await p.locator('#openTab').isVisible());const plus=await p.locator('#openTab').boundingBox();assert(plus.x+plus.width<1024)
    await go(first);assert.deepEqual(await leaf(0),at,'place kept');assert.equal(await can('undo'),false);assert.equal((await stored())[first],s);await line(500,460);assert.notEqual((await stored())[first],s)
    await go('Bảng');await wait(200);assert.equal(await look(),seen,'the board looks the same');assert(await p.evaluate(()=>document.body.classList.contains('board')));await go('Sổ số 2');assert.equal(await p.evaluate(()=>document.body.classList.contains('board')),false);assert.equal((await stored())['Sổ số 2'],'1');await go('Sổ số 8');await go('Sổ số 2');assert.equal(await active(),'Sổ số 2')
    await done();console.log('many ok')
  }
  const files=async()=>{
    const {p,errors,wait,click,names,active,ready,see,c}=await open(),pdf=async n=>{const d=await PDFDocument.create();for(let i=0;i<n;i++)d.addPage([400,500]).drawText('Trang '+(i+1));return Buffer.from(await d.save())},book=Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'x',title:'Từ máy khác',index:0,pages:[{w:1000,h:1294,paper:'grid',objs:[]}]}))}))
    await click('import');assert(await p.locator('#file').evaluate(f=>f.multiple));await p.setInputFiles('#file',[{name:'Đề 1.pdf',mimeType:'application/pdf',buffer:await pdf(2)},{name:'hỏng.sotoan',mimeType:'',buffer:Buffer.from('không phải zip')},{name:'Đề 2.pdf',mimeType:'application/pdf',buffer:await pdf(3)},{name:'sổ.sotoan',mimeType:'',buffer:book}])
    await p.waitForFunction(()=>document.querySelectorAll('.tab').length===4,null,{timeout:25000});await p.waitForFunction(()=>/Không mở được: hỏng.sotoan/.test(document.querySelector('#toast').innerText));await ready();assert.deepEqual(await names(),[first,'Đề 1','Đề 2','Từ máy khác']);assert.equal(await active(),'Từ máy khác');await see('files')
    await p.locator('.tab .name',{hasText:'Đề 2'}).click();await wait(400);assert.equal(await p.locator('#count').innerText(),'3');assert(errors.length&&errors.every(e=>/invalid zip|hỏng.sotoan/.test(e)),'only the broken file '+errors);await click('img');assert.equal(await p.locator('#file').evaluate(f=>f.multiple),false);await c.close();console.log('files ok')
  }
  // One row of tools, whole at every usual width, and nothing left of the large name
  const bar=async()=>{
    for(const width of [1920,1300,1024,900]){
      const {p,see,done}=await open({viewport:{width,height:700}}),m=await p.evaluate(()=>{const h=document.querySelector('header'),r=h.getBoundingClientRect(),n=document.querySelector('nav');return {top:r.top,h:r.height,cut:n.scrollWidth-n.clientWidth,stage:document.querySelector('#stage').getBoundingClientRect().top,rows:new Set([...h.querySelectorAll('button')].map(b=>Math.round(b.getBoundingClientRect().top))).size,words:h.innerText.trim(),named:[...h.querySelectorAll('button')].every(b=>b.title&&b.getAttribute('aria-label')),first:h.firstElementChild.id}})
      assert(m.cut<=0,width+' all tools in sight, over by '+m.cut);assert.equal(m.rows,1);assert.equal(m.words,'');assert(m.named,'every button says what it is when pointed at');assert.equal(m.first,'bar');assert(m.stage<=86,'top takes '+m.stage);await see('bar'+width);await done()
    }console.log('bar ok')
  }
  const phone=async()=>{const {p,make,see,done}=await open({viewport:{width:400,height:750}});await make('Hai');await make('Ba');const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#openTab').getBoundingClientRect().right]);assert(w[0]<=400&&w[1]<=400,'fits '+w);await see('phone');await done();console.log('phone ok')}
  try{const bad=(await Promise.allSettled([switching(),closing(),many(),files().then(phone),bar()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed tabs')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
