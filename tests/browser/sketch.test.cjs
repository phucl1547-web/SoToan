// Figures made from separately drawn lines, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve,join}=require('path'),fs=require('fs'),os=require('os')
const shot=process.argv[2]
const S=[300,90],A=[205,330],B=[110,450],C=[420,450],D=[515,330],O=[312,390],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],off=(p,x,y)=>[p[0]+x,p[1]+y]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:900},acceptDownloads:true}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).first().click()
    const objs=async()=>{await p.waitForTimeout(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const get=(t,f,k)=>new Promise(r=>db.transaction(t).objectStore(t)[f](k).onsuccess=e=>r(e.target.result)),last=(await get('info','getAll')).sort((a,b)=>b.at-a.at)[0],b=await get('books','get',last.id);db.close();return b.pages[b.index].objs})}
    // Positions are in paper units
    const at=async([x,y])=>{const b=await p.locator('#live').boundingBox(),k=Math.min(1.07,b.width/1000);return [b.x+x*k,b.y+y*k]}
    const path=async(pts,up=true)=>{const q=[];for(const v of pts)q.push(await at(v));await p.mouse.move(...q[0]);await p.mouse.down();for(const v of q.slice(1))await p.mouse.move(...v,{steps:6});if(up)await p.mouse.up()}
    const line=(a,b)=>path([a,b]),tap=v=>path([v]),has=k=>p.locator(`#dock [data-c=${k}]`).count(),tool=async()=>{await click('pen');await p.keyboard.press('l')}
    const see=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png',clip:{x:200,y:50,width:900,height:850}})}
    return {c,p,errors,ready,click,objs,at,path,line,tap,has,tool,see,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  // Corners of a stored figure on the page, by the rule the app uses
  const {mesh}=await import(pathToFileURL(resolve('src/geo.js')).href),spots=o=>mesh(o).points.map(v=>v&&[v[0]+o.x,v[1]+o.y]),near=(o,q,m=4)=>{const d=spots(o).map(v=>Math.hypot(v[0]-q[0],v[1]-q[1]));const i=d.indexOf(Math.min(...d));assert(d[i]<m,'nearest corner '+d[i]);return i}

  const clear=(o,i,j)=>{const P=spots(o),E=mesh(o).edges.filter(e=>!(e[0]===i&&e[1]===j||e[0]===j&&e[1]===i)),d=(p,a,b)=>{const u=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2)));return Math.hypot(p[0]-a[0]-t*u[0],p[1]-a[1]-t*u[1])}
    let best=null;for(let t=.1;t<.95;t+=.05){const p=[0,1].map(k=>P[i][k]*(1-t)+P[j][k]*t),m=Math.min(...E.map(e=>d(p,P[e[0]],P[e[1]])));if(!best||m>best.m)best={m,p}}return best.p}

  const pyramid=async()=>{
    const {p,click,objs,path,line,tap,has,tool,see,done}=await open();await click('add');await tool()
    // Ends a few pixels off still meet exactly
    await line(S,A);await line(off(S,6,4),off(B,-5,3));await line(off(S,-5,5),C);await line(off(S,3,-6),D);await line(off(A,5,5),off(B,4,-6));await line(off(B,3,3),off(C,-4,5))
    let o=await objs();assert.deepEqual(o[1].pts[0],o[0].pts[0]);assert.deepEqual(o[4].pts,[o[0].pts[1],o[1].pts[1]]);assert.equal(await p.locator('#toast').innerText(),'Các cạnh đã khép kín. Dùng Chọn nhấn vào hình để kéo đỉnh hoặc xoay.')
    // The ring shows where an end will catch
    await path([off(C,4,4),off(D,-6,5)],false);await see('catch');await p.mouse.up();await line(off(D,2,2),off(A,3,1))
    // A middle and a crossing: M on SA, both diagonals, and SO
    await line(off(mid(S,A),5,-3),off(mid(S,B),-4,2));await line(A,C);await line(B,D);await line(S,off(O,4,5))
    o=await objs();assert.equal(o.length,12);const m=mid(o[0].pts[0],o[0].pts[1]);assert(Math.hypot(o[8].pts[0][0]-m[0],o[8].pts[0][1]-m[1])<.01,'caught the middle');assert(Math.hypot(o[11].pts[1][0]-O[0],o[11].pts[1][1]-O[1])<3,'caught the crossing');await see('lines')
    // One tap turns them into a pyramid
    await click('select');await tap(mid(S,C));o=await objs();assert.equal(o.length,1);const g=o[0];assert.equal(g.type,'sketch');assert.equal(g.faces.length,5);assert.equal(g.pts.length,5);assert.equal(g.aux.length,3);assert(await has('rotate')&&await has('construct')&&await has('split'));for(const v of [S,A,B,C,D,O])near(g,v,7);await see('figure')
    // Turn it
    await click('rotate');await path([[330,300],[430,270]]);let t=(await objs())[0];assert(Math.abs(t.yaw-g.yaw)>.5);assert.deepEqual(t.pts,g.pts);assert.equal(t.raw,undefined);await see('turned');await click('rotate')
    // Pull S: only S moves, M follows along SA
    const s=near(t,spots(t)[t.names.indexOf('S')]),was=spots(t);await path([was[s],off(was[s],50,-20)]);let u=(await objs())[0],now=spots(u);assert(Math.abs(now[s][0]-was[s][0]-50)<2);for(let i=0;i<5;i++)if(i!==s)assert(Math.hypot(now[i][0]-was[i][0],now[i][1]-was[i][1])<.01)
    // Slide a point along its edge
    const k=u.pts.length+u.aux.findIndex(a=>a.ids.includes(s)),e=u.aux[k-u.pts.length],[a,b]=e.ids.map(i=>now[i]);await path([now[k],[a[0]*.8+b[0]*.2,a[1]*.8+b[1]*.2]]);u=(await objs())[0];assert(Math.abs(u.aux[k-u.pts.length].t-.2)<.03);await see('pulled')
    // Undo all the way back to the lines, and forward again
    for(let i=0;i<4;i++)await click('undo');assert.equal((await objs()).length,12);for(let i=0;i<4;i++)await click('redo');assert.deepEqual((await objs())[0],u)
    await done();console.log('pyramid ok')
  }
  const change=async()=>{
    const {p,ready,click,objs,path,line,tap,has,tool,see,done}=await open();await click('add');await tool()
    const box=[[120,300],[360,300],[450,220],[210,220]],up=v=>off(v,0,-160)
    for(let i=0;i<4;i++){const q=box[(i+1)%4];if(i===2)await click('style-dash');await line(box[i],q);if(i===3)await click('style-solid');await line(up(box[i]),up(q))}
    for(let i=0;i<4;i++){if(i===3)await click('style-dash');await line(box[i],up(box[i]))}await click('style-solid')
    await click('select');await path([[80,30],[500,30],[500,360],[80,360],[80,40]]);let o=await objs();assert.equal(o.length,1,'a loop round all of it works as well');assert.equal(o[0].faces.length,6);assert.equal(mesh(o[0]).edges.filter(e=>e[2]).length,3);await see('box')
    // A line added afterwards joins, also when turned
    await click('rotate');await path([[280,220],[330,200]]);let q=spots((await objs())[0]);await tool();await line(q[0],q[6]);assert.equal((await objs()).length,2);await click('select');await tap(mid(q[0],q[1]));o=await objs();assert.equal(o.length,1);assert.equal(o[0].wires.length,1);for(const [i,v] of q.entries())assert(Math.hypot(v[0]-spots(o[0])[i][0],v[1]-spots(o[0])[i][1])<1e-6)
    // The eraser takes the added line alone, but an edge takes the solid apart
    await click('erase');const z=clear(o[0],0,6);await tap(z);o=await objs();assert.equal(o[0].wires?.length,0);assert.equal(o[0].faces.length,6);const w=clear(o[0],0,1);await tap(w);o=await objs();assert.equal(o.length,11);assert(o.every(v=>v.kind==='stroke'&&v.line));await click('undo');assert.equal((await objs()).length,1)
    // Colour, copy, taking apart and putting together
    await click('select');await tap(w);await click('#2060cf').catch(()=>{});await click('copy');assert.equal((await objs()).length,2);await p.keyboard.press('Delete');await tap(w);await click('split');o=await objs();assert.equal(o.length,12);assert.match(await p.locator('#dock').innerText(),/Đã chọn 12/)
    await path([[900,900]]);await tap(w);assert.equal(await has('rotate'),0,'stays apart');assert.equal((await objs()).length,12);await click('join');o=await objs();assert.equal(o.length,1);assert.equal(o[0].faces.length,6)
    // Kept in a file
    const dir=fs.mkdtempSync(join(os.tmpdir(),'sotoan-sketch-')),before=await objs();await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]),f=join(dir,'a.sotoan');await d.saveAs(f);await click('openTab');const [fc]=await Promise.all([p.waitForEvent('filechooser'),click('import')]);await fc.setFiles(f);await p.waitForTimeout(500);await ready();await click('p1');assert.deepEqual(await objs(),before);fs.rmSync(dir,{recursive:true})
    await done();console.log('changes ok')
  }
  const loose=async()=>{
    const {p,click,objs,at,path,line,tap,has,tool,see,done}=await open();await click('add')
    // By hand with the pen: nothing happens by itself, but the button is offered
    await click('pen');const wob=(a,b)=>path(Array.from({length:7},(_,i)=>[a[0]+(b[0]-a[0])*i/6+(i%2?1.2:-1),a[1]+(b[1]-a[1])*i/6+(i%2?-1:1.1)]))
    for(const [a,b] of [[S,A],[S,B],[S,C],[A,B],[B,C],[C,A]])await wob(off(a,3,2),off(b,-3,2))
    await click('select');await tap(mid(S,B));let o=await objs();assert.equal(o.length,6);assert.equal(await has('join'),1);await click('join');o=await objs();assert.equal(o.length,1);assert.equal(o[0].faces.length,4);assert(await has('rotate'));await see('byhand')
    // A triangle in one stroke
    await click('pen');{const T=[[600,300],[800,320],[690,480],[603,304]];await p.mouse.move(...await at(T[0]));await p.mouse.down();for(let i=1;i<4;i++)for(let k=1;k<=16;k++){await p.mouse.move(...await at([0,1].map(d=>T[i-1][d]+(T[i][d]-T[i-1][d])*k/16)));await p.waitForTimeout(7)}await p.mouse.up()}await click('select');await tap([700,310]);assert.equal(await has('join'),1);await click('join');o=await objs();assert.equal(o.length,2);assert.equal(o[1].pts.length,3);assert.equal(o[1].faces.length,0)
    // Curves, single lines and lines that close nothing are left alone
    await click('pen');await path(Array.from({length:30},(_,i)=>[850+60*Math.cos(i/4.6),150+60*Math.sin(i/4.6)]));await tool();await line([100,600],[300,600]);await line([300,600],[300,700]);await click('select');await tap([200,600]);assert.equal(await has('rotate'),0);assert.equal(await has('join'),0);await tap([910,150]);assert.equal(await has('join'),0);await see('rest');o=await objs();assert.equal(o.length,5,JSON.stringify(o.map(v=>[v.kind,v.type,v.line,v.pts.length])))
    // Lines drawn onto a ready-made solid turn with it
    await done()
    const q=await open();await q.click('add');await q.click('shapes');await q.click('three');await q.click('shape-pyr4');let g=(await q.objs())[0],v=spots(g);await q.tool();await q.line(v[4],mid(v[1],v[2]));await q.click('select');await q.tap(mid(v[4],v[1]));let r=await q.objs();assert.equal(r.length,1);assert.equal(r[0].type,'pyr4');assert.equal(r[0].wires.length,1);assert.equal(r[0].aux[0].t,.5);await q.see('preset')
    // Switched off, ends stay where the pen was
    await q.click('pen');await q.click('settings');await q.click('cat-touch');await q.click('catch');await q.p.keyboard.press('Escape');await q.tool();await q.line([650,60],[750,60]);await q.line([754,63],[850,90]);r=await q.objs();assert(Math.abs(r.at(-1).pts[0][0]-754)<1)
    await q.done();console.log('by hand ok')
  }
  const board=async()=>{
    const {p,click,objs,ready,has,tool,see,done}=await open();await click('openTab');await click('newBoard');await p.fill('#name','Khối');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()
    const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();if(b)await p.mouse.move(...b,{steps:6});await p.mouse.up()}
    await p.mouse.move(700,500);await p.mouse.wheel(400,300);await p.waitForTimeout(80);await tool()
    const s=[600,200],q=[[430,560],[760,600],[860,480]];for(const [a,b] of [[s,q[0]],[s,q[1]],[s,q[2]],[q[0],q[1]],[q[1],q[2]],[q[2],q[0]]])await drag(off(a,2,3),off(b,-4,2))
    await click('select');await drag(mid(s,q[1]));let o=await objs();assert.equal(o.length,1);assert.equal(o[0].type,'sketch');assert.equal(o[0].faces.length,4)
    await click('rotate');await drag([630,480],[700,470]);await click('done');await p.keyboard.down('Control');await p.mouse.wheel(0,300);await p.keyboard.up('Control');await p.waitForTimeout(250);await see('board')
    await p.reload();await ready();assert.equal((await objs())[0].type,'sketch');await done();console.log('board ok')
  }
  try{const all=await Promise.allSettled([pyramid(),change(),loose(),board()]),bad=all.filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed figures from lines in Edge')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
