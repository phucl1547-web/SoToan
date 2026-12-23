// Copying, cutting and pasting: to another page, another notebook, the other half and a board, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:900},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const wait=ms=>p.waitForTimeout(ms),ready=async(f=p)=>{await wait(430);await f.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))},K=p.keyboard,click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const books=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result)),img=await new Promise(r=>db.transaction('img').objectStore('img').getAllKeys().onsuccess=e=>r(e.target.result));db.close();return {img,all:Object.fromEntries(all.filter(b=>b?.pages).map(b=>[b.id,{title:b.title,index:b.index,pages:b.pages.map(p=>p.objs.map(o=>o.q?{...o,q:[...o.q].length}:o)),cam:b.pages[0].cam}]))}})
    const id=()=>p.evaluate(()=>document.querySelector('.tab.on').dataset.id),pages=async(b)=>{await ready();return (await books()).all[b||await id()].pages}
    const make=async name=>{await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name',name);await p.click('#ok');await ready()}
    const box=()=>p.locator('#live').boundingBox(),at=async([x,y])=>{const b=await box(),k=await p.evaluate(()=>document.body.classList.contains('board'))?1:b.width/1000;return [b.x+x*k,b.y+y*k]},move=async q=>p.mouse.move(...await at(q))
    const line=async(...q)=>{await move(q[0]);await p.mouse.down();for(const v of q.slice(1))await p.mouse.move(...await at(v),{steps:8});await p.mouse.up();await wait(60)}
    const lasso=async(l,t,r,b)=>{await click('select');await line([l,t],[r,t],[r,b],[l,b],[l,t+4]);await wait(80)}
    const toast=()=>p.evaluate(()=>document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent)
    // The pointer away from the paper, as after pressing a button
    const away=()=>p.mouse.move(60,300)
    return {c,p,wait,ready,K,click,books,id,pages,make,move,line,lasso,toast,away,at,box,errors,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  // The same thing elsewhere: everything but the place is as it was
  const spread=o=>o.kind==='stroke'?[Math.min(...o.pts.map(q=>q[0])),Math.min(...o.pts.map(q=>q[1]))]:[o.x,o.y]
  const alike=(a,b,why)=>{assert.equal(b.length,a.length,why);const [x,y]=spread(a[0]),[u,v]=spread(b[0]);a.forEach((o,i)=>{const q=b[i],near=(m,n)=>assert(Math.abs(m-n)<.01,`${why} ${o.kind}: ${m} ${n}`)
    for(const k of new Set([...Object.keys(o),...Object.keys(q)]))if(!['x','y','pts','img'].includes(k))assert.deepEqual(q[k],o[k],`${why} ${o.kind}.${k}`)
    const [s,t]=spread(o),[S,T]=spread(q);near(S-u,s-x);near(T-v,t-y);if(o.kind==='stroke'){assert.equal(q.pts.length,o.pts.length);o.pts.forEach((r,j)=>{near(q.pts[j][0]-u,r[0]-x);near(q.pts[j][1]-v,r[1]-y);near(q.pts[j][2],r[2])})}else if(o.pts)assert.deepEqual(q.pts,o.pts)})}
  const pages=async()=>{
    const {p,K,wait,ready,click,pages,move,line,lasso,toast,away,make,id,errors,done}=await open();await make('Mot')
    // Nothing chosen, and nothing copied yet
    await K.press('Control+c');assert.match(await toast(),/Chọn phần cần chép/);await K.press('Control+v');await ready();assert.equal((await pages())[0].length,0)
    // One of everything that writes, and a word, a formula and a graph
    let y=120;for(const t of ['pen','fountain','pencil','marker']){await click(t);await line([150,y],[300,y+18],[420,y]);y+=50}
    await click('text');await p.locator('#body textarea').fill('Bài 1');await p.click('#ok');await ready()
    await click('formula');await p.fill('#source','\\frac{a}{b}');await wait(300);await p.click('#ok');await ready()
    await click('graph');await p.fill('#source','x^2-3');await p.click('#ok');await ready()
    const from=(await pages())[0];assert.deepEqual(from.map(o=>o.kind),['stroke','stroke','stroke','stroke','text','formula','graph']);await K.press('Escape')
    await lasso(20,20,980,980);await K.press('Control+c');assert.match(await toast(),/Đã chép 7 đối tượng/);if(shot)await p.screenshot({path:shot+'-from.png'})
    // Onto a new page, with the pointer off the paper: into the middle of what is in view
    await click('add');await click('add');await ready();await away();await K.press('Control+v');await ready();let all=await pages();assert.equal(all.length,3);assert.equal(all[0].length,7);alike(from,all[2],'page 3');if(shot)await p.screenshot({path:shot+'-to.png'})
    // Again: next to the first, not on top of it. Both steps can be undone
    await K.press('Control+v');all=await pages();assert.equal(all[2].length,14);alike(from,all[2].slice(7),'twice');assert(Math.abs(all[2][7].pts[0][0]-all[2][0].pts[0][0])>10,'beside it')
    await K.press('Control+z');await K.press('Control+z');assert.deepEqual((await pages()).map(q=>q.length),[7,0,0]);await K.press('Control+y');assert.equal((await pages())[2].length,7);await K.press('Control+z')
    // Cutting takes it away here and keeps it to put elsewhere
    await click('prev').catch(()=>K.press('PageUp'));await K.press('PageUp');await K.press('PageUp');await wait(400);await lasso(20,20,980,980);await K.press('Control+x');assert.match(await toast(),/Đã cắt 7 đối tượng/);assert.deepEqual((await pages()).map(q=>q.length),[0,0,0]);await K.press('PageDown');await wait(400);await away();await K.press('Control+v');all=await pages();assert.deepEqual(all.map(q=>q.length),[0,7,0]);alike(from,all[1],'cut')
    // One thing under the pointer
    await K.press('Escape');await lasso(20,20,980,980);await K.press('Delete');await click('shapes');await click('three');await click('shape-pyr4');await click('labels');const g=(await pages())[1][0];await K.press('Control+c');await move([300,300]);await K.press('Control+v');all=await pages();const h=all[1][1];alike([g],[h],'solid');assert(Math.abs(h.x+h.w/2-300)<2&&Math.abs(h.y+h.h/2-300)<2,'under the pointer '+[h.x+h.w/2,h.y+h.h/2])
    // Also right after moving a slider, which keeps the focus
    await p.locator('input[type=range]').filter({visible:true}).first().click();assert.equal(await p.evaluate(()=>document.activeElement.type),'range');await K.press('Control+c');assert.match(await toast(),/Đã chép/);await K.press('Control+v');all=await pages();assert.equal(all[1].length,3,'after a slider');await K.press('Control+z')
    // Words go into a box for words, and a picture copied later elsewhere wins
    await click('text');await p.locator('#body textarea').fill('Tam giác');await p.click('#ok');await ready();await K.press('Control+c');await click('text');await p.locator('#body textarea').fill('');await p.locator('#body textarea').focus();await K.press('Control+v');assert.equal(await p.locator('#body textarea').inputValue(),'Tam giác');await K.press('Escape');await wait(200)
    let n=(await pages())[1].length;await p.evaluate(async()=>{const c=Object.assign(document.createElement('canvas'),{width:60,height:40});c.getContext('2d').fillRect(0,0,60,40);const d=new DataTransfer();d.items.add(new File([await new Promise(r=>c.toBlob(r))],'a.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});await ready();all=await pages();assert.equal(all[1].length,n+1);assert.equal(all[1].at(-1).kind,'image')
    // What is not ours, or damaged, leaves the page alone
    n++;for(const bad of ['{"objs":[]}','{"objs":[{"kind":"geo","type":"x","color":"#000000","x":1,"y":1,"w":9,"h":9,"pts":[],"aux":[]}]}','{"objs":[{"kind":"stroke","color":"#000000","size":3,"pts":[[1,null,1]]}]}','oops']){await p.evaluate(t=>{const d=new DataTransfer();d.setData('application/x-sotoan',t);document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))},bad);await wait(150)}
    assert.match(await toast(),/Không dán được/);assert.equal((await pages())[1].length,n);assert(errors.length&&errors.splice(0).every(e=>/Không dán được|không hợp lệ/.test(e)))
    await done()
  }
  const halves=async()=>{
    const {c,p,K,wait,ready,click,books,id,pages,make,lasso,line,toast,errors,done}=await open(),first=await id();await make('Hai');await make('Ba');const ba=await id()
    const pane=()=>p.frames().find(f=>f.url().includes('pane='))
    // A picture on the left
    await p.evaluate(async()=>{const c=Object.assign(document.createElement('canvas'),{width:200,height:120}),x=c.getContext('2d');x.fillStyle='#c02040';x.fillRect(0,0,200,120);const d=new DataTransfer();d.items.add(new File([await new Promise(r=>c.toBlob(r))],'a.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});await ready();await click('pen');await line([200,560],[500,600])
    const hai=(await p.evaluate(()=>[...document.querySelectorAll('.tab')].map(t=>t.dataset.id))).find(x=>x!==first&&x!==ba)
    {const t=await p.locator(`.tab[data-id="${hai}"]`).boundingBox();await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move(700,200,{steps:4});await p.mouse.move(1000,400,{steps:5});await wait(60);await p.mouse.up()}
    await p.waitForSelector('#pane');for(let i=0;i<60&&!await pane()?.evaluate(()=>document.querySelector('#status').innerText.includes('✓')).catch(()=>false);i++)await wait(100);await wait(300)
    const left=(await pages(ba))[0];assert.deepEqual(left.map(o=>o.kind),['image','stroke']);const f=await p.locator('#pane').boundingBox(),mid=[f.x+f.width/2,420]
    // From the left to the right half: select, copy, press there, paste
    await p.locator('#float [data-c=select]').click();{const r=await p.locator('#live').boundingBox(),k=r.width/1000,q=([x,y])=>[r.x+x*k,r.y+y*k];await p.mouse.move(...q([15,15]));await p.mouse.down();for(const v of [[985,15],[985,900],[15,900],[15,25]])await p.mouse.move(...q(v),{steps:8});await p.mouse.up()}
    await wait(150);await K.press('Control+c');assert.match(await toast(),/Đã chép 2/);await p.mouse.click(...mid);await wait(400);await K.press('Control+v');await wait(900);let b=await books(),right=b.all[hai].pages[0];alike(left,right,'right half');assert.notEqual(right[0].img,left[0].img,'a picture of its own');assert(b.img.includes(right[0].img)&&b.img.includes(left[0].img));if(shot)await p.screenshot({path:shot+'-halves.png'})
    // And back, cut out there
    await K.press('Control+x');await wait(700);b=await books();assert.equal(b.all[hai].pages[0].length,0,'cut from the right');await p.mouse.click(300,760);await wait(300);await K.press('Escape');await p.mouse.move(300,420);await K.press('Control+v');await wait(900);b=await books();assert.equal(b.all[ba].pages[0].length,4,'back on the left');assert.notEqual(b.all[ba].pages[0][2].img,right[0].img)
    // Cut the moment it is there, before the page was saved
    await p.evaluate(async()=>{const c=Object.assign(document.createElement('canvas'),{width:90,height:50});c.getContext('2d').fillRect(0,0,90,50);const d=new DataTransfer();d.items.add(new File([await new Promise(r=>c.toBlob(r))],'b.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('…')||!document.querySelector('#status').innerText.includes('✓'));await K.press('Control+x');await p.mouse.click(...mid);await wait(500);await K.press('Control+v');await wait(900);b=await books();assert.deepEqual([b.all[ba].pages[0].length,b.all[hai].pages[0].length],[4,1],'a fresh picture');assert(b.img.includes(b.all[hai].pages[0][0].img))
    // The copy lives on by itself
    await p.reload();await ready();assert.equal((await pages(ba))[0].length,4)
    await done()
  }
  const board=async()=>{
    const {p,K,wait,ready,click,pages,make,line,lasso,away,id,done}=await open();await make('Vo');const note=await id();await click('pen');await line([200,200],[500,260]);await click('shapes');await click('two').catch(()=>{});await click('shape-tri');const from=(await pages())[0];await K.press('Escape');await lasso(20,20,980,980);await K.press('Control+c')
    await p.click('#openTab');await p.click('#pop [data-c=newBoard]');if(await p.locator('#name').count()){await p.fill('#name','Bang');await p.click('#ok')}await ready();await away();await K.press('Control+v');await ready();let [q]=await pages();assert.equal(q.length,2);assert(q[0].q>0,'packed like all ink on a board');assert(Math.abs(q[1].w-from[1].w)<.5,'same size at 100%');if(shot)await p.screenshot({path:shot+'-board.png'})
    // Seen small there, small on the page too: what counts is the size on the screen
    for(let i=0;i<6;i++)await K.press('Control+-');await wait(300);await click('shapes');await click('two').catch(()=>{});await click('shape-tri');[q]=await pages();const big=q.at(-1);assert(big.w>from[1].w*2,'large on the board: '+big.w);await K.press('Control+c');await p.locator(`.tab[data-id="${note}"]`).click();await ready();await away();await K.press('Control+v');const page=(await pages(note))[0],o=page.at(-1);assert.equal(page.length,3);assert(o.w<from[1].w*1.2&&o.w>from[1].w*.8,'as it looked: '+o.w);assert(o.x>=0&&o.x+o.w<=1000)
    await done()
  }
  // One after the other: there is only one clipboard
  try{let bad=0;for(const f of [pages,halves,board])try{await f();console.log(f.name,'ok')}catch(e){bad++;console.error(f.name,e)}if(bad)throw Error(bad+' failed');console.log('Passed copying, cutting and pasting')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
