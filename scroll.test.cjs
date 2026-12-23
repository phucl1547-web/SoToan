// Pages joined in one scrolling strip: writing, switching, zoom, touch, long notebooks
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const options={channel:'msedge',headless:true}
  // Software 2D makes the page screenshots repeatable. Keep normal acceleration
  // for the zoom and long-notebook performance checks.
  const normal=await chromium.launch(options)
  const exact=await chromium.launch({...options,args:['--disable-accelerated-2d-canvas']})
  const open=async(opt={},browser=normal)=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},...opt}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.stack))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    return {c,p,errors,ready,wait:ms=>p.waitForTimeout(ms),
      click:k=>p.locator(`#dock [data-c="${k}"], #pop [data-c="${k}"], #bar [data-c="${k}"], #actions [data-c="${k}"], #pageBar [data-c="${k}"], #stage [data-c="${k}"]`).first().click(),
      on:()=>p.evaluate(()=>[...document.querySelectorAll('#pages button')].findIndex(b=>b.classList.contains('on'))),
      leaf:i=>p.evaluate(i=>{const r=document.querySelectorAll('.leaf')[i].getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}},i),
      top:()=>p.evaluate(()=>document.querySelector('#stage').scrollTop),scroll:y=>p.evaluate(y=>{document.querySelector('#stage').scrollTop=y},y),
      objs:async()=>{await p.waitForTimeout(60);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return b.pages.map(g=>g.objs.length)})},
      line:async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:12});await p.mouse.up()}}
  }
  const same=async(a,b,note)=>{assert(a.equals(b),note)}
  const writing=async()=>{
    const {c,p,errors,wait,click,on,leaf,top,scroll,objs,line}=await open({},exact)
    const start=await objs(),one=await leaf(0),two=await leaf(1);assert.equal(start.length,2)
    assert(Math.abs(two.y-one.b-18)<1.5,'pages must be joined')
    // The wheel alone reaches the next page, which becomes current
    await p.mouse.move(700,500);assert.equal(await on(),0)
    for(let i=0;i<9;i++){await p.mouse.wheel(0,120);await wait(25)}
    await wait(300);const at=await top();assert(at>900);assert.equal(await on(),1)
    // Both pages in view: write on the upper one, then on the lower one, without the view moving
    let edge=(await leaf(1)).y;assert(edge>200&&edge<700)
    await line(500,edge-60,800,edge-50);await line(500,edge+60,800,edge+70);await line(500,edge+90,800,edge+100)
    assert.equal(await top(),at);assert.deepEqual(await objs(),[start[0]+1,start[1]+2])
    // Changing the current page must not change what is on screen
    const clip={x:215,y:130,width:1050,height:Math.floor(edge)-160};await wait(250)
    const before=await p.screenshot({clip});await line(500,edge-90,501,edge-90);await click('undo');await wait(400)
    await same(await p.screenshot({clip}),before,'upper page changed while switching')
    await click('undo');await wait(100);assert.deepEqual(await objs(),[start[0]+1,start[1]+1]);await click('redo');assert.deepEqual(await objs(),[start[0]+1,start[1]+2]);assert.equal(await top(),at,'undo must not move a visible page')
    // A selected object stays selected until its page has left the view
    await click('select');await p.mouse.click(650,edge+65);assert.equal(await p.locator('#dock [data-c=remove]').count(),1)
    await scroll(at-250);await wait(200);assert.equal(await p.locator('#dock [data-c=remove]').count(),1);await scroll(0);await wait(250)
    assert.equal(await p.locator('#dock [data-c=remove]').count(),0);assert.equal(await on(),0)
    // Sidebar, page keys and the button at the end
    await p.locator('#pages button').nth(1).click();await wait(200);const head=await p.evaluate(()=>document.querySelector('#stage').getBoundingClientRect().top+22);assert(Math.abs((await leaf(1)).y-head)<2);assert.equal(await on(),1)
    await p.keyboard.press('PageUp');await wait(200);assert.equal(await on(),0);assert.equal(await top(),0)
    await scroll(1e6);await wait(200);await click('append');await wait(300);assert.equal((await objs()).length,3);assert.equal(await on(),2)
    assert(Math.abs((await leaf(2)).y-head)<2);await click('undo');await wait(200);assert.equal((await objs()).length,2)
    assert.deepEqual(errors,[]);await c.close();console.log('writing ok')
  }
  const zooming=async()=>{
    const {c,p,errors,wait,leaf,scroll}=await open()
    await scroll(1000);await wait(200);const spot=async()=>{const l=await leaf(1);return [(600-l.x)/l.w,(700-l.y)/l.h]}
    // On Mac, Control-wheel emulates a trackpad pinch with a different scale.
    const modifier=await p.evaluate(()=>navigator.platform.includes('Mac')?'Meta':'Control')
    const a=await spot();await p.mouse.move(600,700);await p.keyboard.down(modifier)
    for(const d of [-300,-300,700,300,-200]){await p.mouse.wheel(0,d);await wait(60)
      const b=await spot();assert(Math.abs(a[1]-b[1])<.004,'zoom must keep the spot '+a+' '+b)}
    await p.keyboard.up(modifier);await wait(500)
    const sharp=await p.evaluate(()=>[...document.querySelectorAll('.leaf')].map(l=>{const c=l.querySelector('canvas');return c&&c.width/l.getBoundingClientRect().width}));assert(sharp.every(r=>r>=.99),'blurry '+sharp)
    // Hiding the sidebar keeps the place as well
    const h=await leaf(1);await p.locator('[data-c=sidebar]').click();await wait(300);const k=await leaf(1);assert(Math.abs((500-h.y)/h.h-(500-k.y)/k.h)<.06)
    assert.deepEqual(errors,[]);await c.close();console.log('zoom ok')
  }
  // A page that fits the window can still be moved to either side
  const across=async()=>{
    const {c,p,errors,wait,click,leaf,line,objs}=await open({hasTouch:true})
    const mid=async()=>{const l=await leaf(0),s=await p.locator('#stage').evaluate(s=>s.getBoundingClientRect().x+s.clientWidth/2);return Math.round(l.x+l.w/2-s)}
    assert(Math.abs(await mid())<=1,'opens in the middle '+await mid());const l0=await leaf(0)
    await click('pan');await line(700,400,900,400);await wait(100);assert(Math.abs(await mid()-200)<=2,'hand to the right '+await mid())
    await line(900,400,400,460);await wait(100);assert(Math.abs(await mid()+300)<=2,'and to the left '+await mid());assert(Math.abs((await leaf(0)).w-l0.w)<1,'same size')
    // Never quite out of sight
    for(let i=0;i<4;i++)await line(1200,400,300,400);await wait(100);const l=await leaf(0);assert(l.x+l.w>l0.x+100,'still in view')
    await p.locator('[data-c=fit]').first().click();await wait(200);assert(Math.abs(await mid())<=1,'100% brings it back '+await mid())
    await p.mouse.move(700,500);await p.mouse.wheel(150,0);await wait(200);assert(Math.abs(await mid()+150)<=2,'wheel '+await mid())
    await p.locator('[data-c=fit]').first().click();for(let i=0;i<2;i++)await p.locator('[data-c=plus]').first().click();for(let i=0;i<3;i++)await p.locator('[data-c=minus]').first().click();await wait(300);assert(Math.abs(await mid())<=1,'middle after zooming '+await mid());await p.locator('[data-c=fit]').first().click();await p.mouse.move(700,500);await p.mouse.wheel(150,0);await wait(200)
    // Ink lands under the pen beside the middle, and another page keeps the place
    await click('pen');const was=await leaf(0),n=(await objs())[0];await line(500,300,700,320);assert.equal((await objs())[0],n+1)
    const ink=await p.evaluate(()=>{const c=document.querySelector('.leaf #live').previousElementSibling,r=c.getBoundingClientRect(),k=c.width/r.width,d=c.getContext('2d').getImageData((590-r.x)*k,(290-r.y)*k,20*k,40*k).data;for(let i=0;i<d.length;i+=4)if(d[i]<120)return true;return false});assert(ink,'ink under the pen')
    await p.keyboard.press('PageDown');await wait(300);assert(Math.abs((await leaf(1)).x-was.x)<1,'next page stays aside')
    await p.setViewportSize({width:1300,height:700});await wait(400);assert(Math.abs(await mid()+150)<=2,'lower window '+await mid())
    // The spot in the middle of the window stays there when that gets narrower
    await p.setViewportSize({width:1000,height:850});await wait(400);assert(Math.abs(await mid())<=151,'narrower window '+await mid())
    // A finger moving up only scrolls, one moving across takes the page along
    const s=await c.newCDPSession(p),swipe=async(x,y,u,v)=>{const at=(x,y)=>[{x,y}];await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:at(x,y)});for(let i=1;i<=12;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:at(x+(u-x)*i/12,y+(v-y)*i/12)});await wait(16)}await wait(120);await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(200)}
    const m=await mid();await swipe(600,600,622,300);assert(Math.abs(await mid()-m)<=1,'upwards only '+m+' '+await mid());await swipe(500,500,700,510);const o=await mid()-m;assert(o>150&&o<201,'sideways '+o)
    assert.deepEqual(errors,[]);await c.close();console.log('across ok')
  }
  const long=async()=>{
    const {c,p,errors,ready,wait,on,top,scroll}=await open({hasTouch:true})
    await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),store=()=>db.transaction('books','readwrite').objectStore('books')
      const b=await new Promise(r=>store().getAll().onsuccess=e=>r(e.target.result[0]))
      b.pages=Array.from({length:150},(_,i)=>({paper:'dots',w:1000,h:1294,objs:Array.from({length:120},(_,k)=>({kind:'stroke',color:'#183750',size:3,smooth:true,crisp:true,pts:Array.from({length:40},(_,j)=>[60+(k%6)*150+j*3,60+Math.floor(k/6)*58+12*Math.sin(j/4+i),1])}))}))
      b.index=0;await new Promise(r=>store().put(b,b.id).onsuccess=r);db.close()})
    await p.reload();await ready();await wait(500)
    await p.evaluate(()=>{window.gaps=[];let l=performance.now();requestAnimationFrame(function f(t){gaps.push(t-l);l=t;requestAnimationFrame(f)})})
    await p.mouse.move(700,500);for(let i=0;i<70;i++){await p.mouse.wheel(0,240);await wait(16)}
    await wait(400);const g=await p.evaluate(()=>gaps.slice(2).sort((a,b)=>a-b));assert(await on()>9)
    const held=()=>p.evaluate(()=>document.querySelectorAll('.leaf canvas').length);assert(await held()<=9,'canvases '+await held())
    // Whatever is in view gets painted
    await scroll(200000);await wait(700);assert(await on()>100);const blank=await p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect();return [...document.querySelectorAll('.leaf')].filter(l=>{const r=l.getBoundingClientRect();return r.bottom>s.top&&r.top<s.bottom&&!l.querySelector('canvas')}).length});assert.equal(blank,0);assert(await held()<=9)
    // A finger swipe rolls on after lifting, and a touch stops it
    await scroll(30000);await wait(300);const s=await c.newCDPSession(p),t=(type,y)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:700,y}]})
    const t0=Date.now();await t('touchStart',700);for(let y=680;y>=400;y-=20){await t('touchMove',y);await wait(8)}const speed=280/(Date.now()-t0);await t('touchEnd');const lift=await top();await wait(500);const rolled=await top()-lift;assert(rolled>speed*325*.35,'no momentum '+rolled+' at '+speed)
    assert.deepEqual(errors,[]);await c.close();console.log(`150 pages ok, frame ${g[g.length>>1].toFixed(0)} ms, 95%: ${g[Math.floor(g.length*.95)].toFixed(0)} ms, worst ${g.at(-1).toFixed(0)} ms, swipe ${speed.toFixed(2)} px/ms rolls ${rolled.toFixed(0)} px`)
  }
  const all=await Promise.allSettled([writing(),zooming(),across(),long()]);await Promise.all([normal.close(),exact.close()])
  for(const r of all)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
  if(!process.exitCode)console.log('Passed continuous pages')
})()
