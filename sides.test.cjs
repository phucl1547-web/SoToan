// Two sides of the window: they can change places, and the hand moves the one it is over
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{PDFDocument}=require('pdf-lib'),{pathToFileURL}=require('url'),{resolve}=require('path'),shots=process.argv[2]
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const d=await PDFDocument.create();for(let i=0;i<6;i++)d.addPage([600,800]).drawText('Trang '+(i+1),{x:60,y:700});const file={name:'Sach.pdf',mimeType:'application/pdf',buffer:Buffer.from(await d.save())}
  await Promise.all([[0,0],[1,0],[0,1],[1,1]].map(async([board,simple])=>{
    const c=await b.newContext({viewport:{width:1300,height:850},reducedMotion:'reduce'}),p=await c.newPage(),errors=[],at=(board?'board':'pages')+(simple?' simple':'');p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000)
    const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),box=s=>p.locator(s).boundingBox(),near=(a,b,m,off=3)=>assert(Math.abs(a-b)<off,`${at} ${m}: ${a} ${b}`)
    const start=async()=>{await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(900)}
    await start();if(simple)await run('plain');if(board){await run('newBoard');await p.click('#ok');await wait(600)}
    assert(!await p.locator('#swapSides').isVisible());const [f]=await Promise.all([p.waitForEvent('filechooser'),run('besidePdf')]);await f.setFiles(file);await p.waitForSelector('.slide.active');await wait(900)
    const left=async()=>(await box('#reference')).x<(await box('#stage')).x
    assert(await left());const w=(await box('#reference')).width
    // ---- The hand
    const slides=()=>p.evaluate(()=>document.querySelector('#slides').scrollTop),paper=()=>p.evaluate(()=>board=document.body.classList.contains('board')?getComputedStyle(document.querySelector('#paper')).transform+document.querySelector('#sheet').toDataURL().length:document.querySelector('#stage').scrollTop+','+document.querySelector('#stage').scrollLeft)
    const hold=async(sel,button)=>{const r=await box(sel),x=r.x+r.width/2,y=r.y+r.height*.6,was=[await slides(),await paper()];await p.mouse.move(x,y);if(button){await run('pan');await p.mouse.down()}else await p.keyboard.down('h');for(let i=1;i<=10;i++)await p.mouse.move(x-i*3,y-i*20);await wait(80);if(button)await p.mouse.up();else await p.keyboard.up('h');await run('pen');await wait(150);return [await slides()-was[0],await paper()!==was[1]]}
    for(const flipped of [false,true]){
      if(flipped){await p.click('#swapSides');await wait(250);assert(!await left(),at+' PDF on the right');near((await box('#reference')).width,w,'as wide as before')
        if(shots)await p.screenshot({path:`${shots}/sides-${board}${simple}.png`})}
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
    assert.deepEqual(errors,[]);await c.close();console.log('ok',at)
  }));console.log('Passed changing sides')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
