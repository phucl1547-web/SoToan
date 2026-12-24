// Bookmarks on pages, and flags on the endless board that bring back a view with the flag in the upper left corner
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs'),os=require('os'),{zipSync,strToU8,unzipSync,strFromU8}=require('fflate')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(reducedMotion='reduce')=>{
    const c=await browser.newContext({viewport:{width:1200,height:780},reducedMotion,acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms),click=k=>p.locator(`[data-c="${k}"]`).first().click(),esc=()=>p.keyboard.press('Escape'),box=q=>p.locator(q).first().boundingBox()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const pages=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(document.querySelector('.tab.on').dataset.id).onsuccess=e=>r(e.target.result));db.close();return b.pages})}
    const board=async()=>{await click('openTab');await click('newBoard');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board')&&!document.querySelector('dialog').open);await ready()}
    return {p,click,esc,box,pages,board,ready,wait,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const near=(a,b,m,d=2)=>assert(Math.abs(a-b)<=d,`${m}: ${a} ≠ ${b}`)
  const book=async()=>{
    const {p,click,esc,box,pages,ready,wait,snap,done}=await open(),K=p.keyboard,on=()=>p.locator('#pages .on').innerText();for(let i=0;i<5;i++)await click('add')
    await click('p0');await K.press('Control+b');assert.equal(await p.locator('.leaf .ribbon').count(),1);await click('p6');await click('marks');await click('mk-toggle');let all=await pages();assert.deepEqual(all.map(q=>!!q.mark),[true,false,false,false,false,false,true]);assert.notEqual(all[0].mark.color,all[6].mark.color);assert.equal(await p.locator('#pages .marked').count(),2)
    // A name, then back and forth
    await p.locator('#stage .ribbon').last().click();await p.fill('#name','Bài <b>khó</b>');await p.click('[data-ink="#904ac4"]');await p.click('#ok');await click('marks');await snap('-pages');assert.deepEqual((await p.locator('#pop .mk span').allInnerTexts()),['Trang 1','Bài <b>khó</b>'],'names are only text');await p.locator('#pop .mk button').first().click();await wait(300);assert.match(await on(),/1/);near((await box('.leaf')).y,(await box('#stage')).y+22,'its top is in view',4)
    await click('marks');await p.locator('#pop [data-c^=mk-go]').last().click();await wait(300);assert.match(await on(),/7/)
    // It moves with its page, a copy has none, and undo brings it back
    await click('page');await click('earlier');await wait(200);assert.deepEqual((await pages()).map(q=>!!q.mark),[true,false,false,false,false,true,false]);await click('page');await click('duplicate');await wait(200);assert.equal((await pages()).filter(q=>q.mark).length,2)
    await click('marks');await p.locator('#pop [data-c^=mk-drop]').first().click();assert.equal(await p.locator('#pop .mk').count(),1,'the list stays open');await esc();await K.press('Control+z');await wait(200);assert.equal((await pages()).filter(q=>q.mark).length,2);await p.reload();await ready();await wait(200);assert.equal(await p.locator('#pages .marked').count(),2)
    // The ribbon is not in the way of writing next to it
    await done();console.log('book ok')
  }
  const board=async motion=>{
    const {p,click,esc,box,pages,board,ready,wait,snap,done}=await open(motion),K=p.keyboard,fit=()=>p.locator('[data-c=fit]').first().innerText(),still=()=>wait(motion==='reduce'?120:1250),line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:8});await p.mouse.up()}
    await board();await line(300,300,500,320);await K.press('Control+b');await wait(motion==='reduce'?50:600);const s=await box('#stage'),tip=async n=>{const f=await p.locator('.flag').nth(n).evaluate(e=>{const m=new DOMMatrix(getComputedStyle(e).transform);return [m.e,m.f]});return f};near((await tip(0))[0],24,'x');near((await tip(0))[1],24,'y')
    // Somewhere else, larger
    await click('plus');await click('plus');const big=await fit();await p.mouse.move(600,400);for(let i=0;i<6;i++)await p.mouse.wheel(700,500);await wait(250);await click('marks');await click('mk-toggle');await wait(50);const m=(await pages())[0].marks;assert.equal(m.length,2);assert(m[1].x>m[0].x+1000);assert.deepEqual(m.map(q=>q.name),['Vị trí 1','Vị trí 2'])
    // Back to the first: the same view, with the flag in the corner
    await click('marks');await p.locator('#pop [data-c^=mk-go]').first().click();await still();assert.equal(await fit(),'100%');near((await tip(0))[0],24,'back x');near((await tip(0))[1],24,'back y');await snap('-board');await click('marks');await p.locator('#pop [data-c^=mk-go]').last().click();await still();assert.equal(await fit(),big);near((await tip(1))[0],24,'there x');near((await tip(1))[1],24,'there y')
    // The flag stays on its spot while the board moves
    await p.mouse.wheel(-60,-40);await wait(200);near((await tip(1))[0],24+60,'moved');near((await tip(1))[1],24+40,'moved')
    if(motion!=='reduce'){
      // A touch stops the flight, and nothing pulls the view away afterwards
      await click('marks');await p.locator('#pop [data-c^=mk-go]').first().click();await wait(150);await p.mouse.move(700,500);await p.mouse.down();await p.mouse.up();const a=await tip(0);await wait(500);assert.deepEqual(await tip(0),a);await done();console.log('flight ok');return
    }
    // Renamed and set down anew, here
        await p.locator('.flag').nth(1).click();await p.fill('#name','Định lý');await p.check('#again');await p.click('#ok');near((await tip(1))[0],24,'anew');assert.equal(await p.locator('.flag span').nth(1).innerText(),'Định lý')
    // With the floating bar in that corner the flag comes to lie beside it
    await p.click('#plain');await wait(150);const g=await box('#float .grip');await p.mouse.move(g.x+10,g.y+10);await p.mouse.down();await p.mouse.move(10,60,{steps:8});await p.mouse.up();await wait(150);
    // In the menu only while it has no button in the bar
    const listed=async()=>{await p.click('#float [data-c=more]');const n=await p.locator('#pop [data-c=marks]').count();await p.keyboard.press('Escape');return n},pick=async()=>{await p.click('#float [data-c=more]');await p.click('#pop [data-c=dress]');await p.click('#setup [data-pick=marks]');await p.click('#setup [data-c=setupClose]');await wait(150)}
    assert.equal(await listed(),0);await pick();assert.equal(await p.locator('#float [data-c=marks]').count(),0);assert.equal(await listed(),1);await pick()
    await p.click('#float [data-c=marks]');await p.locator('#pop [data-c^=mk-go]').first().click();await wait(150);const f=await box('.flag'),b=await box('#float');assert(f.x>=b.x+b.width-2,'beside the bar');await p.click('#plain')
    // Kept in the file; what does not belong is thrown out
    await wait(200);await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]),dir=fs.mkdtempSync(os.tmpdir()+'/mk-');await d.saveAs(dir+'/a.sotoan');const z=unzipSync(new Uint8Array(fs.readFileSync(dir+'/a.sotoan'))),k=JSON.parse(strFromU8(z['book.json']));assert.equal(k.pages[0].marks.length,2);k.title='Lạ';k.pages[0].marks.push({id:'x',name:'<img src=x>',color:'red;}',x:0,y:0,z:1},{id:'y',name:'ok',color:'#112233',x:'a',y:0,z:1});fs.writeFileSync(dir+'/b.sotoan',zipSync({...z,'book.json':strToU8(JSON.stringify(k))}))
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await ch.setFiles(dir+'/b.sotoan');await p.waitForFunction(()=>document.querySelector('.tab.on').innerText.includes('Lạ'));await ready();assert.equal(await p.locator('.flag').count(),2)
    // Flags are only on the board
    await p.locator('.tab',{hasText:'Sổ tay'}).locator('.name').click();await wait(250);assert.equal(await p.locator('.flag').count(),0);await done();console.log('board ok')
  }
  try{const bad=(await Promise.allSettled([book(),board('reduce'),board('no-preference')])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the bookmarks')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
