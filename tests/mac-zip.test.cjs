// Mac behaviour (simulated in Edge on any system) and the contents of SoToan-Mac.zip
const assert=require('node:assert/strict'),fs=require('fs'),{resolve}=require('path'),{pathToFileURL}=require('url')
const {unzipSync,strFromU8}=require('fflate'),{chromium}=require('playwright')
const zip=fs.readFileSync('SoToan-Mac.zip'),files=unzipSync(zip),root='SoToan/SoToan.app/Contents/'
for(const f of require('../tools/app-files.cjs').appFiles())assert(Buffer.from(files[root+'Resources/app/'+f]).equals(fs.readFileSync('app/'+f)),f+' is stale, run npm run zip')
const script=strFromU8(files[root+'MacOS/SoToan']);assert(script.startsWith('#!/bin/bash\n')&&!script.includes('\r'))
assert.equal(strFromU8(files[root+'Resources/Logo.icns'].slice(0,4)),'icns')
const modes={};for(let i=zip.indexOf('PK\x01\x02','latin1');i>=0;i=zip.indexOf('PK\x01\x02',i+4,'latin1')){
  const n=zip.readUInt16LE(i+28);modes[zip.toString('utf8',i+46,i+46+n)]=[zip[i+5],zip.readUInt32LE(i+38)>>>16]}
assert.deepEqual(modes[root+'MacOS/SoToan'],[3,0o100755]);assert.deepEqual(modes[root+'Info.plist'],[3,0o100644])
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const run=async platform=>{
    const c=await browser.newContext({viewport:{width:1300,height:850}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(5000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(v=>Object.defineProperty(Navigator.prototype,'platform',{get:()=>v}),platform)
    await p.goto(pathToFileURL(resolve('app/index.html')).href)
    const saved=async()=>{await p.waitForTimeout(450);return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return b.pages[b.index].objs.length})}
    const cl=k=>p.locator('#bar [data-c="'+k+'"], #dock [data-c="'+k+'"], aside [data-c="'+k+'"], #zoom [data-c="'+k+'"], #pop [data-c="'+k+'"]').first().click()
    const pressed=k=>p.locator('#bar [data-c="'+k+'"]').evaluate(e=>e.classList.contains('on'))
    await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'));await cl('add')
    const b=await p.locator('#live').boundingBox(),draw=async y=>{await p.mouse.move(b.x+200,b.y+y);await p.mouse.down();await p.mouse.move(b.x+420,b.y+y+30,{steps:8});await p.mouse.up()}
    await draw(150);await draw(260);assert.equal(await saved(),2)
    const M=platform==='MacIntel'?'Meta':'Control'
    await p.keyboard.press(M+'+z');assert.equal(await saved(),1);await p.keyboard.press(M+'+Shift+z');assert.equal(await saved(),2)
    const [d]=await Promise.all([p.waitForEvent('download'),p.keyboard.press(M+'+s')]);assert(d.suggestedFilename().endsWith('.sotoan'))
    if(M==='Meta'){await p.keyboard.press('Meta+v');assert(await pressed('pen'),'paste must not switch tools')}
    await cl('select');await p.mouse.click(b.x+310,b.y+165);await p.keyboard.press(M+'+d');assert.equal(await saved(),3)
    await p.keyboard.press('Backspace');assert.equal(await saved(),M==='Meta'?2:3)
    if(M==='Control'){await p.keyboard.press('Delete');assert.equal(await saved(),2)}
    const zoom=()=>p.locator('#zoom [data-c="fit"]').textContent()
    await p.evaluate(()=>document.querySelector('#stage').dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:-20,bubbles:true,cancelable:true,clientX:600,clientY:400})))
    assert.equal(await zoom(),M==='Meta'?'122%':'104%')
    await p.keyboard.press('b');await cl('settings');await p.click('[data-c=cat-keys]');await p.locator('#setup [data-c="help"]').click()
    const help=await p.locator('#body').innerText();assert.equal(help.includes('⌘ S'),M==='Meta');assert.equal(help.includes('Ctrl'),M!=='Meta')
    assert.deepEqual(errors,[]);await c.close();console.log('Passed',platform)
  }
  try{await Promise.all(['MacIntel','Win32'].map(run))}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
