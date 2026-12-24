// The zoom wheel of the hand: held by the key or by a press, on boards, pages, a PDF beside notes and in both halves, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{PDFDocument}=require('pdf-lib'),{pathToFileURL}=require('url'),{resolve}=require('path'),shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(reducedMotion='no-preference')=>{
    const c=await browser.newContext({viewport:{width:1280,height:820},reducedMotion}),p=await c.newPage(),errors=[],wait=ms=>p.waitForTimeout(ms),M=p.mouse,K=p.keyboard;p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.stack));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),run=(k,f=p)=>f.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    const at=(k,f=p)=>f.evaluate(k=>{const e=document.querySelector(`#zoomer b[data-zoom="${k}"]`);if(!e)return null;const m=/(-?[\d.]+)px (-?[\d.]+)px/.exec(e.style.translate),z=/(-?[\d.]+)px (-?[\d.]+)px/.exec(e.parentNode.style.translate);return [+m[1]+ +z[1],+m[2]+ +z[2]]},k)
    const isOpen=(f=p)=>f.evaluate(()=>!!document.querySelector('#zoomer b'))
    const z=(f=p)=>f.evaluate(()=>parseFloat([...document.querySelectorAll('[data-c=fit]')][0].textContent.replace(',','.')))
    const mode=()=>p.evaluate(()=>[...document.querySelectorAll('nav [data-c].on')].map(b=>b.dataset.c).join())
    // The middle of the dark ink near a point, on the screen
    const ink=(x,y,r=60,f=p)=>f.evaluate(([x,y,r])=>{const s=document.querySelector('#sheet'),b=s.getBoundingClientRect(),k=s.width/b.width,t=document.createElement('canvas');t.width=t.height=2*r*k;const c=t.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,t.width,t.width);c.drawImage(s,(x-r-b.left)*k,(y-r-b.top)*k,2*r*k,2*r*k,0,0,t.width,t.width);const d=c.getImageData(0,0,t.width,t.width).data;let n=0,X=0,Y=0;for(let i=0;i<d.length;i+=4)if(d[i]<120){n++;X+=i/4%t.width;Y+=Math.floor(i/4/t.width)}return n?[x-r+X/n/k,y-r+Y/n/k]:null},[x,y,r])
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    return {c,p,M,K,wait,ready,run,at,isOpen,z,mode,ink,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const board=async(o)=>{await o.run('newBoard');await o.wait(300);await o.p.click('#ok');await o.wait(600);await o.run('pen')}
  const dot=async(o,x,y)=>{await o.M.move(x,y);await o.M.down();await o.wait(30);await o.M.up();await o.wait(200)}
  const near=(a,b,by,m)=>assert(a&&Math.hypot(a[0]-b[0],a[1]-b[1])<=by,`${m}: ${a} ${b}`)
  const onBoard=async()=>{
    const o=await open(),{M,K,wait,at,isOpen,z,mode,ink}=o;await board(o);await dot(o,600,420)
    // By the key alone: a ring, then the wheel. Letting go closes it and gives the pen back
    await M.move(600,420);await K.down('h');await o.p.waitForFunction(()=>document.querySelector('#zoomer>.wait')&&!document.querySelector('#zoomer b'),null,{polling:'raf',timeout:2000});await wait(500);assert(await isOpen());if(shot)await o.p.screenshot({path:shot+'-board.png'})
    // Larger while over it, round the dot; then nothing more in the middle
    const i=await at('in');await M.move(...i,{steps:5});await wait(700);const a=await z();assert(a>130,'larger: '+a);if(shot)await o.p.screenshot({path:shot+'-in.png'});await M.move(600,420,{steps:4});await wait(200);const b=await z();await wait(300);assert.equal(await z(),b,'stops');near(await ink(600,420),[600,420],2,'the spot stays')
    await M.move(...await at('out'),{steps:5});await wait(900);assert(await z()<b*.7);await M.move(600,425,{steps:3});assert(await isOpen())
    await K.up('h');await wait(350);assert(!await isOpen());assert.equal(await mode(),'pen');near(await ink(600,420),[600,420],1.5,'after smaller')
    // Neither passing over a size nor resting on it takes it; letting go there does, and the next hand moves the paper from there
    await M.move(600,420);await K.down('h');await wait(550);const s=await z(),n=await at('near');await M.move(...n,{steps:4});await wait(900);assert(await isOpen());assert.equal(await z(),s,'only rested');await M.move(600,420,{steps:4});await K.up('h');await wait(700);assert(!await isOpen());assert.equal(await z(),s,'only passed')
    await K.down('h');await wait(550);await M.move(...n,{steps:4});await K.up('h');await wait(1300);assert(!await isOpen());assert.equal(await z(),200);assert.equal(await mode(),'pen');near(await ink(600,420),[600,420],1.5,'the size keeps the spot')
    await M.move(600,420);await K.down('h');await M.move(630,460,{steps:4});await wait(150);near(await ink(630,460),[630,460],4,'the hand goes on');await K.up('h');assert.equal(await mode(),'pen')
    // With the tool and a press. Moving first is only moving
    await o.run('pan');await M.move(630,460);await M.down();await M.move(660,470,{steps:6});await wait(900);assert(!await isOpen(),'moved first');await M.up();near(await ink(660,470),[660,470],2,'panned')
    await M.down();await wait(550);assert(await isOpen());await M.move(...await at('normal'),{steps:4});await M.up();await wait(1300);assert.equal(await z(),100);assert(!await isOpen());near(await ink(660,470),[660,470],1.5,'normal')
    // All that is written, wherever it lies
    await o.run('pen');await dot(o,200,200);await dot(o,1000,650);await o.run('pan');await M.move(700,400);for(let i=0;i<5;i++)await M.wheel(500,400);await wait(300)
    await M.down();await wait(550);await M.move(...await at('wide'),{steps:4});await M.up();await wait(1900);const w=await o.p.evaluate(()=>{const s=document.querySelector('#sheet'),t=document.createElement('canvas');t.width=s.width;t.height=s.height;const c=t.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,t.width,t.height);c.drawImage(s,0,0);const d=c.getImageData(0,0,t.width,t.height).data;let l=1e9,r=0;for(let i=0;i<d.length;i+=4)if(d[i]<110){const x=i/4%t.width;l=Math.min(l,x);r=Math.max(r,x)}return r-l});assert(w>700,'both ends in view: '+w)
    // Letting go beside the sizes, or Escape on one, closes without taking it
    const e=await z();await M.move(640,400);await M.down();await wait(550);await M.move(...await at('near'),{steps:3});await wait(150);await M.move(640,400,{steps:3});await M.up();await wait(900);assert.equal(await z(),e);await M.down();await wait(550);await M.move(...await at('near'),{steps:3});await K.press('Escape');await wait(300);assert(!await isOpen());await M.up();await wait(700);assert.equal(await z(),e)
    // A press before the size is reached stops there
    await M.move(640,400);await M.down();await wait(550);await M.move(...await at('near'),{steps:3});await M.up();await wait(200);await M.down();await wait(80);const q=await z();await wait(900);assert.equal(await z(),q);assert(q<200,'stopped at '+q);await M.up();await wait(300);assert.equal(await z(),q)
    // At the corner it stays inside the window, and what it opens under does nothing yet
    await M.move(400,790);await M.down();await wait(550);for(const k of ['near','normal','wide','in','out']){const [x,y]=await at(k);assert(x>30&&y>30&&x<1250&&y<790,k+' '+x+' '+y)}await wait(900);assert.equal(await z(),q);await M.up();await o.done();console.log('board ok')
  }
  const onPages=async()=>{
    const o=await open(),{M,K,wait,at,isOpen,z,ink}=o;await o.run('pen');const x=640,y=470
    // Something on both pages, and a third one left empty
    await dot(o,x,y);await M.wheel(0,2500);await wait(700);await dot(o,x,y);await wait(300);await M.wheel(0,-5000);await wait(700)
    await M.move(x,y);await K.down('h');await wait(550);assert(await isOpen());const get=()=>o.p.evaluate(([x,y])=>{for(const l of document.querySelectorAll('.leaf')){const r=l.getBoundingClientRect();if(y>=r.top&&y<=r.bottom)return [(x-r.left)/r.width,(y-r.top)/r.height]}},[x,y]),a=await get()
    await M.move(...await at('in'),{steps:4});await wait(800);await M.move(x,y,{steps:3});await wait(200);assert(await z()>130);const b=await get();assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.004,`${a} ${b}`)
    await M.move(...await at('wide'),{steps:4});await K.up('h');await wait(1900);assert(!await isOpen());const v=await o.p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect();return [...document.querySelectorAll('.leaf')].map(l=>{const r=l.getBoundingClientRect();return r.top>=s.top-1&&r.bottom<=s.bottom+1})});assert(v.every(Boolean),'the written pages in view: '+v);if(shot)await o.p.screenshot({path:shot+'-wide.png'})
    await M.move(x,y);await K.down('h');await wait(550);await M.move(...await at('near'),{steps:4});await K.up('h');await wait(1700);assert.equal(await z(),180)
    await K.down('h');await wait(550);assert(await isOpen());await M.move(...await at('normal'),{steps:4});await K.up('h');await wait(1700);assert.equal(await z(),100)
    // A short press still changes the tool for good
    await wait(200);await K.press('h');assert.equal(await o.mode(),'pan');await wait(900);assert(!await isOpen())
    // Beside notes: over the PDF it is about the PDF
    const d=await PDFDocument.create();for(let i=0;i<4;i++)d.addPage([400,560]).drawText('Trang '+(i+1));const b64=Buffer.from(await d.save()).toString('base64')
    await o.p.evaluate(b=>{const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'a.pdf',{type:'application/pdf'}));const s=document.querySelector('#stage');for(const t of ['dragover','drop'])s.dispatchEvent(new DragEvent(t,{bubbles:true,cancelable:true,dataTransfer:d}))},b64);await o.p.waitForSelector('.slide');await wait(1200);await o.ready()
    const pdf=()=>o.p.evaluate(()=>parseFloat(document.querySelector('[data-c=refFit]').textContent)),r=await o.p.locator('#slides').boundingBox(),P=[r.x+r.width/2,r.y+r.height/2],was=await z()
    await M.move(...P);await M.down();await wait(550);assert(await isOpen());await M.move(...await at('near'),{steps:4});await M.up();await wait(1400);assert.equal(await pdf(),200);assert.equal(await z(),was)
    await M.move(...P);await K.down('h');await wait(550);await M.move(...await at('out'),{steps:4});await wait(600);await K.up('h');assert(await pdf()<170);assert.equal(await z(),was);await o.done();console.log('pages and PDF ok')
  }
  const halves=async()=>{
    const o=await open(),{p,M,K,wait,at,isOpen,z}=o;await board(o);await o.ready();await o.run('splitView');await wait(300);await p.locator('#pop .book').first().click().catch(()=>{});await p.waitForSelector('#pane');await wait(1600)
    const f=()=>p.frames().find(f=>f!==p.mainFrame()),box=await p.locator('#pane').boundingBox(),G=[box.x+box.width/2,box.y+400],H=[box.x>300?box.x/2:box.x+box.width+300,420],g=async k=>{const q=await at(k,f());return [q[0]+box.x,q[1]+box.y]}
    await o.run('pen')
    // The keyboard is with this half, the pointer over the other one
    for(const focus of ['here','there']){
      const own=focus==='here'?H:G;await M.move(...own);await o.run('pan');await M.down();await M.move(own[0]+12,own[1],{steps:3});await M.up();await o.run('pen');await wait(300)
      for(const side of ['there','here']){
        const far=side==='there',P=far?G:H,F=far?f():p.mainFrame(),O=far?p.mainFrame():f(),tag=`keys ${focus}, pointer ${side}`,a=await z(F),b=await z(O)
        await M.move(P[0]-20,P[1]);await M.move(...P,{steps:3});await K.down('h');await wait(900);assert(await isOpen(F),tag);assert(!await isOpen(O),tag+': only one');await M.move(...far?await g('in'):await at('in'),{steps:4});await wait(600);await K.up('h');await wait(350);assert(!await isOpen(F),tag+': closed');assert(await z(F)>a*1.15,tag+': larger');assert.equal(await z(O),b,tag+': the other is as it was');assert.equal(await o.mode(),'pen',tag)
      }
    }
    // Held down without the wheel the key moves the half under the pointer
    const spot=()=>f().evaluate(()=>{const s=document.querySelector('#stage');return [s.scrollLeft,s.scrollTop]}),s=await spot();await M.move(...H);await M.down();await M.up();await M.move(...G);await K.down('h');await wait(80);await M.move(G[0],G[1]-90,{steps:8});await wait(150);await K.up('h');const t=await spot();assert(t[1]>s[1]+60,`moves: ${s} ${t}`)
    // A press in the other half
    await o.run('pan');await wait(300);await M.move(...G);await M.down();await wait(900);assert(await isOpen(f()));await M.move(...await g('normal'),{steps:4});await M.up();await wait(1500);assert.equal(await z(f()),100);await o.done();console.log('halves ok')
  }
  const off=async()=>{
    const o=await open('reduce'),{M,K,wait,isOpen,z,at}=o;await board(o)
    await M.move(600,420);await K.down('h');await wait(550);assert(await isOpen());await M.move(...await at('near'));await K.up('h');await wait(80);assert.equal(await z(),200,'at once')
    await o.run('cat-touch');await o.p.locator('#setup [data-c=zoomDial]').click();await K.press('Escape');for(const again of [0,1]){if(again){await o.p.reload();await o.ready();await wait(400)}await M.move(600,425);await K.down('h');await wait(950);assert(!await isOpen());await K.up('h');await wait(100)}
    await o.done();console.log('setting ok')
  }
  const bad=(await Promise.allSettled([onBoard(),onPages(),halves(),off()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);await browser.close();process.exit(bad.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
