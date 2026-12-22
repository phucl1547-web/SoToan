// The laser fades away instead of vanishing, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async({board,fast}={})=>{
    const c=await browser.newContext({viewport:{width:1300,height:900}}),p=await c.newPage(),errors=[]
    p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),click=k=>p.locator(`[data-c="${k}"]`).first().click()
    if(fast)await p.addInitScript(()=>localStorage.setItem('so-toan:pen:v1',JSON.stringify({fast:true})))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    if(board){await click('library');await click('newBoard');await p.fill('#name','Laser');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()}else await click('add')
    await ready();await click('laser')
    const o=await p.locator('#live').boundingBox(),path=async(pts,up=true)=>{await p.mouse.move(o.x+pts[0][0],o.y+pts[0][1]);await p.mouse.down();for(const [x,y] of pts.slice(1))await p.mouse.move(o.x+x,o.y+y,{steps:8});if(up)await p.mouse.up()}
    // Freeze the fades at a moment, so that checks do not depend on how busy the computer is
    const glows=t=>p.evaluate(t=>[...document.querySelectorAll('.glow')].map(e=>{const [a]=e.getAnimations(),was=a.playState,s=a.playState==='paused'?a.currentTime:null;if(t!==undefined){a.pause();a.currentTime=t}const r=e.getBoundingClientRect();return {o:+getComputedStyle(e).opacity,state:was,at:s,x:r.x,y:r.y,w:r.width,h:r.height}}),t)
    const play=()=>p.evaluate(()=>document.querySelectorAll('.glow').forEach(e=>e.getAnimations()[0].play()))
    const red=()=>p.evaluate(()=>{const c=document.querySelector('#live'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>60)n++;return n})
    return {c,p,o,ready,click,path,glows,play,red,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const page=async fast=>{
    const {p,o,click,path,glows,play,red,ready,done}=await open({fast}),line=[[200,200],[320,260],[450,190]]
    // One stroke: full strength first, weaker and weaker, then gone
    await path(line);await p.waitForTimeout(60);let g=await glows(0);assert.equal(g.length,1);assert.equal(g[0].o,1);assert.equal(await red(),0,'the wet stroke has moved over')
    assert(g[0].x<o.x+199&&g[0].x+g[0].w>o.x+451&&g[0].y<o.y+190&&g[0].y+g[0].h>o.y+258,'in the same place')
    const look=async n=>p.screenshot({clip:{x:o.x+180,y:o.y+170,width:290,height:110},...shot?{path:shot+'-'+n+'.png'}:{}})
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
    await p.waitForTimeout(430);await ready();const n=await p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),[b]=await new Promise(r=>db.transaction('books').objectStore('books').getAll().onsuccess=e=>r(e.target.result));db.close();return b.pages[b.index].objs.length});assert.equal(n,1);await done();console.log(fast?'fast ok':'page ok')
  }
  const board=async()=>{
    const {p,o,click,path,glows,play,done}=await open({board:true})
    await path([[400,300],[600,380]]);const [a]=await glows(700);assert(a.x<o.x+400&&a.x+a.w>o.x+600)
    await p.mouse.move(700,500);await p.mouse.wheel(60,140);await p.waitForTimeout(120);let [b]=await glows();assert(Math.abs(b.x-a.x+60)<2&&Math.abs(b.y-a.y+140)<2,'follows the camera')
    await p.keyboard.down('Control');await p.mouse.wheel(0,-200);await p.keyboard.up('Control');await p.waitForTimeout(200);const [c]=await glows(),k=c.w/b.w;assert(k>1.3);assert(Math.abs((c.x-700)-(b.x-700)*k)<3&&Math.abs((c.y-500)-(b.y-500)*k)<3,'zooms with it')
    // Another book takes it away
    await click('library');await click('newBoard');await p.fill('#name','Khác');await p.click('#ok');await p.waitForFunction(()=>!document.querySelector('.glow'));await done();console.log('board ok')
  }
  try{const bad=(await Promise.allSettled([page(false),page(true),board()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the fading laser')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
