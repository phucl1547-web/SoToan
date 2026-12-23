// After zooming over a lot of ink the sharp picture is made in pieces, out of sight. It has to be the very picture that
// drawing all at once gives, also when something is written or undone in the meantime. In Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const one=async board=>{
    const c=await browser.newContext({viewport:{width:1200,height:800},deviceScaleFactor:2,reducedMotion:'reduce'}),p=await c.newPage(),errors=[],wait=ms=>p.waitForTimeout(ms);p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack))
    // Counts the times a finished picture was put in place from a canvas that is not on the page
    await p.addInitScript(()=>{window.put=0;const f=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...a){if(this.canvas.id==='sheet'&&im instanceof HTMLCanvasElement&&im!==this.canvas&&im.width===this.canvas.width)window.put++;return f.call(this,im,...a)}})
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    if(board){await run('newBoard');await wait(300);await p.click('#ok');await wait(400)}
    const b=await p.locator('#stage').boundingBox(),X=b.x+b.width/2,Y=b.y+b.height/2,line=async(y,w=300)=>{await p.mouse.move(X-w/2,y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(X-w/2+w*i/8,y+14*Math.sin(i));await p.mouse.up()}
    await run('pen');await line(Y);await wait(800);await ready()
    // Thousands of strokes like that one, put straight into the store
    await p.evaluate(async board=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),all=()=>db.transaction('books','readwrite').objectStore('books'),got=await new Promise(r=>all().getAll().onsuccess=e=>r(e.target.result))
      const b=got.filter(b=>b.pages).find(b=>!!b.pages[0].board===board),s=b.pages[0].objs.at(-1),n=board?4000:2600;for(let i=0;i<n;i++)b.pages[0].objs.push({...structuredClone(s),x:board?i%80*32-700:60+i%36*24,y:board?Math.floor(i/80)*26-300:60+Math.floor(i/36)*18,w:s.w/10,h:s.h/3,size:1.5})
      await new Promise(r=>all().put(b,b.id).onsuccess=r);db.close()},board)
    await p.reload();await ready();await wait(900)
    const zoom=async(n,d)=>{await p.mouse.move(X,Y);await p.keyboard.down('Control');for(let i=0;i<n;i++){await p.mouse.wheel(0,d);await wait(12)}await p.keyboard.up('Control')}
    // Read from a copy: a canvas that is read itself is drawn without the graphics card from then on, with slightly different edges
    const look=()=>p.evaluate(()=>{const s=document.querySelector('#sheet'),t0=document.createElement('canvas');t0.width=s.width;t0.height=s.height;const g0=t0.getContext('2d');g0.drawImage(s,0,0);const d=g0.getImageData(0,0,s.width,s.height).data;let t='';for(let i=0;i<d.length;i+=32768*4){const g=new Uint8Array(Math.min(32768,(d.length-i)/4));for(let j=0;j<g.length;j++)g[j]=d[i+4*j+1];t+=String.fromCharCode(...g)}return btoa(t)}).then(t=>Buffer.from(t,'base64'))
    const same=async name=>{await wait(1500);const a=await look();await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(300);const z=await look();assert.equal(a.length,z.length);let n=0,ink=0;for(let i=0;i<a.length;i++){if(Math.abs(a[i]-z[i])>60)n++;if(z[i]<140)ink++}assert(ink>3000,name+': nothing drawn');assert(n<a.length/20000,`${name}: ${n} of ${a.length} differ`)}
    const count=()=>p.evaluate(()=>window.put)
    let was=await count();await zoom(6,-40);await wait(1200);assert(await count()>was,'made in pieces');await same('zoomed in');await zoom(9,50);await same('zoomed out')
    // Written right after zooming, and undone while the picture is being made
    const kept=()=>p.evaluate(()=>!document.querySelector('[data-c=undo]').disabled)
    await zoom(5,-40);await wait(110);await line(Y+60);await same('written meanwhile');assert(await kept())
    await zoom(4,-30);await wait(120);await p.keyboard.press('Control+z');await same('undone meanwhile')
    await zoom(4,30);await wait(115);await zoom(3,30);await same('zoomed again meanwhile')
    if(board){await zoom(4,-30);await wait(115);await p.mouse.wheel(120,90);await same('moved meanwhile')}
    assert.deepEqual(errors,[]);await c.close();console.log((board?'board':'page')+' ok')
  }
  const bad=(await Promise.allSettled([one(true),one(false)])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);await browser.close();process.exit(bad.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
