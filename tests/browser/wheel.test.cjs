// The colour wheel opened by holding the pen still, and the sound that rises with speed, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(reducedMotion='no-preference',simple=true)=>{
    const c=await browser.newContext({viewport:{width:1200,height:780},reducedMotion}),p=await c.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    // What is heard: every filter frequency and gain asked for
    await p.addInitScript(()=>{window.heard=[];window.knocks=0;const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){knocks++;return osc.call(this)};const set=AudioParam.prototype.setTargetAtTime;AudioParam.prototype.setTargetAtTime=function(v,...a){heard.push(v);return set.call(this,v,...a)}})
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();if(simple){await p.click('#plain');await wait(500)}
    const objs=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(document.querySelector('.tab.on').dataset.id).onsuccess=e=>r(e.target.result));db.close();return b.pages[b.index].objs})}
    const petals=()=>p.evaluate(()=>[...document.querySelectorAll('#wheel b')].map(e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,t:r.top,r:r.right,b:r.bottom,on:e.classList.contains('on')}}))
    const press=async(x,y,ms=1750)=>{await p.mouse.move(x,y);await p.mouse.down();await wait(ms)}
    const pens=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('so-toan:pen:v1')||'{}'))
    return {p,wait,objs,petals,press,pens,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const choose=async motion=>{
    const {p,wait,objs,petals,press,pens,snap,done}=await open(motion),n=(await objs()).length
    await press(700,620,300);assert.equal(await p.locator('#wheel .wait').count(),0,'nothing yet');await wait(400);assert.equal(await p.locator('#wheel .wait').count(),1,'a ring fills');await wait(1100)
    let l=await petals();assert.equal(l.length,6);await snap('-open');const blue=l[1];await p.mouse.move((700+blue.x)/2,(620+blue.y)/2,{steps:6});await wait(300);l=await petals();assert.deepEqual(l.map(q=>q.on),[false,true,false,false,false,false],'halfway is enough');await snap('-on')
    await p.mouse.up();const got=(await pens()).color;assert.notEqual(got,'#173a56');await wait(900);assert.equal(await p.locator('.wheel.leaving,.drop').count(),0,'all cleared away');assert(!await p.locator('#wheel').isVisible());assert.equal((await objs()).length,n,'and no ink')
    await p.mouse.move(500,600);await p.mouse.down();await p.mouse.move(700,640,{steps:8});await p.mouse.up();const o=(await objs()).at(-1);assert.equal((await objs()).length,n+1);assert.equal(o.color,got,'the next stroke has it')
    // Let go in the middle, or called off: nothing changes
    await press(700,520);await p.mouse.move(650,520,{steps:3});await p.mouse.move(702,521,{steps:3});await p.mouse.up();assert.equal((await pens()).color,got);assert.equal((await objs()).length,n+1)
    // Moving before it opens is writing
    await press(500,680,900);await p.mouse.move(640,700,{steps:8});await wait(700);assert.equal((await petals()).length,0);await p.mouse.up();assert.equal((await objs()).length,n+2)
    // The highlighter has its own colours, the eraser has none
    await p.locator('#float [data-c=marker]').click();await press(700,560);assert.equal((await petals()).length,5);await p.mouse.move(700,640,{steps:4});await p.mouse.up();assert.notEqual((await pens()).marker,'#ffda40');assert.equal((await pens()).color,got,'only its own')
    await p.locator('#float [data-c=erase]').click();await press(900,700);assert.equal((await petals()).length,0);await p.mouse.up();await done()
  }
  // The ring runs down until the wheel opens, every colour can be taken, also while the wheel still opens, and pointing
  // between two of them does not make them flicker
  const every=async()=>{
    const {p,wait,petals,press,pens,snap,done}=await open(),x=700,y=560,lit=async()=>(await petals()).findIndex(q=>q.on)
    const left=()=>p.evaluate(()=>{const c=document.querySelector('#wheel .wait circle+circle');return c?1+parseFloat(getComputedStyle(c).strokeDashoffset):null})
    await press(x,y,500);const a=await left();await snap('-ring');await wait(400);const b=await left();assert(a>.5&&a<=1&&b<a-.25&&b>0,`runs down: ${a} ${b}`);await p.mouse.move(x,y+90,{steps:5});await wait(60);assert.equal(await left(),null,'moving stops it');await p.mouse.up()
    const inks=await p.evaluate(()=>[...document.querySelectorAll('#dock .swatch')].map(b=>b.dataset.c)),got=[]
    for(let i=0;i<6;i++){const t=-Math.PI/2+i/6*2*Math.PI;await press(x,y,1260);await p.mouse.move(x+70*Math.cos(t),y+70*Math.sin(t),{steps:4});assert.equal(await lit(),i,'lights up at once');await p.mouse.up();got.push((await pens()).color);await wait(120)}
    assert.deepEqual(got,inks,'every colour, the lowest one too')
    // Five colours: straight down lies just between two
    await p.locator('#float [data-c=marker]').click();await press(x,y);await p.mouse.move(x-4,y+60,{steps:6});const first=await lit();assert(first>=0);for(let i=0;i<12;i++){await p.mouse.move(x+(i%2?-5:5),y+60+i);assert.equal(await lit(),first,'no flicker')}
    const own=(await petals())[first===2?3:2];await p.mouse.move(own.x,own.y,{steps:4});assert.equal(await lit(),first===2?3:2,'and the other one can still be had');await p.mouse.up();await done()
  }
  const edges=async()=>{
    const {p,wait,petals,press,done}=await open();await p.locator('#stage').evaluate(s=>s.scrollTop=70);await wait(100)
    for(const [x,y] of [[700,50],[700,772],[100,400],[1125,60],[1125,770]]){await press(x,y);const l=await petals();assert.equal(l.length,6);for(const q of l)assert(q.l>=0&&q.t>=0&&q.r<=1200&&q.b<=780,`outside at ${x},${y}`);for(let i=0;i<6;i++)for(let j=0;j<i;j++)assert(Math.hypot(l[i].x-l[j].x,l[i].y-l[j].y)>36,'apart');await p.mouse.move(x,y);await p.mouse.up();await wait(350)}
    await done()
  }
  const off=async()=>{
    const {p,objs,petals,press,done}=await open('reduce',false),n=(await objs()).length;await p.locator('[data-c=settings]').first().click();await p.click('[data-c=cat-touch]');await p.locator('[data-c=dialing]').click();await p.keyboard.press('Escape')
    await press(700,560);assert.equal((await petals()).length,0);await p.mouse.up();assert.equal((await objs()).length,n+1,'ink as before');await p.reload();await p.waitForTimeout(700);await press(760,600);assert.equal((await petals()).length,0,'remembered');await p.mouse.up();await done()
  }
  const sound=async()=>{
    const {p,wait,done}=await open('reduce')
    // The highest frequency asked of the tip while writing slowly and quickly
    const at=async(steps,gap)=>{await p.evaluate(()=>{heard.length=0});await p.mouse.move(450,600);await p.mouse.down();for(let i=1;i<=steps;i++){await p.mouse.move(450+400*i/steps,600);await wait(gap)}const l=await p.evaluate(()=>heard.filter(v=>v>600&&v<3200).sort((a,b)=>a-b));await p.mouse.up();return l[l.length>>1]}
    const slow=await at(40,25),fast=await at(6,8);assert(slow>0,'the pen is heard');assert(fast>slow*1.25,`faster is higher: ${slow} ${fast}`)
    await p.locator('#float [data-c=pen]').click();await p.locator('#dock [data-c=sound]').click();await p.keyboard.press('Escape');assert.equal(await at(6,8),undefined,'and can be silenced');await done()
  }
  const chalk=async()=>{
    // On a chalkboard: a click as it is set down, then a hiss higher than any pen's. None on paper, or from the highlighter
    const {p,wait,done,snap}=await open('reduce'),stroke=async y=>{await p.evaluate(()=>{knocks=0;heard.length=0});await p.mouse.move(450,y);await p.mouse.down();await wait(30);const k=await p.evaluate(()=>knocks);for(let i=1;i<=8;i++){await p.mouse.move(450+40*i,y);await wait(16)}const l=await p.evaluate(()=>heard.filter(v=>v>600&&v<9000));await p.mouse.up();return {k,high:Math.max(...l)}}
    const paper=await stroke(600);assert.equal(paper.k,0)
    for(const g of ['black','green']){
      await p.click('#openTab');await p.click('#pop [data-c=newBoard]');await p.selectOption('#face',g);await p.click('#ok');await p.waitForFunction(g=>document.body.dataset.ground===g,g);await wait(400)
      const b=await stroke(500);assert(b.k>0,'a click '+g);assert(b.high>paper.high*1.2,`a hiss: ${b.high} ${paper.high}`);await snap('-'+g)
      await p.locator('#float [data-c=marker]').click();assert.equal((await stroke(560)).k,0);await p.locator('#float [data-c=pen]').click()
    }
    await done()
  }
  // Each opens a page of its own, so two at a time can run beside each other
  const jobs=[['choose',()=>choose('no-preference')],['calm',()=>choose('reduce')],['every',every],['edges',edges],['off',off],['sound',sound],['chalk',chalk]]
  await Promise.all([0,1].map(async()=>{while(jobs.length){const [name,f]=jobs.shift();await f();console.log(name+' ok')}}))
  await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
