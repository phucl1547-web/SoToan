// The finished Mac app with its own Chromium: saving when it quits, one window only, and notebooks copied from the version
// that ran in Chrome. Everything happens in temporary folders. node chromium/app.test.cjs
const {_electron,chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{pathToFileURL}=require('url'),{spawnSync}=require('child_process')
const exe=process.env.SOTOAN_EXE||join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-chromium-')),env=(name,older='none')=>({...process.env,SOTOAN_CLICKS:tmp,DYLD_INSERT_LIBRARIES:join(tmp,'clicks.dylib'),SOTOAN_DATA:join(tmp,name),SOTOAN_OLDER:join(tmp,older)})
const ready=p=>p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'))
const strokes=p=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return Object.fromEntries(b.filter(b=>b.pages).map(b=>[b.title,b.pages.reduce((n,g)=>n+g.objs.length,0)]))})
const line=async(p,y)=>{await p.mouse.move(500,y);await p.mouse.down();await p.mouse.move(760,y+25,{steps:6});await p.mouse.up()}
const start=async(name,older)=>{const a=await _electron.launch({executablePath:exe,env:env(name,older)}),p=await a.firstWindow();p.setDefaultTimeout(8000);await ready(p);await p.waitForSelector('#shelf .item');await p.click('#shelf .resume');await p.waitForSelector('#shelf',{state:'hidden'});await p.waitForTimeout(150);return [a,p]}
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
// Where the ink around a point lies, and how much there is of it, from a copy of the paper
const inkAt=(p,x,y,a,b)=>p.evaluate(([x,y,a,b])=>{const s=document.querySelector('#sheet'),r=s.getBoundingClientRect(),k=s.width/r.width,w=Math.round(a*2*k),h=Math.round(b*2*k),t=document.createElement('canvas');t.width=w;t.height=h;const c=t.getContext('2d');c.drawImage(s,(x-a-r.left)*k,(y-b-r.top)*k,w,h,0,0,w,h);const d=c.getImageData(0,0,w,h).data;let n=0,X=0,Y=0;for(let i=0;i<d.length;i+=4){const v=255-d[i];if(v<110||d[i+3]<200)continue;const j=i/4;n+=v;X+=v*(j%w+.5);Y+=v*((j/w|0)+.5)}return n?{n:n/k/k,off:Math.hypot(X/n/k-a,Y/n/k-b)}:null},[x,y,a,b])
// A tablet, which macOS and Chromium may take for a mouse that is pressed more or less hard
const tablet=async p=>{const c=await p.context().newCDPSession(p),send=(type,x,y,force)=>c.send('Input.dispatchMouseEvent',{type,x,y,force,button:type==='mouseMoved'&&!force?'none':'left',buttons:type==='mouseReleased'||!force?0:1,clickCount:1,pointerType:'mouse'})
  return async(x,y,to,force)=>{await send('mouseMoved',x,y,0);await send('mousePressed',x,y,force);for(let i=1;to&&i<=12;i++)await send('mouseMoved',x+to*i/12,y,force);await send('mouseReleased',x+to,y,0)}}
