// Dragging what is selected from one page to another, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:900}}),_=await require('./tests-bar.cjs')(c),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000)
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const wait=ms=>p.waitForTimeout(ms),ready=async()=>{await wait(430);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))},K=p.keyboard,M=p.mouse
    const click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click(),snap=async n=>{if(shot)await p.screenshot({path:shot+'-'+n+'.png'})}
    const pages=async()=>{await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),q=k=>new Promise(r=>{const g=db.transaction('books').objectStore('books')[k]();g.onsuccess=()=>r(g.result)});const keys=await q('getAllKeys'),v=await q('getAll');db.close();const by=new Map(keys.map((k,i)=>[k,v[i]])),b=[...by.values()].find(b=>b.title==='Keo');return b.pages.map(x=>x.objs||by.get(b.id+'/'+x.key)||[])})}
    const leaf=i=>p.evaluate(i=>{const r=document.querySelectorAll('.leaf')[i].getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}},i)
    const at=async(i,x,y,w=1000)=>{const l=await leaf(i);return [l.x+x*l.w/w,l.y+y*l.w/w]},scroll=y=>p.evaluate(y=>{document.querySelector('#stage').scrollTop=y},y),top=()=>p.evaluate(()=>document.querySelector('#stage').scrollTop)
    // Ink on screen in a clip: what differs from paper
    const dark=clip=>p.screenshot({clip}).then(b=>p.evaluate(async d=>{const i=new Image();i.src='data:image/png;base64,'+d;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const a=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let k=0;k<a.length;k+=4)if(a[k]<90&&a[k+1]<110)n++;return n},b.toString('base64')))
    const drag=async(a,b,n=14)=>{await M.move(...a);await M.down();for(let i=1;i<=n;i++){await M.move(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);await wait(12)}}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await p.click('#openTab');await p.click('#pop [data-c=new]');if(await p.locator('#name').isVisible().catch(()=>false)){await p.fill('#name','Keo');await p.click('#ok')}else{await p.locator('.tab.on, .tab[aria-selected=true]').last().dblclick();await K.press('Control+a');await K.type('Keo');await K.press('Enter')}
    await ready();return {c,p,errors,wait,ready,K,M,click,snap,pages,leaf,at,scroll,top,dark,drag,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const mid=o=>[o.x+o.w/2,o.y+o.h/2]
  const figure=async()=>{
    const {p,wait,K,M,click,snap,pages,leaf,at,scroll,dark,drag,done}=await open();await click('add');await click('add');await scroll(0);await wait(300)
    await click('shapes');await click('three');await click('shape-pyr4');await click('labels');let all=await pages();assert.deepEqual(all.map(q=>q.length),[1,0,0]);const was=all[0][0]
    // Both pages in view. The picture must be whole while it crosses the edge
    for(let i=0;i<4;i++)await K.press('Control+-');await scroll(0);await wait(500);const f=(await leaf(0)).w/1000,edge=(await leaf(0)).b;assert(f<.6&&edge<850)
    const clip=(x,y,w,h)=>({x:Math.round(x),y:Math.round(y),width:Math.round(w),height:Math.round(h)}),W=was.w*f,H=was.h*f,from=await at(0,...mid(was)),full=await dark(clip(from[0]-W/2,from[1]-H/2,W,H))
    const X=from[0]+20;await drag(from,[X,edge+9]);await wait(150);assert.equal(await p.locator('.lent').count(),1)
    await snap('across');const bars=on=>p.evaluate(on=>{for(const q of ['#dock','#tip','#zoom'])document.querySelector(q).style.visibility=on?'':'hidden'},on);await bars(false);const seen=await dark(clip(X-W/2,edge+9-H/2,W,H));await bars(true);assert(seen>full*.8,'whole while crossing: '+[seen,full])
    const Y=edge-90;await scroll(400);await wait(200);await M.move(X,Y,{steps:6});await wait(120);assert.equal(await p.locator('.leaf.aim').count(),1);await snap('aim');await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[0,1,0]);let o=all[1][0];assert.equal(await p.locator('.lent,.leaf.aim,.leaf.lending').count(),0)
    assert(Math.abs(o.w-was.w)<.01&&Math.abs(o.h-was.h)<.01,'same size');const now=await at(1,...mid(o));assert(Math.hypot(now[0]-X,now[1]-Y)<4,'stays where it was let go: '+[now,X,Y]);await snap('landed')
    // It is still selected and can be used at once; one step takes it all back
    assert.equal(await p.locator('#dock [data-c=rotate]').count(),1);await K.press('Control+z');all=await pages();assert.deepEqual(all,[[was],[],[]]);await K.press('Control+y');all=await pages();assert.deepEqual(all.map(q=>q.length),[0,1,0]);assert.deepEqual(all[1][0],o)
    // Let go across the edge: it goes wholly to the page that has the middle of it
    await K.press('Escape');await click('select');await scroll(300);await wait(300);const e1=(await leaf(0)).b,low=async i=>{const q=(await pages())[i][0];return at(i,q.x+q.w*.5,q.y+q.h*.5)}
    let g=await low(1);await M.click(...g);await wait(150);await drag(g,[X,e1+18+H*.2]);assert.equal(await p.locator('.lent').count(),1);await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[0,1,0]);assert(Math.abs(all[1][0].y-6)<.01,'not cut off above: '+all[1][0].y);await snap('snapped')
    g=await low(1);await drag(g,[X,e1-H*.2]);await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[1,0,0],'back up');const tall=await p.evaluate(()=>{const r=document.querySelector('.leaf').getBoundingClientRect();return r.height/r.width*1000});assert(Math.abs(all[0][0].y+all[0][0].h-tall+6)<1.5,'not cut off below: '+[all[0][0].y+all[0][0].h,tall])
    await p.reload();assert.deepEqual((await pages()).map(q=>q.length),[1,0,0]);await done()
  }
  const roll=async()=>{
    // A group of ink, dragged to the lower edge of the window: the pages roll on by themselves
    const {p,wait,K,M,click,snap,pages,leaf,at,top,drag,done}=await open();await click('add');await click('add');await p.evaluate(()=>{document.querySelector('#stage').scrollTop=0});await wait(300);await click('pen')
    for(const y of [200,240,280]){const a=await at(0,300,y),b=await at(0,460,y+20);await drag(a,b,8);await M.up()}
    await click('select');const c=[await at(0,250,150),await at(0,520,150),await at(0,520,350),await at(0,250,350)];await M.move(...c[0]);await M.down();for(const q of [...c.slice(1),c[0]])await M.move(...q,{steps:8});await M.up();await wait(150)
    let all=await pages();const was=all[0];assert.equal(was.length,3);const s=await at(0,380,250),t0=await top();await drag(s,[s[0]+40,872]);await p.waitForFunction(t=>document.querySelector('#stage').scrollTop>t+1500,t0);await snap('rolled')
    await M.move(s[0]+40,500,{steps:5});await wait(250);const t1=await top();await wait(250);assert.equal(await top(),t1,'rolling stops away from the edge');await snap('rolled2');await M.up();all=await pages();assert.equal(all[0].length,0);const on=all.findIndex(q=>q.length);assert(on>0);assert.equal(all[on].length,3)
    const X=q=>q.pts[0][0],Y=q=>q.pts[0][1],d=[X(all[on][0])-X(was[0]),Y(all[on][0])-Y(was[0])];all[on].forEach((q,i)=>q.pts.forEach((v,j)=>assert(Math.hypot(v[0]-was[i].pts[j][0]-d[0],v[1]-was[i].pts[j][1]-d[1])<.02,'the group keeps its shape')))
    await K.press('Control+z');all=await pages();assert.deepEqual(all[0],was);await done()
  }
  const wide=async()=>{
    // To a page that lies on its side, and never lost beyond the first or last page
    const {p,wait,K,M,click,snap,pages,leaf,at,scroll,drag,done}=await open();await click('add');await wait(300);await click('page');await click('turn');await wait(400);await scroll(0);await wait(300)
    await K.press('PageUp');await wait(300);await click('shapes');await click('two');await click('shape-tri');let all=await pages();const at0=all.findIndex(q=>q.length),was=all[at0][0];assert.equal(at0,0)
    for(let i=0;i<4;i++)await K.press('Control+-');await wait(300);await scroll(0);await wait(500);const s=await at(0,...mid(was)),e=(await leaf(0)).b;await drag(s,[s[0]+150,e+120]);await snap('towide');await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[0,1]);await snap('wide');assert(Math.abs(all[1][0].w-was.w)<.01)
    const o=all[1][0],W=await p.evaluate(()=>{const r=document.querySelectorAll('.leaf')[1].getBoundingClientRect();return r.width>r.height?1600:1000}),g=await at(1,o.x+o.w/2,o.y+o.h*.7,W);await drag(g,[g[0]+3000,g[1]+9000]);await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[0,1]);const h=await p.evaluate(W=>{const r=document.querySelectorAll('.leaf')[1].getBoundingClientRect();return r.height/r.width*W},W);const z=all[1][0];assert(z.y+z.h<=h+16&&z.x<=W-15,'still on the paper '+[z.x,z.y,W,h]);await done()
  }
  const kinds=async()=>{
    // Everything that can be selected goes along, also with a finger
    const {c,p,wait,K,M,click,snap,pages,leaf,at,scroll,drag,done}=await open();await click('add');for(let i=0;i<4;i++)await K.press('Control+-');await scroll(0);await wait(400)
    const over=async(n,move)=>{let all=await pages();const o=all[0].at(-1);assert.equal(all[0].length,1,'on the first page');const a=await at(0,...mid(o)),e=(await leaf(0)).b;await (move||drag)(a,[a[0]-60+n*30,e+60]);await M.up();all=await pages();assert.deepEqual(all.map(q=>q.length),[0,n],o.kind);assert.equal(all[1].at(-1).kind,o.kind);await K.press('Escape');await K.press('PageUp');await wait(450);await scroll(0);await wait(150)}
    await K.press('PageUp');await wait(300)
    await click('graph');await p.fill('#source','x^2-3');await p.click('#ok');await over(1)
    await click('text');await p.locator('#body textarea').fill('Bài 1');await p.click('#ok');await over(2)
    await click('formula');await p.fill('#source','\\frac{a}{b}');await wait(300);await p.click('#ok');await over(3)
    await p.evaluate(async()=>{const c=Object.assign(document.createElement('canvas'),{width:200,height:120}),x=c.getContext('2d');x.fillStyle='#c02040';x.fillRect(0,0,200,120);const d=new DataTransfer();d.items.add(new File([await new Promise(r=>c.toBlob(r))],'a.png',{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});await over(4)
    await click('tape');const a=await at(0,300,500),b=await at(0,600,560);await drag(a,b);await M.up();await click('select');await M.click((a[0]+b[0])/2,(a[1]+b[1])/2);await wait(150);await over(5);await click('select')
    // By default a finger moves the page, so it is told to write first
    await click('pen');await p.evaluate(()=>{const b=document.createElement('button');b.dataset.c='touch';document.body.append(b);b.click();b.remove()});await wait(150)
    await click('shapes');await click('two');await click('shape-axes');const cdp=await c.newCDPSession(p),touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1],id:1}]:[]})
    await over(6,async(a,b)=>{await touch('touchStart',a);for(let i=1;i<=12;i++){await touch('touchMove',[a[0]+(b[0]-a[0])*i/12,a[1]+(b[1]-a[1])*i/12]);await wait(12)}await touch('touchEnd')})
    await scroll(400);await wait(500);await snap('kinds');await p.reload();await wait(500);assert.deepEqual((await pages()).map(q=>q.length),[0,6]);await done()
  }
  try{let bad=0;await Promise.all([figure,roll,wide,kinds].map(f=>f().then(()=>console.log(f.name,'ok'),e=>{bad++;console.error(f.name,e)})));if(bad)throw Error(bad+' failed');console.log('Passed dragging across pages')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
