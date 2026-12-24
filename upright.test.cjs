// Locked, paper and PDF only go up and down, whatever moves them; each book and each side has a lock of its own
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{paper}=require('./readtab.test.cjs')
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const c=await b.newContext({viewport:{width:1300,height:850},hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage(),errors=[],cdp=await c.newCDPSession(p);p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000)
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(700);for(let i=0;i<4;i++)await run('add');await wait(300);for(let i=0;i<3;i++)await run('plus');await wait(400);await p.evaluate(()=>document.querySelector('#stage').scrollTop=900)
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
  assert.deepEqual(errors,[]);console.log('Passed the lock')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
