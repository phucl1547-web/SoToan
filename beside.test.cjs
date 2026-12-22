// Where a PDF beside the notes meets long notebooks, two notebooks side by side and the simple view, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{PDFDocument,rgb}=require('pdf-lib'),{resolve}=require('path'),{pathToFileURL}=require('url')
const shot=process.argv[2]
;(async()=>{
  const pdf=await PDFDocument.create();for(let i=1;i<=26;i++){const g=pdf.addPage([600,800]);g.drawText('Trang so '+i,{x:60,y:700,size:40,color:rgb(.1,.2,.4)})}
  const demo={name:'Dai.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())}
  const browser=await chromium.launch({channel:'msedge',headless:true}),c=await browser.newContext({viewport:{width:1300,height:820},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
  const wait=ms=>p.waitForTimeout(ms),ready=async()=>{await wait(430);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'),null,{timeout:40000})},K=p.keyboard,seen=q=>p.locator(q).first().isVisible(),box=q=>p.locator(q).first().boundingBox()
  const file=async(open,f)=>{const [x]=await Promise.all([p.waitForEvent('filechooser'),open()]);await x.setFiles(f)}
  const load=title=>p.evaluate(async title=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=db.transaction('books').objectStore('books'),q=x=>new Promise(r=>x.onsuccess=()=>r(x.result)),b=(await q(all.getAll())).find(b=>b.title===title);if(!b)return null;for(const g of b.pages)g.objs??=await q(all.get(b.id+'/'+g.key));db.close();return {id:b.id,split:!!b.split,slides:b.slides?.length,at:b.pages.map(g=>g.slide),objs:b.pages.map(g=>g.objs.map(o=>o.pts?.[0]?.[1]??0))}},title)
  const line=async(x,y,u,v)=>{const b=await box('#live');await p.mouse.move(b.x+b.width*x,b.y+b.height*y);await p.mouse.down();await p.mouse.move(b.x+b.width*u,b.y+b.height*v,{steps:7});await p.mouse.up()}
  const pictures=()=>p.evaluate(()=>[...document.querySelectorAll('.slide img')].filter(i=>i.getAttribute('src')).length)
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();const first=await p.locator('.tab.on').getAttribute('data-id')
  await file(()=>p.click('#import'),demo);await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===26,null,{timeout:60000});await ready()
  // Its own notes, a page for every page of the PDF, both kept page by page
  await p.click('#pageBar [data-c=page]');assert.match(await p.locator('#pop [data-c=reading]').innerText(),/ghi chú/i);await p.click('#pop [data-c=reading]');await p.waitForSelector('.slide.active',{timeout:40000});await ready();let n=await load('Dai · Ghi chú');assert.equal(n.slides,26);assert(n.split);assert.equal(n.at[25],25)
  await wait(500);let held=await pictures();assert(held>=1&&held<=9,'only the slides near the view: '+held);await p.locator('#slides').evaluate(s=>s.scrollTop=s.children[20].offsetTop);await wait(700);held=await pictures();assert(held>=1&&held<=9,'after scrolling: '+held);assert(await p.evaluate(()=>document.querySelectorAll('.slide img')[20].naturalWidth>0))
  // Room between two lines on a far page: what does not fit gets a page of its own, before the next page, which has something on it
  const go=i=>p.evaluate(i=>document.querySelector(`#pages [data-c="p${i}"]`).click(),i)
  await go(16);await wait(400);await line(.2,.3,.6,.3);await ready();await go(15);await wait(400);await line(.2,.12,.6,.12);await line(.2,.5,.6,.5);await ready();n=await load('Dai · Ghi chú');assert.deepEqual([15,16].map(i=>n.objs[i].length),[2,1]);const next=n.objs[16][0]
  await p.evaluate(()=>document.querySelector('nav [data-c=space]').click());{const b=await box('#live');await p.mouse.move(b.x+b.width*.4,b.y+b.height*.3);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(b.x+b.width*.4,b.y+b.height*.3+i*70);await p.mouse.up()}
  await ready();n=await load('Dai · Ghi chú');assert.equal(n.at.length,27,'a page was added');assert.deepEqual([15,16,17].map(i=>n.objs[i].length),[1,1,1]);assert.equal(n.at[16],15);assert.equal(n.objs[17][0],next,'the next page is as it was');await K.press('Control+z');await wait(300);await ready();n=await load('Dai · Ghi chú');assert.equal(n.at.length,26);assert.deepEqual([15,16].map(i=>n.objs[i].length),[2,1])
  // Another notebook dragged beside it takes the place of the PDF, which returns afterwards
  const t=await p.locator(`.tab[data-id="${first}"]`).boundingBox();await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move(700,300,{steps:5});await p.mouse.move(1100,400,{steps:5});await p.mouse.up();await p.waitForSelector('#pane');await wait(2200);assert(!await seen('#reference'),'only two halves');assert.equal(await p.locator('.tab.pair').count(),2)
  {const d=await box('#divide');await p.mouse.move(d.x+5,400);await p.mouse.down();await p.mouse.move(1292,400,{steps:8});await p.mouse.up()}await p.waitForFunction(()=>!document.querySelector('#pane'));await wait(400);assert(await seen('#reference'),'the PDF is back')
  // In the simple view the bar floats over the half for writing
  await p.click('#plain');await wait(400);const w=await box('#writing'),f=await box('#float .strip');assert(f.x>w.x&&f.x+f.width<w.x+w.width,'bar over the notes');assert(await seen('#reference'));await p.locator('#float [data-c=pen]').click();await wait(200);const d=await box('#dock');assert(d.x>w.x&&d.x+d.width<w.x+w.width,'and its panel');await snap()
  await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=space]');await wait(100);assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#stage')).getPropertyValue('--cursor').trim()),'ns-resize');await K.press('Escape');await p.click('#plain');await wait(300)
  // The notes keep their own copy of the PDF, and everything is there after a restart
  await p.reload();await ready();await wait(700);assert(await seen('.slide.active'));assert(await pictures()>0)
  const orig=(await load('Dai')).id;await p.click('[data-c=shelf]');await wait(400);await p.locator(`[data-c="bk-menu-${orig}"]`).click();await p.locator(`[data-c="bk-drop-${orig}"]`).click();await p.click('#ok');await wait(700);await K.press('Escape');await p.reload();await ready();await wait(700);assert.equal(await load('Dai'),null);await p.waitForFunction(()=>[...document.querySelectorAll('.slide img')].some(i=>i.naturalWidth>0))
  // Closed by the button, too
  await p.click('[data-c=refClose]');await wait(200);assert(!await seen('#reference'));assert.deepEqual(errors,[]);await browser.close();console.log('beside ok')
  async function snap(){if(shot)await p.screenshot({path:shot+'-simple.png'})}
})().catch(e=>{console.error(e);process.exit(1)})
