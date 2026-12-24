// Copy, cut and paste of what is selected, and the felt eraser of the chalkboard, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  // The system's own keys for this
  const M=process.platform==='darwin'?'Meta':'Control'
  const browser=await chromium.launch({channel:'msedge',headless:true}),c=await browser.newContext({viewport:{width:1300,height:900}}),p=await c.newPage(),errors=[],K=p.keyboard;p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack))
  await c.addInitScript(()=>{
    // What is heard: every sound goes through this on its way out
    const to=AudioNode.prototype.connect;window.ear=null;AudioNode.prototype.connect=function(n,...a){if(n===this.context.destination){if(!window.ear){window.ear=this.context.createAnalyser();ear.fftSize=2048;ear.smoothingTimeConstant=0;to.call(ear,n)}return to.call(this,ear)}return to.call(this,n,...a)}
    window.listen=()=>{if(!window.ear)return null;const t=new Float32Array(2048),f=new Float32Array(1024);ear.getFloatTimeDomainData(t);ear.getFloatFrequencyData(f);let s=0,m=0;f.forEach((v,i)=>{const e=10**(v/10);s+=e;m+=e*i});return {loud:Math.sqrt(t.reduce((a,v)=>a+v*v,0)/2048),centre:s?m/s*ear.context.sampleRate/2048:0}}
  })
  const wait=t=>p.waitForTimeout(t),run=(k,f=p)=>f.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
  // All that is stored: by title, the objects of every page
  const all=async()=>{await wait(1100);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result)),pics=await new Promise(r=>db.transaction('img').objectStore('img').getAllKeys().onsuccess=e=>r(e.target.result));db.close()
    return {pics,books:Object.fromEntries(b.filter(b=>b.pages).map(b=>[b.title,b.pages.map(g=>g.objs.map(o=>{const q=o.kind==='stroke'&&!o.q?{x:Math.min(...o.pts.map(v=>v[0])),y:Math.min(...o.pts.map(v=>v[1])),w:Math.max(...o.pts.map(v=>v[0]))-Math.min(...o.pts.map(v=>v[0]))}:o;return {kind:o.kind,x:q.x,y:q.y,w:q.w,size:o.size,color:o.color,img:o.img,packed:!!o.q}}))]))}})}
  const board=async n=>{await run('newBoard');await p.fill('#name',n);await p.click('#ok');await wait(500)},line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:8});await p.mouse.up()}
  const loop=async(x,y,u,v)=>{await run('select');await p.mouse.move(x,y);await p.mouse.down();for(const q of [[u,y],[u,v],[x,v],[x,y+4]])await p.mouse.move(...q,{steps:6});await p.mouse.up();await wait(150)},near=(a,b,d,m)=>assert(Math.abs(a-b)<=d,`${m}: ${a} ${b}`)
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
  try{
    await board('A');await run('pen');await line(400,300,500,330);await line(400,350,500,380);await wait(200)
    let was=(await all()).books.A[0];assert.equal(was.length,2);const r=await p.locator('#stage').boundingBox()
    // Nothing selected: nothing happens, and what was copied before stays
    await K.press(M+'+c');await K.press(M+'+v');assert.equal((await all()).books.A[0].length,2)
    await loop(370,270,530,410);await K.press(M+'+c');await p.mouse.move(800,600);await K.press(M+'+v');let now=(await all()).books.A[0];assert.equal(now.length,4);assert.deepEqual(now.slice(0,2),was)
    near((now[2].x+Math.max(now[2].x+now[2].w,now[3].x+now[3].w))/2,800-r.x,3,'where the pointer is');near(now[3].y-now[2].y,was[1].y-was[0].y,1,'the same arrangement');near(now[2].w,was[0].w,1,'the same size');assert(now[2].packed)
    // Once more at the same place is a little further down, and one step of Undo each
    await K.press(M+'+v');now=(await all()).books.A[0];assert.equal(now.length,6);near(now[4].x-now[2].x,22,1,'beside');await K.press('Control+z');await K.press('Control+z');assert.equal((await all()).books.A[0].length,2)
    // Cut
    await loop(370,270,530,410);await K.press(M+'+x');assert.equal((await all()).books.A[0].length,0);await K.press(M+'+v');assert.equal((await all()).books.A[0].length,2);console.log('board ok')
    // With a picture, into a notebook with pages: its own copy of the picture, and all of it on the page
    await p.evaluate(async()=>{const c=new OffscreenCanvas(200,150),x=c.getContext('2d');x.fillStyle='#c84';x.fillRect(0,0,200,150);const d=new DataTransfer();d.items.add(new File([await c.convertToBlob()],'a.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});await wait(700)
    was=(await all()).books.A[0];const pic=was.find(o=>o.img);assert(pic);await K.press('Escape');await loop(250,120,1000,740);await K.press(M+'+c')
    await run('new');await p.fill('#name','B');await p.click('#ok');await wait(700);await p.mouse.move(20,870);await K.press(M+'+v');await wait(500);let s=await all(),g=s.books.B[0];assert.equal(g.length,3);assert.deepEqual(g.map(o=>o.kind).sort(),was.map(o=>o.kind).sort())
    const own=g.find(o=>o.img);assert.notEqual(own.img,pic.img);assert(s.pics.includes(own.img)&&s.pics.includes(pic.img));assert(g.every(o=>!o.packed&&o.x>=0&&o.x+o.w<=1001),'on the page');console.log('pages ok')
    // Copied on the page and back. In a field the text is meant, not the selection
    await K.press(M+'+c');await p.evaluate(()=>{const i=document.createElement('input');i.id='typed';document.body.append(i);i.focus()});await K.press(M+'+v');assert.equal(await p.locator('#typed').inputValue(),'');await p.evaluate(()=>document.querySelector('#typed').remove());assert.equal((await all()).books.B[0].length,3)
    // It lands on the page under the pointer, also when that is not the one being written on
    await p.keyboard.press('Escape');await run('add');await wait(400);for(let i=0;i<5;i++)await run('minus');await p.locator('#stage').evaluate(e=>e.scrollTop=0);await wait(400);await run('p1');await wait(500);await p.locator('#stage').evaluate(e=>e.scrollTop=0);await wait(400)
    {const l=await p.locator('.leaf').first().boundingBox();await p.mouse.move(l.x+l.width/2,Math.max(l.y,60)+160);await K.press(M+'+v');const q=(await all()).books.B;assert.deepEqual(q.map(g=>g.length),[6,0],'the page under the pointer');await K.press('Control+z');await run('fit');await wait(300);assert.deepEqual((await all()).books.B.map(g=>g.length),[3,0])}
    // Something else in the clipboard, or damaged
    for(const t of ['nope','[]','[{"kind":"stroke","color":"#000000","pts":[[1,2]]}]','[{"kind":"image","color":"#000000","x":1,"y":1,"w":9,"h":9,"img":"00000000-0000-0000-0000-000000000000"}]'])await p.evaluate(t=>{const d=new DataTransfer();d.setData('application/x-sotoan',t);document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))},t),await wait(150)
    assert.equal((await all()).books.B[0].length,3,'nothing damaged gets in')
    // Into the other half
    await run('splitView');await wait(300);await p.locator('#pop [data-c^=beside-]').first().click();await p.waitForSelector('#pane');await wait(1500);const f=p.frames().find(f=>f!==p.mainFrame()),h=await p.locator('#pane').boundingBox(),title=await f.evaluate(()=>document.querySelector('#title input')?.value||''),n=Object.fromEntries(Object.entries((await all()).books).map(([k,v])=>[k,v.flat().length]))
    await p.mouse.click(h.x+h.width/2,h.y+h.height*.7);await wait(300);await K.press(M+'+v');await wait(900);const m=Object.fromEntries(Object.entries((await all()).books).map(([k,v])=>[k,v.flat().length])),more=Object.keys(m).filter(k=>m[k]>n[k]);assert.equal(more.length,1);assert.notEqual(more[0],'B','the other half '+title);assert(m[more[0]]-n[more[0]]>=3);console.log('halves ok')
    // ---- The felt eraser
    const q=await c.newPage();q.setDefaultTimeout(6000);await p.close();q.on('pageerror',e=>errors.push(e.stack));await q.goto(pathToFileURL(resolve('app/index.html')).href);await q.waitForTimeout(1500)
    const go=k=>q.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),cur=()=>q.evaluate(()=>decodeURIComponent(getComputedStyle(document.querySelector('#stage')).getPropertyValue('--cursor'))),face=async k=>{await go('paper');await q.locator(`#pop [data-ground="${k}"]`).click();await q.keyboard.press('Escape');await q.waitForTimeout(200)}
    await q.evaluate(()=>window.listen());await go('newBoard');await q.click('#ok');await q.waitForTimeout(500);await go('pen');for(let i=0;i<5;i++){await q.mouse.move(400,300+i*30);await q.mouse.down();await q.mouse.move(800,300+i*30,{steps:8});await q.mouse.up()}
    const rubbing=async()=>{const heard=[];await q.mouse.move(420,620);await q.mouse.down();for(let i=0;i<24;i++){await q.mouse.move(420+(i%8)*50,620+i*3);if(i>6&&i%4===0)heard.push(await q.evaluate(()=>listen()))}await q.mouse.up();await q.waitForTimeout(700);const after=await q.evaluate(()=>listen());return {loud:Math.max(...heard.map(h=>h?.loud||0)),centre:heard.filter(h=>h?.loud>1e-4).map(h=>h.centre).sort((a,b)=>a-b)[1],after:after?.loud||0}}
    await go('erase');await go('rub-whole');const plain=await cur();assert.match(plain,/ff9fa8/,'rubber on paper');const quiet=await rubbing();assert(quiet.loud<1e-3,'paper stays silent '+quiet.loud)
    await face('black');await go('erase');assert.match(await cur(),/c98d4f/,'felt on the board');const x=await rubbing();console.log('felt',JSON.stringify(x));assert(x.loud>3e-3&&x.after<x.loud/20,'heard, and silent after');
    await go('rub-part');assert.match(await cur(),/c98d4f/);await go('rub-trim');assert.doesNotMatch(await cur(),/c98d4f/);assert((await rubbing()).loud<1e-3,'scissors do not brush')
    await go('pen');const chalk=await rubbing();console.log('chalk',JSON.stringify(chalk));assert(chalk.centre>x.centre*1.3,'softer and lower than chalk');await go('rub-whole');await go('erase');if(process.argv[2])await q.screenshot({path:process.argv[2]})
    await face('');await go('erase');assert.match(await cur(),/ff9fa8/,'and rubber again');console.log('felt eraser ok')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