// Some versions of Playwright answer the question whether to leave after it has gone. That is not about the app
process.on('unhandledRejection',e=>{if(/No dialog is showing/.test(e?.message))return;console.error(e);process.exit(1)})
// Real presses of the mouse, see clicks.m
const lib=join(tmp,'clicks.dylib');spawnSync('xcrun',['clang','-fobjc-arc','-dynamiclib','-framework','Cocoa',join(__dirname,'clicks.m'),'-o',lib],{stdio:'inherit'})
const press=async(p,x,y)=>{fs.rmSync(join(tmp,'pressed'),{force:true});fs.writeFileSync(join(tmp,'press.new'),x+' '+y);fs.renameSync(join(tmp,'press.new'),join(tmp,'press'));for(let i=0;i<100;i++){await p.waitForTimeout(20);if(fs.existsSync(join(tmp,'pressed')))return fs.readFileSync(join(tmp,'pressed'),'utf8')}throw Error('no answer to a press')}
;(async()=>{try{
  let [a,p]=await start('own')
  assert.equal(await p.evaluate(()=>typeof require+typeof process+typeof module),'undefinedundefinedundefined','the page is an ordinary page')
  assert.equal(await a.evaluate(({app})=>app.name),'Sổ Toán')
  assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches),false,'things move')
  // Ink lies under the pointer, also right after moving and zooming, and the force of a tablet makes the line
  {
    const pen=await tablet(p),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    await run('newBoard');await p.waitForTimeout(300);await p.click('#ok');await p.waitForTimeout(500);await run('pen')
    for(const [i,[x,y,dx,dy,zoom]] of [[420,250,0,0],[640,300,37,61],[700,420,40,-50,true],[460,480,-30,70,true],[800,360,-53,-27]].entries()){
      await p.mouse.move(x,y);if(zoom)await p.keyboard.down('Control');if(dx||dy)for(let j=0;j<4;j++)await p.mouse.wheel(zoom?0:dx,dy);if(zoom)await p.keyboard.up('Control')
      await pen(x,y,0,.6);await p.waitForTimeout(700);const q=await inkAt(p,x,y,9,9);assert(q&&q.off<.6,`dot ${i} under the pointer: ${JSON.stringify(q)}`)
    }
    await run('fit');await p.waitForTimeout(700);const got=[];for(const [i,f] of [.1,.5,.95].entries()){const y=560+i*50;await pen(420,y,200,f);await p.waitForTimeout(500);got.push((await inkAt(p,520,y,70,14)).n)}
    assert(got[1]>got[0]*1.4&&got[2]>got[1]*1.3,'thicker with more force: '+got.map(Math.round));console.log('ink and pressure ok',got.map(Math.round).join(' '))
    await p.waitForTimeout(700)
  }
  const n0=sum(await strokes(p))
  // Another start ends by itself and leaves the one window there is
  const t=Date.now(),r=spawnSync(exe,[],{env:env('own'),timeout:15000});assert.equal(r.status,0,'second start '+r.stderr);assert(Date.now()-t<14000);await p.waitForTimeout(200)
  assert.equal(await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1,'one window')
  await a.close()
  // No title bar, and tabs as in Chrome: with few and with many of them every tab and button gets its clicks, while all the
  // rest of the row moves the window. There is room for the three buttons of the window, and none in full screen
  ;[a,p]=await start('tabs')
  {
    const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),full=v=>a.evaluate(({BrowserWindow},v)=>BrowserWindow.getAllWindows()[0].webContents.send('full',v),v)
    const spot=async()=>{const t=await box('#title');await press(p,t.x-8,18);const [x,y,shown]=fs.readFileSync(join(tmp,'red'),'utf8').split(' ').map(Number);return {x,y,shown}},box=q=>p.locator(q).first().boundingBox(),left=async()=>(await box(await p.locator('#leaves').isVisible()?'#leaves':'#strip')).x
    assert.deepEqual(await a.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0],b=w.getBounds(),c=w.getContentBounds();return [c.y-b.y,c.height-b.height]}),[0,0],'the page reaches to the top')
    await p.evaluate(()=>{window.got='';addEventListener('pointerdown',e=>{got=e.target.closest('[data-c]')?.dataset.c||''},true);addEventListener('click',e=>{if(window.deaf)e.stopImmediatePropagation()},true)})
    let count=1;for(const want of [1,5,20]){
      while(count<want){await run('newBoard');await wait(100);await p.click('#ok');await p.waitForFunction(n=>document.querySelectorAll('.tab').length===n,++count);await wait(120)}
      await run('pan')
      for(let view=0;view<2;view++){
        await run('plain');await wait(750);const simple=await p.evaluate(()=>document.body.classList.contains('simple')),about=`${want} tabs, simple ${simple}`
        const at=await spot(),x=await left()
        // The three buttons are where macOS draws them: on the glass in the simple view, also after they stepped aside
        const seated=async t=>{const s=await spot();assert.deepEqual(s,simple?{x:24,y:11,shown:1}:{x:13,y:12,shown:1},t+about)};await seated('buttons, ')
        if(simple){await p.evaluate(()=>document.body.classList.add('tuck'));await wait(250);assert.equal((await spot()).shown,0,'out of the way of the pen');await p.evaluate(()=>document.body.classList.remove('tuck'));await wait(700);await seated('buttons back, ')}
        const st=await box('#strip'),sp=await box('#splitView'),pl=await box('#plain'),ti=await box('#title');assert(x>=at.x+58&&x<at.x+90,'room for the buttons '+about+' '+(x-at.x));assert((!simple||ti.width<=24&&x-at.x-54<=35)&&(simple||ti.x-sp.x-sp.width>=120),'always an empty place '+about)
        const w=await p.locator('.tab').evaluateAll(l=>l.map(e=>e.offsetWidth));assert(Math.max(...w)<=210&&Math.min(...w)>=76,w.join());if(want===20)assert(await p.locator('#strip').evaluate(e=>e.scrollWidth>e.clientWidth+100),'the tabs scroll')
        await p.evaluate(()=>{deaf=true})
        for(const e of await p.locator('#strip .tab .name,#strip .tab .shut,#openTab,#splitView,#shelves,#gear,#plain').all()){
          const q=await e.boundingBox(),id=await e.getAttribute('data-c'),inTabs=!/^(openTab|splitView|shelf|setup|plain)$/.test(id);if(inTabs&&(q.x<st.x||q.x+q.width>st.x+st.width+1))continue
          for(const [u,v] of want===20?[[.5,.5]]:[[.5,.5],[.15,.4],[.82,.7]]){await p.evaluate(()=>{got=''});const to=await press(p,q.x+q.width*u,Math.max(6,q.y+q.height*v));await wait(30);assert.deepEqual([to,await p.evaluate(()=>got)],['page',id],`${id} ${u} ${about}`)}
        }
        const s=sp.x+sp.width,row=simple?[6,18,31]:[6,18,33];for(const y of row)for(const u of simple?[at.x+58,x-20,x-8,ti.x+3,ti.x+ti.width/2,ti.x+ti.width-3]:[at.x+58,s+10,s+60,(s+ti.x)/2,ti.x-8,ti.x+ti.width/2])assert.equal(await press(p,u,y),'window',`moves the window: ${u} ${y} ${about}`);if(simple&&want<20)for(const y of [14,30])assert.equal(await press(p,(s+ti.x)/2,y),'page','between the two plates one can write '+about);if(simple)for(const u of [ti.x+ti.width+4,pl.x+pl.width+3])assert.equal(await press(p,u,18),'page','beside the light is no handle '+about)
        assert.equal(await press(p,(s+ti.x)/2,simple?42:120),'page','what is below '+about);await wait(60);await p.evaluate(()=>{deaf=false})
        if(process.argv[2])await p.screenshot({path:process.argv[2].replace('.png',`-${want}-${simple?'simple':'full'}.png`)})
        await full(true);await wait(250);assert(await left()<x-(simple?70:55),'the tabs move back');await full(false);await wait(250);assert.equal(await left(),x)
      }
    }
    // A real click on the cross closes, one on a tab opens it, and two on the empty place zoom the window
    const hit=async q=>{const b=await box(q);await press(p,b.x+b.width/2,b.y+b.height/2);await wait(600)};await hit('.tab.on .shut');assert.equal(await p.locator('.tab').count(),19)
    const id=await p.evaluate(()=>{const s=document.querySelector('#strip').getBoundingClientRect();return [...document.querySelectorAll('.tab:not(.on)')].find(e=>{const r=e.getBoundingClientRect();return r.left>=s.left&&r.right<=s.right}).dataset.id});await hit(`.tab[data-id="${id}"] .name`);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),id)
    const size=()=>a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].getBounds().width),was=await size(),g=await box('#tabGap');fs.writeFileSync(join(tmp,'twice'),'');await press(p,g.x+g.width/2,18);await wait(900);assert.notEqual(await size(),was,'zoomed');// A dialog that reaches over the bar gets its clicks
    {const b=await p.locator('#tabGap').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;assert.equal(await press(p,x,y),'window','the empty part of the bar')
    await p.evaluate(()=>{const d=document.createElement('dialog');d.id='tall';d.style.cssText='position:fixed;inset:0;width:100%;height:90%;max-width:none;margin:0';document.body.append(d);d.showModal()});await p.waitForTimeout(300)
    assert.equal(await press(p,x,y),'page','a dialog over the bar');await p.evaluate(()=>document.querySelector('#tall').remove());await p.waitForTimeout(200)}
    // Opened in the simple view a board has the width of the window from the first moment, not that beside the list of pages
    {if(!await p.evaluate(()=>document.body.classList.contains('simple'))){await run('plain');await wait(900)}assert(await p.evaluate(()=>document.body.classList.contains('board')));await wait(1200)
    await p.addInitScript(()=>{window.widths=[];new MutationObserver(l=>{for(const m of l)if(m.target.tagName==='CANVAS'&&m.target.parentNode?.id==='paper'&&document.body.classList.contains('board'))widths.push(parseFloat(m.target.style.width))}).observe(document,{subtree:true,attributes:true,attributeFilter:['style']})})
    await p.reload();await ready(p);await wait(900);const {seen,w}=await p.evaluate(()=>({seen:[...new Set(widths)],w:document.querySelector('#stage').clientWidth}));assert.deepEqual(seen,[w],'the width of the board')}
    console.log('tabs in place of the title bar ok')
  }
  await a.close();[a,p]=await start('own')
  // Held down, X hides the window; letting go, another key or losing the focus brings it back at once
  {
    const seen=()=>a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].getOpacity()),
      // Keys as the window gets them from the Mac: those of Playwright go straight to the page
      key=(type,keyCode='x',modifiers=[])=>a.evaluate(({BrowserWindow},e)=>BrowserWindow.getAllWindows()[0].webContents.sendInputEvent(e),{type,keyCode,modifiers}),K={down:(k,again)=>key('keyDown',k,again?['isAutoRepeat']:[]),up:k=>key('keyUp',k),press:async k=>{await key('keyDown',k);await key('keyUp',k)}},wait=t=>p.waitForTimeout(t),blur=()=>a.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].emit('blur')})
    let slowest=0
    const hold=async()=>{const t=Date.now();await K.down('x');while(await seen()&&Date.now()-t<1500)await wait(15);assert.equal(await seen(),0,'invisible while held');slowest=Math.max(slowest,Date.now()-t)}
    assert.equal(await seen(),1);for(let i=0;i<3;i++){await hold();await K.down('x',true);await wait(60);assert.equal(await seen(),0,'also while the key repeats');await K.up('x');await wait(60);assert.equal(await seen(),1,'back')}
    await hold();await blur();assert.equal(await seen(),1,'another window in front');await K.down('x',true);await wait(120);assert.equal(await seen(),1,'and it stays');await K.up('x')
    await hold();await K.press('Shift');await wait(60);assert.equal(await seen(),1,'any other key');await K.up('x')
    // The page being stuck does not matter
    await hold();const stuck=p.evaluate(()=>{const t=performance.now();while(performance.now()-t<1200);});await wait(150);const t0=Date.now();await blur();assert.equal(await seen(),1);assert(Date.now()-t0<600,'without the page');await stuck;await K.up('x')
    // A quick tap leaves it in sight, and neither typing nor drawing hides it
    for(let i=0;i<5;i++)await K.press('x');await wait(100);assert.equal(await seen(),1,'after quick taps')
    await p.mouse.move(500,300);await p.mouse.down();await p.mouse.move(560,320,{steps:4});await K.down('x');await wait(100);assert.equal(await seen(),1,'not while drawing');await K.up('x');await p.mouse.move(700,310,{steps:4});await p.mouse.up();await wait(900);assert.equal(sum(await strokes(p)),n0+1,'the stroke is kept');await p.keyboard.press('Meta+z');await wait(900);assert.equal(sum(await strokes(p)),n0)
    await p.evaluate(()=>{const i=document.createElement('input');i.id='typed';document.body.append(i);i.focus()});await K.down('x');await wait(100);assert.equal(await seen(),1,'not while typing');await K.up('x');await p.evaluate(()=>document.querySelector('#typed').remove());console.log('looking through ok, at most',slowest,'ms')
  }
  // Quit in the middle of saving, three times
  for(let i=0;i<3;i++){
    await line(p,330+40*i);const gone=new Promise(r=>a.process().once('exit',r));a.evaluate(({app})=>{app.quit()}).catch(()=>{});await gone
    ;[a,p]=await start('own');assert.equal(sum(await strokes(p)),n0+i+1,'a stroke right before quitting')
  }
  // Closing the window ends the app, and that too waits for the last stroke
  await line(p,500);{const gone=new Promise(r=>a.process().once('exit',r));a.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()}).catch(()=>{});await gone}
  ;[a,p]=await start('own');assert.equal(sum(await strokes(p)),n0+4,'a stroke right before closing')
  if(process.argv[2])await p.screenshot({path:process.argv[2]})
  await a.close();console.log('window and saving ok')
  if(fs.existsSync('/Applications/Google Chrome.app')){
    const c=await chromium.launchPersistentContext(join(tmp,'old'),{channel:'chrome',headless:true,viewport:{width:1200,height:800}}),q=c.pages()[0]||await c.newPage()
    await q.goto(pathToFileURL(join(__dirname,'../app/index.html')).href);await ready(q);for(let i=0;i<4;i++)await line(q,300+40*i);await q.waitForTimeout(900);await ready(q)
    await q.evaluate(()=>localStorage.setItem('probe','đây'));const was=await strokes(q);assert(sum(was)>=4);await q.waitForTimeout(300);await c.close()
    const before=fs.readdirSync(join(tmp,'old/Default/IndexedDB'),{recursive:true}).sort().join()
    ;[a,p]=await start('moved','old');assert.deepEqual(await strokes(p),was,'notebooks from Chrome');assert.equal(await p.evaluate(()=>localStorage.getItem('probe')),'đây','settings from Chrome')
    await line(p,560);await p.waitForTimeout(900);await a.close()
    // Only once, and what is written here stays
    ;[a,p]=await start('moved','old');assert.equal(sum(await strokes(p)),sum(was)+1);await a.close()
    assert.equal(fs.readdirSync(join(tmp,'old/Default/IndexedDB'),{recursive:true}).sort().join(),before,'the originals are left alone');console.log('notebooks from Chrome ok')
  }
}catch(e){console.error(e);process.exitCode=1}finally{fs.rmSync(tmp,{recursive:true,force:true});process.exit()}})()
