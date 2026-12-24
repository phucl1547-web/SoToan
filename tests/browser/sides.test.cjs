// Two sides of the window: they can change places, the hand moves the one it is over, and what can stand beside a PDF
const {test,assert,pdf}=require('../lib/app.cjs'),{paper}=require('../lib/paper.cjs')
for(const [board,simple] of [[0,0],[1,0],[0,1],[1,1]]){
  const at=(board?'board':'pages')+(simple?' simple':'')
  test('changing sides, '+at,{reducedMotion:'reduce',wait:700},async({p,run,wait,box,start})=>{
    const near=(a,b,m,off=3)=>assert(Math.abs(a-b)<off,`${at} ${m}: ${a} ${b}`),file={name:'Sach.pdf',mimeType:'application/pdf',buffer:await pdf(6)}
    if(simple)await run('plain');if(board){await run('newBoard');await p.click('#ok');await wait(600)}
    assert(!await p.locator('#swapSides').isVisible());const [f]=await Promise.all([p.waitForEvent('filechooser'),run('besidePdf')]);await f.setFiles(file);await p.waitForSelector('.slide.active');await wait(900)
    const left=async()=>(await box('#reference')).x<(await box('#stage')).x
    assert(await left());const w=(await box('#reference')).width
    // ---- The hand
    const slides=()=>p.evaluate(()=>document.querySelector('#slides').scrollTop),paper=()=>p.evaluate(()=>board=document.body.classList.contains('board')?getComputedStyle(document.querySelector('#paper')).transform+document.querySelector('#sheet').toDataURL().length:document.querySelector('#stage').scrollTop+','+document.querySelector('#stage').scrollLeft)
    const hold=async(sel,button)=>{const r=await box(sel),x=r.x+r.width/2,y=r.y+r.height*.6,was=[await slides(),await paper()];await p.mouse.move(x,y);if(button){await run('pan');await p.mouse.down()}else await p.keyboard.down('h');for(let i=1;i<=10;i++)await p.mouse.move(x-i*3,y-i*20);await wait(80);if(button)await p.mouse.up();else await p.keyboard.up('h');await run('pen');await wait(150);return [await slides()-was[0],await paper()!==was[1]]}
    for(const flipped of [false,true]){
      if(flipped){await p.click('#swapSides');await wait(250);assert(!await left(),at+' PDF on the right');near((await box('#reference')).width,w,'as wide as before')
        }
      for(const button of [false,true]){
        const [a,moved]=await hold('#slides',button);near(a,200,'hand on the PDF moves it '+button);assert.equal(moved,false,at+' and not the paper '+button)
        const [z,far]=await hold('#stage',button);assert.equal(z,0,at+' hand on the paper leaves the PDF '+button);assert(far,at+' and moves the paper '+button)
      }
      await p.evaluate(()=>{document.querySelector('#slides').scrollTop=0});await wait(150)
    }
    // ---- The line follows the pointer on either side, and all of it is there again later
    const g=await box('#divider');await p.mouse.move(g.x+5,g.y+400);await p.mouse.down();await p.mouse.move(g.x-95,g.y+400,{steps:5});await p.mouse.up();near((await box('#divider')).x,g.x-100,'line',9);const moved=(await box('#divider')).x;await wait(900);await start();assert(!await left(),at+' after opening again');near((await box('#divider')).x,moved,'line again')
    await p.keyboard.press('Control+Shift+Backslash');await wait(200);assert(await left(),at+' shortcut')
    // ---- Two notebooks
    if(!board){await run('splitView');await wait(300);await run('newBoard');await p.click('#ok');await wait(700);await run('splitView');await wait(300);if(await p.locator('#pop [data-c^=beside-]').count()){await p.locator('#pop [data-c^=beside-]').first().click();await p.waitForSelector('#pane');await wait(1600);const x=(await box('#pane')).x;await p.click('#swapSides');await wait(400);assert(Math.abs((await box('#pane')).x-x)>300,at+' notebooks');await p.click('#swapSides');await wait(400);near((await box('#pane')).x,x,'and back');await run('splitView');await wait(500);assert(!await p.locator('#swapSides').isVisible())}else assert.fail('nothing to pair with')}
  })
}
// Another tab that has no partner yet, or else a new notebook, board or PDF
for(const kind of ['sideNew','sideBoard','sidePdf'])test('beside a PDF that is read: '+kind,{width:1400,reducedMotion:'reduce',wait:500},async({p,c,run,wait})=>{
  const open=async(id,name,n)=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),id==='import'?run(id):p.click(`#pop [data-c=${id}]`)]);await f.setFiles({name,mimeType:'application/pdf',buffer:await paper(n)});await p.click('.ways [data-way=read]')}
  await p.evaluate(()=>{const k='so-toan:app:v1';localStorage.setItem(k,JSON.stringify({...JSON.parse(localStorage.getItem(k)),pdf:'ask'}))});await p.reload();await wait(700)
  await open('import','Mot.pdf',6);await p.locator('.slide').first().waitFor();await wait(500)
  // One free tab: it is offered, and nothing else
  await p.click('#splitView');assert.equal(await p.locator('#pop .book').count(),1);assert.equal(await p.locator('#pop [data-c^=side],#pop [data-c=besidePdf]').count(),0);await p.keyboard.press('Escape')
  // None: a new one is made beside it
  await p.locator('.tab:not(.on) [data-c^=shut]').first().click();await wait(500);assert.equal(await p.locator('.tab').count(),1)
  await p.click('#splitView');assert.equal(await p.locator('#pop [data-c^=side]').count(),3);
  if(kind==='sidePdf')await open(kind,'Hai.pdf',4);else await p.click(`#pop [data-c=${kind}]`)
  await p.waitForSelector('#pane');await wait(1600);assert.equal(await p.locator('.tab').count(),2);assert.equal(await p.locator('.slide').count(),6,'the first PDF stays');const f=p.frames().find(f=>f!==p.mainFrame())
  if(kind==='sidePdf')assert.equal(await f.locator('.slide').count(),4);else{assert(await f.locator('#stage').isVisible());assert.equal(await f.evaluate(()=>document.body.classList.contains('board')),kind==='sideBoard')}
  
  // A third tab is on its own; the two that are together are not offered to it
  if(kind==='sidePdf'){await open('import','Ba.pdf',3);await wait(1500);assert.equal(await p.locator('.tab').count(),3);await p.click('#splitView');assert.equal(await p.locator('#pop .book').count(),0);assert.equal(await p.locator('#pop [data-c^=side]').count(),3)}
  // Closed again, also after a new start
  else{await wait(800);await p.reload();await wait(1800);assert.equal(await p.locator('#pane').count(),1);await p.click('#splitView');await wait(700);assert.equal(await p.locator('#pane').count(),0);assert.equal(await p.locator('.tab').count(),2)}
})
