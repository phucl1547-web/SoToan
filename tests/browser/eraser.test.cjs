// The eraser's three ways, its limits, and scratching out with the pen, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),{points}=await import(pathToFileURL(resolve('src/pack.js')).href)
  const open=async({board,width=1300}={})=>{
    const c=await browser.newContext({viewport:{width,height:900}}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    if(board){await click('openTab');await click('newBoard');await p.fill('#name','Tẩy');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'))}else await click('add')
    await ready()
    const objs=async()=>{await p.waitForTimeout(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),get=(t,f,k)=>new Promise(r=>db.transaction(t).objectStore(t)[f](k).onsuccess=e=>r(e.target.result)),last=(await get('info','getAll')).sort((a,b)=>b.at-a.at)[0],b=await get('books','get',last.id);db.close();return b.pages[b.index].objs})}
    const at=async([x,y])=>{const b=await p.locator('#live').boundingBox(),k=board?1:Math.min(1.07,b.width/1000);return [b.x+x*k,b.y+y*k]}
    const path=async(pts,up=true)=>{const q=[];for(const v of pts)q.push(await at(v));await p.mouse.move(...q[0]);await p.mouse.down();for(const v of q.slice(1))await p.mouse.move(...v,{steps:6});if(up)await p.mouse.up()},tap=v=>path([v])
    // The picture right after erasing must equal one drawn from scratch
    const px=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=window.old;window.old=d;if(!o)return 0;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-o[i])>24)n++;return n})
    const line=async(a,b)=>path([a,b]),lines=async()=>{await click('line');await click('fig-line')}
    const see=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png',clip:{x:200,y:50,width:Math.min(900,width-200),height:850}})}
    const limit=async v=>{await p.selectOption('#only',v)}
    return {c,p,click,objs,path,tap,line,lines,see,px,limit,ready,at,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const xs=o=>points(o).map(q=>q[0])
  const part=async board=>{
    const t=await open({board}),{p,click,objs,path,tap,line,lines,see,px,done}=t
    await click('pen');await path([[100,120],[200,180],[320,110],[450,170]]);await click('marker');await path([[100,140],[450,140]]);await lines();await line([100,230],[450,230]);await click('line');await click('fig-circle');await path([[520,100],[640,220]]);await click('line');await click('fig-rect-fill');await path([[520,260],[640,320]]);const before=await objs();assert.equal(before.length,5)
    await click('erase');await click('rub-part');assert(await p.locator('#wipe').isVisible());assert.match(await p.evaluate(()=>getComputedStyle(document.querySelector('#stage')).getPropertyValue('--cursor')),/svg/)
    // Down through everything on the left, then across the circle
    await path([[260,80],[262,260]],false);await see('part');await p.mouse.up();let o=await objs();assert.equal(o.length,8);const gap=o.filter(q=>q.line);assert(gap.length===2&&Math.max(...xs(gap[0]))<250&&Math.min(...xs(gap[1]))>271,'a gap '+gap.map(xs));assert.equal(o.filter(q=>q.marker).length,2)
    await path([[580,80],[580,120]],false);await px();await p.mouse.up();assert(await px()<12,'painted in place');o=await objs();assert(!o.some(q=>q.type==='circle'));assert.equal(o.length,8);await see('parted')
    // A filled shape has to be erased whole
    await tap([580,290]);assert.match(await p.locator('#toast').innerText(),/Cả nét/);assert.equal((await objs()).length,8);await click('undo');await click('undo');assert.deepEqual(await objs(),before)
    // The size is remembered, and so is the way of erasing
    await click('erase');await p.locator('#wipe').evaluate(e=>{e.value=30;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});await tap([300,230]);o=await objs();const g=o.filter(q=>q.line);assert(Math.min(...xs(g[1]))-Math.max(...xs(g[0]))>55);await p.reload();await t.ready();await p.keyboard.press('e');assert.equal(await p.locator('#wipe').inputValue(),'30');assert.equal(await p.locator('#only').inputValue(),'all');await done();console.log(board?'part on a board ok':'part ok')
  }
  const trim=async()=>{
    const t=await open(),{p,click,objs,path,tap,line,lines,see,px,at,done}=t
    // A construction with lines that run on too far
    await lines();await line([100,400],[600,400]);await line([150,460],[330,60]);await line([290,60],[540,470]);await line([310,60],[312,460]);await click('line');await click('fig-circle');await path([[640,120],[800,280]]);await lines();await line([600,200],[860,200]);const o=await objs();assert.equal(o.length,6)
    await click('erase');await click('rub-trim');await p.mouse.move(...await at([570,400]));await p.waitForTimeout(120);const red=()=>p.evaluate(()=>{const c=document.querySelector('#live'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]<110&&d[i+3]>150)n++;return n})
    assert(await red()>100,'preview');await see('trim');assert.deepEqual(await objs(),o,'looking changes nothing')
    await tap([570,400]);let n=await objs();assert(Math.max(...xs(n[0]))<500&&Math.max(...xs(n[0]))>490);await tap([120,400]);n=await objs();assert(Math.min(...xs(n[0]))>170&&n[0].line);assert.equal(n.length,6)
    // One sweep takes the ends it crosses
    await path([[130,440],[560,445]]);n=await objs();assert.equal(n.length,6);assert(n.slice(1,4).every(q=>Math.max(...q.pts.map(v=>v[1]))<402),'no ends below the base');await see('trimmed')
    // The stretch between two crossings, on a line and on a circle
    await tap([720,200]);n=await objs();assert.equal(n.length,7);await click('undo');await tap([720,120]);n=await objs();const arc=n.find(q=>q.smooth);assert(Math.min(...arc.pts.map(v=>v[1]))>199);await px();await p.setViewportSize({width:1301,height:900});await p.waitForTimeout(150);await p.setViewportSize({width:1300,height:900});await p.waitForTimeout(200);assert(await px()<12)
    // Leaving the paper hides the preview; what is left still joins into a figure
    await p.mouse.move(...await at([720,200]));await p.waitForTimeout(100);assert(await red()>50);await p.mouse.move(600,20);await p.waitForTimeout(100);assert.equal(await red(),0)
    await done();console.log('trim ok')
  }
  // A solid made of drawn edges: trimming a line at it leaves it whole, erasing part of an edge takes it apart
  const solid=async()=>{
    const {p,click,objs,path,tap,line,lines,see,at,done}=await open(),A=[200,400],B=[420,470],C=[560,360],Q=[350,130];await lines();for(const l of [[A,B],[B,C],[A,C],[Q,A],[Q,B],[Q,C]])await line(...l);await line([230,190],[620,230])
    await click('select');await tap([275,265]);let o=await objs();const was=o;assert.deepEqual(o.map(q=>q.type||q.kind),['sketch','stroke'])
    await click('erase');await click('rub-trim');await tap([250,192]);o=await objs();assert.deepEqual(o[0],was[0]);assert(Math.min(...xs(o[1]))>300);await click('undo');assert.deepEqual(await objs(),was)
    await click('erase');await click('rub-part');await path([[300,425],[312,445]]);o=await objs();assert(o.length===8&&o.every(q=>q.line)&&o.filter(q=>q.dash).length===1);await click('undo');assert.deepEqual(await objs(),was)
    // A pen has no mouse pointer, so the size shows on the paper while erasing, and only then
    await click('erase');const cd=await p.context().newCDPSession(p),ev=async(type,q)=>{const [x,y]=await at(q);await cd.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,clickCount:type==='mouseMoved'?0:1})}
    const lit=()=>p.evaluate(()=>{const c=document.querySelector('#live');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)})
    await ev('mousePressed',[500,150]);for(let i=1;i<=20;i++)await ev('mouseMoved',[500-i*4,150+i*4]);assert(await lit());await see('pen');await ev('mouseReleased',[420,230]);await p.waitForTimeout(80);assert(!await lit());assert.equal((await objs()).length,9);await click('undo');assert.deepEqual(await objs(),was)
    await done();console.log('solid ok')
  }
  const limits=async()=>{
    const t=await open(),{p,click,objs,path,tap,line,see,limit,done}=t
    await click('pen');await path([[100,100],[400,104]]);await click('#dc473e');await path([[100,140],[400,144]]);await click('marker');await path([[100,120],[400,120]]);await click('pen');await click('#dc473e')
    await click('erase');await limit('color');assert.equal(await p.locator('#dock .swatch').count(),3);await click('only-#dc473e');await see('color');await path([[250,80],[250,170]]);let o=await objs();assert.deepEqual(o.map(q=>q.color),['#183750','#ffda40']);await click('undo');await click('erase')
    await limit('marker');await path([[250,80],[250,170]]);o=await objs();assert(o.length===2&&!o.some(q=>q.marker));await click('undo')
    // The same limits hold for parts
    await click('erase');await click('rub-part');await path([[250,80],[250,170]]);o=await objs();assert.equal(o.length,4);assert.equal(o.filter(q=>q.marker).length,2);await click('undo');await click('erase');await click('rub-whole')
    // 30 seconds: after a while only what was written last goes, also in pieces and after moving it
    await p.evaluate(()=>{const now=Date.now;Date.now=()=>now()+40000});await click('pen');await path([[100,180],[400,184]]);await click('erase');await limit('recent');await path([[250,80],[250,220]]);o=await objs();assert.equal(o.length,3);assert(o.every(q=>points(q)[0][1]<150));await click('undo')
    await p.evaluate(()=>{const now=Date.now;Date.now=()=>now()+40000});await click('pen');await click('erase');await path([[250,80],[250,220]]);assert.equal((await objs()).length,4,'too long ago')
    // The right button erases anything, whatever the limit
    await click('pen');const b=await t.at([250,100]);await p.mouse.move(...b);await p.mouse.down({button:'right'});await p.mouse.up({button:'right'});assert.equal((await objs()).length,3)
    await done();console.log('limits ok')
  }
  const scratch=async()=>{
    const t=await open(),{p,click,objs,path,see,done}=t,zig=(x,y,w,h,n)=>Array.from({length:n+1},(_,i)=>[x+(i%2?w:0),y+h*i/n])
    await click('pen');await path([[100,100],[112,130],[124,100]]);await path([[135,100],[135,130]]);await path([[150,105],[175,125]]);await path([[60,160],[500,165]]);const o=await objs();assert.equal(o.length,4)
    await path(zig(92,95,92,40,8),false);await see('scratch');await p.mouse.up();let n=await objs();assert.equal(n.length,1,'the word and the scribble are gone');assert.deepEqual(n[0],o[3])
    const mac=await p.evaluate(()=>navigator.platform.includes('Mac'))
    assert.match(await p.locator('#toast').innerText(),mac?/⌘ Z/:/Ctrl \+ Z/)
    await click('undo');assert.deepEqual(await objs(),o);await path(zig(300,300,90,40,8));assert.equal((await objs()).length,5,'on empty paper it is a drawing');await click('undo')
    await click('settings');await click('cat-touch');await click('scratch');await p.keyboard.press('Escape');await path(zig(92,95,92,40,8));assert.equal((await objs()).length,5,'switched off');await done();console.log('scratch ok')
  }
  const narrow=async()=>{const {p,click,done}=await open({board:true,width:1024});await click('erase');await click('rub-part');const d=await p.evaluate(()=>{const d=document.querySelector('#dock');return d.scrollWidth-d.clientWidth});assert(d<=0,'toolbar fits '+d);await done();console.log('narrow ok')}
  try{const bad=(await Promise.allSettled([part(false),part(true),trim(),solid(),limits(),scratch().then(narrow)])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the eraser')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
