// What the laboratory's browser tests share: a page with the laboratory in it, and ways to look into the notebook
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs')
module.exports=async(shot)=>{
  if(!fs.existsSync(resolve('app/labs/index.js'))){console.log('bỏ qua: chưa có gói thí nghiệm trong app/labs (chạy npm run labs)');process.exit()}
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(size={width:1400,height:860})=>{
    const c=await browser.newContext({viewport:size,hasTouch:true}),p=await c.newPage(),errors=[],net=[];p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));p.on('request',r=>/^(https?|wss?):/.test(r.url())&&net.push(r.url()))
    const t={p,c,errors,net,wait:ms=>p.waitForTimeout(ms)}
    t.saved=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))
    t.c=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first();t.l=k=>p.locator(`[data-l="${k}"]`).filter({visible:true}).first()
    t.shot=async n=>{if(shot){fs.mkdirSync(shot,{recursive:true});await p.screenshot({path:shot+'/'+n+'.png'})}}
    t.go=async()=>{await p.goto(pathToFileURL(resolve('app/index.html')).href);await t.saved()}
    // The simulation's own page, and its model
    t.frame=()=>p.frames().find(f=>/frame\.html/.test(f.url()));t.model=(fn,arg)=>t.frame().evaluate(([code,arg])=>(0,eval)('('+code+')')(phet.joist.sim.selectedScreenProperty.value.model,arg),[fn.toString(),arg])
    t.ready=()=>p.waitForFunction(()=>{const b=document.querySelector('#lab [data-l=picture]');return b&&!b.disabled},null,{timeout:30000})
    t.lab=async slug=>{if(!await p.locator('#labQuery').isVisible()){let b=p.locator('[data-c=lab]').filter({visible:true}).first();if(!await b.count())await p.locator('#float [data-c=more]').click();await b.click()}await p.fill('#labQuery','');await t.l('open-'+slug).click();await t.ready();await t.wait(300)}
    // Everything on every page of every notebook, as it is stored
    t.objects=async()=>{await t.wait(450);await t.saved();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),out=[],look=v=>{if(Array.isArray(v)){for(const x of v)x&&typeof x==='object'&&typeof x.kind==='string'?out.push(x):look(x)}else if(v&&typeof v==='object'&&!(v instanceof Blob))Object.values(v).forEach(look)};for(const s of db.objectStoreNames)if(s!=='img')look(await new Promise(r=>{db.transaction(s).objectStore(s).getAll().onsuccess=e=>r(e.target.result)}));db.close();return JSON.parse(JSON.stringify(out))})}
    t.until=async(f,what)=>{for(let i=0;i<60;i++){if(await f())return;await t.wait(50)}if(!await f())throw Error(what+' (thông báo: '+await p.locator('#toast').innerText().catch(()=>'')+')')}
    // One stroke of the mouse over the paper
    t.stroke=async(x0=.3,y0=.5)=>{const b=await p.locator('#live').evaluate(c=>{const r=c.getBoundingClientRect(),v=c.closest('#stage')?.getBoundingClientRect()||{x:0,y:0,right:innerWidth,bottom:innerHeight},x=Math.max(r.x,v.x),y=Math.max(r.y,v.y);return {x,y,width:Math.min(r.right,v.right)-x,height:Math.min(r.bottom,v.bottom)-y}});await p.mouse.move(b.x+b.width*x0,b.y+b.height*y0);await p.mouse.down();await p.mouse.move(b.x+b.width*(x0+.25),b.y+b.height*(y0+.06),{steps:8});await p.mouse.up()}
    // A page with nothing on it, so that what is counted came from the laboratory
    await t.go();await p.locator('[data-c=add]').first().click();t.first=(await t.objects()).length;const all=t.objects;t.objects=async()=>{const o=await all();return o.filter(x=>x.kind==='image'||x.lab||!t.known.has(JSON.stringify(x)))};t.known=new Set((await all()).map(x=>JSON.stringify(x)));return t
  }
  return {browser,open}
}
