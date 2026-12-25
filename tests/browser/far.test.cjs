// Long notebooks: kept page by page, with only the pages round the one being read in memory. Nothing may be lost, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),c=await browser.newContext({viewport:{width:1200,height:800},reducedMotion:'reduce',acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
  await p.addInitScript(()=>{window.asked=[];window.put=[];const s=IDBObjectStore.prototype,get=s.get,put=s.put;s.get=function(k){if(String(k).includes('/'))asked.push(k);return get.call(this,k)};s.put=function(v,k){if(this.name==='books')window.put.push(String(k));return put.call(this,v,k)}})
  const wait=ms=>p.waitForTimeout(ms),ready=async()=>{await wait(420);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))},K=p.keyboard,id='11111111-1111-4111-8111-111111111111'
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
  const N=60,mine=i=>({kind:'stroke',color:'#173a56',size:9,pts:[[100,100+i,1],[500,100+i,1]]})
  // Written the way it used to be: everything in one record
  const seed=await p.evaluate(async([N,id])=>{
    const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),cv=document.createElement('canvas');cv.width=60;cv.height=40;cv.getContext('2d').fillRect(0,0,60,40);const blob=await new Promise(r=>cv.toBlob(r)),im='22222222-2222-4222-8222-222222222222'
    const pages=Array.from({length:N},(_,i)=>({w:1000,h:1414,paper:'white',objs:[{kind:'stroke',color:'#173a56',size:9,pts:[[100,100+i,1],[500,100+i,1]]},...i===40?[{kind:'image',img:im,color:'#173a56',x:100,y:400,w:300,h:200}]:[]]}))
    const tx=db.transaction(['books','info','img'],'readwrite');tx.objectStore('books').put({id,title:'Dài',pages,index:0},id);tx.objectStore('img').put(blob,im);tx.objectStore('info').put({id,title:'Dài',n:N,at:Date.now()+1e6,made:1},id);await new Promise(r=>tx.oncomplete=r);db.close();return JSON.stringify(pages.map(p=>p.objs))},[N,id])
  // All of it, put together again from the disk
  const disk=()=>p.evaluate(async id=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=db.transaction('books').objectStore('books'),q=x=>new Promise(r=>x.onsuccess=()=>r(x.result)),b=await q(all.get(id)),keys=await q(all.getAllKeys(IDBKeyRange.bound(id+'/',id+'/\uffff')));const objs=[];for(const p of b.pages)objs.push(p.objs||await q(all.get(id+'/'+p.key)));db.close();return {split:!!b.split,n:b.pages.length,keys:keys.length,objs,pics:b.pages.map(p=>p.pics?.length)}},id)
  await p.reload();await ready();let d=await disk();assert(d.split);assert.equal(d.keys,N);assert.equal(JSON.stringify(d.objs),seed,'nothing changed by moving');assert.equal(d.pics[40],1)
  // Opened again: only what is near is read
  await p.reload();await ready();await wait(300);let asked=await p.evaluate(()=>new Set(asked).size);assert(asked>=6&&asked<=14,'pages read at the start: '+asked);assert(await p.evaluate(()=>put.length)<=1)
  const dark=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,rows=new Set();for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+3]>200)rows.add(Math.round((i/4/c.width|0)*1414/c.height));return [...rows]})
  const at=async(x,y)=>{const b=await p.locator('#live').boundingBox(),k=b.width/1000;return [b.x+x*k,b.y+y*k]},stroke=async y=>{await p.mouse.move(...await at(120,y));await p.mouse.down();await p.mouse.move(...await at(600,y),{steps:6});await p.mouse.up();await ready()}
  const go=async i=>{await p.evaluate(i=>document.querySelector(`#pages [data-c="p${i}"]`).click(),i);await wait(260)}
  // Far away: it is there, with its picture, and one stroke writes one page
  await go(40);let rows=await dark();assert(rows.some(y=>Math.abs(y-140)<8),'its line');assert(rows.some(y=>y>450&&y<560),'its picture');await ready()
  await p.evaluate(()=>{put.length=0});await stroke(300);const wrote=await p.evaluate(()=>put.filter(k=>k.includes('/')).length);assert.equal(wrote,1,'one page written');d=await disk();assert.equal(d.objs[40].length,3);assert.equal(d.objs[39].length,1)
  // Changes on pages far apart are undone and done again, in memory or not
  await go(5);await stroke(350);await go(55);await stroke(320);await go(20);await ready();d=await disk();assert.deepEqual([40,5,55].map(i=>d.objs[i].length),[3,2,2])
  const full=JSON.stringify(d.objs)
  for(const want of [[3,2,1],[3,1,1],[2,1,1]]){await K.press('Control+z');await wait(250);await ready();d=await disk();assert.deepEqual([40,5,55].map(i=>d.objs[i].length),want,'undone')}
  assert.equal(JSON.stringify(d.objs),seed,'back at the start');for(let i=0;i<3;i++){await K.press('Control+y');await wait(250)}await ready();d=await disk();assert.equal(JSON.stringify(d.objs),full,'and forth')
  // A page taken out while it was away comes back as it was
  await go(30);await ready();await p.evaluate(()=>document.querySelector('#pages [data-c="p31"]').click());await wait(250);await K.press('Delete');await wait(200);await go(2);await ready();d=await disk();assert.equal(d.n,N-1);await K.press('Control+z');await wait(300);await ready();d=await disk();assert.equal(d.n,N);assert.equal(JSON.stringify(d.objs),full,'page returned')
  // Moved and copied pages
  await go(33);await p.click('#pageBar [data-c=page]');await p.click('[data-c=duplicate]');await ready();d=await disk();assert.equal(d.n,N+1);assert.deepEqual(d.objs[34],[mine(33)]);assert.deepEqual(d.objs[33],[mine(33)]);await stroke(500);d=await disk();assert.equal(d.objs[34].length,2);assert.equal(d.objs[33].length,1,'the copy is its own page');await K.press('Control+z');await K.press('Control+z');await wait(250);await ready();assert.equal(JSON.stringify((await disk()).objs),full)
  // Writing at once after a jump, before anything could be read, never writes over the page
  await p.evaluate(()=>document.querySelector('#pages [data-c="p12"]').click());await p.mouse.move(600,500);await p.mouse.down();await p.mouse.move(700,520,{steps:3});await p.mouse.up();await ready();d=await disk();assert.deepEqual(d.objs[12][0],mine(12));if(d.objs[12].length>1){await K.press('Control+z');await wait(200);await ready()}
  // The file holds every page, and can be opened again
  const got=p.waitForEvent('download');await K.press('Control+s');const f='/tmp/far-'+Date.now()+'.sotoan';await (await got).saveAs(f)
  // Reopened, what is no longer needed is cleared away
  await p.reload();await ready();await wait(400);d=await disk();assert.equal(JSON.stringify(d.objs),full);assert.equal(d.keys,N,'no leftovers')
  await p.evaluate(()=>document.querySelector('[data-c=openTab]').click());await wait(100);const pick=p.waitForEvent('filechooser');await p.click('#pop [data-c=import]');await (await pick).setFiles(f);await p.waitForFunction(()=>document.querySelectorAll('.tab').length===2);await ready();await wait(300)
  const twin=await p.evaluate(async()=>{const id=document.querySelector('.tab.on').dataset.id,db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=db.transaction('books').objectStore('books'),q=x=>new Promise(r=>x.onsuccess=()=>r(x.result)),b=await q(all.get(id)),out=[];for(const p of b.pages)out.push(await q(all.get(id+'/'+p.key)));db.close();for(const l of out)for(const o of l)if(o.img)o.img='22222222-2222-4222-8222-222222222222';return JSON.stringify(out)});assert.equal(twin,full,'the same from the file');fs.unlinkSync(f)
  // Scrolled through quickly, every page shows
  for(let i=0;i<40;i++){await p.mouse.move(700,500);await p.mouse.wheel(0,1400);await wait(15)}await wait(900);assert((await dark()).length>0)
  // Gone with all its pages
  await p.evaluate(()=>document.querySelector('[data-c=shelf]').click());await wait(300);await p.locator(`[data-c="bk-menu-${id}"]`).click();await p.locator(`[data-c="bk-drop-${id}"]`).click();await wait(500);await p.click('[data-c="bk-gone"]');await p.click(`.goneList [data-id="${id}"] [data-wipe]`);await p.click(`.goneList [data-id="${id}"] [data-wipe]`);await p.waitForSelector(`.goneList [data-id="${id}"]`,{state:'detached'});await p.click('#ok');await wait(300)
  assert.equal(await p.evaluate(async id=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const n=await new Promise(r=>db.transaction('books').objectStore('books').getAllKeys(IDBKeyRange.bound(id,id+'/\uffff')).onsuccess=e=>r(e.target.result.length));db.close();return n},id),0)
  assert.deepEqual(errors,[]);await browser.close();console.log('far ok')
})().catch(e=>{console.error(e);process.exit(1)})
