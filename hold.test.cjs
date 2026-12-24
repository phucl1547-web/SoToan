// Tools borrowed while a key is held, and selecting by holding the pen still while writing, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:900}}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).first().click()
    const objs=async()=>{await wait(430);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const all=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();const b=all.sort((a,b)=>(b.time||b.at||0)-(a.time||a.at||0)).find(b=>b.id===document.querySelector('.tab.on').dataset.id)||all[0];return b.pages[b.index].objs})}
    // Page units to screen
    const at=async([x,y])=>{const b=await p.locator('#live').boundingBox(),free=await p.evaluate(()=>document.body.classList.contains('board')),k=free?1:b.width/1000;return [b.x+x*k,b.y+y*k]}
    const path=async(pts,up=true)=>{await p.mouse.move(...await at(pts[0]));await p.mouse.down();for(const q of pts.slice(1))await p.mouse.move(...await at(q),{steps:6});if(up)await p.mouse.up()}
    const tap=async(x,y,ms=0)=>{await p.mouse.move(...await at([x,y]));await p.mouse.down();if(ms)await wait(ms);await p.mouse.up()},pick=(x,y)=>tap(x,y,600),offered=()=>p.locator('.offer').count()
    const mode=()=>p.locator('nav button.on').getAttribute('data-c'),chosen=()=>p.locator('#dock [data-c=remove]').count()
    const is=async(m,n,why)=>{assert.equal(await mode(),m,why);assert.equal(await chosen(),n,why)}
    const cur=()=>p.evaluate(()=>document.querySelector('#stage').style.getPropertyValue('--cursor'))
    const snap=n=>shot&&p.screenshot({path:shot+n+'.png'}),done=async()=>{assert.deepEqual(errors,[]);await c.close()}
    return {p,click,objs,path,tap,pick,offered,mode,chosen,is,cur,wait,snap,at,ready,done}
  }
  const near=(a,b,m,d=1.5)=>assert(Math.abs(a-b)<d,`${m}: ${a} ≠ ${b}`)
  const keys=async()=>{
    const {p,click,objs,path,tap,mode,is,wait,at,done}=await open(),K=p.keyboard;await click('add')
    // Holding H is enough to hold the page: it follows the mouse without a button, and is let go with the key
    {
      const top=()=>p.locator('#stage').evaluate(s=>s.scrollTop),from=await at([500,500]);await p.mouse.move(...from);const was=await top(),n=(await objs()).length;await K.down('h');assert.match(await p.evaluate(()=>document.querySelector('#stage').style.getPropertyValue('--cursor')),/grabbing/);for(let i=1;i<=6;i++)await p.mouse.move(from[0],from[1]-i*20);await wait(60);const now=await top();assert(Math.abs(now-was-120)<3,`${was} ${now}`)
      for(let i=1;i<=3;i++)await p.mouse.move(from[0],from[1]-120+i*20);await wait(60);assert(Math.abs(await top()-was-60)<3,'and back');await K.up('h');assert.equal(await mode(),'pen','a tool only borrowed');await p.mouse.move(from[0],from[1]+100,{steps:4});await wait(60);assert(Math.abs(await top()-was-60)<3,'let go');assert.equal((await objs()).length,n,'and nothing is drawn')
      // With the button as before
      await K.down('h');await p.mouse.down();await p.mouse.move(from[0],from[1]+60,{steps:4});await wait(60);assert(Math.abs(await top()-was-100)<4);await p.mouse.up();await K.up('h');assert.equal(await mode(),'pen')
      // A short press takes up the hand; held again it leads, too
      await K.press('h');assert.equal(await mode(),'pan');const here=await top();await p.mouse.move(600,500);await p.mouse.move(600,450);await wait(40);assert.equal(await top(),here,'the hand alone needs the button');await K.down('h');await p.mouse.move(600,440);await p.mouse.move(600,400);await wait(60);assert((await top())>here+30);await K.up('h');assert.equal(await mode(),'pan');await K.press('b');await p.locator('#stage').evaluate((s,v)=>s.scrollTop=v,was);await wait(200)
    }
    // A short press changes the tool for good
    await K.press('e');assert.equal(await mode(),'erase');await K.press('b');assert.equal(await mode(),'pen')
    // Held, every tool goes away with its key, also when the key repeats
    for(const [k,m] of Object.entries({e:'erase',v:'select',h:'pan',l:'line',m:'marker',f:'fountain'})){
      await K.down(k);assert.equal(await mode(),m);await wait(200);await K.down(k);await wait(120);await K.down(k);assert.equal(await mode(),m);await K.up(k);assert.equal(await mode(),'pen',k)
    }
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('so-toan:pen:v1')).writer),'pen','a borrowed pen does not become the usual one')
    await path([[100,100],[300,100]]);await path([[100,200],[300,200]])
    // Used at once, it was borrowed however short
    await K.down('e');await tap(200,100);await K.up('e');assert.equal(await mode(),'pen');assert.equal((await objs()).length,1)
    // The key let go in the middle of a drag: the drag is finished first
    await K.down('l');await path([[100,300],[300,300]],false);await K.up('l');assert.equal(await mode(),'line');await p.mouse.move(...await at([400,300]));await p.mouse.up();assert.equal(await mode(),'pen')
    let all=await objs();assert.equal(all.length,2);assert(all[1].line);near(all[1].pts[1][0],400,'finished')
    // Pressed while still writing: it counts from the end of the stroke
    await path([[100,400],[300,410]],false);await K.down('e');assert.equal(await mode(),'pen');await p.mouse.up();assert.equal(await mode(),'erase');await wait(260);await K.up('e');assert.equal(await mode(),'pen');assert.equal((await objs()).length,3)
    await path([[100,450],[300,460]],false);await K.down('e');await K.up('e');await p.mouse.up();assert.equal(await mode(),'pen')
    // One key rolling over into the next
    await K.down('e');await K.down('m');await K.up('e');assert.equal(await mode(),'marker');await wait(300);await K.up('m');assert.equal(await mode(),'pen')
    await K.down('e');await K.down('m');await K.up('e');await K.up('m');assert.equal(await mode(),'marker');await K.press('b')
    // Looking around with the hand keeps the selection
    await K.press('v');await tap(200,200);await is('select',1);await K.down('h');await wait(300);await is('pan',1);await K.up('h');await is('select',1)
    // Chosen while V is held, it stays chosen when the key is let go, with the pen back in the hand
    await K.press('b');await K.down('v');await path([[80,185],[320,185],[320,215],[80,215],[80,187]]);await is('select',1);await K.up('v');await is('pen',1,'kept');let b4=await objs()
    await path([[200,200],[220,240]]);let af=await objs();const went=af.filter((o,i)=>Math.abs(o.pts[0][1]-b4[i].pts[0][1]-40)<1.5&&Math.abs(o.pts[0][0]-b4[i].pts[0][0]-20)<1.5);assert.equal(went.length,1,'moved with the pen in the hand');await is('pen',1)
    await tap(200,240);await is('pen',1,'a press on it changes nothing');await K.down('h');await wait(300);await is('pan',1);await K.up('h');await is('pen',1)
    await tap(700,600);await is('pen',0);assert.equal((await objs()).length,b4.length,'no dot');await K.press('Control+z')
    await K.down('v');await path([[80,185],[320,185],[320,215],[80,215],[80,187]]);await wait(200);await K.up('v');await is('pen',1);await path([[500,600],[600,640]]);await is('pen',0);assert.equal((await objs()).length,b4.length+1,'writing beside it writes at once');await K.press('Control+z')
    // Let go in the middle of the loop, and from the eraser, which cannot hold a selection
    await K.down('v');await path([[80,185],[320,185],[320,215]],false);await K.up('v');await p.mouse.move(...await at([80,215]));await p.mouse.move(...await at([80,187]));await p.mouse.up();await is('pen',1)
    await K.press('e');await K.down('v');await tap(200,200);await wait(300);await K.up('v');await is('select',1);await K.press('b')
    // Choosing another tool meanwhile wins, and a window that loses the keyboard gives the tool back
    await K.down('e');await wait(300);await click('marker');await K.up('e');assert.equal(await mode(),'marker')
    await K.press('b');await K.down('e');await p.evaluate(()=>window.onblur());assert.equal(await mode(),'pen');await K.up('e');assert.equal(await mode(),'pen')
    // Undo works while the key is down
    const n=(await objs()).length;await K.down('e');await tap(200,200);assert.equal((await objs()).length,n-1);await K.press('Control+z');assert.equal((await objs()).length,n);assert.equal(await mode(),'erase');await K.up('e');assert.equal(await mode(),'pen')
    await done();console.log('keys ok')
  }
  const taps=async()=>{
    const {p,click,objs,path,tap,pick,offered,is,cur,wait,snap,at,done}=await open(),K=p.keyboard;await click('add')
    await path([[100,100],[300,100]]);await path([[100,160],[300,160]]);await wait(550);const first=await objs()
    // Quick: a dot. Half a second: a frame, and letting go selects. Over two seconds: a dot again
    await tap(200,100);await is('pen',0);assert.equal((await objs()).length,3,'a quick press is a dot');await K.press('Control+z')
    await p.mouse.move(...await at([200,100]));await p.mouse.down();await wait(200);assert.equal(await offered(),0,'too early');await wait(350);assert.equal(await offered(),1);await snap('-offer')
    const f=await p.locator('.offer').boundingBox(),[fx,fy]=await at([100,100]),[gx]=await at([300,100]);assert(f.x<fx&&f.x>fx-12&&f.x+f.width>gx&&f.x+f.width<gx+12&&f.y<fy&&f.y+f.height>fy,'frame round the stroke '+JSON.stringify(f))
    await p.mouse.up();await is('pen',1,'selected, and the pen stays');assert.equal(await offered(),0);assert.equal(await cur(),'move');assert.deepEqual(await objs(),first);await K.press('Escape')
    // (with the colour wheel off, which otherwise opens there, see wheel.test.cjs)
    await click('settings');await click('cat-touch');await click('dialing');await K.press('Escape');await tap(200,100,2300);await is('pen',0);assert.equal((await objs()).length,3,'held on: ink');await K.press('Control+z')
    // Moving off writes, also after the frame has shown, and also after two seconds
    for(const ms of [550,2300]){await p.mouse.move(...await at([200,100]));await p.mouse.down();await wait(ms);await p.mouse.move(...await at([260,220]),{steps:8});assert.equal(await offered(),0);await p.mouse.up();await is('pen',0);const l=await objs();assert.equal(l.length,3,'writes '+ms);assert(l[2].pts.length>4);near(l[2].pts[0][0],200,'from where it began');await K.press('Control+z')}
    assert.deepEqual(await objs(),first)
    await pick(200,100);await snap('-tap');await path([[200,100],[260,140]]);let all=await objs();near(all[0].pts[0][0]-first[0].pts[0][0],60,'moved x');near(all[0].pts[0][1]-first[0].pts[0][1],40,'moved y');assert.equal(all.length,2);await is('pen',1)
    // Turned by the arrow in the corner
    const x=all[0].pts.map(q=>q[0]),y=all[0].pts.map(q=>q[1]),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),k=1000/(await p.locator('#live').boundingBox()).width
    await path([[r+4+11*k,t-4-11*k],[(l+r)/2+8,t+130]]);all=await objs();assert(Math.abs(all[0].pts.at(-1)[1]-all[0].pts[0][1])>150,'turned');await is('pen',1)
    await K.press('Control+z');await K.press('Control+z');assert.deepEqual(await objs(),first);await is('pen',0)
    // A tap beside it only lets go; the next stroke is writing again
    await pick(200,100);await tap(600,500);await is('pen',0);assert.deepEqual(await objs(),first,'no dot left');assert.notEqual(await cur(),'move');await tap(600,500);assert.equal((await objs()).length,3,'then a dot is a dot');await K.press('Control+z')
    // Writing can go on from the press that lets go
    await pick(200,100);await path([[500,400],[600,420]]);await is('pen',0);assert.equal((await objs()).length,3);await K.press('Control+z')
    // From one thing to another
    await pick(200,100);await pick(200,160);await is('pen',1);await path([[200,160],[200,260]]);all=await objs();assert.deepEqual(all[0],first[0]);near(all[1].pts[0][1]-first[1].pts[0][1],100,'the other one');await K.press('Control+z')
    // Held beside the ink there is nothing to select; the dot of an i may touch its stem
    const n=(await objs()).length;await pick(200,125);await is('pen',0);assert.equal((await objs()).length,n+1,'beside')
    await path([[400,300],[400,360]]);await tap(400,300);await is('pen',0);assert.equal((await objs()).length,n+3,'dot of an i')
    // What the bar and the keys do to it leaves the pen in the hand
    await pick(200,160);await click('copy');await is('pen',1);assert.equal((await objs()).length,n+4);await K.press('Delete');await is('pen',0);assert.equal((await objs()).length,n+3)
    await pick(200,160);await K.press('Escape');await is('pen',0);await pick(200,160);await click('done');await is('pen',0)
    for(const m of ['marker','fountain','line']){await click(m);if(m==='line')await K.press('Escape'),await K.press('l');await wait(30);await pick(200,160);await is(m,1);await K.press('Escape');await is(m,0)}
    // The other tools are as they were, and it can be turned off
    await click('laser');await pick(200,160);await is('laser',0);await click('pen');await click('settings');await click('cat-touch');await snap('-menu');await click('tapping');await K.press('Escape');const m=(await objs()).length;await pick(200,160);await is('pen',0);assert.equal((await objs()).length,m+1)
    await p.reload();await p.waitForTimeout(600);await pick(250,160);await is('pen',0,'remembered');await done();console.log('taps ok')
  }
  // If wanted, the selection tool gives the pen back as soon as something is chosen
  const after=async()=>{
    const {p,click,objs,path,tap,is,wait,done}=await open(),K=p.keyboard,loop=y=>[[80,y-15],[320,y-15],[320,y+15],[80,y+15],[80,y-13]];await click('add')
    await path([[100,200],[300,200]]);await path([[100,300],[300,300]]);await K.press('v');await path(loop(200));await is('select',1,'off at first');await K.press('Escape')
    await K.press('v');await click('penAfter');await path(loop(500));await is('select',0,'nothing chosen: the tool stays');await path(loop(200));await is('pen',1,'chosen')
    const was=await objs();await path([[200,200],[220,240]]);let now=await objs();near(now[0].pts[0][1]-was[0].pts[0][1],40,'still moved');await is('pen',1)
    await path([[500,600],[600,640]]);await is('pen',0);assert.equal((await objs()).length,3,'and writing goes on beside it')
    await click('fountain');await K.press('v');await tap(200,300);await is('fountain',1,'the pen used last, after a tap too');await K.press('Escape')
    // Held with its key it goes back by itself, as before
    await click('marker');await K.down('v');await wait(300);await path(loop(300));await is('select',1);await K.up('v');await is('marker',1);await K.press('Escape')
    await p.reload();await wait(600);await K.press('v');await tap(200,300);await is('fountain',1,'remembered');await done();console.log('after ok')
  }
  const kinds=async()=>{
    const {p,click,objs,path,tap,pick,offered,is,cur,wait,snap,at,done}=await open(),K=p.keyboard;await click('add')
    // Typed words, a solid, a filled shape, a drawn triangle, a picture
    await click('text');await p.locator('#body textarea').fill('Tam giác ABC');await p.click('#ok');let o=(await objs()).at(-1);await click('pen')
    const mid=()=>[o.x+o.w/2,o.y+o.h/2],drag=async(why,from=mid())=>{await pick(...from);await is('pen',1,why);await path([from,[from[0]+30,from[1]+50]]);const now=(await objs()).at(-1);near(now.x-o.x,30,why);near(now.y-o.y,50,why);assert.equal((await objs()).length,count);await is('pen',1,why);await tap(960,60);await is('pen',0,why)}
    let count=(await objs()).length;await drag('text')
    await click('shapes');await click('shape-pyr4');o=(await objs()).at(-1);await click('pen');count=(await objs()).length;await pick(...mid());await is('pen',1);await snap('-solid')
    // A corner is pulled, and the solid turns in space, all with the pen in the hand
    const {mesh}=await import(pathToFileURL(resolve('src/geo.js')).href),v=mesh(o).points[4],tip=[o.x+v[0],o.y+v[1]];await p.mouse.move(...await at(tip));assert.equal(await cur(),'pointer');await path([tip,[tip[0]+20,tip[1]-15]]);let now=(await objs()).at(-1);assert.notDeepEqual(now.pts[4],o.pts[4]);await is('pen',1)
    await click('rotate');await path([[now.x+now.w/2,now.y+now.h/2],[now.x+now.w/2+60,now.y+now.h/2]]);assert.notEqual((await objs()).at(-1).yaw,now.yaw);await is('pen',1)
    // Building on it, too
    await click('construct');await click('aux-mid');now=(await objs()).at(-1);const q=mesh(now).points;for(const i of [4,0])await tap(now.x+q[i][0],now.y+q[i][1]);assert.equal((await objs()).at(-1).aux.length,1);await is('pen',1);await K.press('Delete')
    // Next to a solid, though within its frame, and inside an empty figure one still writes; their lines select
    for(const [k,body] of [['shape-pyr4',1],['shape-sphere',1],['shape-cylinder',1],['shape-tri',0],['shape-circle',0]]){
      await click('shapes');await click(k==='shape-tri'||k==='shape-circle'?'two':'three');await click(k);o=(await objs()).at(-1);await click('pen');let n=(await objs()).length
      await pick(o.x+8,o.y+8);await is('pen',0,k+' corner of the frame');assert.equal((await objs()).length,++n);await K.press('Control+z')
      await pick(...mid());await is('pen',body,k+' middle');if(!body){await K.press('Control+z');const e=k==='shape-circle'?[o.x+o.w*.925,o.y+o.h/2]:(q=>[o.x+(q[0][0]+q[1][0])/2,o.y+(q[0][1]+q[1][1])/2])(mesh(o).points);await pick(...e);await is('pen',1,k+' line')}
      await K.press('Delete')
    }
    // A picture
    await p.evaluate(async()=>{const c=new OffscreenCanvas(200,150),x=c.getContext('2d');x.fillStyle='#c84';x.fillRect(0,0,200,150);const d=new DataTransfer();d.items.add(new File([await c.convertToBlob()],'a.png',{type:'image/png'}));document.onpaste({clipboardData:d,preventDefault(){}})});await wait(500)
    o=(await objs()).at(-1);assert.equal(o.kind,'image');await click('pen');count=(await objs()).length;await drag('picture')
    await done();console.log('kinds ok')
  }
  const figures=async()=>{
    const {p,click,objs,path,tap,pick,offered,is,wait,snap,done}=await open(),K=p.keyboard;await click('add');await click('line')
    const fill=await p.locator('#pop [data-c^=fig-]').evaluateAll(l=>l.map(b=>b.dataset.c).filter(k=>/(tri|rect|square|circle)/.test(k)&&!/^fig-(tri|rect|square|circle)$/.test(k))[0]);await click(fill)
    await path([[200,200],[320,320]]);let o=(await objs()).at(-1);assert(o.fill,'filled '+fill)
    // Drawn, then moved at once, without leaving the shape tool
    await pick(260,280);await is('line',1);await path([[260,280],[300,300]]);let n=(await objs()).at(-1);near(n.x-o.x,40,'filled x');await tap(800,700);await is('line',0);assert.equal((await objs()).length,1)
    await K.press('b');await pick(300,300);await is('pen',1);await snap('-filled');await tap(800,700)
    // Three lines drawn by hand become a triangle, as with the selection tool
    await click('line');await click('fig-line');for(const s of [[[500,300],[600,450]],[[600,450],[420,450]],[[420,450],[500,300]]])await path(s);await K.press('b');await pick(510,450);await is('pen',1);assert.equal((await objs()).length,2);assert.equal((await objs()).at(-1).type,'sketch')
    await done();console.log('figures ok')
  }
  const board=async()=>{
    const {p,click,objs,path,tap,pick,offered,is,wait,ready,at,done}=await open(),K=p.keyboard
    await click('openTab');await click('newBoard');await p.click('#ok');await wait(500);await ready()
    await path([[300,300],[500,300]]);await pick(400,300);await is('pen',1);const a=await objs();assert.equal(a.length,1);await path([[400,300],[400,420]]);const b=await objs();assert.equal(b.length,1);assert.notDeepEqual(b,a);await tap(700,600);await is('pen',0);assert.equal((await objs()).length,1)
    await p.mouse.move(...await at([400,500]));await K.down('h');await path([[400,500],[500,600]]);await K.up('h');await is('pen',0);await pick(500,520);await is('pen',1,'after moving the view');await done();console.log('board ok')
  }
  // A pen, a finger and the eraser end of the pen
  const pens=async()=>{
    const {p,click,objs,is,path,wait,done}=await open();await click('add');await path([[100,100],[300,100]]);await wait(550)
    const fire=(type,x,y,o={})=>p.evaluate(([type,x,y,o])=>{const s=document.querySelector('#stage'),l=document.querySelector('#live'),r=l.getBoundingClientRect(),k=r.width/1000;s.setPointerCapture=()=>{};l.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,pointerType:'pen',pressure:.5,button:type==='pointermove'?-1:0,buttons:1,clientX:r.left+x*k,clientY:r.top+y*k,...o}))},[type,x,y,o])
    await fire('pointerdown',200,100);for(let i=0;i<12;i++){await fire('pointermove',200+i%3,100+i%2);await wait(50)}await fire('pointerup',201,101);await is('pen',1,'a pen that trembles a little');assert.equal((await objs()).length,1)
    // The other end of the pen erases and does not take the pen away
    await fire('pointerdown',500,500,{button:5,buttons:32});await fire('pointerup',500,500);await is('pen',0);await wait(300)
    // A short mark across the ink is a mark, however quick
    await fire('pointerdown',200,96);await fire('pointermove',203,102);await fire('pointermove',206,108);await fire('pointerup',206,108);await is('pen',0);assert.equal((await objs()).length,2)
    await done();console.log('pens ok')
  }
  try{const bad=(await Promise.allSettled([keys(),taps(),after(),kinds(),figures(),board(),pens()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed borrowed tools and selecting while writing')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
