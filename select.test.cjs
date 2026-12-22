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
      const r=live.getBoundingClientRect(),px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,wait=ms=>new Promise(f=>setTimeout(f,ms))
      const ev=(t,x,y,f)=>live.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'pen',pressure:f,button:t==='pointerdown'?0:-1,buttons:1,clientX:r.left+x,clientY:r.top+y}))
      const before=px(base),t0=performance.now();let x=90,y=y0,cost=[];ev('pointerdown',x,y,.4)
      for(let t=0;t<900;){await wait(4);t=performance.now()-t0;x=90+t*.8;y=y0+26*Math.sin(t/90);const a=performance.now();ev('pointermove',x,y,.4+.2*Math.sin(t/200));cost.push(performance.now()-a)}
      await wait(110);const wet=px(live);ev('pointerup',x,y,.4);const after=px(base);let inked=0,jump=0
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
  try{await lasso();await figures();await styles();console.log('Passed lasso, stroke styles and figure names')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
