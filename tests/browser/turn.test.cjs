// Turning the selection and keeping line widths while resizing, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve,join}=require('path'),fs=require('fs'),os=require('os')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const {mesh}=await import(pathToFileURL(resolve('src/geo.js')).href),{points}=await import(pathToFileURL(resolve('src/pack.js')).href)
  const spin=([x,y],[u,v],a)=>[u+(x-u)*Math.cos(a)-(y-v)*Math.sin(a),v+(x-u)*Math.sin(a)+(y-v)*Math.cos(a)],near=(a,b,by,m)=>assert(Math.hypot(a[0]-b[0],a[1]-b[1])<=by,`${m}: ${a} ≠ ${b}`)
  const open=async(board=false)=>{
    const c=await browser.newContext({viewport:{width:1300,height:900},acceptDownloads:true}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).first().click()
    if(board){await click('openTab');await click('newBoard');await p.fill('#name','Xoay');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()}else await click('add')
    const objs=async()=>{await p.waitForTimeout(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),get=(t,f,k)=>new Promise(r=>db.transaction(t).objectStore(t)[f](k).onsuccess=e=>r(e.target.result)),last=(await get('info','getAll')).sort((a,b)=>b.at-a.at)[0],b=await get('books','get',last.id);db.close();return b.pages[b.index].objs})}
    // Paper units on a page; window pixels on a board, which starts at (0,0) and 100 %
    const at=async([x,y])=>{const b=await p.locator(board?'#stage':'#live').boundingBox(),k=board?1:Math.min(1.07,b.width/1000);return [b.x+x*k,b.y+y*k,k]}
    const path=async(pts,up=true)=>{const q=[];for(const v of pts)q.push(await at(v));await p.mouse.move(q[0][0],q[0][1]);await p.mouse.down();for(const v of q.slice(1))await p.mouse.move(v[0],v[1],{steps:7});if(up)await p.mouse.up()}
    const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b],[l,t+4]],tap=v=>path([v])
    // Drag the turning handle of a frame through an angle
    const turn=async([l,t,r,b],a,up=true)=>{const k=(await at([0,0]))[2],knob=[r+4+11/k,t-4-11/k],m=[(l+r)/2,(t+b)/2];await path([knob,...[.25,.5,.75,1].map(f=>spin(knob,m,a*f))],up);return m}
    const see=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png',clip:{x:200,y:50,width:900,height:850}})}
    return {c,p,click,objs,path,box,tap,turn,see,ready,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const frameOf=list=>{const xs=list.flatMap(o=>o.kind==='stroke'?points(o).map(q=>q[0]):[o.x,o.x+o.w]),ys=list.flatMap(o=>o.kind==='stroke'?points(o).map(q=>q[1]):[o.y,o.y+o.h]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
  const word=async(t,text,where)=>{await t.click('text');await t.p.fill('#source',text);await t.p.click('#ok');await t.p.waitForTimeout(80);const o=(await t.objs()).at(-1);await t.path([[o.x+20,o.y+o.h/2],[where[0]+20,where[1]+o.h/2]])}

  const group=async()=>{
    const t=await open(),{p,click,objs,path,box,tap,turn,see,done}=t
    await click('pen');await path([[200,200],[300,260],[400,210]]);await path([[210,300],[390,300]]);await click('marker');await path([[210,230],[390,235]]);await word(t,'Chữ thử',[250,330]);await click('select');await path([[900,700]])
    const before=await objs();assert.equal(before.length,4);await path(box(150,150,460,400));assert.match(await p.locator('#dock').innerText(),/Đã chọn 4/);await see('group')
    const f=frameOf(before),m=await turn(f,Math.PI/2,false);assert.equal(await p.locator('#tip').innerText(),'Xoay 90°');await see('turning');await p.mouse.up();let now=await objs();await see('turned')
    for(const i of [0,1,2])near(now[i].pts.at(-1),spin(before[i].pts.at(-1),m,Math.PI/2),.6,'ink');assert(Math.abs(now[3].angle-Math.PI/2)<1e-9,'sticks to 90°');near([now[3].x+now[3].w/2,now[3].y+now[3].h/2],spin([before[3].x+before[3].w/2,before[3].y+before[3].h/2],m,Math.PI/2),.6,'text');assert.deepEqual(now.map(o=>o.size),before.map(o=>o.size));assert(!await p.locator('#tip').isVisible())
    await click('undo');assert.deepEqual(await objs(),before);await click('redo');assert.deepEqual(await objs(),now)
    // Turned text is found where it is now, and not where it was
    const q=now[3],c=[q.x+q.w/2,q.y+q.h/2];await click('select');await tap([900,700]);await tap([c[0]-q.w*.4,c[1]]);assert.equal(await p.locator('[data-c=edit]').count(),0);await tap([c[0],c[1]+q.w*.35]);assert.equal(await p.locator('[data-c=edit]').count(),1)
    // Editing keeps the angle and the place where the text starts
    const start=spin([q.x,q.y],c,q.angle);await click('edit');await p.fill('#source','Chữ thử dài hơn nhiều');await p.click('#ok');const e=(await objs())[3];assert.equal(e.angle,q.angle);assert(e.w>q.w+50);near(spin([e.x,e.y],[e.x+e.w/2,e.y+e.h/2],e.angle),start,.01,'start of the text')
    // Shift turns in steps of 15°
    await p.keyboard.down('Shift');const w=e.h/2,h=e.w/2,k=[e.x+e.w/2,e.y+e.h/2];await turn([k[0]-w,k[1]-h,k[0]+w,k[1]+h],-.29);await p.keyboard.up('Shift');const s=(await objs())[3].angle;assert(Math.abs(s-Math.PI*5/12)<1e-9,'steps '+s*180/Math.PI);await see('text')
    await done();console.log('group ok')
  }
  const width=async()=>{
    const t=await open(),{p,click,objs,path,box,tap,see,done}=t
    await click('pen');await path([[100,100],[150,130],[200,100]]);await path([[100,150],[200,150]]);await path([[500,100],[600,150]]);await click('line');await click('fig-rect');await path([[110,170],[190,210]]);let o=await objs()
    await click('select');await path(box(60,60,250,250));const f=frameOf(o.filter((_,i)=>i!==2)),[l,tp,r,b]=f;await path([[r+5,b+5],[r+5+(r-l)*1.5,b+5+(b-tp)*1.5]],false);await see('growing');await p.mouse.up();let now=await objs();await see('grown')
    const g=frameOf(now.filter((_,i)=>i!==2));assert(Math.abs((g[2]-g[0])/(r-l)-2.5)<.08);assert.deepEqual(now.map(v=>v.size),o.map(v=>v.size),'all lines as wide as before')
    // The slider sets one width for all of it, as one step
    await p.locator('#thick').evaluate(e=>{for(const v of [4,6,8]){e.value=v;e.dispatchEvent(new Event('input'))}e.dispatchEvent(new Event('change'))});let v=await objs();assert.deepEqual(v.map(x=>x.size),[8,8,3,8]);await see('thick');await click('undo');assert.deepEqual(await objs(),now)
    // A ready-made solid as well
    await click('shapes');await click('three');await click('shape-cube');const s=(await objs()).at(-1);await path([[s.x+s.w+5,s.y+s.h+5],[s.x+s.w*.5+5,s.y+s.h*.5+5]]);const z=(await objs()).at(-1);assert(Math.abs(z.w/s.w-.5)<.03);assert(Math.abs(z.pen-s.w/150)<1e-9);await see('cube')
    // and it turns on the paper as well as in space
    const P=q=>mesh(q).points.map(v=>[v[0]+q.x,v[1]+q.y]),m=await t.turn([z.x,z.y,z.x+z.w,z.y+z.h],.6);const y=(await objs()).at(-1);P(y).forEach((v,i)=>near(v,spin(P(z)[i],m,.6),1,'cube'));assert.equal(y.yaw,z.yaw);await see('cube-turned')
    await done();console.log('width ok')
  }
  const board=async()=>{
    const t=await open(true),{p,click,objs,path,box,tap,turn,see,ready,done}=t
    await click('pen');await path([[300,300],[420,380],[500,300]]);await word(t,'Bảng',[330,420]);await click('line');await click('fig-ellipse');await path([[560,300],[760,380]]);await click('line');await click('fig-tri');await path([[600,450],[760,560]]);const before=await objs();assert(before[0].q)
    await click('select');await path(box(250,250,800,600));assert.match(await p.locator('#dock').innerText(),/Đã chọn 4/);const f=frameOf(before),m=await turn(f,.5);const now=await objs();await see('board')
    near(points(now[0]).at(-1),spin(points(before[0]).at(-1),m,.5),.8,'packed');assert(Math.abs(now[1].angle-.5)<.02&&Math.abs(now[2].angle-.5)<.02);assert.equal(now[3].angle,undefined)
    // Moving the camera must show exactly what a fresh drawing shows
    await click('pen');const px=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=window.old;window.old=d;if(!o)return 0;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-o[i])>3)n++;return n})
    await p.mouse.move(600,450);for(const [x,y] of [[250,0],[-333,-280],[60,410],[23,-130]]){await p.mouse.wheel(x,y);await p.waitForTimeout(80)}
    await p.waitForFunction(()=>!document.querySelector('.slid canvas')&&!document.querySelector('#sheet').style.transform);await px();await p.setViewportSize({width:1301,height:900});await p.waitForTimeout(100);await p.setViewportSize({width:1300,height:900});await p.waitForTimeout(150);const d=await px();assert(d<20,'traces '+d)
    // Kept in a file and in a picture of the whole board
    const dir=fs.mkdtempSync(join(os.tmpdir(),'sotoan-turn-')),kept=await objs(),save=async k=>{await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click(k)]),f=join(dir,k);await d.saveAs(f);return f}
    const f1=await save('backup'),f2=await save('png');assert(fs.statSync(f2).size>5000);if(shot)fs.copyFileSync(f2,shot+'-export.png');fs.renameSync(f1,f1+'.sotoan');await click('openTab');const [fc]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await fc.setFiles(f1+'.sotoan');await p.waitForTimeout(600);await ready();const again=await objs();assert.deepEqual(again.slice(1),kept.slice(1));fs.rmSync(dir,{recursive:true})
    await done();console.log('board ok')
  }
  try{const bad=(await Promise.allSettled([group(),width(),board()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed turning and widths in Edge')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
