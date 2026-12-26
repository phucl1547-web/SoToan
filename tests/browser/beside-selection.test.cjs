// What can be done with a selection stands next to it, and what the themes bring along
const {test,assert}=require('../lib/app.cjs'),{pathToFileURL}=require('url'),{resolve}=require('path')
for(const [name,board,simple] of [['a page',false,false],['a page, simple view',false,true],['a board',true,false],['a board, simple view',true,true]])
test('the bar of a selection stands beside it: '+name,{width:1280,height:800,wait:300},async({p,run,drag,wait})=>{
  {await run('openTab');await run(board?'newBoard':'new');await p.fill('#name','B');await p.click('#ok');await wait(500)}
  if(simple){await run('plain');await wait(600)}
  const s=await p.locator('#stage').boundingBox(),look=()=>p.evaluate(()=>{const d=document.querySelector('#dock'),r=d.getBoundingClientRect(),over=[...document.querySelectorAll('#float .strip,#zoom')].some(e=>{const q=e.getBoundingClientRect();return q.width&&q.left<r.right&&r.left<q.right&&q.top<r.bottom&&r.top<q.bottom});return {x:r.left,y:r.top,r:r.right,b:r.bottom,w:r.width,over,shown:getComputedStyle(d).opacity==='1'&&r.width>0}})
  const near=async(x,y,where)=>{
    const d=await look(),q={l:s.x+x,r:s.x+x+130,t:s.y+y-20,b:s.y+y+40},tag=JSON.stringify([where,d,q]);assert(d.shown,'to be seen '+tag);assert(!d.over,'over another bar '+tag);assert(d.x>=s.x&&d.r<=s.x+s.width&&d.y>=s.y&&d.b<=s.y+s.height,'inside '+tag)
    assert(d.x<q.r+45&&d.r>q.l-45,'near '+tag);if(where==='below')assert(d.y>=q.b&&d.y<q.b+60,tag);else assert(d.b<=q.t&&d.b>q.t-75,tag)
  }
  const line=async(x,y)=>{await run('pen');await drag([x,y],[x+60,y+40],[x+130,y-20]);await run('select');await drag([x-15,y-40],[x-15,y+55],[x+145,y+55],[x+145,y-40],[x-15,y-40]);await wait(350)}
  await line(560,130);await near(560,130,'below')
  // Out of the way while the selection is moved, then beside it again
  await drag([620,163],[660,220],[700,263],{up:false});assert(!(await look()).shown,'steps aside');await p.mouse.up();await wait(450);await near(640,230,'below')
  await p.keyboard.press('Escape');await wait(200);await line(500,Math.round(s.height)-75);await near(500,Math.round(s.height)-75,'above')
  // Without a selection it belongs to the tools again
  await p.keyboard.press('Escape');await run('pen');await wait(300);const d=await look();if(!simple)assert(d.b>s.y+s.height-60&&d.shown,'back at the bottom '+JSON.stringify(d));else assert(!d.shown||d.x<s.x+120)
})
test('the bar of a selection leaves the next line free if it can',{width:1280,height:800,wait:300},async({p,run,drag,wait})=>{
  await run('openTab');await run('newBoard');await p.fill('#name','B');await p.click('#ok');await wait(500)
  for(const y of [300,360])await drag([500,y],[560,y+4],[640,y]);const s=await p.locator('#stage').boundingBox(),dock=async()=>{const b=await p.locator('#dock').boundingBox();return [b.y-s.y,b.y+b.height-s.y]}
  await run('select');await p.mouse.click(s.x+560,s.y+304);await wait(350);let [t,b]=await dock();assert(b<300&&b>230,'above, as there is a line below: '+[t,b]);await p.mouse.click(s.x+560,s.y+364);await wait(350);[t,b]=await dock();assert(t>366&&t<420,'the other line, with room below: '+[t,b])
})
test('every theme has inks of its own that can be read, and a pen changes with them',{},async({p,run,wait})=>{
  const {themes,inksOf,contrast}=await import(pathToFileURL(resolve('src/theme.js')).href),{onGround,tone,grounds}=await import(pathToFileURL(resolve('src/ground.js')).href)
  for(const id in themes)for(const v of inksOf({id})){assert(contrast(v,'#ffffff')>=(id==='jade'||id==='night'?2.2:3),id+v);for(const g of ['green','black'])assert(contrast(onGround(g,()=>tone(v)),grounds[g])>3.4,id+g+v)}
  const pick=async t=>{await run('setup');await run('cat-look');await p.click(`[data-theme=${t}]`);await run('setupClose');await wait(80)},on=()=>p.locator('#dock .swatch.on').getAttribute('data-c'),names=()=>p.locator('#dock .swatch').evaluateAll(l=>l.map(e=>e.dataset.c))
  await run('pen');await run('#2060cf');await pick('sea');assert.deepEqual(await names(),inksOf({id:'sea'}));assert.equal(await on(),'#0a78b5','the blue of this theme')
  await run('setup');await run('cat-look');await p.click('#inked');await run('setupClose');assert.equal(await on(),'#2060cf','the usual inks');await p.reload();await wait(500);assert.equal(await on(),'#2060cf')
  // A theme that is no longer there becomes the one closest to it
  await p.evaluate(()=>localStorage.setItem('so-toan:theme:v1','{"id":"coffee","own":{}}'));await p.reload();await wait(500);assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()),'#2b1f14')
})
test('themes bring a ruler, a spotlight, names and a clock, and nothing when switched off',{width:1200,height:760},async({p,run,wait})=>{
  const pick=async t=>{await run('setup');await run('cat-look');await p.click(`[data-theme=${t}]`);await run('setupClose')},lamp=()=>p.evaluate(()=>{const l=document.querySelector('#lamp');return !l||l.hidden?'':l.className}),to=async(x,y)=>{await p.mouse.move(x,y);await wait(80)}
  await run('pan');await to(600,300);assert.equal(await lamp(),'')
  await pick('book');await to(610,310);assert.equal(await lamp(),'rule');await run('pen');await to(620,320);assert.equal(await lamp(),'','not while writing')
  await pick('stage');await run('laser');await to(630,330);assert.equal(await lamp(),'spot');await to(630,20);assert.equal(await lamp(),'','not over the bars')
  await run('setup');await run('cat-look');await p.click('[data-gift=spot]');await run('setupClose');await to(600,300);assert.equal(await p.locator('#lamp').count(),0)
  await pick('draft');await run('marker');assert.equal(await p.locator('#means').innerText(),'Chú ý');await run('#66eda2');assert.equal(await p.locator('#means').innerText(),'Ví dụ')
  await pick('forest');assert.equal(await p.locator('#means').count(),0);await p.click('#clock');await p.click('[data-c=clock-len-15]');await p.click('[data-c=clock-start]');assert.equal(await p.locator('#clock b').innerText(),'15');assert.match(await p.locator('#clock').getAttribute('class'),/work/)
  await run('plain');await wait(500);await p.click('#clock');await p.click('[data-c=clock-over]');assert.match(await p.locator('#clock').getAttribute('class'),/idle/);await pick('jade');assert.equal(await p.locator('#clock').count(),0)
})
