// Reordering and removing pages in the sidebar: dragging, swiping, the Delete key, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  // A book whose page n holds n strokes, so pages can be told apart
  const open=async(count,opt={})=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},...opt}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    await p.evaluate(async count=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),st=m=>db.transaction('books',m).objectStore('books'),b=await new Promise(r=>st('readonly').getAll().onsuccess=e=>r(e.target.result[0]))
      b.pages=Array.from({length:count},(_,i)=>({paper:'dots',w:1000,h:i===2?700:1294,objs:Array.from({length:i+1},(_,k)=>({kind:'stroke',color:'#183750',size:14,pts:[[100,90+k*70,1],[900,90+k*70,1]]}))}));b.index=0;await new Promise(r=>st('readwrite').put(b,b.id).onsuccess=r);db.close()},count)
    await p.reload();await ready();await wait(150)
    const order=async()=>{await wait(420);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=db.transaction('books').objectStore('books'),q=x=>new Promise(r=>x.onsuccess=()=>r(x.result)),b=(await q(all.getAll())).find(b=>b.pages),n=[];/* long notebooks are kept page by page */for(const g of b.pages)n.push((g.objs||await q(all.get(b.id+'/'+g.key))).length);db.close();return n.join(' ')})}
    const mid=async i=>{const b=await p.locator('#pages button').nth(i).boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
    const drag=async(i,to,{drop=true,steps=14}={})=>{const a=await mid(i);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...(typeof to==='function'?to(a):to),{steps});await wait(60);if(drop)await p.mouse.up()}
    const on=()=>p.evaluate(()=>[...document.querySelectorAll('#pages button')].findIndex(b=>b.classList.contains('on'))),toast=()=>p.evaluate(()=>{const t=document.querySelector('#toast');return t.hidden?'':t.innerText})
    const leaf=i=>p.evaluate(i=>document.querySelectorAll('.leaf')[i].getBoundingClientRect().top,i)
    // What the thumbnails show, by the number of lines in them
    const seen=()=>p.evaluate(()=>[...document.querySelectorAll('#pages button')].filter(b=>b.getBoundingClientRect().top<innerHeight).map(b=>{const c=b.firstChild,d=c.getContext('2d').getImageData(c.width/2,0,1,c.height).data;let n=0,was=false;for(let i=0;i<d.length;i+=4){const now=d[i+3]>128&&d[i]<110;if(now&&!was)n++;was=now}return n}).join(' '))
    const see=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png',clip:{x:0,y:50,width:Math.min(620,opt.viewport?.width||620),height:Math.min(780,(opt.viewport?.height||850)-60)}})}
    return {c,p,ready,wait,order,mid,drag,on,toast,leaf,seen,see,done:async()=>{assert.equal(await p.locator('#ghost').count(),0);assert.deepEqual(errors,[]);await c.close()}}
  }
  const mouse=async()=>{
    const {p,wait,order,mid,drag,on,toast,leaf,seen,see,done}=await open(5);assert.equal(await order(),'1 2 3 4 5')
    // Down past one page of another height: a gap opens there, and the view of the open page does not move
    const y=await leaf(0);const two=await mid(2);await drag(1,[two[0],two[1]-20],{drop:false});await see('move');assert.equal(await p.locator('#ghost.out').count(),0);await p.mouse.up();assert.equal(await order(),'1 3 2 4 5');await wait(200);assert.equal(await seen().then(s=>s.slice(0,5)),'1 3 2');assert.equal(await on(),0);assert.equal(await leaf(0),y)
    assert.equal(await p.locator('#pages button').nth(1).innerText(),'2','numbered again')
    // The open page is carried along
    await drag(0,async=>[async[0],async[1]+330]);assert.equal(await order(),'3 2 1 4 5');assert.equal(await on(),2);assert(Math.abs(await leaf(2)-y)<2,'the same page in the same place');await p.keyboard.press('Control+z');await p.keyboard.press('Control+z');assert.equal(await order(),'1 2 3 4 5')
    // A small tremble is a click. Escape puts the page back
    await p.locator('#pages button').nth(1).scrollIntoViewIfNeeded();{const a=await mid(1);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+2,a[1]+2);await p.mouse.up()}await wait(200);assert.equal(await on(),1)
    await drag(0,a=>[a[0]+400,a[1]],{drop:false});assert.equal(await p.locator('#ghost.out').count(),1);assert.match(await p.locator('#ghost').innerText(),/Thả để xóa/);await see('out');await p.keyboard.press('Escape');await p.mouse.up();await wait(250);assert.equal(await order(),'1 2 3 4 5');assert.equal(await on(),1);assert.equal(await p.locator('.lifting,.sorting,.lifted').count(),0)
    // Out and back in again is a move, letting go outside removes
    await drag(0,a=>[a[0]+400,a[1]],{drop:false});await p.mouse.move(90,(await mid(0))[1],{steps:5});await p.mouse.up();assert.equal(await order(),'1 2 3 4 5')
    const top=await leaf(1);await drag(0,a=>[a[0]+400,a[1]+30]);assert.match(await toast(),/Đã xóa trang 1/);await see('removed');assert.equal(await order(),'2 3 4 5');assert.equal(await on(),0);assert(Math.abs(await leaf(0)-top)<2,'still reading the same page');await p.locator('#toast button').click();assert.equal(await order(),'1 2 3 4 5');assert.equal(await toast(),'')
    // A pen drags at once, like the mouse
    const cd=await p.context().newCDPSession(p),pen=(type,x,y)=>cd.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,clickCount:type==='mouseMoved'?0:1}),stroke=async(a,b)=>{await pen('mousePressed',...a);for(let i=1;i<=12;i++)await pen('mouseMoved',a[0]+(b[0]-a[0])*i/12,a[1]+(b[1]-a[1])*i/12);await wait(60);await pen('mouseReleased',...b)}
    let q=await mid(1);await stroke(q,[q[0],q[1]-200]);assert.equal(await order(),'2 1 3 4 5');q=await mid(1);await stroke(q,[q[0]+300,q[1]]);assert.equal(await order(),'2 3 4 5')
    await done();console.log('mouse ok')
  }
  const keyboard=async()=>{
    const {p,wait,order,on,toast,see,done}=await open(5),key=k=>p.keyboard.press(k)
    await key('Delete');assert.equal(await order(),'1 2 3 4 5','nothing chosen')
    await p.locator('#pages button').nth(2).click();await wait(200);assert.equal(await p.locator('#pages.held').count(),1);await see('held');await key('Delete');assert.match(await toast(),/trang 3/);assert.equal(await order(),'1 2 4 5');assert.equal(await on(),2)
    // A key held down removes one page only
    await p.keyboard.down('Delete');await p.keyboard.down('Delete');await p.keyboard.down('Delete');await p.keyboard.up('Delete');assert.equal(await order(),'1 2 5');await key('Control+z');await key('Control+z');assert.equal(await order(),'1 2 3 4 5');assert.equal(await on(),2)
    // Once the paper has been touched, Delete is about what is selected on it
    await p.locator('#pages button').nth(1).click();await wait(200);await p.mouse.move(600,500);await p.mouse.down();await p.mouse.move(800,520,{steps:5});await p.mouse.up();await key('Delete');assert.equal(await order(),'1 3 3 4 5');assert.equal(await p.locator('#pages.held').count(),0)
    await p.locator('#pages button').nth(1).click();await p.locator('.tab .name').dblclick();assert(await p.locator('#title input').isVisible());await key('Delete');assert.equal(await order(),'1 3 3 4 5','typing a title')
    // The button in the message goes away once something else could be undone
    await p.locator('#pages button').nth(4).click();await wait(200);await key('Delete');assert.equal(await on(),3);assert.match(await toast(),/Hoàn tác/);await p.locator('[data-c="pen"]').first().click();await p.mouse.move(600,500);await p.mouse.down();await p.mouse.move(800,520,{steps:5});await p.mouse.up();await wait(80);assert.equal(await toast(),'')
    // The last page becomes an empty one, and an empty one stays
    for(let i=0;i<4;i++){await p.locator('#pages button').first().click();await wait(120);await key('Delete')}assert.equal(await order(),'0');await p.locator('#pages button').first().click();await key('Delete');assert.match(await toast(),/ít nhất một trang/);assert.equal(await order(),'0');await key('Control+z');assert.equal((await order()).split(' ').length,1)
    await done();console.log('keyboard ok')
  }
  const touch=async()=>{
    const {p,wait,order,mid,toast,on,see,done}=await open(6,{hasTouch:true}),cd=await p.context().newCDPSession(p),clock={t:0},ev=(type,q)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[],...clock.t&&{timestamp:clock.t}})
    // Swipes carry their own times, so that a busy computer does not make them slower
    const swipe=async(dx,ms,rest=0)=>{const a=await mid(0);clock.t=Date.now()/1000;await ev('touchStart',a);for(let i=1;i<=6;i++){clock.t+=ms/6000;await ev('touchMove',[a[0]+dx*i/6,a[1]])}clock.t+=(rest||8)/1000;await ev('touchEnd');clock.t=0;return order()}
    const finger=async(a,b,{rest=0,ms=12,steps=12,hold=60}={})=>{await ev('touchStart',a);await wait(rest);for(let i=1;i<=steps;i++){await ev('touchMove',[a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps]);await wait(ms)}await wait(hold)},scrolled=()=>p.evaluate(()=>document.querySelector('#pages').scrollTop)
    // Sliding scrolls the list and changes nothing
    let a=await mid(1);await finger(a,[a[0],a[1]-160]);await ev('touchEnd');await wait(300);assert(await scrolled()>80,'list scrolls');assert.equal(await order(),'1 2 3 4 5 6');await p.evaluate(()=>document.querySelector('#pages').scrollTop=0);await wait(150)
    // Resting on a page picks it up, and the list stays put
    a=await mid(0);await finger(a,[a[0],a[1]+190],{rest:420});await see('touch');assert.equal(await scrolled(),0);await ev('touchEnd');assert.equal(await order(),'2 1 3 4 5 6')
    // Sideways out of the list, slowly
    a=await mid(1);await finger(a,[a[0]+260,a[1]+8],{ms:20});assert.equal(await p.locator('#ghost.out').count(),1);await ev('touchEnd');assert.equal(await order(),'2 3 4 5 6');assert.match(await toast(),/Đã xóa trang 2/)
    // A short quick swipe to either side; the same distance slowly puts the page back
    assert.equal(await swipe(-70,70),'3 4 5 6');assert.equal(await swipe(70,400),'3 4 5 6','too slow');assert.equal(await swipe(70,70,300),'3 4 5 6','stopped before letting go');assert.equal(await swipe(70,70),'4 5 6');assert.equal(await swipe(30,30),'4 5 6','too short');await p.keyboard.press('Control+z');assert.equal(await order(),'3 4 5 6')
    await p.touchscreen.tap(...await mid(1));await wait(200);assert.equal(await on(),1,'a tap opens');await done();console.log('touch ok')
  }
  // Many pages: the list scrolls along at its end, stays where it is, and keeps few pictures
  const long=async()=>{
    const {p,wait,order,mid,drag,on,see,done}=await open(60),y=()=>p.evaluate(()=>document.querySelector('#pages').scrollTop),a=await mid(0),b=await p.locator('#pages').boundingBox()
    await drag(0,[a[0],b.y+b.height-6],{drop:false});await wait(900);const far=await y();assert(far>250,'scrolls along '+far);await p.mouse.move(a[0],b.y+b.height/2,{steps:3});await wait(60);await p.mouse.up();let o=(await order()).split(' ');const at=o.indexOf('1');assert(at>2,'moved to '+at);assert(Math.abs(await y()-far)<250,'list stays');assert.equal(await on(),at)
    await p.keyboard.press('Control+z');await wait(200);await p.evaluate(()=>document.querySelector('#pages').scrollTop=6000);await wait(250);const was=await y(),i=await p.evaluate(()=>[...document.querySelectorAll('#pages button')].findIndex(b=>b.getBoundingClientRect().top>250));await drag(i,q=>[q[0]+300,q[1]]);o=(await order()).split(' ');assert.equal(o.length,59);assert(!o.includes(String(i+1)));assert(Math.abs(await y()-was)<2,'list does not jump')
    const big=await p.evaluate(()=>[...document.querySelectorAll('#pages canvas')].filter(c=>c.width>130).length);assert(big>1&&big<14,'pictures kept '+big);await p.keyboard.press('Control+z');assert.equal((await order()).split(' ').length,60);assert.equal(await on(),i,'back at the page that returned');await done();console.log('long ok')
  }
  try{const bad=(await Promise.allSettled([mouse(),keyboard(),touch(),long()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed moving and removing pages')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
