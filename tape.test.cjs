// Strips that hide answers: drawing, opening with any tool, what lies below, files, and boards, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(size={width:1300,height:900})=>{
    const c=await browser.newContext({viewport:size,hasTouch:true}),_=await require('./tests-bar.cjs')(c),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const box=()=>p.locator('#live').boundingBox(),drag=async(...q)=>{const o=await box();await p.mouse.move(o.x+q[0][0],o.y+q[0][1]);await p.mouse.down();for(const [x,y] of q.slice(1))await p.mouse.move(o.x+x,o.y+y,{steps:6});await p.mouse.up();await wait(40)},tap=(x,y)=>drag([x,y])
    // A busy computer may take a moment
    const until=async(f,m)=>{for(let i=0;i<40;i++){if(await f())return;await wait(50)}assert(await f(),m)}
    // Strips on the screen, and whether each is open
    const seen=()=>p.evaluate(()=>[...document.querySelectorAll('.tape')].map(e=>e.classList.contains('up')))
    // How many strips are stored in all books
    const kinds=async()=>{await wait(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));let n=0;for(const s of db.objectStoreNames)n+=JSON.stringify(await new Promise(r=>db.transaction(s).objectStore(s).getAll().onsuccess=e=>r(e.target.result))).split('"kind":"tape"').length-1;db.close();return n})}
    return {c,p,wait,ready,click,box,drag,tap,seen,kinds,until,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const page=async()=>{
    const {p,wait,ready,click,box,drag,tap,seen,kinds,until,done}=await open();await click('add');await ready()
    const strokes=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+2]<130)n++;return n})
    await click('pen');await drag([200,200],[420,205]);await drag([200,320],[420,330]);const ink=await strokes();assert(ink>300)
    // A swipe along a line covers the line, a wider drag a block
    await p.keyboard.press('c');assert(await p.locator('nav [data-c=tape].on').count());await drag([180,205],[450,207]);assert.deepEqual(await seen(),[false])
    const h=(await p.locator('.tape').boundingBox()).height,k=(await box()).width/1000;assert(Math.abs(h-40*k)<1.5,`${h}`)
    await drag([180,280],[450,380]);assert.deepEqual(await seen(),[false,false]);assert.equal(await kinds(),2)
    if(shot)await p.screenshot({path:shot+'-shut.png'})
    // The ink itself is not drawn again: opening only changes a class
    await p.evaluate(()=>{window.fills=0;const f=CanvasRenderingContext2D.prototype.stroke;CanvasRenderingContext2D.prototype.stroke=function(){fills++;return f.apply(this,arguments)}})
    await tap(300,206);assert.deepEqual(await seen(),[true,false]);await tap(300,206);assert.deepEqual(await seen(),[false,false],'its own tool also closes it anywhere')
    // With a pen in the hand a tap opens it and leaves no dot, and dragging on it writes nothing
    await click('pen');await wait(250);const n=await strokes();await p.evaluate(()=>{fills=0});await tap(300,206);assert.deepEqual(await seen(),[true,false]);await drag([250,300],[400,350]);assert.deepEqual(await seen(),[true,false]);assert.equal(await strokes(),n)
    assert.equal(await p.evaluate(()=>fills),0,'nothing drawn again')
    // Inside an open one writing goes on; the tab in its corner covers it again
    await drag([220,215],[300,225]);assert(await strokes()>n);assert.deepEqual(await seen(),[true,false]);const t=await p.locator('.tape').first().boundingBox(),o=await box();if(shot)await p.screenshot({path:shot+'-open.png'})
    await tap(t.x+t.width-o.x,t.y-o.y);assert.deepEqual(await seen(),[false,false])
    // Neither opening nor closing is a step to undo, but drawing one is
    await p.keyboard.press('Control+z');await until(async()=>await strokes()<=n*1.02+9,'undone');assert.deepEqual(await seen(),[false,false])
    // Hand, laser, and a finger
    await click('pan');await tap(300,206);assert.deepEqual(await seen(),[true,false]);await tap(300,206);assert.deepEqual(await seen(),[false,false]);await click('laser');await tap(300,330);assert.deepEqual(await seen(),[false,true]);await wait(80);assert.equal(await p.locator('.glow').count(),0)
    await click('pen');await p.touchscreen.tap(o.x+300,o.y+206);await wait(60);assert.deepEqual(await seen(),[true,true]);await p.touchscreen.tap(o.x+300,o.y+206);await wait(60);assert.deepEqual(await seen(),[false,true])
    // The eraser opens a strip instead of taking away what nobody can see
    await click('erase');await tap(300,206);assert.deepEqual(await seen(),[true,true]);await click('tape');await click('shut');assert.deepEqual(await seen(),[false,false]);await click('erase');const m=await strokes();await drag([100,206],[170,206],[460,206]);assert.equal(await strokes(),m,'covered ink stays')
    await click('tape');await click('bare');assert.deepEqual(await seen(),[true,true]);await click('erase');await drag([100,206],[170,206],[260,204]);assert(await strokes()<m);await p.keyboard.press('Control+z');await until(async()=>Math.abs(await strokes()-m)<=m*.03,'undone')
    // All open or all closed holds for new ones and other pages; a new one starts closed
    await click('tape');await drag([180,500],[450,505]);assert.deepEqual(await seen(),[true,true,false]);await click('shut');assert.deepEqual(await seen(),[false,false,false])
    // Selected with the selection tool: moved, made longer without growing taller, copied, removed
    await click('select');await tap(300,502);assert.equal((await seen()).length,2);assert(await p.locator('#dock [data-c=remove]').isVisible());await drag([300,502],[340,560]);await p.keyboard.press('v');await click('done').catch(()=>{})
    await wait(50);assert.equal((await seen()).length,3);const a=await p.locator('.tape').last().boundingBox();assert(Math.abs(a.x-t.x-40)<3,`${a.x-t.x}`)
    await click('select');await tap(340,560);const at=[a.x+a.width-o.x+4,a.y+a.height-o.y+4];await drag(at,[at[0]+90,at[1]]);await click('done');await wait(50);const b=await p.locator('.tape').last().boundingBox();assert(Math.abs(b.width-a.width-90)<3&&Math.abs(b.height-a.height)<2,`${b.width} ${b.height}`)
    await click('select');await tap(340,560);await p.keyboard.press('Delete');await wait(50);assert.equal((await seen()).length,2);await p.keyboard.press('Control+z');await wait(50);assert.equal((await seen()).length,3)
    // Held still with a pen it can be selected without changing the tool
    await click('pen');await p.mouse.move(o.x+300,o.y+206);await p.mouse.down();await wait(520);assert.equal(await p.locator('.offer').count(),1);await p.mouse.up();await wait(40);assert.equal((await seen()).length,2);await p.keyboard.press('Escape');await wait(40);assert.deepEqual(await seen(),[false,false,false])
    // Opened books are covered again, and what is on a page that comes into view is too
    await click('tape');await click('bare');await ready();await wait(500);await p.reload();await ready();await wait(200);assert.deepEqual(await seen(),[false,false,false])
    await done()
  }
  const files=async()=>{
    const {p,wait,ready,click,drag,seen,kinds,done}=await open();await click('add');await ready();await click('pen');await drag([200,205],[420,205]);await click('tape');await drag([180,205],[450,206]);await ready()
    // A picture of the page shows what the screen shows
    const png=async()=>{await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('png')]);const b=fs.readFileSync(await d.path());return p.evaluate(async s=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,im.height).data;let dark=0,tape=0;for(let i=0;i<d.length;i+=4){if(d[i]<90&&d[i+2]<130)dark++;if(d[i]===201&&d[i+1]===223&&d[i+2]===217)tape++}return {dark,tape}},b.toString('base64'))}
    let a=await png();assert(a.tape>5000&&a.dark<60,JSON.stringify(a));await click('tape');await click('bare');a=await png();assert(a.tape===0&&a.dark>300,JSON.stringify(a))
    // The list of pages keeps it covered even now
    assert(await p.evaluate(()=>{const c=document.querySelector('#pg1'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]===201&&d[i+1]===223)n++;return n>200}))
    // A file with it opens again
    await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]);const file=await d.path(),to=file+'.sotoan';fs.copyFileSync(file,to);const n=await kinds();const [ch]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await ch.setFiles(to);await wait(400);await ready();assert.equal(await kinds(),n*2);fs.unlinkSync(to)
    // Making room between lines moves a strip with what lies below, and it is not left behind meanwhile
    await click('add');await ready();await click('tape');await drag([180,205],[450,206]);await drag([180,505],[450,506]);const ys=()=>p.evaluate(()=>[...document.querySelector('#paper').parentNode.querySelectorAll('.tape')].map(e=>Math.round(e.getBoundingClientRect().y))),y=await ys();await click('space');const l=await p.locator('#live').boundingBox();await p.mouse.move(l.x+600,l.y+350);await p.mouse.down();await p.mouse.move(l.x+600,l.y+410,{steps:4});await wait(60);assert.deepEqual(await ys(),[y[0]]);await p.mouse.up();await wait(300);const z=await ys();assert(z[0]===y[0]&&Math.abs(z[1]-y[1]-60)<4,`${y} ${z}`)
    // In the simple view it is among the other tools
    await p.evaluate(()=>localStorage.setItem('so-toan:simple:v1',JSON.stringify({on:true})));await p.reload();await ready();await click('more');await click('tape');await drag([200,420],[400,424]);assert((await seen()).length>=1);await done()
  }
  const away=async()=>{
    // The answer stays covered on the screen whichever page is the current one
    const {p,wait,ready,click,drag,until,done}=await open(),K=p.keyboard;await click('add');await ready();await K.press('PageUp');await wait(400);for(let i=0;i<4;i++)await K.press('Control+-');const top=async()=>{await p.evaluate(()=>{document.querySelector('#stage').scrollTop=0});await wait(300)};await top()
    await K.press('c');await drag([100,300],[330,302]);await K.press('b');const b=await p.locator('.tape').boundingBox(),clip={x:Math.round(b.x+b.width/2-20),y:Math.round(b.y+b.height*.3),width:40,height:3}
    const covers=async()=>{const d=(await p.screenshot({clip})).toString('base64');return p.evaluate(async d=>{const i=new Image();i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=40;c.height=3;const x=c.getContext('2d');x.drawImage(i,0,0);const a=x.getImageData(0,0,40,3).data;for(let k=0;k<a.length;k+=4)if(a[k]>225)return false;return true},d)}
    await until(covers,'just made');for(const [k,m] of [['PageDown','the other page is current'],['PageUp','back on its page'],['PageDown','away again'],['PageUp','and back again']]){await K.press(k);await wait(400);await top();await until(covers,m)}
    await done()
  }
  const board=async()=>{
    const {p,wait,ready,click,drag,tap,seen,done}=await open();await click('openTab');await click('newBoard');await p.fill('#name','Bảng');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()
    await click('pen');await drag([300,300],[500,305]);await click('tape');await drag([280,303],[530,304]);assert.deepEqual(await seen(),[false]);const el=p.locator('.tape'),a=await el.boundingBox();assert(Math.abs(a.width-250)<2&&Math.abs(a.height-40)<1)
    // It follows the camera, and the tab keeps its size
    await p.mouse.move(400,300);const M=process.platform==='darwin'?'Meta':'Control';await p.keyboard.down(M);await p.mouse.wheel(0,-347);await p.keyboard.up(M);await wait(200);const z=await el.boundingBox();assert(Math.abs(z.width/a.width-2)<.02,`${z.width/a.width}`);assert(Math.abs((400-z.x)/z.width-(400-a.x)/a.width)<.01)
    await click('pan');await drag([600,600],[500,560]);await wait(100);const m=await el.boundingBox();assert(Math.abs(m.x-z.x+100)<2&&Math.abs(m.y-z.y+40)<2)
    const o=await p.locator('#live').boundingBox();await click('pen');await tap(m.x+60-o.x,m.y+20-o.y);assert.deepEqual(await seen(),[true]);if(shot)await p.screenshot({path:shot+'-board.png'});await tap(m.x+m.width-o.x+5,m.y-o.y);assert.deepEqual(await seen(),[false])
    // Opened straight into a board in the simple view, the paper fills the window
    await p.evaluate(()=>localStorage.setItem('so-toan:simple:v1',JSON.stringify({on:true})));await ready();await p.reload();await ready();await wait(200);assert(await p.evaluate(()=>Math.abs(document.querySelector('#sheet').getBoundingClientRect().width-document.querySelector('#stage').clientWidth)<1));assert.deepEqual(await seen(),[false])
    // Its tool is not in the bar there, so choosing it opens its panel
    await click('more');await click('tape');assert(await p.locator('#dock [data-c=bare]').isVisible());await click('bare');assert.deepEqual(await seen(),[true]);await click('shut')
    // Another book does not show it
    await p.locator('.tab').first().click();await ready();await wait(200);assert.deepEqual(await seen(),[]);await done()
  }
  try{const bad=(await Promise.allSettled([page(),files(),away(),board()].map(async(q,i)=>{await q;console.log(['page','files','away','board'][i],'ok')}))).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed strips that hide answers')}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
