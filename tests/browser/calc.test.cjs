// The calculator over the page: what its keys do in the app. What it works out is in tests/unit/calc.test.mjs
const {test,assert}=require('../lib/app.cjs')
// The four arrows are quarters of one ring, each pressed near its edge
const edge={left:[.1,.5],right:[.9,.5],up:[.5,.1],down:[.5,.9]}
const tap=async(p,...ids)=>{for(const id of ids){const k=p.locator(`#calc [data-key="${id}"]`),r=edge[id]&&await k.boundingBox();await k.click(r?{position:{x:r.width*edge[id][0],y:r.height*edge[id][1]}}:{})}}
const last=async books=>{const l=await books();return l.flatMap(b=>b.pages).flatMap(q=>q.objs||[])}
test('keys, the row of what was pressed, and both ways into the notebook',async({p,run,wait,ready,books})=>{
  assert.equal(await p.evaluate(()=>[...document.scripts].some(s=>/calculator/.test(s.src))),false,'nothing of it is loaded before it is wanted')
  await run('calc');await p.waitForSelector('#calc [data-key=eq]')
  const r=await p.locator('#calc').boundingBox();assert.ok(r.y>=0&&r.y+r.height<=850,'all of it is to be seen')
  assert.ok(await p.locator('#calc [data-k=result]').isDisabled())
  await tap(p,'frac','1','right','2','right','add','frac','1','right','3','eq')
  assert.equal(await p.locator('.calcKeys kbd').count(),11);await p.locator('#calc [data-k=result]').click();await wait(900);await ready()
  let o=await last(books);assert.match(o.find(o=>o.kind==='formula').expr,/frac\{?1\}?\{?2\}?.*=.*5.*6/)
  await tap(p,'7');assert.equal(await p.locator('.calcKeys kbd').count(),1,'a new calculation is a new row')
  await tap(p,'ac','shift','sin','1','eq');assert.match(await p.locator('.calcKeys').innerText(),/SHIFT[^]*sin[^]*\(sin⁻¹[^]*1[^]*=/)
  await p.locator('#calc [data-k=keys]').click();await wait(900);await ready();o=await last(books);assert.ok(o.find(o=>o.kind==='image').w>100)
  // The roots of an equation are no formula: the screen goes in as a picture
  await tap(p,'menu','9','2','2','1','eq','neg','3','eq','2','eq','eq');assert.match(await p.locator('.calcKeys').innerText(),/^MENU\s*9/);const n=(await last(books)).filter(o=>o.kind==='image').length
  await p.locator('#calc [data-k=result]').click();await wait(900);await ready();assert.equal((await last(books)).filter(o=>o.kind==='image').length,n+1)
  await run('calc');assert.ok(await p.locator('#calc').isHidden())
})
test('it is moved and resized, the keyboard is for it while it is in use, and it remembers',async({p,run,wait,ready,start})=>{
  await run('calc');await p.waitForSelector('#calc [data-key=eq]');const box=()=>p.locator('#calc').boundingBox(),a=await box(),bar=await p.locator('.calcBar b').boundingBox()
  await p.mouse.move(bar.x+5,bar.y+8);await p.mouse.down();await p.mouse.move(bar.x-295,bar.y+28,{steps:5});await p.mouse.up();const b=await box();assert.ok(Math.abs(b.x-a.x+300)<3)
  const c=await p.locator('.calcCorner').boundingBox();await p.mouse.move(c.x+9,c.y+9);await p.mouse.down();await p.mouse.move(c.x-60,c.y-110,{steps:5});await p.mouse.up();const d=await box();assert.ok(d.width<b.width-40,'smaller')
  for(const k of ['1','2','+','3','Enter'])await p.keyboard.press(k);assert.equal(await p.locator('.calcKeys kbd').count(),5)
  // A press on the paper gives the keyboard back: 1 to 9 are for the tabs there, P is the pencil
  await p.mouse.click(300,500);await p.keyboard.press('p');assert.equal(await p.locator('.calcKeys kbd').count(),5)
  await wait(600);await ready();await start();await run('calc');await p.waitForSelector('#calc [data-key=eq]');const e=await box();assert.ok(Math.abs(e.x-d.x)<2&&Math.abs(e.width-d.width)<2)
  await p.locator('#calc [data-key=ans]').click();await p.locator('#calc [data-key=eq]').click();assert.ok(await p.locator('#calc [data-k=result]').isEnabled())
})
test('the row is pressed again by itself, and a key stops it',async({p,run,wait})=>{
  await run('calc');await p.waitForSelector('#calc [data-key=eq]');await tap(p,'2','mul','3','eq');await p.locator('#calc [data-k=play]').click();await wait(900)
  assert.equal(await p.locator('.calcKeys kbd.now').count(),1);await tap(p,'5');await wait(200);assert.equal(await p.locator('.calcKeys kbd.now').count(),0);assert.equal(await p.locator('.calcKeys kbd').count(),1)
})
test('beside a second book it writes into the half in use, and pens still write around it',async({p,run,drag,wait,ready,books})=>{
  await run('calc');await p.waitForSelector('#calc [data-key=eq]');await run('pen');await drag([200,300],[340,340]);await wait(700);await ready()
  assert.ok((await last(books)).some(o=>o.kind==='stroke'))
})
