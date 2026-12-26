// Sổ Toán Ghi chép, the finished Mac app without the laboratory: what was written in Sổ Toán is there and the other way
// round, and never are both open on the same notebooks. In a temporary folder. node chromium/notes.test.cjs [picture.png]
const {_electron}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{spawnSync}=require('child_process')
const app=n=>join(__dirname,n+'.app/Contents/MacOS/Electron'),full=app('Sổ Toán'),notes=app('Sổ Toán Ghi chép'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-notes-')),errors=[]
const env={...process.env,SOTOAN_DATA:join(tmp,'data'),SOTOAN_OLDER:'none',SOTOAN_BACKUP:join(tmp,'backup')}
process.on('unhandledRejection',e=>{if(/No dialog is showing/.test(e?.message))return;console.error(e);process.exit(1)})
;(async()=>{let a;try{
  const start=async exe=>{a=await _electron.launch({executablePath:exe,env});const p=await a.firstWindow();p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack));await p.waitForSelector('#shelf .item');await p.click('#shelf .resume');await p.waitForSelector('#shelf',{state:'hidden'});await p.waitForTimeout(500);return p}
  const count=p=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return b.reduce((n,b)=>n+b.pages.reduce((n,q)=>n+q.objs.length,0),0)})
  const write=async(p,y)=>{await p.evaluate(()=>{const b=document.createElement('button');b.dataset.c='pen';document.body.append(b);b.click();b.remove()});const s=await p.locator('#stage').boundingBox(),n=await count(p);await p.mouse.move(s.x+400,s.y+y);await p.mouse.down();await p.mouse.move(s.x+460,s.y+y+20,{steps:5});await p.mouse.up();for(let i=0;i<40&&await count(p)===n;i++)await p.waitForTimeout(150);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'));assert.equal(await count(p),n+1);return n+1}
  let p=await start(full);assert(await p.locator('[data-c=lab]').count()>0);const one=await write(p,200);await a.close()
  p=await start(notes);assert.equal(await count(p),one,'what was written in the full app');assert.equal(await p.locator('[data-c=lab]').count(),0);assert.equal(await a.evaluate(({app})=>app.getName()),'Sổ Toán Ghi chép');const two=await write(p,300);if(process.argv[2])await p.screenshot({path:process.argv[2]})
  const t=Date.now(),r=spawnSync(full,[],{env,timeout:15000});assert(r.error===undefined&&Date.now()-t<15000,'the other one gives way');assert.equal(await count(p),two);await a.close()
  p=await start(full);assert.equal(await count(p),two,'and the other way round');assert(await p.locator('[data-c=lab]').count()>0);await a.close();a=null
  assert(!fs.existsSync(join(__dirname,'Sổ Toán Ghi chép.app/Contents/Resources/app/app/labs')),'no simulations in it');assert.deepEqual(errors,[]);console.log('Passed the app for notes only')
}catch(e){console.error(e);process.exitCode=1}finally{await a?.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true});process.exit()}})()
