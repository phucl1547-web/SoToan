// Lasso selection, stroke styles and hidden vertex names, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:900}}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).first().click()
    const objs=async()=>{await p.waitForTimeout(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const b=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result[0]));db.close();return b.pages[b.index].objs})}
    // Page units to screen, then a drag through the points
    const path=async(pts,up=true)=>{const b=await p.locator('#live').boundingBox(),k=b.width/1000,at=([x,y])=>[b.x+x*k,b.y+y*k];await p.mouse.move(...at(pts[0]));await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...at(q),{steps:6});if(up)await p.mouse.up()}
    const snap=n=>shot&&p.screenshot({path:shot+n+'.png'})
    const done=async()=>{assert.deepEqual(errors,[]);await c.close()}
    return {p,click,objs,path,snap,ready,done}
  }
  const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b],[l,t+4]]
  const near=(a,b,m)=>assert(Math.abs(a-b)<1.2,`${m}: ${a} ≠ ${b}`)
  const lasso=async()=>{
    const {p,click,objs,path,snap,done}=await open();await click('add')
    await path([[150,100],[200,160]]);await path([[230,100],[260,160]]);await path([[600,100],[660,160]])
    await click('marker');await path([[140,130],[290,130]])
    const first=await objs();assert.equal(first.length,4)
    // Round three of the four, starting on top of a stroke's neighbourhood
    await click('select');await path(box(110,70,330,200),false);await snap('-loop');await p.mouse.up()
    assert.match(await p.locator('#dock').innerText(),/Đã chọn 3/);await snap('-group')
    assert.deepEqual(await objs(),first,'selecting must not change the page')
    await path([[200,130],[300,330]]);let now=await objs()
    assert.deepEqual(now[2],first[2]);for(const i of [0,1,3]){near(now[i].pts[0][0]-first[i].pts[0][0],100,'x');near(now[i].pts[0][1]-first[i].pts[0][1],200,'y')}
    await click('undo');assert.deepEqual(await objs(),first);
    await click('select');await path(box(110,70,330,200))
    // Recolour leaves the highlighter alone, style applies to pen strokes only
    await p.locator('#paint').evaluate(e=>{e.value='#dc473e';e.dispatchEvent(new Event('change'))});await click('style-dash');now=await objs()
    assert.deepEqual(now.map(o=>o.color),['#dc473e','#dc473e',first[2].color,first[3].color]);assert.deepEqual(now.map(o=>o.dash),['dash','dash',undefined,undefined])
    await click('style-solid');assert(!(await objs()).some(o=>'dash' in o))
    await click('copy');assert.equal((await objs()).length,7);assert.match(await p.locator('#dock').innerText(),/Đã chọn 3/)
    await p.keyboard.press('Delete');assert.equal((await objs()).length,4)
    // Resize by the corner
    await path(box(110,70,330,200));const before=await objs(),xs=[0,1,3].flatMap(i=>before[i].pts.map(q=>q[0])),ys=[0,1,3].flatMap(i=>before[i].pts.map(q=>q[1]))
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
    await path([[r+6,b+6],[r+6+(r-l),b+6+(b-t)]]);now=await objs()
    near(Math.max(...[0,1,3].flatMap(i=>now[i].pts.map(q=>q[0])))-l,2*(r-l),'width');assert.equal(now[0].size,before[0].size,'lines keep their width');near(now[3].size,(now[3].marker?2:1)*before[3].size,'highlighter');assert.deepEqual(now[2],before[2])
    // Going round twice still counts as inside
    await path([[900,560],[900,560]]);const twice=box(540,70,700,200);await path([...twice,...twice]);assert.equal(await p.locator('[data-c=remove]').count(),1)
    // A tap takes one, a tap on nothing takes none, a loop round nothing takes none
    await path([[900,560],[900,560]]);await path([[630,130],[630,130]]);assert.equal(await p.locator('[data-c=remove]').count(),1);assert(!/Đã chọn/.test(await p.locator('#dock').innerText()))
    await path([[900,560],[900,560]]);assert.equal(await p.locator('[data-c=remove]').count(),0)
    await path(box(700,500,800,600));assert.equal(await p.locator('[data-c=remove]').count(),0)
    await done();console.log('lasso ok')
  }
  // All of it or nothing: whatever sticks out of the loop, however little, stays behind
  const whole=async()=>{
    const {p,click,objs,path,snap,done}=await open();await click('add')
    const count=async()=>{const t=await p.locator('#dock').innerText(),n=/Đã chọn (\d+)/.exec(t);return n?+n[1]:await p.locator('[data-c=remove]').count()},off=async()=>{await path([[960,40],[960,40]]);assert.equal(await count(),0)}
    const loop=async(pts,n,m)=>{await path(pts);assert.equal(await count(),n,m);await off()},toast=()=>p.evaluate(()=>{const t=document.querySelector('#toast');return t.hidden?'':t.innerText})
    await path([[100,100],[300,100]]);await path([[120,130],[200,130]]);await click('select')
    await loop(box(80,80,320,150),2,'both inside');await loop(box(80,80,292,150),1,'the long one sticks out a little');await loop(box(80,115,320,150),1);await loop(box(80,80,200,110),0,'half');await path(box(80,80,290,110));assert.match(await toast(),/Khoanh trọn/);await off()
    // Both ends inside, but the loop has a bay that cuts the middle
    await loop([[80,80],[190,80],[195,108],[205,108],[210,80],[320,80],[320,118],[80,118],[80,84]],0,'cut in the middle');await loop([[80,80],[190,80],[195,94],[205,94],[210,80],[320,80],[320,118],[80,118],[80,84]],1,'a bay that stops short')
    // Round shapes, corners and the width of a highlighter
    await click('line');await click('fig-circle');await path([[100,200],[220,320]]);await click('line');await click('fig-tri');await path([[300,200],[420,320]]);await click('marker');await path([[520,260],[700,260]]);const size=(await objs()).at(-1).size;await click('select')
    await loop(box(90,190,230,330),1,'circle');await loop(box(90,190,216,330),0,'circle, edge out');await loop([[160,185],[235,260],[160,335],[85,260],[158,187]],0,'corners of the loop inside the circle');await loop(box(290,190,430,330),1,'triangle');await loop(box(290,206,430,330),0,'tip out');await loop(box(290,190,414,330),0,'corner out')
    const h=size/2;await loop(box(500,260-h-4,720,260+h+4),1,'highlighter');await loop(box(500,260-h*.5,720,260+h*.5),0,'its edges out')
    await path(box(80,80,416,340),false);await snap('-strict');await p.mouse.up();assert.equal(await count(),3,'the triangle stays behind');await snap('-strict2');await off()
    // Typed words, and names of corners once they show
    await click('text');await p.locator('#body textarea').fill('Tam giác ABC');await p.click('#ok');let t=(await objs()).at(-1);await off();await loop(box(t.x-6,t.y-6,t.x+t.w+6,t.y+t.h+6),1,'text');await loop(box(t.x-6,t.y-6,t.x+t.w-8,t.y+t.h+6),0,'last letter out')
    await p.keyboard.press('Control+z');await click('shapes');await click('shape-pyr4');const o=(await objs()).at(-1),{mesh}=await import(pathToFileURL(resolve('src/geo.js')).href),q=mesh(o).points.map(v=>[v[0]+o.x,v[1]+o.y]),x=q.map(v=>v[0]),y=q.map(v=>v[1]),snug=box(Math.min(...x)-6,Math.min(...y)-6,Math.max(...x)+6,Math.max(...y)+6);await off();await path(snug);assert.equal(await count(),1,'solid');await click('labels');await off();await loop(snug,0,'names out')
    assert.equal((await objs()).length,6);await done();console.log('whole ok')
  }
  // A full page answers at once, and only what is entirely inside comes along
  const crowd=async()=>{
    const {p,click,path,ready,done}=await open(),N=3000
    await p.evaluate(async N=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),st=m=>db.transaction('books',m).objectStore('books'),b=await new Promise(r=>st('readonly').getAll().onsuccess=e=>r(e.target.result[0]))
      b.index=0;b.pages=[{paper:'white',w:1000,h:1294,objs:Array.from({length:N},(_,i)=>({kind:'stroke',color:'#183750',size:2,smooth:true,pts:Array.from({length:20},(_,k)=>[40+i%60*15+k*.6,40+(i/60|0)*14+4*Math.sin(k/3+i),.6])}))}];await new Promise(r=>st('readwrite').put(b,b.id).onsuccess=r);db.close()},N)
    await p.reload();await ready();await click('select');await p.evaluate(()=>{window.T=0;const s=document.querySelector('#stage'),f=s.onpointerup;s.onpointerup=e=>{const t=performance.now();f(e);T=performance.now()-t}})
    // An ellipse, which cuts through many of them
    const at=i=>[500+330*Math.cos(i*Math.PI/60),320+220*Math.sin(i*Math.PI/60)];await path(Array.from({length:121},(_,i)=>at(i)));await p.waitForTimeout(100)
    const n=+/Đã chọn (\d+)/.exec(await p.locator('#dock').innerText())[1],ms=await p.evaluate(()=>T);let must=0,may=0;for(let i=0;i<N;i++){const X=40+i%60*15,Y=40+(i/60|0)*14,far=g=>Math.max(...[[X,Y-4],[X+11.4,Y-4],[X,Y+4],[X+11.4,Y+4]].map(([x,y])=>Math.hypot((x-500)/(330+g),(y-320)/(220+g))));if(far(-4)<1)must++;if(far(5)<1.02)may++}
    assert(n>=must&&n<=may,`${must} <= ${n} <= ${may}`);console.log('crowd ok',n,'of',N,Math.round(ms)+' ms');assert(ms<1500);await done()
  }
  const figures=async()=>{
    const {p,click,objs,path,snap,done}=await open();await click('add')
    await click('shapes');await click('shape-pyr4');let o=(await objs())[0];assert.equal(o.labels,false);await snap('-pyramid')
    // Names stay hidden while selected, and the eye brings them back
    const ink=()=>p.evaluate(()=>{const c=document.querySelector('#live');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.reduce((n,v,i)=>n+(i%4===3&&v>0),0)})
    const bare=await ink();await click('labels');assert(await ink()>bare+300,'names must appear');assert.equal((await objs())[0].labels,true);await click('labels')
    // A midpoint made while names are hidden is still visible afterwards
    const {mesh}=await import(pathToFileURL(resolve('src/geo.js')).href)
    await click('construct');await click('aux-mid');o=(await objs())[0];const pts=mesh(o).points
    for(const i of [4,0])await path([[o.x+pts[i][0],o.y+pts[i][1]],[o.x+pts[i][0],o.y+pts[i][1]]])
    o=(await objs())[0];assert.equal(o.aux.length,1);await click('done')
    const m=mesh(o).points.at(-1),dot=await p.evaluate(([x,y])=>{const c=document.querySelector('#sheet'),k=c.width/1000;return [...c.getContext('2d').getImageData(Math.round(x*k),Math.round(y*k),1,1).data]},[o.x+m[0],o.y+m[1]])
    assert(dot[0]>190&&dot[1]<120,'midpoint dot '+dot)
    await path([[150,300],[240,340]]);assert.equal((await objs()).length,2);await click('select')
    // A snug loop round the drawing, not its frame, takes it with the handwriting next to it
    const all=mesh(o).points.map(q=>[q[0]+o.x,q[1]+o.y]),x=all.map(q=>q[0]),y=all.map(q=>q[1])
    await path(box(130,Math.min(...y)-9,Math.max(...x)+9,Math.max(...y)+9));assert.match(await p.locator('#dock').innerText(),/Đã chọn 2/);await snap('-mixed')
    await path([[o.x+o.w/2,o.y+o.h/2],[o.x+o.w/2+40,o.y+o.h/2+30]]);const now=await objs();near(now[0].x-o.x,40,'figure');near(now[0].y-o.y,30,'figure');assert.equal(now[1].kind,'stroke')
    await done();console.log('figures ok')
  }
  const styles=async()=>{
    const {p,click,objs,path,snap,ready,done}=await open();await click('add')
    // The ink seen while writing must be the ink that stays
    const write=y0=>p.evaluate(async y0=>{
      const live=document.querySelector('#live'),base=document.querySelector('#sheet'),stage=document.querySelector('#stage');stage.setPointerCapture=()=>{}
      const r=live.getBoundingClientRect(),wait=ms=>new Promise(f=>setTimeout(f,ms))
      // Repeated getImageData on the drawing canvases can switch their rendering
      // backend midway through the comparison. Read from a dedicated copy.
      const copy=document.createElement('canvas')
      copy.width=base.width;copy.height=base.height
      const read=copy.getContext('2d',{willReadFrequently:true})
      read.globalCompositeOperation='copy'
      const px=c=>{read.drawImage(c,0,0);return read.getImageData(0,0,c.width,c.height).data}
      const ev=(t,x,y,f)=>live.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'pen',pressure:f,button:t==='pointerdown'?0:-1,buttons:1,clientX:r.left+x,clientY:r.top+y}))
      const before=px(base),t0=performance.now();let x=90,y=y0,cost=[];ev('pointerdown',x,y,.4)
      for(let t=0;t<900;){await wait(4);t=performance.now()-t0;x=90+t*.8;y=y0+26*Math.sin(t/90);const a=performance.now();ev('pointermove',x,y,.4+.2*Math.sin(t/200));cost.push(performance.now()-a)}
      await wait(110);const wet=px(upper());ev('pointerup',x,y,.4);const after=px(base);let inked=0,jump=0
      for(let i=0;i<wet.length;i+=4){if(!wet[i+3]&&after[i]===before[i])continue;inked++;const a=wet[i+3]/255;if(Math.abs(before[i]*(1-a)+wet[i]*a-after[i])>60)jump++}
      cost.sort((a,b)=>a-b);return {inked,jump,ms:+cost[Math.floor(cost.length*.95)].toFixed(1)}
    },y0)
    const seen={}
    for(const [i,k] of ['solid','dash','dot'].entries()){await click('style-'+k);seen[k]=await write(80+i*90)}
    console.log(JSON.stringify(seen))
    for(const r of Object.values(seen))assert(r.jump<=r.inked*.02,JSON.stringify(r))
    assert(seen.dash.inked<.85*seen.solid.inked&&seen.dot.inked<.6*seen.solid.inked)
    await click('line');for(const [i,k] of ['solid','dash','dot'].entries()){await click('style-'+k);await path([[90,420+i*40],[600,440+i*40]])}
    const all=await objs();assert.deepEqual(all.map(o=>o.dash),[undefined,'dash','dot',undefined,'dash','dot'])
    // The segment tool and the pen each remember their own style
    await click('pen');await click('style-dash');await snap('-styles');await p.reload();await ready()
    const on=()=>p.locator('#dock [data-c^=style].on').getAttribute('data-c');assert.equal(await on(),'style-dash');await click('line');assert.equal(await on(),'style-dot')
    assert.deepEqual(await objs(),all);await click('marker');assert.equal(await p.locator('#dock [data-c^=style]').count(),0)
    await done();console.log('styles ok')
  }
  try{const bad=(await Promise.allSettled([lasso(),figures(),whole()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');await crowd();await styles();console.log('Passed lasso, stroke styles and figure names')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
