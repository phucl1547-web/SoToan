// The finished Mac app with its own Chromium: saving when it quits, one window only, and notebooks copied from the version
// that ran in Chrome. Everything happens in temporary folders. node chromium/app.test.cjs
const {_electron,chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{pathToFileURL}=require('url'),{spawnSync}=require('child_process')
const exe=join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-chromium-')),env=(name,older='none')=>({...process.env,SOTOAN_DATA:join(tmp,name),SOTOAN_OLDER:join(tmp,older)})
const ready=p=>p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'))
const strokes=p=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return Object.fromEntries(b.filter(b=>b.pages).map(b=>[b.title,b.pages.reduce((n,g)=>n+g.objs.length,0)]))})
const line=async(p,y)=>{await p.mouse.move(500,y);await p.mouse.down();await p.mouse.move(760,y+25,{steps:6});await p.mouse.up()}
const start=async(name,older)=>{const a=await _electron.launch({executablePath:exe,env:env(name,older)}),p=await a.firstWindow();p.setDefaultTimeout(8000);await ready(p);return [a,p]}
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
;(async()=>{try{
  let [a,p]=await start('own');const n=sum(await strokes(p))
  assert.equal(await p.evaluate(()=>typeof require+typeof process+typeof module),'undefinedundefinedundefined','the page is an ordinary page')
  assert.equal(await a.evaluate(({app})=>app.name),'Sổ Toán')
  // Another start ends by itself and leaves the one window there is
  const t=Date.now(),r=spawnSync(exe,[],{env:env('own'),timeout:15000});assert.equal(r.status,0,'second start '+r.stderr);assert(Date.now()-t<14000);await p.waitForTimeout(200)
  assert.equal(await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1,'one window')
  // Quit in the middle of saving, three times
  for(let i=0;i<3;i++){
    await line(p,330+40*i);const gone=new Promise(r=>a.process().once('exit',r));a.evaluate(({app})=>{app.quit()}).catch(()=>{});await gone
    ;[a,p]=await start('own');assert.equal(sum(await strokes(p)),n+i+1,'a stroke right before quitting')
  }
  // Closing the window ends the app, and that too waits for the last stroke
  await line(p,500);{const gone=new Promise(r=>a.process().once('exit',r));a.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()}).catch(()=>{});await gone}
  ;[a,p]=await start('own');assert.equal(sum(await strokes(p)),n+4,'a stroke right before closing')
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
