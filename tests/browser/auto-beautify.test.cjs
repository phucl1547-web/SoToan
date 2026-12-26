// Handwriting that is tidied by itself once the pen has rested, in Edge: when it happens, when it must not, and how the strokes
// as they were written come back. What is taken for a word is tests/unit/auto-beautify.test.mjs.
const {test,assert}=require('../lib/app.cjs')
// Switched on before the app starts, with an eye on the thread: how often it was started, and answers that can be held back
const eye=({neat=true,neatLevel='natural',fast=false,broken=false,fresh=false,mute=0})=>{
  if(!fresh&&!localStorage.getItem('so-toan:pen:v1'))localStorage.setItem('so-toan:pen:v1',JSON.stringify({neat,neatLevel,fast}))
  const eye=window.eye={began:0,sent:0,got:0,used:0,hold:false,held:[],release(){this.hold=false;for(const f of this.held.splice(0))f()}}
  const W=window.Worker;window.Worker=class extends W{
    constructor(url,...a){
      super(broken?URL.createObjectURL(new Blob(['throw Error("no thread today")'])):url,...a);eye.began++
      this.addEventListener('message',e=>{if(e.held)return;if(mute-->0)return e.stopImmediatePropagation();eye.got++;if(!eye.hold)return;e.stopImmediatePropagation();eye.held.push(()=>{const n=new MessageEvent('message',{data:e.data});n.held=true;this.dispatchEvent(n)})})
    }
    postMessage(...a){eye.sent++;return super.postMessage(...a)}
  }
}
const on=(more={})=>({prepare:`(${eye})(${JSON.stringify(more)})`})
// Letters of a word, as strokes from the corner of the paper: a bowl, a stem, an arch, none quite on the line
const bowl=(x,y,h)=>Array.from({length:18},(_,i)=>[x+h*.4+h*.4*Math.cos(-.6-i*.38),y-h/2+h/2*Math.sin(-.6-i*.38)]),stem=(x,y,h)=>Array.from({length:12},(_,i)=>[x+h*.12-i*h*.01,y-h+i*h/11])
const arch=(x,y,h)=>Array.from({length:18},(_,i)=>i<6?[x,y-h*.7+i*h*.14]:[x+(i-6)*h*.05,y-h*.62*Math.sin(Math.min(Math.PI/2,(i-6)*.22))*(i<14?1:(18-i)/5)])
const word=(x,y)=>[bowl(x,y,24),stem(x+27,y+2,38),arch(x+38,y-3,27),bowl(x+62,y+3,23),arch(x+88,y,26)]
async function pen(a,{board=false,apart=false}={}){
  const {p,run,wait,ready,books}=a
  if(board){await run('newBoard');await p.fill('#name','Bảng');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));/* while it is being opened it takes no ink */await ready();await wait(300)}else await run('add')
  let clock=0;await run('pen');const s=await a.box(board?'#stage':'#live'),at=([x,y])=>[s.x+x,s.y+y]
  // All strokes are sent in one go and then waited for: fast, and on a busy computer there is no long rest within a word.
  // The time stamps are those of a hand. Without them a letter takes 1 ms and the stabiliser cuts its corners.
  // With low latency each has to arrive by itself: raw samples overtake the pen going up when strokes pile up
  const cdp=await a.c.newCDPSession(p),ev=(type,q)=>{const [x,y]=at(q);return cdp.send('Input.dispatchMouseEvent',{type,x,y,timestamp:clock+=.006,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1})}
  const send=q=>[ev('mousePressed',q[0]),...q.slice(1).map(z=>ev('mouseMoved',z)),ev('mouseReleased',q.at(-1))],write=async strokes=>{clock=Math.max(clock,Date.now()/1000-strokes.flat().length*.006);if(apart)for(const q of strokes)await Promise.all(send(q));else await Promise.all(strokes.flatMap(send));await wait(25)}
  const page=async()=>{await wait(470);await ready();const b=(await books()).find(b=>!!b.pages[0].board===board);return b.pages[b.index].objs}
  const eye=f=>p.evaluate(f),tidy=n=>p.waitForFunction(n=>eye.got>=n,n),settled=async(n=1)=>{await tidy(n);await wait(120)}
  return {...a,write,page,eye,tidy,settled,at,lasso:async(x,y,u,v)=>{await run('select');await write([[[x,y],[u,y],[u,v],[x,v],[x,y+3]].flatMap((q,i,l)=>i?[[(q[0]+l[i-1][0])/2,(q[1]+l[i-1][1])/2],q]:[q])])}}
}
// What is written, without what tidying added to it
const raw=({inkSource,...o})=>({...o,...inkSource})
const neat=os=>os.filter(o=>o.inkSource).length

