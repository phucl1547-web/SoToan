// The finished Mac app with its own Chromium: saving when it quits, one window only, and notebooks copied from the version
// that ran in Chrome. Everything happens in temporary folders. node chromium/app.test.cjs
const {_electron,chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{pathToFileURL}=require('url'),{spawnSync}=require('child_process')
const exe=join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-chromium-')),env=(name,older='none')=>({...process.env,SOTOAN_DATA:join(tmp,name),SOTOAN_OLDER:join(tmp,older)})
const ready=p=>p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'))
const strokes=p=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return Object.fromEntries(b.filter(b=>b.pages).map(b=>[b.title,b.pages.reduce((n,g)=>n+g.objs.length,0)]))})
const line=async(p,y)=>{await p.mouse.move(500,y);await p.mouse.down();await p.mouse.move(760,y+25,{steps:6});await p.mouse.up()}
const start=async(name,older)=>{const a=await _electron.launch({executablePath:exe,env:env(name,older)}),p=await a.firstWindow();p.setDefaultTimeout(8000);await ready(p);return [a,p]}
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
// Where the ink around a point lies, and how much there is of it, from a copy of the paper
const inkAt=(p,x,y,a,b)=>p.evaluate(([x,y,a,b])=>{const s=document.querySelector('#sheet'),r=s.getBoundingClientRect(),k=s.width/r.width,w=Math.round(a*2*k),h=Math.round(b*2*k),t=document.createElement('canvas');t.width=w;t.height=h;const c=t.getContext('2d');c.drawImage(s,(x-a-r.left)*k,(y-b-r.top)*k,w,h,0,0,w,h);const d=c.getImageData(0,0,w,h).data;let n=0,X=0,Y=0;for(let i=0;i<d.length;i+=4){const v=255-d[i];if(v<110||d[i+3]<200)continue;const j=i/4;n+=v;X+=v*(j%w+.5);Y+=v*((j/w|0)+.5)}return n?{n:n/k/k,off:Math.hypot(X/n/k-a,Y/n/k-b)}:null},[x,y,a,b])
// A tablet, which macOS and Chromium may take for a mouse that is pressed more or less hard
const tablet=async p=>{const c=await p.context().newCDPSession(p),send=(type,x,y,force)=>c.send('Input.dispatchMouseEvent',{type,x,y,force,button:type==='mouseMoved'&&!force?'none':'left',buttons:type==='mouseReleased'||!force?0:1,clickCount:1,pointerType:'mouse'})
  return async(x,y,to,force)=>{await send('mouseMoved',x,y,0);await send('mousePressed',x,y,force);for(let i=1;to&&i<=12;i++)await send('mouseMoved',x+to*i/12,y,force);await send('mouseReleased',x+to,y,0)}}
// Some versions of Playwright answer the question whether to leave after it has gone. That is not about the app
process.on('unhandledRejection',e=>{if(/No dialog is showing/.test(e?.message))return;console.error(e);process.exit(1)})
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
