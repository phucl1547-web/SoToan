// Writing with the fountain pen in Edge: thick and thin, drying, tools that work on it, saving
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join,resolve}=require('path'),{pathToFileURL}=require('url')
const shot=process.argv[2]
;(async()=>{
  // Software drawing repeats exactly
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']})
  const open=async(board,prefs)=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).first().click(),wait=ms=>p.waitForTimeout(ms)
    if(prefs)await p.addInitScript(v=>localStorage['so-toan:pen:v1']??=JSON.stringify(v),prefs)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    await p.evaluate(()=>{
      Element.prototype.setPointerCapture=()=>{}
      // Points on a clock, so that speed is what it says. `stop` keeps the pen down at the end
      window.write=async(f,ms,{kind='mouse',press=.5,stop=0,keep=false}={})=>{
        const send=(type,q,v)=>document.elementFromPoint(q[0],q[1]).dispatchEvent(new PointerEvent(type,{pointerId:kind==='pen'?7:1,pointerType:kind,isPrimary:true,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,clientX:q[0],clientY:q[1],pressure:v,bubbles:true,cancelable:true}))
        const t0=performance.now();let t=0,q=f(0);send('pointerdown',q,press)
        while(t<1){await new Promise(r=>setTimeout(r,3));t=Math.min(1,(performance.now()-t0)/ms);q=f(t);send('pointermove',q,press)}
        window.up=()=>send('pointerup',q,0);if(stop)await new Promise(r=>setTimeout(r,stop));if(!keep)up()
      }
    })
    if(board){await click('library');await click('newBoard');await p.fill('#name','Bút');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()}else{await click('add');await wait(250)}
    const objs=async()=>{await wait(420);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();const o=b.sort((x,y)=>y.at-x.at||0).flatMap(b=>b.pages).flatMap(g=>g.objs).filter(o=>o.nib||o.kind==='stroke');return o.map(o=>({...o,q:o.q&&[...o.q],w3:o.q?[...o.q].filter((v,i)=>i%3===2).map(v=>v/65535*2):o.pts.map(p=>p[2])}))})}
    // How wide the ink is along a row or a column of the page, in screen pixels
    const thick=(x,y,across='x')=>p.evaluate(([x,y,across])=>{const c=document.querySelector('#sheet'),r=c.getBoundingClientRect(),k=c.width/r.width,g=c.getContext('2d'),d=(across==='x'?g.getImageData(Math.round((x-25-r.left)*k),Math.round((y-r.top)*k),50*k,1):g.getImageData(Math.round((x-r.left)*k),Math.round((y-25-r.top)*k),1,50*k)).data;let s=0;for(let i=0;i<d.length;i+=4)s+=Math.max(0,255-d[i]-20)/(235-24);return s/k},[x,y,across])
    return {p,click,ready,wait,objs,thick,see:n=>shot?p.screenshot({path:shot+'-'+n+'.png'}):0,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const writing=async()=>{
    const {p,click,ready,wait,objs,thick,see,done}=await open()
    // The key, the button and the colour bar
    await p.keyboard.press('f');const on=()=>p.locator('nav .on').getAttribute('data-c');assert.equal(await on(),'fountain');assert.equal(await p.locator('#dock [data-c^=style-]').count(),0);assert(await p.locator('#flair').isVisible())
    assert.match(await p.evaluate(()=>getComputedStyle(document.elementFromPoint(700,450)).cursor),/f5c451/,'its own pointer')
    await p.locator('#thick').evaluate(e=>{e.value=8;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))})
    await p.evaluate(async()=>{await write(t=>[400,200+t*200],500,{stop:120});await write(t=>[480+t*120,400-t*200],500,{stop:120});await write(t=>[660+t*200,300],500,{stop:120})})
    const down=await thick(400,300),up=await thick(540,300)*Math.sin(Math.atan2(200,120)),flat=await thick(760,300,'y');assert(down>1.6*up&&down>flat&&flat>up,`down ${down} flat ${flat} up ${up}`)
    let o=await objs();assert.equal(o.length,3);assert(o.every(s=>s.nib&&s.size===8&&!s.dash&&s.smooth))
    // Even with the slider at zero, and the ordinary pen keeps its own size
    await p.locator('#flair').evaluate(e=>{e.value=0;e.dispatchEvent(new Event('input'))});await p.evaluate(()=>write(t=>[900,200+t*200],500,{stop:120}));assert(Math.abs(await thick(900,300)-8*await p.evaluate(()=>document.querySelector('.leaf').getBoundingClientRect().width/1000))<.8)
    await click('pen');assert.equal(await p.locator('#thick').inputValue(),'3');await click('select');await p.keyboard.press('Escape');assert.equal(await on(),'pen');await click('fountain');await click('select');await p.keyboard.press('Escape');assert.equal(await on(),'fountain','back to the pen used last')
    // Pressure
    await p.locator('#flair').evaluate(e=>{e.value=70;e.dispatchEvent(new Event('input'))});await p.evaluate(async()=>{await write(t=>[400,500+t*150],400,{kind:'pen',press:.2,stop:100});await write(t=>[480,500+t*150],400,{kind:'pen',press:.8,stop:100})});assert(await thick(480,600)>1.7*await thick(400,600))
    // Loops: when the pen leaves the paper, what is seen stays as it is, and undo clears all of it
    const view=()=>p.evaluate(()=>{const s=document.querySelector('#sheet'),l=document.querySelector('#live'),c=document.createElement('canvas');c.width=s.width;c.height=s.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);g.drawImage(l,0,0,s.width,s.height);const d=g.getImageData(0,0,c.width,c.height).data,was=window.kept;window.kept=d;let n=0,ink=0;for(let i=0;i<d.length;i+=4){ink+=d[i]<128;if(was&&Math.abs(d[i]-was[i])>40)n++}return {n,ink}})
    await wait(200);const clean=(await view()).ink
    await p.evaluate(()=>write(t=>{const w=t*30;return [600+t*260+Math.sin(w)*18-Math.cos(w)*9,580+Math.cos(w)*40]},1500,{stop:150,keep:true}));const wet=await view();await p.evaluate(()=>up());await wait(120);const dry=await view();assert(wet.ink>clean+2000);assert(dry.n<20,'pixels that change when the pen leaves: '+dry.n);await see('fountain')
    await click('undo');await wait(150);assert.equal((await view()).ink,clean);await click('redo');await wait(150);assert(Math.abs((await view()).ink-dry.ink)<5)
    // Holding still at the end of a straight stroke still makes a line, an even one
    await p.evaluate(()=>write(t=>[420+t*300,720+t*20],300,{stop:750}));o=await objs();assert.equal(o.filter(s=>s.line).length,1);assert.equal(o.find(s=>s.line).nib,undefined)
    // Scratching out works with this pen as well
    const n=o.length;await p.evaluate(()=>write(t=>[375+50*Math.abs((t*15)%2-1),190+t*220],1100,{stop:20}));assert.equal((await objs()).length,n-1)
    // It is still there after a restart
    await p.reload();await ready();assert.equal(await on(),'fountain');assert.equal(await p.locator('#thick').inputValue(),'8');assert.equal(await p.locator('#flair').inputValue(),'70');await done();console.log('writing ok')
  }
  // The finished shape is where a round pen would have been: nothing sticks out of it, and a pen a little
  // smaller leaves no holes (where the width changes fast, a row of circles is wider than the line itself)
  const shape=async()=>{
    const {p,objs,see,done}=await open(false,{writer:'fountain',nibSize:13,flair:100})
    await p.evaluate(async()=>{await write(t=>{const w=t*44;return [420+t*300+Math.sin(w)*13-Math.cos(w)*5,250+Math.cos(w)*22]},1700);await write(t=>[430+t*350,400+45*Math.abs(((t*9)%2)-1)],900);await write(t=>[600+(1-t)*60*Math.cos(t*30),580+(1-t)*60*Math.sin(t*30)],1100)});await see('shape')
    const s=await objs();assert.equal(s.length,3)
    const off=await p.evaluate(async s=>{
     const against=k0=>{
      const page=document.querySelectorAll('.leaf')[1].getBoundingClientRect(),c=document.querySelector('#sheet'),r=c.getBoundingClientRect(),k=c.width/r.width,z=page.width/1000,m=document.createElement('canvas');m.width=c.width;m.height=c.height
      const g=m.getContext('2d');g.fillStyle='white';g.fillRect(0,0,m.width,m.height);g.fillStyle='#183750';g.setTransform(k*z,0,0,k*z,(page.left-r.left)*k,(page.top-r.top)*k)
      for(const o of s){const q=o.pts;for(let i=1;i<q.length;i++){const S=j=>{const a=q[j-1]||q[j],b=q[j],c=q[j+1]||q[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1]);if(!l&&!m)return [0,0];if(!l||!m)return [(c[0]-a[0])/(l+m),(c[1]-a[1])/(l+m)];if(((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/l/m<.55)return [0,0];return [0,1].map(k=>((b[k]-a[k])/l*m+(c[k]-b[k])/m*l)/(l+m))},a=q[i-1],b=q[i],h=Math.hypot(b[0]-a[0],b[1]-a[1])/3,u=S(i-1),v=S(i);g.beginPath()
        for(let j=0;j<=60;j++){const t=j/60,w=1-t,f=n=>w*w*w*a[n]+3*w*w*t*(a[n]+u[n]*h)+3*w*t*t*(b[n]-v[n]*h)+t*t*t*b[n];const R=k0*o.size*(a[2]*w+b[2]*t)/2;g.moveTo(f(0)+R,f(1));g.arc(f(0),f(1),R,0,7)}g.fill()}}
      const A=c.getContext('2d').getImageData(0,0,c.width,c.height).data,B=g.getImageData(0,0,c.width,c.height).data;let holes=0,spikes=0,ink=0;const W=c.width,H=c.height;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=(y*W+x)*4;ink+=B[i]<128;const near=f=>[-1,0,1].every(v=>[-1,0,1].every(u=>f(B[i+(v*W+u)*4])));if(A[i]>128&&near(b=>b<128))holes++;if(A[i]<128&&near(b=>b>128))spikes++}return {holes,spikes,ink}
     }
     return {holes:against(.92).holes,...(({spikes,ink})=>({spikes,ink}))(against(1))}
    },s)
    assert(off.ink>8000&&off.holes+off.spikes===0,'differs from a round pen: '+JSON.stringify(off));await done();console.log('shape ok')
  }
  const tools=async board=>{
    const {p,click,wait,objs,see,done}=await open(board,{writer:'fountain',nibSize:6})
    const put=()=>p.evaluate(()=>write(t=>[420+t*360,300+40*Math.sin(t*12)],600,{stop:100}));await put();const [o]=await objs();assert(o.nib);if(board)assert(o.q,'packed')
    const span=Math.max(...o.w3)/Math.min(...o.w3.slice(3));assert(span>1.5)
    // Part of it rubbed out: two pieces with the same shape of line
    await click('erase');await click('rub-part');await p.mouse.move(600,200);await p.mouse.down();await p.mouse.move(600,400,{steps:12});await p.mouse.up();let s=await objs();assert.equal(s.length,2);assert(s.every(q=>q.nib&&q.size===6&&Math.max(...q.w3)/Math.min(...q.w3.slice(3))>1.3));await click('undo')
    // Lasso, no dashes on offer, width and size
    await click('select');await p.mouse.move(380,220);await p.mouse.down();for(const q of [[820,220],[820,390],[380,390],[380,222]])await p.mouse.move(...q,{steps:6});await p.mouse.up();await wait(150);assert.equal(await p.locator('#dock [data-c=remove]').count(),1);assert.equal(await p.locator('#dock [data-c^=style-]').count(),0)
    await p.locator('#thick').evaluate(e=>{e.value=3;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});s=await objs();assert.equal(s[0].size,3);assert.deepEqual(s[0].w3,o.w3);await see(board?'tools-board':'tools')
    // Out to a file and back
    await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]),f=join(fs.mkdtempSync(join(os.tmpdir(),'sotoan-nib-')),'a.sotoan');await d.saveAs(f);await click('import').catch(()=>0)
    const [fc]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await fc.setFiles(f);await wait(700);s=await objs();assert.equal(s.length,2);assert(s.every(q=>q.nib&&q.w3.length===o.w3.length))
    await done();console.log(board?'board ok':'page ok')
  }
  try{
    const all=await Promise.allSettled([writing(),shape(),tools(false),tools(true)]),bad=all.filter(r=>r.status==='rejected');for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the fountain pen')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
