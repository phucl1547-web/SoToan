// Highlights that merge where they meet, or get darker, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),c=await browser.newContext({viewport:{width:1300,height:900},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))
  const wait=ms=>p.waitForTimeout(ms),click=k=>p.locator(`[data-c="${k}"]`).first().click();await p.goto(pathToFileURL(resolve('app/index.html')).href);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'));await click('add');await wait(200)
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
  assert.deepEqual(errors,[]);await browser.close();console.log('marker ok')
})().catch(e=>{console.error(e);process.exit(1)})
