// Copying, cutting and pasting ink and pictures in the finished Mac app, and searching a PDF there. What the person using
// this Mac has copied is left alone: the commands of the app's menu are only followed as far as the page
const {_electron}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{PDFDocument}=require('pdf-lib')
const exe=process.env.SOTOAN_EXE||join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-clip-'))
;(async()=>{let a;try{
  a=await _electron.launch({executablePath:exe,env:{...process.env,SOTOAN_DATA:join(tmp,'d'),SOTOAN_OLDER:join(tmp,'none')}});const p=await a.firstWindow(),errors=[],wait=t=>p.waitForTimeout(t);p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack))
  const run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
  const kinds=async()=>{await wait(1100);return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();const last=b.filter(b=>b.pages).sort((a,b)=>a.pages[0].board?1:-1).at(-1);return last.pages.map(q=>q.objs.map(o=>o.kind))})}
  await p.waitForFunction(()=>document.querySelector('#status')?.innerText.includes('✓'));await p.click('#shelf .resume');await wait(400)
  // The commands of the menu reach the page
  await p.evaluate(()=>{window.came=[];for(const t of ['copy','cut','paste'])window.addEventListener(t,e=>{if(e.isTrusted){came.push(t);e.stopImmediatePropagation();e.preventDefault=()=>{}}},true)})
  for(const t of ['copy','cut','paste'])await a.evaluate(({BrowserWindow},t)=>BrowserWindow.getAllWindows()[0].webContents[t](),t);await wait(200);assert.deepEqual(await p.evaluate(()=>came),['copy','cut','paste'])
  const send=(t,keep)=>p.evaluate(([t])=>{const d=t==='paste'?window.held:window.held=new DataTransfer();document.dispatchEvent(new ClipboardEvent(t,{clipboardData:d,bubbles:true,cancelable:true}));return [...d.types]},[t])
  const picture=()=>p.evaluate(async()=>{const c=new OffscreenCanvas(240,160),x=c.getContext('2d');x.fillStyle='#c84';x.fillRect(0,0,240,160);const d=new DataTransfer();d.items.add(new File([await c.convertToBlob()],'a.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})
  await run('newBoard');await wait(300);await p.click('#ok');await wait(600)
  const r=await p.locator('#stage').boundingBox(),at=(x,y)=>[r.x+x,r.y+y],loop=async()=>{await run('select');await p.mouse.move(...at(120,60));await p.mouse.down();for(const q of [[r.width-60,60],[r.width-60,r.height-90],[120,r.height-90],[120,66]])await p.mouse.move(...at(...q),{steps:8});await p.mouse.up();await wait(200)}
  await run('pen');for(const y of [120,150]){await p.mouse.move(...at(300,y));await p.mouse.down();await p.mouse.move(...at(420,y+12),{steps:8});await p.mouse.up()}
  await picture();await wait(900);assert.deepEqual((await kinds())[0],['stroke','stroke','image'],'a picture from elsewhere')
  await p.keyboard.press('Escape');await loop();assert.deepEqual(await send('copy'),['application/x-sotoan']);await p.mouse.move(...at(500,400));await send('paste');let now=(await kinds())[0];assert.deepEqual(now.slice(3),['stroke','stroke','image'],'ink and picture together')
  await p.keyboard.press('Meta+z');await loop();await send('cut');assert.equal((await kinds())[0].length,0);await send('paste');assert.equal((await kinds())[0].length,3);console.log('copy, cut, paste ok')
  // The PDF is kept, searched and drawn anew from inside the app
  const d=await PDFDocument.create();for(let i=0;i<3;i++)d.addPage([600,800]).drawText('Bai '+(i+1)+(i===2?' tich phan':''),{x:60,y:700,size:24})
  await p.evaluate(b=>{const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'a.pdf',{type:'application/pdf'}));const s=document.querySelector('#stage');for(const t of ['dragover','drop'])s.dispatchEvent(new DragEvent(t,{bubbles:true,cancelable:true,dataTransfer:d}))},Buffer.from(await d.save()).toString('base64'));await p.waitForSelector('.slide canvas');await wait(1200)
  await p.mouse.move(100,300);await p.keyboard.press('Meta+f');await p.fill('#pdfQuery','tích phân');await p.waitForFunction(()=>document.querySelector('#pdfHits').textContent==='1 / 1');assert.equal(await p.locator('#slideNumber').inputValue(),'2')
  const wide=()=>p.evaluate(()=>document.querySelectorAll('.slide')[2].firstChild.width),w0=await wide();for(let i=0;i<9;i++)await run('refIn');await wait(1800);const w1=await wide();console.log('page of the PDF drawn',w0,'then',w1,'px wide');assert(w1>w0*1.1,'sharper when enlarged')
  assert.deepEqual(errors,[]);console.log('Passed copying and PDF search in the app')
}finally{await a?.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exit(1)})
