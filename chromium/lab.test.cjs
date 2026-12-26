// The laboratory in the finished Mac app: the list, a simulation beside the page, its picture in the notebook, and that a
// simulation cannot use what the app may ask of the Mac. In a temporary folder. node chromium/lab.test.cjs [picture.png]
const {_electron}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path')
const exe=process.env.SOTOAN_EXE||join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-lab-')),errors=[]
process.on('unhandledRejection',e=>{if(/No dialog is showing/.test(e?.message))return;console.error(e);process.exit(1)})
;(async()=>{let a;try{
  a=await _electron.launch({executablePath:exe,env:{...process.env,SOTOAN_DATA:join(tmp,'data'),SOTOAN_OLDER:'none',SOTOAN_BACKUP:join(tmp,'backup')}})
  const p=await a.firstWindow();p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack));const run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),ready=()=>p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'))
  const pictures=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return b.flatMap(b=>b.pages.flatMap(q=>q.objs.filter(o=>o.lab).map(o=>o.lab)))})
  await p.waitForSelector('#shelf .item');await ready();await p.click('#shelf .resume');await p.waitForSelector('#shelf',{state:'hidden'})
  await run('lab');await p.waitForSelector('.labCard');assert(await p.locator('.labCard').count()>=180,'all of them');await p.fill('#labQuery','dinh luat ohm');await p.waitForTimeout(400);const t=Date.now()
  await p.locator('.labCard button').first().click();await p.waitForSelector('#labBar [data-l=picture]:not(:disabled)',{timeout:25000});console.log('simulation open',Date.now()-t,'ms')
  const f=p.frames().find(f=>f!==p.mainFrame());assert(f,'in a frame of its own')
  assert.match(await f.evaluate(async()=>{const m=globalThis.sotoanMac;if(!m)return 'none';if(m.readText){const r=await m.readText(new ArrayBuffer(8)).catch(()=>({error:'refused'}));if(!r?.error)return 'READ'}return await m.backup('folder').catch(()=>false)?'BACKUP':'none'}),/^none$/,'nothing of the Mac')
  await p.waitForTimeout(900);await p.click('#labBar [data-l=picture]');for(let i=0;i<40&&!(await pictures()).length;i++)await p.waitForTimeout(250);await ready();assert.equal((await pictures()).length,1,'its picture is in the notebook');if(process.argv[2])await p.screenshot({path:process.argv[2]})
  await p.click('#labBar [data-l=close]');await p.waitForTimeout(400);assert(await p.locator('#lab').isHidden());assert.deepEqual(errors,[]);console.log('Passed the laboratory in the app')
}catch(e){console.error(e);if(errors.length)console.error('on the page:',errors.join('\n'));process.exitCode=1}finally{await a?.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true});process.exit()}})()
