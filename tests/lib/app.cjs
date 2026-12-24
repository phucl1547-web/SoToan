// The start of a browser test. A file lists its cases, each with an app of its own that nobody has used yet:
//   const {test,assert}=require('../lib/app.cjs')
//   test('the pen writes',async({p,run,drag,wait})=>{await run('pen');await drag([300,300],[400,340])})
// By itself: npm test -- tools          one case of it: npm test -- tools:pointer
// What a case is given is listed below, at `open`. An error on the page fails the case it happened in.
const assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),{PDFDocument}=require('pdf-lib')
const cases=[],url=pathToFileURL(resolve(process.env.APP||'app','index.html')).href
function test(name,options,fn){if(!fn)[options,fn]=[{},options];cases.push({name,options,fn})}
async function open(browser,{width=1300,height=850,prepare,wait:first=0,...options}={}){
  const c=await browser.newContext({viewport:{width,height},...options}),errors=[]
  if(prepare)await c.addInitScript(prepare)
  const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack||e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
  const wait=ms=>p.waitForTimeout(ms)
  // Everything is on the disk
  const ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))
  // Any command by its data-c, whether its button is to be seen or not; `click` needs the button
  const run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),click=k=>p.locator(`[data-c="${k}"]`).first().click()
  const box=s=>p.locator(s).boundingBox()
  // From point to point, counted from the corner of the paper's window; the last argument may be {up:false}
  const drag=async(...q)=>{const o=Array.isArray(q.at(-1))?{}:q.pop(),s=await box(o.on||'#stage'),at=([x,y])=>[s.x+x,s.y+y];await p.mouse.move(...at(q[0]));await p.mouse.down();for(const z of q.slice(1))await p.mouse.move(...at(z),{steps:o.steps||6});if(o.up!==false){await p.mouse.up();await wait(60)}}
  // Answer the question for a file that a command asks
  const choose=async(k,name,buffer,mimeType='application/pdf')=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),run(k)]);await f.setFiles({name,mimeType,buffer})}
  // The books as they are on the disk
  const books=()=>p.evaluate(async()=>{const get=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),db=await get(indexedDB.open('SoToanOffline')),all=await get(db.transaction('books').objectStore('books').getAll());db.close();return all})
  const start=async(ms=first)=>{await p.goto(url);await ready();if(ms)await wait(ms)}
  await start();return {browser,c,p,errors,wait,ready,run,click,box,drag,choose,books,start,assert}
}
// A PDF of as many pages, each with its number
async function pdf(n,size=[600,800],text='Trang '){const d=await PDFDocument.create();for(let i=0;i<n;i++)d.addPage(size).drawText(text+(i+1),{x:60,y:size[1]-100});return Buffer.from(await d.save())}
module.exports={test,assert,pdf,open}
setImmediate(async()=>{
  if(!cases.length)return
  if(process.env.LIST)return console.log(JSON.stringify(cases.map(q=>q.name)))
  const nth=process.env.CASE_INDEX,only=process.env.CASE,todo=cases.filter((q,i)=>nth?nth===String(i):!only||q.name.includes(only));let bad=todo.length?0:1
  if(bad)console.error('No such case: '+only)
  const browser=await require('playwright').chromium.launch({channel:'msedge',headless:!process.env.SHOW,slowMo:process.env.SHOW?60:0})
  for(const {name,options,fn} of todo){
    const t=Date.now();let app
    try{app=await open(browser,options);await fn(app);assert.deepEqual(app.errors,[],'errors on the page');await app.c.close();console.log(`ok    ${name}  ${((Date.now()-t)/1000).toFixed(1)} s`)}
    // The page stays open, so that tests/lib/start.cjs can take a picture of it
    catch(e){bad++;console.error(`FAIL  ${name}\n${e.stack}${app?.errors.length?'\nOn the page: '+app.errors.join('\n'):''}`)}
  }
  await browser.close();process.exit(bad?1:0)
})
