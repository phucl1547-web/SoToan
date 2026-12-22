// The chalk background of the endless board: ink that turns into chalk, exact redraw, undo and export, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs'),os=require('os'),{PDFDocument}=require('pdf-lib')
;(async()=>{
  const {onGround,tone,grounds}=await import(pathToFileURL(resolve('src/ground.js')).href),{contrast}=await import(pathToFileURL(resolve('src/theme.js')).href)
  for(const g of ['green','black'])for(const v of ['#183750','#2060cf','#dc473e','#087664','#904ac4','#ef961e','#3b3f45','#000000','#ffffff','#7a7a7a','#de6244'])assert(contrast(onGround(g,()=>tone(v)),grounds[g])>3.4,g+v)
  assert.equal(tone('#183750'),'#183750');assert.equal(onGround('constructor',()=>tone('#183750')),'#183750')
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const c=await browser.newContext({viewport:{width:1200,height:800},acceptDownloads:true}),p=await c.newPage(),errors=[],dir=fs.mkdtempSync(os.tmpdir()+'/gr-');p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms),click=k=>p.locator(`[data-c="${k}"]`).first().click(),line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:14});await p.mouse.up()}
    const at=(x,y,r=1)=>p.evaluate(([x,y,r])=>{const c=document.querySelector('#sheet'),b=c.getBoundingClientRect(),k=c.width/b.width,d=c.getContext('2d').getImageData(Math.round((x-b.left)*k)-r,Math.round((y-b.top)*k)-r,2*r+1,2*r+1).data,m=[0,0,0];for(let i=0;i<d.length;i++)if(i%4<3)m[i%4]+=d[i];return m.map(v=>v/(d.length/4))},[x,y,r]),bright=c=>(c[0]+c[1]+c[2])/3
    const all=()=>p.evaluate(()=>{const c=document.querySelector('#sheet');return [...c.getContext('2d').getImageData(0,0,c.width,c.height).data]}),page=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(document.querySelector('.tab.on').dataset.id).onsuccess=e=>r(e.target.result));db.close();return b.pages[0]})}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await click('library');await click('newBoard');await p.fill('#name','Bảng');await p.selectOption('#face','green');await p.selectOption('#paperType','white');await p.click('#ok');await p.waitForFunction(()=>document.body.dataset.ground==='green');await wait(300);await ready()
    const bare=await at(300,600,6);assert(bare[1]>bare[0]+12&&bright(bare)<120,'green '+bare)
    // Tiny irregularities, not a flat fill, and no strong ones that would disturb reading
    const spread=await p.evaluate(()=>{const d=document.querySelector('#sheet').getContext('2d').getImageData(200,400,300,300).data,v=[];for(let i=0;i<d.length;i+=4)v.push(d[i]);const m=v.reduce((a,b)=>a+b)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length)});assert(spread>1.2&&spread<14,'texture '+spread)
    // Ink keeps its colour in the file and shows as chalk
    await click('#183750');await line(200,200,500,200);assert(bright(await at(350,200))>150,'white chalk');await click('#2060cf');await line(200,250,500,250);const blue=await at(350,250);assert(blue[2]>blue[0]+25&&bright(blue)>120,'blue '+blue);await click('marker');await line(200,340,500,340);assert(bright(await at(350,340))>bright(await at(350,390,4))+25,'highlighter');await click('pencil');await line(200,420,500,420);assert(bright(await at(350,420))>bright(bare)+35,'pencil')
    let now=await page();assert.equal(now.ground,'green');assert.deepEqual(now.objs.map(o=>o.color),['#183750','#2060cf','#ffda40','#3b3f45'])
    // Moving the board shifts the picture and paints strips: the same as drawing all of it anew
    await click('pan');await line(700,500,640,455);await line(700,500,752,533);await wait(150);const moved=await all();await click('undo');await click('redo');await wait(300);const again=await all();let off=0;for(let i=0;i<moved.length;i++)if(Math.abs(moved[i]-again[i])>6)off++;assert(off<moved.length*.001,'seams '+off)
    // From afar and close up the texture stays tiny and the board green
    for(const k of ['minus','plus']){for(let i=0;i<9;i++)await click(k);await wait(250);const v=await at(900,650,8);assert(v[1]>v[0]+10&&bright(v)<130,k+v)}
    // Formulas are pictures and follow; previews in menus stay on white
    await click('pen');await click('#2060cf');await click('formula');await wait(300);await p.click('#ok');await wait(500);await p.keyboard.press('Escape');assert(await p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(c.width/2-50,c.height*.43-60,100,120).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+2]>200&&d[i+2]>d[i]+30)n++;return n>30}),'formula in blue chalk')
    await click('shapes');assert(await p.evaluate(()=>{const c=document.querySelector('#pop canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]<90)n++;return n>30}));await p.keyboard.press('Escape')
    // Files: green as on the screen, or white for the printer
    const save=async k=>{await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click(k)]);await d.saveAs(dir+'/'+k);await wait(200);return fs.readFileSync(dir+'/'+k)}
    const spot=await p.evaluate(async b=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob()),c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);return [...x.getImageData(3,3,1,1).data]},(await save('png')).toString('base64'));assert(spot[1]>spot[0]+8&&bright(spot)<130,'png '+spot);for(const k of ['pdf','pdfPrint'])assert.equal((await PDFDocument.load(await save(k))).getPageCount(),1)
    // White paper gives the ink back, undo the chalkboard; it is still there after a restart
    await click('paper');await p.click('#pop [data-ground=""]');assert(bright(await at(900,650,4))>240);assert(await p.locator('#pop').isVisible());assert.equal((await page()).ground,undefined);await p.keyboard.press('Escape');await p.keyboard.press('Control+z');await wait(200);assert.equal(await p.evaluate(()=>document.body.dataset.ground),'green');await ready();await wait(450);await p.reload();await ready();assert.equal(await p.evaluate(()=>document.body.dataset.ground),'green')
    // Notebooks are not touched by it
    await p.locator('.tab',{hasText:'Sổ tay'}).locator('.name').click();await ready();await wait(200);assert.equal(await p.evaluate(()=>document.body.dataset.ground),'');await click('add');await click('pen');await click('#183750');await line(500,300,800,310);assert(bright(await at(650,305))<120,'ink on paper is ink')
    assert.deepEqual(errors,[]);console.log('Passed the chalk background',spread.toFixed(1))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