test('off as it comes, and nothing of it is there then',on({fresh:true}),async a=>{
  const {wait,write,page,eye}=await pen(a);await write(word(120,200));await wait(900)
  assert.deepEqual(await eye(()=>[eye.began,typeof handwriting]),[0,'undefined'],'no thread, and its program is not loaded');assert.equal(neat(await page()),0)
})
test('the switch and its three levels stay as they were set',async a=>{
  const {p,run,start}=a,sw=p.locator('#setup [data-c=neat]'),level=k=>p.locator(`#setup [data-neat=${k}]`)
  await run('settings');assert.equal(await sw.getAttribute('aria-checked'),'false');assert.equal(await sw.getAttribute('role'),'switch');assert(!await p.locator('#neatLevel').isVisible(),'no levels while it is off')
  // Nothing grows or moves when it is switched on: no scrolling down, and never sideways
  const room=()=>p.locator('#setup .fields').evaluate(f=>[f.scrollHeight,f.scrollWidth-f.clientWidth]),before=await room();assert.equal(before[1],0)
  await sw.locator('i').click();assert.equal(await sw.getAttribute('aria-checked'),'true');assert(await p.locator('#neatLevel').isVisible());assert.equal(await level('natural').getAttribute('aria-checked'),'true','Natural to begin with');assert.deepEqual(await room(),before,'the page of settings keeps its size')
  const said=await sw.innerText();await level('strong').click();assert.equal(await level('strong').getAttribute('aria-checked'),'true');assert.equal(await level('natural').getAttribute('aria-checked'),'false');assert.notEqual(await sw.innerText(),said)
  if(process.env.SHOT){await p.locator('#neatLevel').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOT})}
  await p.keyboard.press('Escape');await start();await run('settings');assert.equal(await sw.getAttribute('aria-checked'),'true');assert.equal(await level('strong').getAttribute('aria-checked'),'true')
  await sw.locator('i').click();assert(!await p.locator('#neatLevel').isVisible());await p.keyboard.press('Escape');await start();await run('settings');assert.equal(await sw.getAttribute('aria-checked'),'false')
})
test('a word is tidied where it stands, one undo gives it back',on(),async a=>{
  const {p,run,wait,write,page,settled,eye}=await pen(a)
  await write(word(120,200));assert.equal(await eye(()=>eye.sent),0,'not while the word is being written')
  // Never an empty page in between: the ink is looked at in every picture that is shown
  await p.evaluate(()=>{const c=document.querySelector('#sheet'),ink=()=>{const k=c.width/c.getBoundingClientRect().width,d=c.getContext('2d').getImageData(110*k,150*k,130*k,70*k).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<120&&d[i+3]>200)n++;return n};window.inks=[];const look=()=>{inks.push(ink());window.looking=requestAnimationFrame(look)};look()})
  await settled();const inks=await p.evaluate(()=>{cancelAnimationFrame(looking);return inks});assert(Math.min(...inks)>Math.max(...inks)*.6,'the ink never went away: '+Math.min(...inks)+' of '+Math.max(...inks))
  const tidied=await page();assert.equal(tidied.length,5);assert(neat(tidied)>=4,'tidied '+neat(tidied));assert.equal(await eye(()=>eye.sent),1);assert(await p.evaluate(()=>!document.querySelector('#toast')||document.querySelector('#toast').hidden),'no word about it')
  for(const o of tidied.filter(o=>o.inkSource)){
    assert.equal(o.pts.length,o.inkSource.pts.length);assert.deepEqual(o.pts.map(q=>q[2]),o.inkSource.pts.map(q=>q[2]),'pressure');assert.equal(o.size,o.inkSource.size)
    assert(Math.max(...o.pts.map((q,i)=>Math.hypot(q[0]-o.inkSource.pts[i][0],q[1]-o.inkSource.pts[i][1])))<14,'only a little')
  }
  await run('undo');const back=await page();assert.deepEqual(back.map(raw),tidied.map(raw));assert.equal(neat(back),0);await wait(1100);assert.equal(neat(await page()),0,'undo does not start it again');assert.equal(await eye(()=>eye.sent),1)
  await run('redo');assert.deepEqual(await page(),tidied);await run('undo')
  // Words after that are tidied, those that were given back stay
  await write(word(120,300));await settled(2);const both=await page();assert.equal(neat(both.slice(0,5)),0);assert(neat(both.slice(5))>=4)
  // One undo for the tidying, then stroke by stroke
  await run('undo');const all=await page();assert.equal(all.length,10);assert.equal(neat(all),0);await run('undo');assert.equal((await page()).length,9)
})
test('what was there before, what is drawn and what is pasted stays',on({neat:false}),async a=>{
  const {p,run,wait,write,page,settled,eye,lasso}=await pen(a)
  await write(word(120,200));await wait(900);assert.equal(await eye(()=>eye.began),0,'off')
  await run('settings');await p.locator('#setup [data-c=neat] i').click();await p.keyboard.press('Escape');await wait(1000);assert.equal(await eye(()=>eye.sent),0,'switching it on touches nothing')
  await run('marker');await write([[[120,230],[180,232],[240,231]]]);await wait(900);assert.equal(await eye(()=>eye.sent),0,'no highlighter')
  await run('pen');await write(word(120,320));await settled();const now=await page();assert.equal(neat(now.slice(0,6)),0);assert(neat(now.slice(6))>=4)
})
test('an answer that comes late is not used',on(),async a=>{
  const {p,run,wait,write,page,eye,tidy,settled}=await pen(a);let got=0
  const held=async f=>{await eye(()=>{eye.hold=true});await write(word(120,200));await tidy(++got);await f();await eye(()=>eye.release());await wait(150)}
  const fresh=async()=>{await run('add');await run('pen');await wait(100)}
  // The pen came down again: asked once more, with the new strokes
  await held(()=>write([bowl(250,200,24)]));assert.equal(neat(await page()),0,'not while it writes');await settled(++got);assert(neat(await page())>=5,'both together afterwards')
  await fresh();await held(async()=>{await run('undo')});let now=await page();assert.equal(now.length,4);assert.equal(neat(now),0,'undo')
  await fresh();await held(async()=>{await run('select');await wait(50)});await run('pen');assert.equal(neat(await page()),0,'another tool')
})
test('an answer that comes late is not used, part two',on(),async a=>{
  const {p,run,wait,write,page,eye,tidy,settled}=await pen(a);let got=0
  const held=async f=>{await eye(()=>{eye.hold=true});await write(word(120,200));await tidy(++got);await f();await eye(()=>eye.release());await wait(150)}
  const fresh=async()=>{await run('add');await run('pen');await wait(100)}
  await held(async()=>{await run('neat')});assert.equal(neat(await page()),0,'switched off');await run('neat')
  await fresh();await held(async()=>{await run('erase');await run('rub-whole');await write([[[118,190],[124,191],[130,192]]]);await run('pen')});now=await page();assert(now.length<5,'something is rubbed out');assert.equal(neat(now),0,'rubbed out')
  await fresh();await held(async()=>{await run('add');await wait(200)});await p.keyboard.press('PageUp');await wait(300)
  const book=(await a.books()).find(b=>!b.pages[0].board);assert.equal(neat(book.pages.flatMap(g=>g.objs)),0,'another page')
})
test('another notebook meanwhile',on(),async a=>{
  const {p,run,wait,write,eye,tidy,ready}=await pen(a)
  await eye(()=>{eye.hold=true});await write(word(120,200));await tidy(1);await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name','Hai');await p.click('#ok');await wait(500);await ready()
  await eye(()=>eye.release());await wait(700);await ready();for(const b of await a.books())assert.equal(neat(b.pages.flatMap(g=>g.objs)),0,b.title)
  // Closing it with an answer under way loses no ink
  await run('pen');await eye(()=>{eye.hold=true});await write(word(120,200));await tidy(2);await wait(470);await ready();await a.start();const b=(await a.books()).find(b=>b.title==='Hai');assert.equal(b.pages[b.index].objs.length,5);assert.equal(neat(b.pages[b.index].objs),0)
})
test('without its thread the ink stays as it was written',on({broken:true}),async a=>{
  const {wait,write,page,eye}=await pen(a)
  for(let i=1;i<=4;i++){await write(word(120,120+i*70));await wait(1000);assert.equal(await eye(()=>eye.began),Math.min(i,3),'tried '+i)}
  const now=await page();assert.equal(now.length,20);assert.equal(neat(now),0)
})
test('by hand afterwards, the original strokes, a part rubbed out',on(),async a=>{
  const {p,run,click,wait,write,page,settled,lasso,ready,start,eye}=await pen(a)
  await write(word(120,200));await settled();const tidied=await page();assert(neat(tidied)>=4)
  // By hand it starts from the strokes as they were written, not from the tidied ones
  await lasso(90,140,270,240);await click('beautify');await p.waitForFunction(()=>document.querySelector('#handPreview')?.width>300);await p.locator('#hand-width').evaluate(el=>{el.value=130;el.dispatchEvent(new Event('input',{bubbles:true}))});await p.click('#ok')
  const mine=await page();mine.forEach((o,i)=>assert.deepEqual(o.inkSource.pts,(tidied[i].inkSource||tidied[i]).pts));await wait(1000);assert.deepEqual(await page(),mine,'and is left alone after that')
  await run('undo');assert.deepEqual(await page(),tidied)
  // Kept with the notebook, moved with the word, given back in the place where it is now
  await start();await lasso(90,140,270,240);await write([[[165,195],[180,195],[205,195],[225,195]]]);const moved=await page(),by=moved[1].pts[0][0]-tidied[1].pts[0][0];assert(by>1,'moved '+by)
  await click('originalInk');const back=await page();assert.equal(neat(back),0);back.forEach((o,i)=>{const w=raw(tidied[i]).pts;assert(o.pts.every((q,j)=>Math.abs(q[0]-w[j][0]-by)<.02&&Math.abs(q[1]-w[j][1])<.02),'as it was written, '+i)})
  await run('undo');await p.keyboard.press('Escape')
  // A part is gone for good, with the shape it had
  await run('erase');await run('rub-part');await write([[[100+by,190],[130+by,191],[290,192]]]);const rest=await page(),whole=back.reduce((n,o)=>n+o.pts.length,0);assert(rest.reduce((n,o)=>n+(o.pts?.length||0),0)<whole)
  await lasso(90,140,300,240);if(await p.locator('[data-c=originalInk]').first().isVisible())await click('originalInk');assert((await page()).reduce((n,o)=>n+(o.pts?.length||0),0)<whole,'what was rubbed out does not come back')
})
test('a file and back, and more strokes than one question takes',on(),async a=>{
  const {p,run,wait,write,page,eye,tidy,settled}=await pen(a)
  // Written without a rest: thirty words, asked about in parts
  const many=[];for(let r=0;r<6;r++)for(let i=0;i<5;i++)many.push(...word(60+i*125,110+r*95));await write(many);assert.equal(await eye(()=>eye.sent),0)
  await p.waitForFunction(()=>eye.got>=2,null,{timeout:12000});await wait(1200);const now=await page();assert.equal(now.length,150);assert(neat(now)>=120,'tidied '+neat(now));assert(await eye(()=>eye.sent)<=3)
  const [file]=await Promise.all([p.waitForEvent('download'),run('backup')]),bytes=require('fs').readFileSync(await file.path());await a.choose('import','chu.sotoan',bytes,'application/octet-stream');await wait(900);await a.ready()
  const same=(await a.books()).filter(b=>!b.pages[0].board).flatMap(b=>b.pages.map(g=>g.objs)).filter(o=>o.length===150);assert.equal(same.length,2);assert.deepEqual(same[1].map(o=>[o.pts,o.inkSource]),same[0].map(o=>[o.pts,o.inkSource]))
})
test('on the endless board, and scrolled away at once',on(),async a=>{
  const {p,run,wait,write,page,settled,eye,tidy}=await pen(a,{board:true})
  await write(word(220,300));await settled();let now=await page();assert(now.every(o=>o.q),'packed as before');assert(neat(now)>=4)
  // Away while the answer is on its way: used when it rests, or not at all, but the paper is right
  await write(word(420,300));for(let i=0;i<14;i++){await p.mouse.wheel(0,260);await wait(50)}for(let i=0;i<14;i++){await p.mouse.wheel(0,-260);await wait(50)}
  await wait(1500);now=await page();assert.equal(now.length,10);const seen=await p.evaluate(()=>document.querySelector('#sheet').toDataURL());await a.start();await wait(300)
  const off=await p.evaluate(async url=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,i=new Image;i.src=url;await i.decode();const o=new OffscreenCanvas(c.width,c.height).getContext('2d');o.drawImage(i,0,0);const e=o.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-e[i])>60)n++;return n},seen);assert(off<40,'the same as drawn anew: '+off)
})
test('low latency: tidied as well, and the page is never dark',on({fast:true}),async a=>{
  const {p,write,page,settled}=await pen(a,{apart:true})
  // On a busy computer the strokes may come too far apart to be one word: then another one is written
  let n=0;for(let i=0;i<3&&n<4;i++){await write(word(120+i*150,200));await settled(i+1);n=neat((await page()).slice(-5))}assert(n>=4);const t=await p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]+d[i+1]+d[i+2]<150)n++;return n/(d.length/4)});assert(t<.05,'dark '+t)
})
test('a thread that never answers does not leave the next words waiting',on({mute:1}),async a=>{
  const {p,write,wait,page,eye}=await pen(a)
  await write(word(120,200));await p.waitForFunction(()=>eye.sent===1);await write(word(120,330));await wait(900);assert.equal(await eye(()=>eye.sent),1,'one question at a time')
  await p.waitForFunction(()=>eye.got===1,null,{timeout:9000});await wait(120);const now=await page();assert(neat(now.slice(0,5))>=4&&neat(now.slice(5))>=4,'both words: '+now.map(o=>+!!o.inkSource))
})
test('not behind the shelf, not a drawing of many strokes, not a word with a line pulled below it',on(),async a=>{
  const {p,run,write,wait,page,eye,settled,at}=await pen(a)
  await write(word(120,120));await run('shelf');await wait(1500);assert.equal(await eye(()=>eye.sent),0);await a.start();await run('pen');const was=(await page()).length
  // Hatching: 150 strokes that touch each other, then a word further down
  await write([...Array.from({length:150},(_,i)=>[[100+i*3,200],[101+i*3,212],[99+i*3,225],[100+i*3,240]]),...word(120,420)])
  await p.waitForFunction(()=>eye.got>=2,null,{timeout:9000});await wait(300);let now=(await page()).slice(was);assert.equal(now.length,155);assert.equal(neat(now.slice(0,150)),0,'the drawing');assert(neat(now.slice(150))>=4,'the word')
  // The line is held until it is straight: the pen is down all the while, and the word waits for it
  const got=await eye(()=>eye.got),[x,y]=at([110,612]);await write(word(120,600));await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(x+i*11,y+(i%2));await wait(800);await p.mouse.up();await settled(got+1)
  now=(await page()).slice(was+155);assert.equal(now.length,6);assert(now[5].line,'straight');assert.equal(neat(now),0,'left alone')
})
test('two notebooks side by side: each for itself',on(),async a=>{
  const {p,wait,ready,run,books}=a,both=()=>p.frames().find(f=>f.url().includes('pane='))
  await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name','Hai');await p.click('#ok');await wait(500);await ready()
  const t=await p.locator('.tab').first().boundingBox();await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move(700,200,{steps:4});await p.mouse.move(1000,400,{steps:5});await p.mouse.up();await p.waitForSelector('#pane');await p.waitForFunction(()=>document.querySelectorAll('.tab.pair').length===2);await wait(1200)
  const write=async(x,y)=>{for(const q of word(x,y)){await p.mouse.move(...q[0]);await p.mouse.down();for(const z of q.slice(1))await p.mouse.move(...z);await p.mouse.up();await wait(25)}}
  const n=async()=>{await wait(500);return Object.fromEntries((await books()).map(b=>[b.title,neat(b.pages.flatMap(g=>g.objs))]))},frame=both();assert(frame,'the other half')
  await p.evaluate(()=>{eye.hold=true});await write(200,400);await write(850,400);await p.waitForFunction(()=>eye.got>=1);await frame.waitForFunction(()=>eye.got>=1);await wait(200);let now=await n();assert.deepEqual(Object.values(now).map(v=>v>=4).sort(),[false,true],'the one waits, the other does not: '+JSON.stringify(now))
  await p.evaluate(()=>eye.release());await wait(300);now=await n();assert(Object.values(now).every(v=>v>=4),JSON.stringify(now))
  // Switched off in the one half it is off in the other as well, and an answer under way there is not used when it is on again
  const sum=async()=>Object.values(await n()).reduce((a,b)=>a+b),was=await sum(),got=await frame.evaluate(()=>{eye.hold=true;return eye.got});await write(850,560);await frame.waitForFunction(n=>eye.got>n,got)
  await run('neat');await wait(200);await run('neat');await wait(200);await frame.evaluate(()=>eye.release());await wait(1200);assert.equal(await sum(),was,'the other half was told')
})
