// The graphite pencil: grain, lightness, sound, and stronger pressure for drawing tablets, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:860},deviceScaleFactor:2}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    // Listen to how loud the noise is told to be
    await p.addInitScript(()=>{window.heard=[];const gains=new WeakSet(),own=Object.getOwnPropertyDescriptor(GainNode.prototype,'gain');Object.defineProperty(GainNode.prototype,'gain',{get(){const v=own.get.call(this);gains.add(v);return v}});const f=AudioParam.prototype.setTargetAtTime;AudioParam.prototype.setTargetAtTime=function(v,...a){if(gains.has(this))heard.push(v);return f.call(this,v,...a)}})
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).first().click(),wait=ms=>p.waitForTimeout(ms)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await click('add');await wait(200)
    const objs=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return b.pages[b.index].objs})}
    // A straight-ish stroke of a pen with the given force; returns how far the wet ink was from the dry
    const stroke=(y,force,{to=800,ms=5,n=60}={})=>p.evaluate(async([y,force,to,ms,n])=>{
      const s=document.querySelector('#stage'),l=document.querySelector('#live'),b=document.querySelector('#sheet'),r=l.getBoundingClientRect(),k=r.width/1000;s.setPointerCapture=()=>{}
      const ev=(t,x,v,f)=>l.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:7,pointerType:'pen',pressure:f,button:t==='pointermove'?-1:0,buttons:1,clientX:r.left+x*k,clientY:r.top+v*k}))
      const px=c=>{const q=c.width/1000;return c.getContext('2d').getImageData(80*q,(y-30)*q,(to-60)*q,60*q).data},before=px(b);let x=100,v=y;heard.length=0;ev('pointerdown',x,v,force)
      // The first move also takes one sample interval. Sending it at pointerdown
      // made even the slowest simulated stroke start with a high speed spike.
      for(let i=1;i<=n;i++){await new Promise(f=>setTimeout(f,ms));x=100+(to-100)*i/n;v=y+12*Math.sin(i/6);ev('pointermove',x,v,force)}
      await new Promise(f=>setTimeout(f,110));const wet=px(upper());ev('pointerup',x,v,0);const after=px(b);let inked=0,jump=0,dark=0;for(let i=0;i<wet.length;i+=4){dark+=255-after[i];if(!wet[i+3]&&after[i]===before[i])continue;inked++;const a=wet[i+3]/255;if(Math.abs(before[i]*(1-a)+wet[i]*a-after[i])>50)jump++}
      return {inked,jump,dark:dark/255,loud:Math.max(0,...heard)}},[y,force,to,ms,n])
    const slide=(q,v)=>p.locator(q).evaluate((e,v)=>{e.value=v;for(const t of ['input','change'])e.dispatchEvent(new Event(t))},v)
    return {p,click,objs,stroke,slide,wait,ready,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const grain=async()=>{
    const {p,click,objs,stroke,slide,wait,ready,snap,done}=await open();await p.keyboard.press('p');assert.equal(await p.locator('nav .on').getAttribute('data-c'),'pencil')
    const light=await stroke(120,.15),mid=await stroke(200,.45),hard=await stroke(280,.95);for(const r of [light,mid,hard])assert(r.jump<r.inked*.01,JSON.stringify(r));assert(light.dark*1.25<mid.dark&&mid.dark*1.2<hard.dark,[light.dark,mid.dark,hard.dark].join())
    // As wide however hard it is pressed
    {const wide=[light,mid,hard].map(r=>r.inked);assert(Math.max(...wide)<Math.min(...wide)*1.08,'as wide '+wide)}
    // Even and easy to read: along its middle the line has a fine grain but no white gaps, and it is darker when pressed
    const middle=y=>p.evaluate(y=>{const c=document.querySelector('#sheet'),k=c.width/1000,g=c.getContext('2d');const v0=[];for(let i=0;i<=600;i++){const t=6+i/14,x=100+700*t/60,v=y+12*Math.sin(t/6),d=g.getImageData(Math.round(x*k),Math.round(v*k),1,1).data;v0.push(d[0])}const m=v0.reduce((a,b)=>a+b)/v0.length;return {m,top:Math.max(...v0),rough:Math.sqrt(v0.reduce((a,b)=>a+(b-m)**2,0)/v0.length)}},y)
    const a=await middle(120),b=await middle(280);for(const q of [a,b])assert(q.top<q.m+75&&q.rough>1.5&&q.rough<24,JSON.stringify([a,b]));assert(b.m<a.m-80&&a.top<228,JSON.stringify([a,b]))
    // Lightness of the lead
    await slide('#lead',5);assert.equal(await p.locator('#leadName').innerText(),'4H');const pale=await stroke(360,.45);await slide('#lead',100);assert.equal(await p.locator('#leadName').innerText(),'6B');const deep=await stroke(440,.45);assert(pale.dark*1.3<deep.dark,`${pale.dark} ${deep.dark}`);await snap('-grain')
    const all=await objs();assert.deepEqual(all.map(o=>o.lead),[.55,.55,.55,.05,1]);assert(all.every(o=>!o.nib&&!o.dash))
    // It stays a pencil when part of it is rubbed out, moved, or opened again; the pen is not affected
    await click('erase');await click('rub-part');const box=await p.locator('#live').boundingBox(),k=box.width/1000;await p.mouse.move(box.x+450*k,box.y+170*k);await p.mouse.down();await p.mouse.move(box.x+450*k,box.y+230*k,{steps:6});await p.mouse.up();let now=await objs();assert.equal(now.length,6);assert(now.every(o=>o.lead!==undefined))
    await click('pencil');await p.reload();await ready();assert.equal(await p.locator('nav .on').getAttribute('data-c'),'pencil','the last pen comes back');assert.equal(await p.locator('#leadName').innerText(),'6B');await click('pen');await stroke(560,.5);assert.equal((await objs()).at(-1).lead,undefined)
    // On a board, packed, and from afar
    await click('openTab');await click('newBoard');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready();await click('pencil');await p.mouse.move(500,300);await p.mouse.down();await p.mouse.move(800,400,{steps:20});await p.mouse.up();for(let i=0;i<9;i++)await click('minus');await wait(200);await done();console.log('grain ok',JSON.stringify([a,b]))
  }
  const sound=async()=>{
    const {p,click,objs,stroke,slide,done}=await open();const quiet=await stroke(100,.8);assert(quiet.loud>0,'the pen is heard too');await click('pencil')
    const soft=await stroke(180,.15),hard=await stroke(260,.9),slow=await stroke(340,.9,{to:180,ms:14});assert(soft.loud>0&&hard.loud>soft.loud*3,`${soft.loud} ${hard.loud}`);assert(slow.loud<hard.loud*.5,`slower is quieter ${slow.loud}`);assert(hard.loud<1.2)
    await click('sound');assert.equal((await stroke(420,.9)).loud,0);await click('sound');await click('settings');await slide('#volume',10);await p.keyboard.press('Escape');const low=await stroke(500,.9);assert(low.loud>0&&low.loud<hard.loud*.2);await done();console.log('sound ok',soft.loud.toFixed(3),hard.loud.toFixed(3))
  }
  const press=async()=>{
    const {p,click,objs,stroke,slide,wait,snap,done}=await open(),w=o=>{const m=o.pts.slice(10,-6).map(q=>q[2]).sort((a,b)=>a-b);return m[m.length>>1]}
    await stroke(100,.25);await stroke(160,.8);await click('settings');await click('force');await snap('-force');await slide('#amp',250)
    // Trying it out writes nothing into the book
    await p.locator('#trial').evaluate(async el=>{el.setPointerCapture=()=>{};const r=el.getBoundingClientRect(),ev=(t,x,f)=>el.dispatchEvent(new PointerEvent(t,{pointerId:3,pointerType:'pen',pressure:f,clientX:r.left+x,clientY:r.top+50,bubbles:true}));ev('pointerdown',20,.1);for(let i=0;i<30;i++)ev('pointermove',20+i*7,i/30);ev('pointermove',235,.9);ev('pointerup',235,0)});assert.match(await p.locator('#reading').innerText(),/Lực bút báo về/)
    await p.keyboard.press('Escape');await stroke(220,.25);await stroke(280,.8);let o=await objs();assert.equal(o.length,4);const [a,b,c,d]=o.map(w);assert(Math.abs(a-(.28+.25*1.35))<.02&&Math.abs(b-1.36)<.02,'as before without amplifying');assert(c<a-.3&&d>b+.4,`${[a,b,c,d]}`);assert(o.every(q=>q.pts.every(v=>v[2]>0&&v[2]<=2)))
    // A light hand reaches further, a heavy one less
    await click('settings');await click('force');await slide('#amp',100);await slide('#hand',-100);await p.keyboard.press('Escape');await stroke(340,.25);await click('settings');await click('force');await slide('#hand',100);await p.keyboard.press('Escape');await stroke(400,.25);o=(await objs()).map(w);assert(o[4]>a+.25&&o[5]<a-.15,o.join())
    await click('settings');await click('force');await p.click('#best');await p.keyboard.press('Escape');await stroke(460,.25);assert(Math.abs(w((await objs())[6])-a)<.02);await done();console.log('press ok')
  }
  const many=async()=>{
    const {p,click,ready,done}=await open();await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),st=m=>db.transaction('books',m).objectStore('books'),b=await new Promise(r=>st('readonly').getAll().onsuccess=e=>r(e.target.result[0]));b.index=0;b.pages=[{paper:'white',w:1000,h:1294,objs:Array.from({length:1500},(_,i)=>({kind:'stroke',color:'#3b3f45',size:3.5,lead:.55,smooth:true,crisp:true,pts:Array.from({length:22},(_,k)=>[40+i%45*20+k*.8,40+(i/45|0)*34+7*Math.sin(k/3+i),.5+.5*Math.sin(k/5+i)**2])}))}];await new Promise(r=>st('readwrite').put(b,b.id).onsuccess=r);db.close()})
    await p.reload();await ready();const ms=await p.evaluate(()=>{const t=performance.now();for(let i=0;i<4;i++)window.dispatchEvent(new Event('x'));document.querySelector('[data-c=plus]').click();document.querySelector('#sheet').getContext('2d').getImageData(0,0,1,1);return performance.now()-t});console.log('many ok',Math.round(ms)+' ms for 1500 strokes');assert(ms<2500);await done()
  }
  try{const bad=(await Promise.allSettled([grain(),sound(),press()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');await many();console.log('Passed the pencil and pressure')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
