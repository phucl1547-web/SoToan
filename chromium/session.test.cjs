// A stretch of work in the finished Mac app: the whole screen while the clock runs, Esc stays a key of the app, and the
// window is as it was afterwards. Everything happens in a temporary folder. node chromium/session.test.cjs
const {_electron}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path')
const exe=process.env.SOTOAN_EXE||join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-session-'))
process.on('unhandledRejection',e=>{if(/No dialog is showing/.test(e?.message))return;console.error(e);process.exit(1)})
;(async()=>{let a;try{
  a=await _electron.launch({executablePath:exe,env:{...process.env,SOTOAN_DATA:join(tmp,'data'),SOTOAN_OLDER:'none',SOTOAN_BACKUP:join(tmp,'backup')}})
  const p=await a.firstWindow();p.setDefaultTimeout(8000);const wait=ms=>p.waitForTimeout(ms)
  const win=()=>a.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];return {full:w.isFullScreen(),bounds:w.getBounds()}}),until=async full=>{for(let i=0;i<60;i++){if((await win()).full===full)return;await wait(100)}throw Error('full screen is not '+full)}
  await p.waitForSelector('#shelf .item');await p.click('#shelf .resume');await p.waitForSelector('#shelf',{state:'hidden'});await p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'))
  // The page comes back to the notebook it was in, now with the clock of this theme
  await p.evaluate(()=>localStorage.setItem('so-toan:theme:v1','{"id":"aurora","own":{},"gifts":["clock"]}'));await p.reload();await p.waitForSelector('#clock');await p.waitForSelector('#shelf',{state:'hidden'});await wait(500)
  await a.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0],set=w.setWindowButtonVisibility.bind(w);w.setWindowButtonVisibility=v=>{globalThis.buttons=v;set(v)}});const buttons=()=>a.evaluate(()=>globalThis.buttons)
  const was=await win(),tabs=()=>p.locator('#tabs').isVisible();assert(!was.full);await p.click('#clock');await p.click('[data-c=clock-start]');await until(true);await wait(900);assert(!await tabs());assert.equal(await buttons(),true,'the bar at the top of the screen has the three buttons')
  await p.keyboard.press('Escape');await wait(400);assert((await win()).full&&!await tabs(),'one Esc does not leave');await p.keyboard.press('Escape');await until(false);await wait(900);assert(await tabs());assert.deepEqual((await win()).bounds,was.bounds,'the window as it was')
  // Left with the green button, the stretch is over as well, and tabs and buttons are back
  await p.click('#clock');await p.click('[data-c=clock-start]');await until(true);await wait(900);await a.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setFullScreen(false));await until(false);await wait(900)
  assert(!await p.evaluate(()=>document.body.classList.contains('session'))&&await tabs());assert.equal(await buttons(),true)
  console.log('Passed a stretch of work over the whole screen')
}catch(e){console.error(e);process.exitCode=1}finally{await a?.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true});process.exit()}})()
