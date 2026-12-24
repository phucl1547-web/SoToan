// Low-latency mode in Edge with browser-level pen input: same strokes, sooner on the canvas
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const run=async (fast,windows=false)=>{
    const c=await browser.newContext({viewport:{width:1300,height:850}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(windows=>{
      const m=window.probe={wait:[],trail:0,failed:[],low:0,raw:0,asked:0}
      if(windows)Object.defineProperty(navigator,'platform',{get:()=>'Win32'})
      const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){if(o?.desynchronized)m.asked++;return get.call(this,t,o)}
      // Time from the pen sample to the moment its ink is on the live canvas or one of its tiles
      let sample=0;for(const t of ['pointerrawupdate','pointermove'])addEventListener(t,e=>{sample=e.timeStamp;if(t==='pointerrawupdate')m.raw++},true)
      const stroke=CanvasRenderingContext2D.prototype.stroke
      CanvasRenderingContext2D.prototype.stroke=function(){if(this.canvas.id==='live'||this.canvas.className==='wet'){m.low=this.getContextAttributes().desynchronized;if(sample){m.wait.push(performance.now()-sample);sample=0}}return stroke.apply(this,arguments)}
      if(window.DelegatedInkTrailPresenter){const D=DelegatedInkTrailPresenter.prototype,u=D.updateInkTrailStartPoint
        D.updateInkTrailStartPoint=function(...a){try{u.apply(this,a);m.trail++}catch(e){m.failed.push(e.message);throw e}}}
    },windows)
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    const click=k=>p.locator(`#dock [data-c="${k}"], #setup [data-c="${k}"], #pop [data-c="${k}"], aside [data-c="${k}"], #bar [data-c="${k}"], #actions [data-c="${k}"]`).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    if(fast){await click('settings');await click('fast');await p.reload();await ready()}
    await click('add');await click('settings');assert.equal(await p.getAttribute('#setup [data-c=fast]','aria-checked'),String(fast));await p.mouse.click(5,845)
    const b=await p.locator('#live').boundingBox(),s=await c.newCDPSession(p)
    const ev=(type,x,y)=>s.send('Input.dispatchMouseEvent',{type,x:b.x+x,y:b.y+y,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,clickCount:type==='mouseMoved'?0:1})
    const draw=async(y,amp,hold=0)=>{await ev('mousePressed',100,y);const sent=[];for(let i=1;i<=110;i++){sent.push(ev('mouseMoved',100+i*3,y+amp*Math.sin(i/9)));if(i%2)await p.waitForTimeout(3)}
      await Promise.all(sent);await p.waitForTimeout(hold);await ev('mouseReleased',430,y+amp*Math.sin(110/9))}
    const objs=async()=>{await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const k=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return k.pages[k.index].objs})}
    const clear=()=>p.evaluate(()=>{return ![document.querySelector('#live'),...document.querySelectorAll('.wet')].some(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))})
    await draw(100,30);await draw(200,1,700);await click('marker');await draw(300,30)
    const all=await objs();assert.equal(all.length,3);assert(await clear(),'live canvas must end up empty')
    const [wave,line,mark]=all;assert(line.line&&line.pts.length===2);assert(mark.marker)
    // Every sample once, in order, from the pen going down to it lifting
    for(const o of [wave,mark]){for(let i=1;i<o.pts.length;i++)assert(o.pts[i][0]>o.pts[i-1][0]-1,'repeated samples');assert(Math.abs(o.pts.at(-1)[0]*b.width/1000-430)<1.2)}
    await click('undo');await click('undo');assert.equal((await objs()).length,1);assert(await clear())
    const m=await p.evaluate(()=>probe);assert.deepEqual(errors,[]);assert.deepEqual(m.failed,[])
    // A desynchronized canvas can turn the page below it black, so it is never asked for, on Windows either
    assert.equal(m.asked,0);assert(!m.low);assert.equal(m.raw>50&&m.trail>20,fast)
    m.wait.sort((a,b)=>a-b);await c.close();return {pts:wave.pts,wait:m.wait[m.wait.length>>1],late:m.wait[Math.floor(m.wait.length*.95)],trail:m.trail}
  }
  try{
    const off=await run(false),on=await run(true)
    await run(true,true)
    // Same path either way
    for(const q of on.pts){let d=9;off.pts.slice(1).forEach((w,i)=>{const v=off.pts[i],dx=w[0]-v[0],dy=w[1]-v[1],t=Math.max(0,Math.min(1,((q[0]-v[0])*dx+(q[1]-v[1])*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(q[0]-v[0]-t*dx,q[1]-v[1]-t*dy))});assert(d<2,'shape '+d)}
    console.log(`Pen sample to canvas: ${off.wait.toFixed(1)} ms (95%: ${off.late.toFixed(1)}) -> ${on.wait.toFixed(1)} ms (95%: ${on.late.toFixed(1)}), system trail updates ${on.trail}`)
    assert(on.wait<8);console.log('Passed low-latency writing')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
