// The tools in the hand: their pointers, how the laser fades, highlights that meet, and waving to have the pen back
const {test,assert}=require('../lib/app.cjs')
test('the eraser in the pencil case is rubber for paper and felt for a board',async({p,run,wait})=>{
  const felt=async()=>(await p.locator('#float [data-c=erase] .thing').innerHTML()).includes('#c98d4f')
  await wait(500);await run('plain');await run('cat-bar');await p.click('#setup [data-kind=case]');await run('setupClose');assert(!await felt(),'paper')
  await run('newBoard');await p.click('#ok');await wait(700);assert(await felt(),'board');await run('erase');await wait(400);await p.reload();await wait(900);assert(await felt(),'after opening again')
  await p.locator('.tab').first().click();await wait(700);assert(!await felt(),'paper again');
})
test('waving in the air takes the pen again',{width:1280,height:820},async({p,run,wait,ready})=>{
  const {mouse:M,keyboard:K}=p
  const is=async(m,why)=>assert.equal(await p.evaluate(()=>[...document.querySelectorAll('nav [data-c].on')].map(b=>b.dataset.c).join()),m,why)
  // To and fro by `far` px, each way in about `ms`
  const wave=async({far=220,ms=60,ways=6,up=false}={})=>{await wait(300);await M.move(500,400);for(let i=0;i<ways;i++){const t=Date.now(),d=i%2?0:far;for(let k=1;k<=4;k++){const v=i%2?far*(1-k/4):d*k/4;await M.move(500+(up?0:v),400+(up?v:0));await wait(Math.max(0,ms*k/4-(Date.now()-t)))}}await wait(80)}
  await run('pen')
  for(const m of ['pan','select','erase','marker']){await run(m);await is(m);await wave({up:m==='erase'});await is('pen',m+' waved')}
  // The pen that was used last
  await run('fountain');await wave();await is('fountain','a pen stays');await run('erase');await wave();await is('fountain');await run('pen')
  // Not by crossing over once, slowly, in small movements, or with something held
  await run('select');await wave({ways:2});await is('select','there and back');await wave({ms:420,ways:5});await is('select','slowly');await wave({far:40,ways:12});await is('select','small')
  await run('pan');await M.move(500,400);await M.down();await wave();await M.up();await is('pan','pressed');await K.down('Shift');await wave();await K.up('Shift');await is('pan','key held')
  await run('pen');await K.down('h');await wait(20);await wave();await is('pan','H is held');await K.up('h');await is('pen')
  // Off, and still off the next time
  await run('cat-touch');await p.locator('#setup [data-c=waveBack]').click();await K.press('Escape');await run('select');await wave();await is('select','off');await wait(300);await p.reload();await ready();await run('select');await wave();await is('select','off after opening again')
})
test('highlights merge where they meet, or get darker',{height:900,reducedMotion:'reduce'},async({p,click,wait})=>{
  await click('add');await wait(200)
  const line=async(x,y,u,v,up=true)=>{const b=await p.locator('#stage').boundingBox();await p.mouse.move(b.x+x,b.y+y);await p.mouse.down();await p.mouse.move(b.x+u,b.y+v,{steps:6});if(up)await p.mouse.up();await wait(80)}
  // As seen on the screen, both canvases together
  const seen=async(x,y)=>{const b=await p.locator('#stage').boundingBox(),s=(await p.screenshot({clip:{x:b.x+x-1,y:b.y+y-1,width:3,height:3}})).toString('base64');return p.evaluate(async s=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(3,3).getContext('2d');c.drawImage(im,0,0);return [...c.getImageData(1,1,1,1).data].slice(0,3)},s)}
  const close=(a,b,m,d=4)=>assert(a.every((v,i)=>Math.abs(v-b[i])<=d),`${m}: ${a} ≠ ${b}`),sum=a=>a[0]+a[1]+a[2]
  const cross=async(X,Y,merge,dark)=>{
    await line(X,Y,X+200,Y);const once=await seen(X+50,Y);await line(X+100,Y-60,X+100,Y+60,false);const live=await seen(X+100,Y);await p.mouse.up();await wait(150);const twice=await seen(X+100,Y)
    if(merge){close(live,once,'while drawing');close(twice,once,'afterwards')}else assert(dark?sum(twice)>sum(once)+12:sum(twice)<sum(once)-12,`adds up: ${once} ${twice}`)
  }
  await click('marker');await cross(200,150,true);const plain=await seen(230,150);await click('merging');await cross(200,320,false);close(await seen(230,320),plain,'a single one looks the same')
  // What was drawn before keeps its look, and the choice is kept
  close(await seen(300,150),plain,'still merged');await p.reload();await wait(700);await click('marker');assert(!await p.locator('[data-c=merging]').evaluate(b=>b.classList.contains('on')));await click('merging')
  // Dark ink below stays as dark
  await click('pen');await line(200,460,400,460);const ink=await seen(300,460);await click('marker');await line(300,420,300,500);close(await seen(300,460),ink,'ink')
  // On the green board
  await click('openTab');await click('newBoard');await p.selectOption('#face','green').catch(()=>{});await p.click('#ok');await wait(500);await click('marker');await cross(300,300,true,true);await click('merging');await cross(300,500,false,true)
})
// The pointer looks like the tool, in the colour of the ink, and touches the paper exactly where the ink comes out
test('pointers',async({p,click,ready})=>{
  // What the browser shows over the paper, and its picture
  const over=()=>p.evaluate(()=>{let e=document.elementFromPoint(700,450);return getComputedStyle(e).cursor})
  const look=async()=>{
    const v=await over(),m=/^url\("(data:image\/svg[^"]+)"\) (\d+) (\d+), crosshair$/.exec(v);assert(m,'a picture: '+v.slice(0,60))
    const {w,h,d}=await p.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return {w:i.width,h:i.height,d:[...g.getImageData(0,0,i.width,i.height).data]}},m[1])
    const x=+m[2],y=+m[3],at=(u,v)=>d.slice((v*w+u)*4,(v*w+u)*4+4),like=(hex,by=36)=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&c.every((v,k)=>Math.abs(v-d[i+k])<by))n++;return n}
    return {v,w,h,x,y,at,like}
  }
  // The pen is there from the start, before any button is pressed
  let c=await look();assert.deepEqual([c.w,c.h],[32,32],'larger pictures are not shown near the edge of the window');assert(c.like('#183750')>60)
  const tip=q=>{assert(q.at(q.x,q.y)[3]>90,'ink comes out of the tip');for(let u=0;u<32;u++)for(let v=0;v<32;v++)if(q.at(u,v)[3]>40)assert(u>=q.x-2&&v<=q.y+2,`nothing below or left of the tip (${u},${v})`)};tip(c)
  await click('#dc473e');c=await look();assert(c.like('#dc473e')>60,'colour of the ink');tip(c);await p.locator('#paint').evaluate(e=>{e.value='#00aa55';e.dispatchEvent(new Event('change'))});assert((await look()).like('#00aa55')>60);await click('line');await click('fig-line');assert((await look()).like('#00aa55')>60)
  const seen=new Set([(await look()).v]);await click('fountain');c=await look();tip(c);assert(c.like('#f5c451')>12&&c.like('#00aa55')>50);seen.add(c.v);await click('marker');c=await look();assert(c.like('#ffda40')>30);seen.add(c.v)
  await click('erase');seen.add((await look()).v);await click('rub-trim');seen.add((await look()).v);await click('rub-part');c=await look();assert(Math.abs(c.w-27)<2&&Math.abs(c.x-c.w/2)<1.1);await p.locator('#wipe').evaluate(e=>{e.value=30;e.dispatchEvent(new Event('input'))});assert((await look()).w>60);seen.add((await look()).v)
  await click('laser');c=await look();assert(c.like('#fb354b')>20);assert.deepEqual([c.x,c.y],[16,16]);seen.add(c.v);assert.equal(seen.size,7,'every tool has its own')
  await click('select');assert.equal(await over(),'default');await click('pan');assert.equal(await over(),'grab')
  // Ink under the tip, on a page and on a board, and after a restart
  await click('pen');await click('openTab');await click('newBoard');await p.fill('#name','B');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board')&&!document.querySelector('dialog').open);await ready();tip(await look())
  await p.mouse.move(600,400);await p.mouse.down();await p.mouse.move(700,450,{steps:8});await p.mouse.up();assert(await p.evaluate(()=>{const c=document.querySelector('#sheet'),r=c.getBoundingClientRect(),k=c.width/r.width,d=c.getContext('2d').getImageData(Math.round((700-r.left)*k)-1,Math.round((450-r.top)*k)-1,3,3).data;return d[0]<90&&d[1]>120}))
  await p.reload();await ready();assert((await look()).like('#00aa55')>60);
})
// ---- The laser fades away instead of vanishing
async function laser({p,click,ready},board){
  if(board){await click('openTab');await click('newBoard');await p.fill('#name','Laser');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()}else await click('add')
  await ready();await click('laser')
  const o=await p.locator('#live').boundingBox(),path=async(pts,up=true)=>{await p.mouse.move(o.x+pts[0][0],o.y+pts[0][1]);await p.mouse.down();for(const [x,y] of pts.slice(1))await p.mouse.move(o.x+x,o.y+y,{steps:8});if(up)await p.mouse.up()}
  // Freeze the fades at a moment, so that checks do not depend on how busy the computer is
  const glows=t=>p.evaluate(t=>[...document.querySelectorAll('.glow')].map(e=>{const [a]=e.getAnimations(),was=a.playState,s=a.playState==='paused'?a.currentTime:null;if(t!==undefined){a.pause();a.currentTime=t}const r=e.getBoundingClientRect();return {o:+getComputedStyle(e).opacity,state:was,at:s,x:r.x,y:r.y,w:r.width,h:r.height}}),t)
  const play=()=>p.evaluate(()=>document.querySelectorAll('.glow').forEach(e=>e.getAnimations()[0].play()))
  const red=()=>p.evaluate(()=>{const c=document.querySelector('#live'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>60)n++;return n})
  return {p,o,click,path,glows,play,red,ready}
}
for(const fast of [false,true])test('the laser fades'+(fast?' with low latency':''),{height:900,...fast&&{prepare:()=>localStorage.setItem('so-toan:pen:v1',JSON.stringify({fast:true}))}},async t=>{
  const {p,o,click,path,glows,play,red,ready}=await laser(t),line=[[200,200],[320,260],[450,190]]
  // One stroke: full strength first, weaker and weaker, then gone
  await path(line);await p.waitForTimeout(60);let g=await glows(0);assert.equal(g.length,1);assert.equal(g[0].o,1);assert.equal(await red(),0,'the wet stroke has moved over')
  assert(g[0].x<o.x+199&&g[0].x+g[0].w>o.x+451&&g[0].y<o.y+190&&g[0].y+g[0].h>o.y+258,'in the same place')
  const look=async n=>p.screenshot({clip:{x:o.x+180,y:o.y+170,width:290,height:110}})
  const steps=[];for(const t of [400,800,1050,1300,1550]){steps.push((await glows(t))[0].o);if(!fast)await look(t)}
  assert.equal(steps[0],1);for(let i=1;i<5;i++)assert(steps[i]<steps[i-1]-.02,'fades '+steps);assert(steps[4]<.05)
  await play();await p.waitForFunction(()=>!document.querySelector('.glow'));await ready()
  // Strokes of one word wait for each other, then go together
  await path([[200,400],[260,480]]);await path([[260,400],[200,480]],false);g=await glows();assert.equal(g.length,1);assert.equal(g[0].state,'paused');assert(g[0].at<500);await p.waitForTimeout(700);assert.equal((await glows())[0].o,1);await p.mouse.up();await p.waitForTimeout(40);g=await glows();assert.equal(g.length,2);assert(g.every(v=>v.state==='running'))
  // A stroke that is already fading goes on fading
  await glows(900);await play();await path([[600,400],[700,400]],false);await p.waitForTimeout(150);g=await glows();assert(g.every(v=>v.state==='running'&&v.o<.9)||g.length===0);await p.mouse.up();await p.waitForFunction(()=>!document.querySelector('.glow'))
  // Writing with the pen meanwhile is not disturbed, and follows the paper when it scrolls
  await path(line);await glows(700);const y=(await glows())[0].y;await click('pen');await path([[200,320],[400,330]]);await p.mouse.wheel(0,120);await p.waitForTimeout(120);g=await glows();assert.equal(g.length,1);assert(Math.abs(g[0].y-y+120)<2,'scrolls along');await play();await p.waitForFunction(()=>!document.querySelector('.glow'))
  // Nothing of it is kept
  await p.waitForTimeout(430);await ready();const n=await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),[b]=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return b.pages[b.index].objs.length});assert.equal(n,1);
})
test('the laser follows the camera of a board',{height:900},async t=>{
  const {p,o,click,path,glows,play}=await laser(t,true)
  await path([[400,300],[600,380]]);const [a]=await glows(700);assert(a.x<o.x+400&&a.x+a.w>o.x+600)
  await p.mouse.move(700,500);await p.mouse.wheel(60,140);await p.waitForTimeout(120);let [b]=await glows();assert(Math.abs(b.x-a.x+60)<2&&Math.abs(b.y-a.y+140)<2,'follows the camera')
  await p.keyboard.down('Control');await p.mouse.wheel(0,-200);await p.keyboard.up('Control');await p.waitForTimeout(200);const [c]=await glows(),k=c.w/b.w;assert(k>1.3);assert(Math.abs((c.x-700)-(b.x-700)*k)<3&&Math.abs((c.y-500)-(b.y-500)*k)<3,'zooms with it')
  // Another book takes it away
  await click('openTab');await click('newBoard');await p.fill('#name','Khác');await p.click('#ok');await p.waitForFunction(()=>!document.querySelector('.glow'));
})
test('the bars at the bottom of the full view never lie over each other',{width:1280,height:760,wait:500},async({p,run,drag,choose,wait})=>{
  const {pdf}=require('../lib/app.cjs')
  const look=()=>p.evaluate(()=>{const r=q=>{const e=document.querySelector(q);return e?.getClientRects().length?e.getBoundingClientRect():null},d=r('#dock'),z=r('#zoom'),w=document.body.classList.contains('reading')?r('#writing'):{left:0,right:innerWidth}
    return !z?'no zoom bar':z.right>innerWidth||z.left<w.left?'zoom bar outside':!d?'':d.left<w.left-1||d.right>w.right+1?'panel outside':d.left<z.right&&z.left<d.right&&d.top<z.bottom&&z.top<d.bottom?'over each other':''})
  const top=()=>p.evaluate(()=>document.querySelector('#zoom').getBoundingClientRect().top)
  const widths=async(name,tools=['pen','marker','erase','line','pan'])=>{for(const w of [1500,1280,1100,1000,920,850,760,420]){await p.setViewportSize({width:w,height:760});await wait(60);const tops=new Set();for(const t of tools){if(t)await run(t);await wait(40);assert.equal(await look(),'',`${name}, ${w} wide, ${t}`);tops.add(await top())}assert.equal(tops.size,1,'the zoom bar stays when the tool changes')}await p.setViewportSize({width:1280,height:760});await wait(100)}
  // Nothing of the eraser's panel is cut off
  await run('erase');for(const w of [1500,1280,1100]){await p.setViewportSize({width:w,height:760});await wait(100);assert(await p.evaluate(()=>{const d=document.querySelector('#dock');return d.scrollWidth<=d.clientWidth+1}),'cut off, '+w)}
  await widths('pages');await run('sidebar');await widths('without the list');await run('sidebar')
  // Zooming does not push the panel about
  await run('pen');const x=async()=>(await p.locator('#dock').boundingBox()).x,x0=await x();await p.click('#zoom [data-c=minus]');await wait(400);assert.equal(await x(),x0)
  await drag([400,300],[520,340]);await run('select');await drag([360,260],[360,400],[600,400],[600,260],[360,260]);await wait(300);assert(await p.locator('#dock [data-c=remove]').count(),'selected');await widths('something selected',[''])
  await p.keyboard.press('Escape');await choose('besidePdf','a.pdf',await pdf(3));await p.locator('.slide canvas').first().waitFor();await wait(500);for(const w of [1500,1280,1000,850]){await p.setViewportSize({width:w,height:760});await wait(120);await run('pen');await wait(60);assert.equal(await look(),'','beside a PDF, '+w)}
})
test('the shelf finds a book by its name, with or without the marks',{},async({p,run,wait,ready})=>{
  const names=()=>p.locator('#shelf .item:not(.add) .tag b').allInnerTexts()
  for(const n of ['Đạo hàm','Tích phân','Hình học','Xác suất','Đại số','Số phức','Đạo đức'].map(n=>n+' 12')){await run('bk-new');await p.waitForSelector('#name');await p.fill('#name',n);await p.click('#ok');await p.waitForSelector('dialog',{state:'hidden'});await ready()}
  await run('shelf');await p.waitForSelector('.seek input');assert.equal((await names()).length,8)
  await p.keyboard.press('ControlOrMeta+f');await p.keyboard.type('dao');assert.deepEqual((await names()).sort(),['Đạo hàm 12','Đạo đức 12']);assert.equal(await p.locator('.crumbs>small').innerText(),'2 quyển')
  await p.keyboard.type('zz');assert.match(await p.locator('.grid2').innerText(),/Không có quyển nào/)
  // Escape empties the search first, and leads back to the paper after that
  await p.keyboard.press('Escape');assert.equal((await names()).length,8);assert(await p.locator('#shelf').isVisible())
  await p.keyboard.type('hinh 12');await p.keyboard.press('Enter');await p.waitForSelector('#shelf',{state:'hidden'});assert.equal(await p.locator('.tab.on').innerText(),'Hình học 12')
})
test('at the top of a page, the paper stays there when the window changes',{width:1200,height:800},async({p,wait})=>{
  const top=()=>p.evaluate(()=>document.querySelector('#stage').scrollTop)
  assert.equal(await top(),0);for(const [width,height] of [[760,700],[1200,800],[1000,500],[1200,800]]){await p.setViewportSize({width,height});await wait(350);assert.equal(await top(),0,'at '+width)}
})
test('a deleted book is kept for a month, and only then taken from the disk',{},async({p,run,wait,ready,books})=>{
  for(const n of ['Cũ','Gần đây','Còn dùng']){await run('bk-new');await p.waitForSelector('#name');await p.fill('#name',n);await p.click('#ok');await p.waitForSelector('dialog',{state:'hidden'});await ready()}
  await run('shelf');for(const n of ['Cũ','Gần đây']){const it=p.locator('#shelf .item',{hasText:n}).first();await it.hover();await it.locator('.more').click();await p.locator('#pop [data-c^=bk-drop]').click();await p.waitForFunction(n=>![...document.querySelectorAll('#shelf .tag b')].some(b=>b.textContent===n),n)}
  const titles=async()=>(await books()).filter(b=>b.pages).map(b=>b.title).sort(),all=await titles();assert(all.includes('Cũ')&&all.includes('Gần đây'),'still on the disk')
  await p.evaluate(async()=>{const get=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),db=await get(indexedDB.open('SoToanOffline')),s=db.transaction('info','readwrite').objectStore('info');for(const b of await get(s.getAll()))if(b.gone)s.put({...b,gone:Date.now()-(b.title==='Cũ'?31:29)*864e5},b.id);await new Promise(r=>s.transaction.oncomplete=r);db.close()})
  await p.reload();await ready();await wait(10500);assert.deepEqual(await titles(),all.filter(t=>t!=='Cũ'));await run('shelf');await run('bk-gone');assert.match(await p.locator('.goneList').innerText(),/Gần đây[^]*Còn 1 ngày/)
})
test('memory is given back when nobody moves',{prepare:()=>{window.tidied=0;window.sotoanMac={tidy(){tidied++}}},deviceScaleFactor:2,wait:300},async({p,run,drag,wait})=>{
  const look=()=>p.evaluate(()=>{const l=document.querySelector('#live'),s=document.querySelector('#sheet'),a=l.getBoundingClientRect(),b=s.getBoundingClientRect();return {w:l.width,want:s.width,off:Math.max(...['x','y','width','height'].map(k=>Math.abs(a[k]-b[k])))}})
  for(const kind of ['page','board']){
    if(kind==='board'){await run('newBoard');if(await p.locator('dialog[open] #ok').count())await p.click('#ok');await wait(600)}
    await run('pen');await drag([420,300],[560,330],[600,300]);await wait(3400);let l=await look();assert.equal(l.w,1,kind+': the upper canvas is put away');assert(l.off<.01,'and still lies over the paper '+l.off)
    // It is there at once when something is selected, and the ink that is selected is on it
    await run('select');await drag([380,250],[660,250],[660,380],[380,380],[380,250]);await wait(150);l=await look();assert.equal(l.w,l.want,kind+': as large as the paper');assert(l.off<.01)
    assert(await p.evaluate(()=>{const c=document.querySelector('#live');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>200)}),kind+': something is drawn on it')
    await p.keyboard.press('Escape');await run('pen')
  }
  // Told once after every movement, and then nothing goes on
  await p.mouse.move(500,400);await wait(4200);const n=await p.evaluate(()=>tidied);assert(n>0);await wait(4500);assert.equal(await p.evaluate(()=>tidied),n,'quiet')
})
