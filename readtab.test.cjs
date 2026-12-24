// A PDF in a tab of its own, only to be read: contents, links, search, regions, no pen; and made into a book later on
const {chromium}=require('playwright'),{PDFDocument,PDFName,PDFString,PDFNumber,StandardFonts}=require('pdf-lib'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
async function paper(n=30){
  const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica),c=d.context,pages=[];for(let i=0;i<n;i++){const g=d.addPage([595,842]);pages.push(g);g.drawText('Page '+(i+1)+(i===20?' lemma':''),{x:60,y:760,size:24,font})}
  const dest=(i,y)=>c.obj([pages[i].ref,PDFName.of('XYZ'),null,y,null]),link=(rect,more)=>c.register(c.obj({Type:'Annot',Subtype:'Link',Rect:rect,Border:[0,0,0],...more}))
  pages[0].node.set(PDFName.of('Annots'),c.obj([link([60,600,260,640],{Dest:dest(Math.min(11,n-1),421)}),link([60,500,260,540],{A:c.obj({S:'URI',URI:PDFString.of('https://example.com/a')})})]))
  const root=c.nextRef(),refs=[0,1,2].map(()=>c.nextRef()),sub=c.nextRef(),names=['Mo dau','Chuong 1','Phu luc'],to=[0,9,24].map(i=>Math.min(i,n-1))
  refs.forEach((r,i)=>c.assign(r,c.obj({Title:PDFString.of(names[i]),Parent:root,Dest:dest(to[i],842),...i?{Prev:refs[i-1]}:{},...i<2?{Next:refs[i+1]}:{},...i===1?{First:sub,Last:sub,Count:PDFNumber.of(1)}:{}})))
  c.assign(sub,c.obj({Title:PDFString.of('Muc 1.1'),Parent:refs[1],Dest:dest(Math.min(14,n-1),842)}));c.assign(root,c.obj({Type:'Outlines',First:refs[0],Last:refs[2],Count:PDFNumber.of(4)}));d.catalog.set(PDFName.of('Outlines'),root)
  return Buffer.from(await d.save())
}
module.exports={paper}
if(require.main===module)(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const c=await b.newContext({viewport:{width:1400,height:900},deviceScaleFactor:2,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000)
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),file={name:'Giai tich.pdf',mimeType:'application/pdf',buffer:await paper()}
  const pick=async()=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles(file)},at=()=>p.evaluate(()=>+document.querySelector('#slideNumber').value+1),drawn=()=>p.evaluate(()=>[...document.querySelectorAll('.slide canvas')].filter(c=>c.width).map(c=>c.width))
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(700)
  await p.evaluate(()=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k));delete v.pdf;localStorage.setItem(k,JSON.stringify(v))});await p.reload();await wait(700)
  // Asked how; leaving the question opens nothing
  await pick();await p.locator('.ways').waitFor();await p.keyboard.press('Escape');await wait(300);assert.equal(await p.locator('.slide').count(),0)
  await pick();await p.locator('.ways [data-way=read]').click();await p.locator('.slide').first().waitFor();await wait(900)
  assert.equal(await p.locator('.slide').count(),30);assert.equal(await p.locator('.tab.on .name').innerText(),'Giai tich')
  for(const q of ['#stage','#bar','#divider','#dock','#zoom','[data-c=refSync]','[data-c=refWide]','[data-c=refClose]','[data-c=refAdd]'])assert(!await p.locator(q).first().isVisible(),q+' is not there')
  // As sharp as the screen, and only near the view
  {const w=await drawn(),want=await p.evaluate(()=>Math.round(document.querySelector('.slide').getBoundingClientRect().width*2));assert(w.length>=1&&w.length<=5,'pages drawn '+w.length);assert(Math.abs(w[0]-Math.min(want,3600))<=3,w[0]+' for '+want)}
  // Keys of tools, undo and paste do nothing here
  for(const k of ['b','e','Control+z','Delete','v'])await p.keyboard.press(k);await wait(100);assert.deepEqual(await p.evaluate(()=>[document.querySelector('#stage').checkVisibility({visibilityProperty:true}),document.querySelector('#pop').hidden]),[false,true])
  // Contents
  await p.click('[data-c=refContents]');await p.locator('#contents button').first().waitFor();assert.deepEqual(await p.locator('#contents button').allInnerTexts(),['Mo dau','Chuong 1','Muc 1.1','Phu luc'])
  await p.locator('#contents button',{hasText:'Phu luc'}).click();await wait(500);assert.equal(await at(),25);assert.equal(await p.locator('#contents .on').innerText(),'Phu luc')
  await p.click('[data-c=refBack]');await wait(300);assert.equal(await at(),1);assert(!await p.locator('[data-c=refBack]').isVisible());await p.click('[data-c=refContents]');await wait(200)
  // Links on the page: in the document to the very spot, or out of it
  await p.locator('.pdfLink').first().waitFor();const l=await p.locator('.pdfLink').first().boundingBox();await p.mouse.click(l.x+l.width/2,l.y+l.height/2);await wait(500);assert.equal(await at(),12)
  const off=await p.evaluate(()=>{const s=document.querySelector('#slides'),e=s.children[11];return (s.scrollTop-e.offsetTop)/e.offsetHeight});assert(off>.35&&off<.5,'half-way down the page '+off);await p.click('[data-c=refBack]');await wait(400);assert.equal(await at(),1)
  await p.evaluate(()=>{window.went=[];window.open=u=>{went.push(u)}});const u=await p.locator('.pdfLink').nth(1).boundingBox();await p.mouse.click(u.x+9,u.y+9);assert.deepEqual(await p.evaluate(()=>went),['https://example.com/a'])
  // Dragging from a link moves the page and opens nothing
  await p.mouse.move(l.x+20,l.y+20);await p.mouse.down();await p.mouse.move(l.x+20,l.y-150,{steps:5});await p.mouse.up();await wait(200);assert.equal(await at(),1);assert(await p.locator('#slides').evaluate(s=>s.scrollTop)>120)
  // Search, zoom, page number
  await p.keyboard.press('Control+f');await p.fill('#pdfQuery','lemma');await wait(900);assert.equal(await at(),21);await p.keyboard.press('Escape');await p.selectOption('#slideNumber','4');await wait(300);assert.equal(await at(),5)
  const w=()=>p.locator('.slide').nth(4).evaluate(e=>e.offsetWidth),w0=await w();await p.click('[data-c=refIn]');await wait(500);assert(await w()>w0*1.15);await p.click('[data-c=refFit]')
  // A region is copied
  await p.evaluate(()=>{window.copied=[];navigator.clipboard.write=async i=>{for(const t of i)copied.push((await t.getType('image/png')).size)}});await wait(300);await p.click('[data-c=refCut]');const s=await p.locator('.slide').nth(4).boundingBox();await p.mouse.move(s.x+80,s.y+60);await p.mouse.down();await p.mouse.move(s.x+500,s.y+260,{steps:5});await p.mouse.up();assert.equal(await p.locator('#clipBar .primary').innerText(),'Sao chép');await p.click('#clipBar .primary');await p.waitForFunction(()=>copied[0]>500)
  // Again after a reload: still for reading, at the same page
  await wait(900);await p.reload();await wait(1200);assert.equal(await p.locator('.slide').count(),30);assert.equal(await at(),5);assert(!await p.locator('#stage').isVisible())
  // Another tab lets go of all pages, and this one is as it was
  await run('new');await wait(300);if(await p.locator('dialog[open] #ok').isVisible())await p.click('#ok');await wait(700);assert.equal(await p.locator('.slide').count(),0);assert(await p.locator('#stage').isVisible());assert(await p.locator('#bar').isVisible());await p.locator('.tab',{hasText:'Giai tich'}).locator('.name').click();await wait(900);assert.equal(await at(),5)
  // On the shelf it shows its first page
  await run('shelf');await wait(1500);assert(await p.locator('#shelf .resume').count()||await p.locator('#shelf').isVisible());assert(!await p.locator('#toast').isVisible(),'no error');if(process.argv[2])await p.screenshot({path:process.argv[2].replace('.png','-shelf.png')});await p.keyboard.press('Escape');await wait(900);assert.equal(await at(),5)
  // Beside a book: read here, write there
  await p.click('#splitView');await wait(300);await p.locator('#pop .book').first().click();await wait(1500);assert.equal(await p.locator('#pane').count(),1);assert.equal(await p.locator('.slide').count(),30,'the PDF is still there');assert.match(await p.locator('#splitView').innerText(),/Tách/);await p.screenshot({path:process.argv[2]||'test-results-readtab.png'});await p.click('#splitView');await wait(900)
  if(!await p.locator('.slide').count()){await p.locator('.tab',{hasText:'Giai tich'}).locator('.name').click();await wait(900)}
  // To write on
  await p.click('[data-c=refWrite]');await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===30,null,{timeout:20000});await wait(900);assert.equal(await p.locator('.slide').count(),0);assert(await p.locator('#stage').isVisible());assert.equal(await p.locator('.tab.on .name').innerText(),'Giai tich')
  await run('pen');const q=await p.locator('#paper').boundingBox();const y=Math.max(q.y,100);await p.mouse.move(q.x+200,y+200);await p.mouse.down();await p.mouse.move(q.x+400,y+260,{steps:8});await p.mouse.up();await wait(300);assert(!await p.locator('[data-c=undo]').first().isDisabled());await wait(900);await p.reload();await wait(1200);assert.equal(await p.locator('.leaf').count(),30)
  assert.deepEqual(errors,[]);console.log('Passed the reading tab')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
