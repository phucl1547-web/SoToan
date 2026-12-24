// The endless board in Edge: camera, exact redraw, editing far away, saving, export, memory
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs'),os=require('os'),{join}=require('path'),{PDFDocument}=require('pdf-lib')
const shot=process.argv[2]
;(async()=>{
  // Graphics cards smooth edges a little differently from one draw to the next; software drawing repeats exactly
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']})
  const open=async(dpr=1)=>{
    const c=await browser.newContext({viewport:{width:1300,height:850},deviceScaleFactor:dpr,acceptDownloads:true}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const t={c,p,errors,ready,dpr,click:k=>p.locator(`[data-c="${k}"]`).first().click(),
      book:async()=>{await p.waitForTimeout(1100);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const all=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();const b=all.find(b=>b.pages[0].board);return {n:all.length,cam:b.pages[0].cam,objs:b.pages[0].objs.map(({q,...o})=>({...o,q:q&&q.constructor.name+q.length}))}})},
      path:async(pts,opt)=>{await p.mouse.move(...pts[0]);await p.mouse.down(opt);for(const q of pts.slice(1))await p.mouse.move(...q,{steps:6});await p.mouse.up(opt)},
      wheel:async(dx,dy)=>{await p.mouse.move(650,450);/* emulated screens divide wheel steps by their pixel ratio */await p.mouse.wheel(dx*dpr,dy*dpr);await p.waitForTimeout(60)},
      pixels:async()=>{/* a board that moves is put together when it rests */await p.waitForFunction(()=>!document.querySelector('.slid canvas')&&!document.querySelector('#sheet').style.transform);return p.evaluate(()=>{const c=document.querySelector('#sheet');window.kept=window.last;window.last=c.getContext('2d').getImageData(0,0,c.width,c.height).data;if(!window.kept)return null;let n=0,most=0;for(let i=0;i<last.length;i++){const d=Math.abs(last[i]-kept[i]);if(d>3)n++;most=Math.max(most,d)}return {n,most,same:last.length===kept.length}})},
      redraw:async()=>{await p.setViewportSize({width:1301,height:850});await p.waitForTimeout(80);await p.setViewportSize({width:1300,height:850});await p.waitForTimeout(120)},
      board:async()=>{await t.click('openTab');await t.click('newBoard');await p.fill('#name','Bảng thử');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()},
      done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
    return t
  }
  const near=(a,b,m,by=1.5)=>assert(Math.abs(a-b)<by,`${m}: ${a} ≠ ${b}`)
  const editing=async()=>{
    const t=await open(1.5),{p,click,path,wheel,pixels,redraw,book,ready}=t;await t.board()
    assert(!await p.locator('aside').isVisible());const size=await p.evaluate(()=>[...document.querySelectorAll('canvas')].reduce((n,c)=>n+c.width*c.height*4,0)/1e6)
    await path([[300,300],[420,360],[500,280]]);await click('marker');await path([[280,320],[520,320]]);await click('pen');await click('style-dash');await path([[700,300],[900,420]]);await click('style-solid')
    // The picture shifted by panning must equal one drawn from scratch
    for(const [dx,dy] of [[37,91],[-420,0],[333,-260],[13,7]])await wheel(dx,dy)
    await pixels();await redraw();let d=await pixels();assert(d.same&&d.n<30,'pan leaves traces '+JSON.stringify(d))
    // Far into negative space, write there, and check where it was put
    await click('pan');await path([[1100,700],[200,200]]);await click('pen');await wheel(-30000,-50000)
    await path([[400,400],[460,470]]);let b=await book();assert.equal(b.objs.length,4);const far=b.objs[3];assert(far.x<-28000&&far.y<-48000,'negative '+far.x);assert.match(far.q,/^Uint16Array/);assert(!('pts' in far))
    near(far.x-b.cam[0],400,'x on screen');near(far.y-b.cam[1],400-(await p.locator('#stage').boundingBox()).y,'y on screen')
    // Undo elsewhere brings the camera to the change
    await wheel(30000,50000);await click('undo');b=await book();assert.equal(b.objs.length,3);assert(b.cam[0]<-28000,'undo goes there');await click('redo');assert.equal((await book()).objs.length,4)
    // The whole board, then a loop round what is far away, dragged beyond where a page would end
    await click('overview');await p.waitForTimeout(250);if(shot)await p.screenshot({path:shot+'-all.png'})
    b=await book();const top=await p.evaluate(()=>document.querySelector('#stage').getBoundingClientRect().top),W=1300/b.cam[2],H=(850-top)/b.cam[2];for(const o of b.objs)assert(o.x>b.cam[0]&&o.y>b.cam[1]&&o.x+o.w<b.cam[0]+W&&o.y+o.h<b.cam[1]+H,'overview shows everything')
    const mark=await p.evaluate(([x,y])=>{const d=document.querySelector('#sheet').getContext('2d').getImageData(x-6,y-6,12,12).data;let dark=0;for(let i=0;i<d.length;i+=4)if(d[i]<120)dark++;return dark},[(far.x+far.w/2-b.cam[0])*b.cam[2]*1.5,(far.y+far.h/2-b.cam[1])*b.cam[2]*1.5].map(Math.round));assert(mark>=2,'far stroke can be seen '+mark)
    await click('fit');await wheel(0,0);await click('undo');await click('undo');await click('redo');await click('redo');await click('fit');b=await book();const last=b.objs[3]
    const at=(o,dx=0,dy=0)=>[o.x-b.cam[0]+dx,o.y-b.cam[1]+top+dy]
    await click('select');const [x,y]=at(last);await path([[x-20,y-20],[x+90,y-20],[x+90,y+100],[x-20,y+100],[x-20,y-15]]);assert.equal(await p.locator('[data-c=remove]').count(),1)
    await path([[x+30,y+35],[x-170,y+135]]);let now=(await book()).objs[3];near(now.x-last.x,-200,'moved');near(now.y-last.y,100,'moved')
    await p.keyboard.press('Delete');assert.equal((await book()).objs.length,3);await click('undo');assert.equal((await book()).objs.length,4)
    // Zoom keeps the point under the pointer
    b=await book();await p.keyboard.down('Control');await p.mouse.move(800,500);for(let i=0;i<6;i++)await p.mouse.wheel(0,-120);await p.keyboard.up('Control');const z=await book()
    assert(z.cam[2]>b.cam[2]*2);near(z.cam[0]+800/z.cam[2],b.cam[0]+800/b.cam[2],'anchor');near(z.cam[1]+(500-top)/z.cam[2],b.cam[1]+(500-top)/b.cam[2],'anchor')
    // Reopen: same place, same strokes, same picture
    await redraw();await pixels();const objs=(await book()).objs;await p.reload();await ready();const r=await book();assert.deepEqual(r.objs,objs);assert.deepEqual(r.cam,z.cam);assert(await p.evaluate(()=>document.body.classList.contains('board')))
    await t.done();console.log('editing ok, canvases '+size.toFixed(1)+' MB')
  }
  const content=async()=>{
    const t=await open(),{p,click,path,wheel,book,ready}=t;await t.board()
    const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=3000;c.height=2000;const x=c.getContext('2d');x.fillStyle='#2060cf';x.fillRect(0,0,3000,2000);x.fillStyle='#ffda40';x.fillRect(0,0,1500,1000);return c.toDataURL().split(',')[1]})
    const dir=fs.mkdtempSync(join(os.tmpdir(),'sotoan-board-'));fs.writeFileSync(join(dir,'a.png'),Buffer.from(png,'base64'))
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),click('img')]);await ch.setFiles(join(dir,'a.png'));await p.waitForTimeout(500);await click('done')
    const colour=(x,y)=>p.evaluate(([x,y])=>[...document.querySelector('#sheet').getContext('2d').getImageData(x,y,1,1).data].slice(0,3),[x,y])
    let b=await book(),o=b.objs[0];const spot=()=>colour(Math.round(o.x-b.cam[0]+20),Math.round(o.y-b.cam[1]+20));assert(await spot().then(c=>c[0]>240&&c[2]<90),'photo shown')
    // Out of view and back: decoded again
    await wheel(9000,0);await click('shapes');await click('shape-cube');await click('text');await p.fill('#source','Ghi chú xa');await p.click('#ok');await click('graph');await p.click('#ok');await click('pen');await path([[300,300],[340,380],[420,300]])
    await wheel(-9000,0);await p.waitForTimeout(300);assert(await spot().then(c=>c[0]>240&&c[2]<90),'photo comes back')
    if(shot){await click('overview');await p.waitForTimeout(400);await p.screenshot({path:shot+'-content.png'});await click('fit')}
    // Erase redraws only its surroundings
    b=await book();const v=b.objs.find(o=>o.kind==='stroke');await wheel(v.x-b.cam[0]-300,v.y-b.cam[1]-200)
    b=await book();const ex=v.x-b.cam[0]+v.w/3,ey=v.y-b.cam[1]+await p.evaluate(()=>document.querySelector('#stage').getBoundingClientRect().top)+v.h;await click('erase');await path([[ex,ey-12],[ex-4,ey+3]]);b=await book();assert(!b.objs.some(o=>o.kind==='stroke'));await t.pixels();await t.redraw();const d=await t.pixels();assert(d.n<30,'erase leaves traces '+JSON.stringify(d));await click('undo')
    // Export and reopen
    const save=async id=>{await click('export');const [f]=await Promise.all([p.waitForEvent('download'),click(id)]);const to=join(dir,id==='backup'?'b.sotoan':id);await f.saveAs(to);return to}
    const full=(await book()).objs,file=await save('backup'),pdf=await PDFDocument.load(fs.readFileSync(await save('pdf')));await p.waitForTimeout(200);const pic=fs.readFileSync(await save('png'))
    assert.equal(pdf.getPageCount(),1);assert(pdf.getPage(0).getWidth()>5000);assert(pic.readUInt32BE(16)*pic.readUInt32BE(20)<=16.2e6)
    await p.waitForTimeout(300);const [ch2]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await ch2.setFiles(file);await p.waitForTimeout(900);await ready()
    const n=await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const all=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return all.filter(b=>b.pages[0].board).map(b=>b.pages[0].objs.map(o=>[o.kind,o.q?.length,Math.round(o.x),Math.round(o.w)]))})
    assert.equal(n.length,2);assert.deepEqual(n[0],n[1]);assert.equal(n[0].length,full.length)
    // Back to an ordinary notebook and to the board again
    await click('openTab');await p.locator('#pop .book',{hasText:'Sổ tay Toán học'}).click();await ready();await p.waitForTimeout(300);assert(await p.locator('aside').isVisible());assert.equal(await p.locator('.leaf').count(),2)
    await click('pen');await path([[500,400],[600,450]]);assert.equal(await p.locator('.leaf #live').count(),1);if(shot)await p.screenshot({path:shot+'-back.png'})
    await click('openTab');await p.locator('#pop .book',{hasText:'Bảng thử'}).first().click();await p.waitForFunction(()=>document.body.classList.contains('board')&&!document.querySelector('.leaf'));await ready()
    fs.rmSync(dir,{recursive:true});await t.done();console.log('content ok')
  }
  const pens=async()=>{
    const t=await open(1.25),{p,click,wheel,book}=t;await t.board();await wheel(-70003,41007);await p.waitForTimeout(100)
    // Ink seen while writing is the ink that stays, far from the origin and at an odd zoom
    const write=()=>p.evaluate(async()=>{
      const live=document.querySelector('#live'),base=document.querySelector('#sheet'),stage=document.querySelector('#stage');stage.setPointerCapture=()=>{}
      const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,ev=(t,x,y,f)=>live.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:5,pointerType:'pen',pressure:f,button:t==='pointerdown'?0:-1,buttons:1,clientX:x,clientY:y}))
      const before=px(base),t0=performance.now();let x=200,y=400;ev('pointerdown',x,y,.4)
      for(let t=0;t<600;){await new Promise(f=>setTimeout(f,4));t=performance.now()-t0;x=200+t;y=400+60*Math.sin(t/70);ev('pointermove',x,y,.4+.2*Math.sin(t/150))}
      await new Promise(f=>setTimeout(f,110));const wet=px(upper());ev('pointerup',x,y,.4);const after=px(base);let inked=0,jump=0
      for(let i=0;i<wet.length;i+=4){if(!wet[i+3]&&after[i]===before[i])continue;inked++;const a=wet[i+3]/255;if(Math.abs(before[i]*(1-a)+wet[i]*a-after[i])>70)jump++}
      return {inked,jump}})
    for(const k of ['minus','plus','fast']){if(k==='fast')await click('settings');await click(k);if(k==='fast')await p.keyboard.press('Escape');await p.waitForTimeout(250);const r=await write();assert(r.inked>1500&&r.jump<=r.inked*.02,k+JSON.stringify(r));await click('undo');await p.waitForTimeout(80)}
    // Fingers: one moves the paper, two zoom about the point between them, and neither writes
    const n=(await book()).objs.length;await click('fit');const a=(await book()).cam
    const touch=(type,id,x,y)=>p.evaluate(([type,id,x,y])=>document.querySelector('#live').dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',isPrimary:id===11,button:type==='pointermove'?-1:0,buttons:1,clientX:x,clientY:y})),[type,id,x,y])
    await p.waitForTimeout(450);await touch('pointerdown',11,600,400);for(let i=1;i<=5;i++){await touch('pointermove',11,600+i*20,400-i*10);await p.waitForTimeout(30)}await p.waitForTimeout(120);await touch('pointerup',11,700,350)
    const b=(await book()).cam;near(b[0]-a[0],-100,'finger x');near(b[1]-a[1],50,'finger y')
    await touch('pointerdown',11,500,500);await touch('pointerdown',12,700,500);for(let i=1;i<=5;i++){await touch('pointermove',11,500-i*20,500);await touch('pointermove',12,700+i*20,500)}await touch('pointerup',11,400,500);await touch('pointerup',12,800,500)
    const now=await book(),c=now.cam;near(c[2],2,'pinch',.05);near(c[0]+600/c[2],b[0]+600,'pinch centre',3);assert.equal(now.objs.length,n)
    await t.done();console.log('pen and touch ok')
  }
  try{await Promise.all([editing(),content(),pens()]);console.log('Passed endless board')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
