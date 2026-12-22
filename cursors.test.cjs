// The pointer looks like the tool, in the colour of the ink, and touches the paper exactly where the ink comes out
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1300,height:850}}),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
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
    await click('pen');await click('library');await click('newBoard');await p.fill('#name','B');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board')&&!document.querySelector('dialog').open);await ready();tip(await look())
    await p.mouse.move(600,400);await p.mouse.down();await p.mouse.move(700,450,{steps:8});await p.mouse.up();assert(await p.evaluate(()=>{const c=document.querySelector('#sheet'),r=c.getBoundingClientRect(),k=c.width/r.width,d=c.getContext('2d').getImageData(Math.round((700-r.left)*k)-1,Math.round((450-r.top)*k)-1,3,3).data;return d[0]<90&&d[1]>120}))
    await p.reload();await ready();assert((await look()).like('#00aa55')>60);assert.deepEqual(errors,[]);console.log('Passed pointers')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
