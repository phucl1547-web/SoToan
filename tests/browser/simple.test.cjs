// The simple view: one floating bar, its panel, dragging it to the sides, and all tools still within reach, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  // Without movement, unless that is what is looked at
  const open=async(size={width:1200,height:780},reducedMotion='reduce')=>{
    const c=await browser.newContext({viewport:size,reducedMotion}),p=await c.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),f=k=>p.locator(`#float [data-c="${k}"]`).click(),box=q=>p.locator(q).boundingBox(),seen=async q=>{await wait(40);return p.locator(q).first().isVisible()}
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const objs=async()=>{await wait(450);await ready();return p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(document.querySelector('.tab.on').dataset.id).onsuccess=e=>r(e.target.result));db.close();return b.pages[b.index].objs})}
    const drag=async(x,y,steps=12,q='#float .grip')=>{const g=await box(q);await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();await p.mouse.move(x,y,{steps});await p.mouse.up();await wait(330)},line=async(x,y,u,v)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:10});await p.mouse.up()}
    return {p,f,box,seen,objs,drag,line,ready,wait,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const near=(a,b,m,d=3)=>assert(Math.abs(a-b)<=d,`${m}: ${a} ≠ ${b}`)
  const use=async()=>{
    const {p,f,box,seen,objs,line,ready,wait,snap,done}=await open(),K=p.keyboard;assert(!await seen('#float'));await p.click('#plain');await wait(200)
    for(const q of ['header','aside','#dock','#zoom'])assert(!await seen(q),q+' is out of the way');assert(await seen('#float'));assert(await seen('.tab'))
    // Writing works as always, and a press on the tool in the hand opens what it can do
    await line(500,600,700,620);const n=(await objs()).length;await f('pen');assert(await seen('#dock'));for(const q of ['[data-c=fountain]','[data-c=pencil]','[data-c="#dc473e"]','#thick','[data-c=style-dash]','[data-c=settings]'])assert(await seen('#dock '+q),q);await snap('-pen')
    await p.click('#dock [data-c="#dc473e"]');await p.click('#dock [data-c=style-dash]');assert(await seen('#dock'),'it stays while choosing');await line(500,650,700,670);assert(!await seen('#dock'),'and goes when writing');let o=(await objs()).at(-1);assert.equal(o.color,'#dc473e');assert.equal(o.dash,'dash');assert.equal((await objs()).length,n+1)
    assert.match(await p.locator('#float [data-c=pen] u').getAttribute('style'),/dc473e/)
    // Another pen takes its place in the bar
    await f('pen');await p.click('#dock [data-c=pencil]');assert(await seen('#dock #lead'));await K.press('Escape');assert.equal(await p.locator('#float .on').getAttribute('data-c'),'pencil');assert.equal(await p.locator('#float [data-c=pen]').count(),0);await f('pencil');if(await seen('#dock'))await f('pencil');assert(!await seen('#dock'),'a second press closes it')
    // Pointing at the little tab opens the panel too, leaving closes it, using it keeps it
    await f('marker');assert(!await seen('#dock'));await p.hover('.flare');assert(await seen('#dock'));await p.mouse.move(900,500,{steps:3});await wait(600);assert(!await seen('#dock'),'left');await p.hover('.flare');const d=await box('#dock');await p.mouse.move(d.x+30,d.y+20,{steps:6});await wait(600);assert(await seen('#dock'),'on the panel');await p.click('#dock [data-c="#67d4ff"]');await p.mouse.move(900,500);await wait(600);assert(await seen('#dock'),'used')
    for(const [k,q] of [['erase','#dock [data-c=rub-part]'],['line','#dock [data-c=fig-circle]']]){await f(k);assert(!await seen('#dock'));await f(k);assert(await seen(q),k)}
    await p.click('#dock [data-c=fig-circle]');await line(760,560,860,660);o=(await objs()).at(-1);assert.equal(o.kind,'geo')
    // The hand and the selection have nothing to set
    await f('pan');assert(!await seen('.flare'));await f('select');await p.mouse.click(810,560);await wait(150);assert(await seen('#dock [data-c=remove]'),'what is selected brings its own');await snap('-selected');const a=await box('#dock');assert(a.x+a.width<760||a.y>660||a.y+a.height<560,'beside it');await p.click('#dock [data-c=remove]');assert(!await seen('#dock'))
    await f('undo');assert.equal((await objs()).at(-1).kind,'geo');await done();console.log('use ok')
  }
  const places=async()=>{
    const {p,box,seen,drag,f,ready,wait,snap,done}=await open();await p.click('#plain');await wait(200);const m=await box('main'),X=k=>m.x+m.width*k,Y=k=>m.y+m.height*k,shape=async()=>{const b=await box('#float');return {...b,r:b.x+b.width,b:b.y+b.height,cx:b.x+b.width/2,cy:b.y+b.height/2,tall:b.height>b.width}}
    for(const [side,x,y] of [['top',null,.03],['right',.98,null],['bottom',null,.97],['left',.02,null]])for(const [spot,t] of [['start',.12],['middle',.5],['end',.88]]){
      await drag(X(x??t),Y(y??t));const b=await shape(),tag=side+' '+spot;assert.deepEqual(await p.locator('#float').evaluate(e=>[e.dataset.side,e.dataset.spot]),[side,spot],tag);assert.equal(b.tall,x!==null,tag)
      if(side==='left')near(b.x,m.x+14,tag);if(side==='right')near(b.r,m.x+m.width-14,tag);if(side==='top')near(b.y,m.y+56,tag);if(side==='bottom')near(b.b,m.y+m.height-14,tag)
      const [lo,hi,c,from,to,mid]=x===null?[b.x,b.r,b.cx,m.x,m.x+m.width,X(.5)]:[b.y,b.b,b.cy,m.y,m.y+m.height,Y(.5)];if(spot==='start')near(lo,from+(x===null?14:56),tag);else if(spot==='end')near(hi,to-14,tag);else near(c,mid+(x===null?0:21),tag)
      // The panel opens towards the paper, whole and beside the bar
      if(await p.locator('#float .on').getAttribute('data-c')!=='pen')await f('pen');await f('pen');const d=await box('#dock');assert(d.x>=m.x&&d.y>=m.y&&d.x+d.width<=m.x+m.width+1&&d.y+d.height<=m.y+m.height+1,tag+' inside');assert(d.x>=b.r||d.x+d.width<=b.x||d.y>=b.b||d.y+d.height<=b.y,tag+' beside');if(spot==='middle')await snap('-'+side)
    }
    // One quick pull, a drag that begins on a tool, and a small tremble that is still a press
    await drag(X(.5),Y(.02),1);assert.equal(await p.locator('#float').getAttribute('data-side'),'top');await drag(X(.99),Y(.5),10,'#float [data-c=erase]');assert.equal(await p.locator('#float').getAttribute('data-side'),'right');assert.equal(await p.locator('#float .on').getAttribute('data-c'),'pen','a drag is no press')
    const e=await box('#float [data-c=erase]');await p.mouse.move(e.x+20,e.y+20);await p.mouse.down();await p.mouse.move(e.x+23,e.y+22);await p.mouse.up();assert.equal(await p.locator('#float .on').getAttribute('data-c'),'erase')
    await p.locator('.grip').focus();await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowLeft');await wait(300);assert.deepEqual(await p.locator('#float').evaluate(e=>[e.dataset.side,e.dataset.spot]),['left','middle'])
    // Remembered, with the view
    await drag(X(.9),Y(.98));await p.reload();await ready();assert(await seen('#float'));assert.deepEqual(await p.locator('#float').evaluate(e=>[e.dataset.side,e.dataset.spot]),['bottom','end']);await p.click('#plain');await wait(200);assert(await seen('header')&&await seen('#dock')&&!await seen('#float'));const q=await box('#dock');const z=await box('#zoom');assert(q.x>=182&&q.x+q.width<=z.x,'the dock is back in its place');await done();console.log('places ok')
  }
  const rest=async()=>{
    const {p,f,box,seen,objs,line,ready,wait,snap,done}=await open(),more=async k=>{await f('more');await p.click(`#pop [data-c=${k}]`);await wait(150)},inside=async q=>{const b=await box(q),v=p.viewportSize();assert(b.x>=0&&b.y>=0&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,q+JSON.stringify(b))}
    await p.click('#plain');await wait(200);await f('more');await inside('#pop');await snap('-more');await p.keyboard.press('Escape')
    // Everything else is behind the dots, and opens where it can be seen
    await more('shapes');assert(await seen('#pop .grid'));await inside('#pop');await p.click('#pop [data-c=shape-tri]').catch(async()=>{await p.click('#pop [data-c=two]');await p.click('#pop [data-c=shape-tri]')});await wait(200);assert(await seen('#dock [data-c=construct]'));await p.keyboard.press('Escape')
    await more('export');assert(await seen('#pop [data-c=pdf]'));await inside('#pop');await p.keyboard.press('Escape');await more('paper');assert(await seen('#pop [data-size=large]'));await inside('#pop');await p.keyboard.press('Escape');await p.click('#gear');await p.click('[data-c=cat-look]');await p.click('#setup [data-theme=night]');await inside('#setup .card');await snap('-night');await p.keyboard.press('Escape')
    await f('pen').catch(()=>{});if(!await seen('#dock'))await f('pen');await p.click('#dock [data-c=settings]');assert(await seen('#setup #strength'));await inside('#setup .card');await p.keyboard.press('Escape');await p.click('#shelves');await wait(150);assert(await seen('#shelf .book'));assert(!await p.evaluate(()=>{const b=document.querySelector('#float').getBoundingClientRect();return !!document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('#float')}));await p.keyboard.press('Escape')
    // On a chalkboard, in a small window, and back through the menu
    await p.click('#shelves');await wait(150);await p.click('[data-c=bk-board]');await p.selectOption('#face','green');await p.click('#ok');await p.waitForFunction(()=>document.body.dataset.ground==='green');await ready();await line(500,300,700,320);assert.equal((await objs()).length,1);await more('overview')
    await p.setViewportSize({width:390,height:500});await wait(250);await inside('#float');await f('pen');await inside('#dock');await snap('-small');await p.setViewportSize({width:1200,height:780});await wait(200);await p.click('#plain');await wait(900);assert(await seen('header'));await done();console.log('rest ok')
  }
  // What the bar is made of and what it holds
  const dress=async()=>{
    const {p,f,box,seen,line,objs,ready,wait,snap,drag,done}=await open(),set=async q=>{await f('more');await p.click('#pop [data-c=dress]');for(const s of [].concat(q))await p.click('#setup '+s);await p.keyboard.press('Escape')},look=()=>p.locator('#float').evaluate(e=>e.dataset.look),style=(q,k)=>p.locator(q).first().evaluate((e,k)=>getComputedStyle(e)[k],k)
    await p.click('#plain');await wait(150);assert.equal(await look(),'glass');assert.match(await style('#float .strip','backdropFilter'),/url\(.*#lens/);const m=await p.locator('#lens feImage').evaluateAll(all=>[Math.max(...all.map(e=>+e.getAttribute('x')+ +e.getAttribute('width'))),Math.max(...all.map(e=>+e.getAttribute('y')+ +e.getAttribute('height'))),all[0].getAttribute('href').slice(0,15)]),b=await box('#float');assert(Math.abs(m[0]-b.width)<2&&Math.abs(m[1]-b.height)<2,'the lens fits '+m);assert.equal(m[2],'data:image/png;')
    // Bent most at the rim and not at all in the middle; the rim is the sharp part
    const map=await p.locator('#lens feImage').nth(1).evaluate(async e=>{const i=document.createElement('img');i.src=e.getAttribute('href');await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const y=i.height>>1,k=i.width/e.getAttribute('width'),at=x=>[...g.getImageData(x,y,1,1).data];return [k,6*k,12*k,i.width>>1,i.width-2*k].map(at)});assert(map[0][0]>map[1][0]+15&&map[1][0]>map[2][0]&&map[2][0]>=map[3][0],JSON.stringify(map));assert(Math.abs(map[3][0]-128)<3&&map[3][2]<4&&map[0][2]>230);assert(map[4][0]<40,'the other side looks inwards too')
    // It fits again when it lies down, and can be made less clear
    await drag(600,770);const n=await p.locator('#lens feImage').evaluateAll(all=>Math.max(...all.map(e=>+e.getAttribute('x')+ +e.getAttribute('width'))));{const w=(await box('#float')).width;assert(Math.abs(n-w)<2,n+' '+w)}const g=await p.locator('#float .glide').boundingBox(),on=await p.locator('#float .on').boundingBox();assert(Math.abs(g.x-on.x)<1.5&&Math.abs(g.y-on.y)<1.5,'the highlight came along')
    await f('pen');if(!await seen('#dock'))await f('pen');assert.match(await style('#dock','backdropFilter'),/#lens2/);await p.keyboard.press('Escape')
    // A case with pens: the colour of the ink is on the pen, and the one in use is pulled out
    await set(['[data-kind=case]','[data-stuff=leather]','[data-dye="#c04a63"]']);assert.equal(await look(),'case');assert.equal(await p.locator('#float').evaluate(e=>e.dataset.stuff+getComputedStyle(e).getPropertyValue('--case').trim()),'leather#c04a63');assert.equal(await p.locator('#float .gear').count(),4);assert.match(await p.locator('#float [data-c=erase] .thing').innerHTML(),/#ff9aa6/,'rubber for paper')
    const top=async k=>(await box(`#float [data-c=${k}] .thing`)).y;assert(await top('pen')<await top('marker')-6);await f('marker');assert(await top('marker')<await top('pen')-6,'the other one comes out');await f('marker');await p.click('#dock [data-c="#67d4ff"]');assert.match(await p.locator('#float [data-c=marker]').innerHTML(),/67d4ff/)
    // Which tools, and how large
    const w=(await box('#float')).width;await set(['[data-pick=laser]','[data-pick=line]','[data-size=large]']);assert((await box('#float')).width>w);assert(await seen('#float [data-c=laser]')&&await seen('#float [data-c=marks]')&&!await seen('#float [data-c=line]'));await f('laser');assert(!await seen('#dock'));await snap('-case')
    // Taking the tool in use off the bar leaves it in the hand
    await set('[data-pick=laser]');assert(!await seen('.flare'));await p.keyboard.press('b');await p.reload();await ready();assert.equal(await look(),'case');assert(await seen('#float [data-c=marks]')&&!await seen('#float [data-c=line]'));await set('[data-kind=solid]');assert.equal(await style('#float .strip','backgroundImage'),'none');await line(500,300,700,320);await done();console.log('dress ok')
  }
  // With movement everything ends where it should
  const moving=async()=>{
    const {p,f,box,seen,line,objs,ready,wait,done}=await open(undefined,'no-preference'),n=(await objs()).length;await p.click('#plain');await wait(700);assert(await seen('#float')&&!await seen('header'));assert(!await p.evaluate(()=>document.documentElement.classList.contains('swapping')))
    await f('erase');await wait(80);const a=await box('#float .glide'),b=await box('#float .on');await wait(500);const c=await box('#float .glide');assert(Math.abs(c.y-b.y)<1.5&&Math.abs(a.y-c.y)>1,'it slides');await f('pen');await f('pen');await wait(300);assert(await seen('#dock'));await line(600,600,750,620);assert.equal((await objs()).length,n+1,'writing does not wait for the panel to go');await wait(250);assert(!await seen('#dock'))
    // The tool bar of the full view has the same highlight
    await p.click('#plain');await wait(700);await p.locator('nav [data-c=erase]').click();await wait(500);const g=await box('nav .glide'),o=await box('nav .on');assert(Math.abs(g.x-o.x)<1.5&&Math.abs(g.width-o.width)<1.5);await done();console.log('moving ok')
  }
  // The pages in a glass drawer that slides in; the toolbar steps aside on the same curve
  const drawer=async()=>{
    const {p,seen,ready,wait,snap,done}=await open(undefined,'no-preference'),K=p.keyboard,box=q=>p.locator(q).first().boundingBox();for(let i=0;i<5;i++)await p.click('#plus');assert(!await seen('#leaves'),'the full view has its own button');await p.click('#plain');await wait(900);assert(await seen('#leaves'));assert(!await seen('aside'))
    const run=()=>p.evaluate(async()=>{const a=document.querySelector('aside'),f=document.querySelector('#float'),out=[];document.querySelector('#leaves').click();const t0=performance.now();while(performance.now()-t0<800){await new Promise(requestAnimationFrame);const r=a.getBoundingClientRect();out.push([performance.now()-t0,r.width?r.x:null,f.getBoundingClientRect().x])}return out})
    const way=await run(),a=way.map(v=>v[1]),f=way.map(v=>v[2]);assert(a[0]<-150,'from outside: '+a[0]);await wait(400);assert(Math.abs((await box('aside')).x-14)<.6);assert(Math.max(...a)>14&&Math.max(...a)<17,'settles softly: '+Math.max(...a));assert(f[0]<60&&Math.abs((await box('#float')).x-216)<.6,'the bar goes along: '+f[0]);assert(f.filter(x=>x>25&&x<205).length>1||way.length<12,'and glides')
    const d=await box('aside'),l=await box('.lid');assert(d.y>l.y+l.height&&d.y+d.height<780,'below the tabs');assert.match(await p.locator('aside').evaluate(e=>getComputedStyle(e).backdropFilter),/leaves-glass/);assert.equal(await p.locator('#leaves').getAttribute('aria-expanded'),'true');await snap('-drawer')
    // It does what the list of pages always did
    await p.locator('#pages button').nth(1).click();await ready();assert.equal(await p.locator('#pages button.on').getAttribute('data-c'),'p1');const n=await p.locator('#pages button').count();await K.press('Delete');await wait(300);assert.equal(await p.locator('#pages button').count(),n-1);await K.press('Control+z');await wait(300);assert.equal(await p.locator('#pages button').count(),n);await p.click('#plus');await wait(200);assert.equal(await p.locator('#pages button').count(),n+1)
    // Gone again, also when called back halfway
    const back=await run();assert.equal(back.at(-1)[1],null,'not there at all');assert(Math.abs(back.at(-1)[2]-14)<.6);await p.click('#leaves');await wait(120);await p.click('#leaves');await wait(500);assert(!await seen('aside'));await p.click('#leaves');await wait(700)
    // A board has no pages
    await p.click('#openTab');await p.click('#pop [data-c=newBoard]');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready();await wait(450);assert(!await seen('#leaves'));assert(!await seen('aside'));assert((await box('#float')).x<20);await p.locator('.tab .name').first().click();await ready();await wait(600);assert(await seen('aside'))
    // Dragged beside each other each half has its own, and the button is about the one in use
    const t=await box('.tab:not(.on)');await p.mouse.move(t.x+50,t.y+14);await p.mouse.down();await p.mouse.move(700,300,{steps:5});await p.mouse.move(950,400,{steps:5});await p.mouse.up();await p.waitForSelector('#pane');await wait(2200);assert(await seen('#leaves'));await p.mouse.move(900,600);await p.mouse.down();await p.mouse.up();await wait(300);assert(!await seen('#leaves'),'the board there has none');await p.locator('.tab .name').first().click();await wait(300);assert(await seen('#leaves'));await p.click('#leaves');await wait(500);assert(!await seen('aside'));await done();console.log('drawer ok')
  }
  // Marks stand in the bar, also in one arranged before they did; on a board beside them the way back to the middle
  const home=async()=>{
    const {p,seen,ready,wait,done}=await open(),cam=()=>p.evaluate(async()=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),b=await new Promise(r=>db.transaction('books').objectStore('books').get(document.querySelector('.tab.on').dataset.id).onsuccess=e=>r(e.target.result));db.close();return b.pages[0].cam})
    await p.evaluate(()=>localStorage.setItem('so-toan:simple:v1',JSON.stringify({on:true,tools:['pan','pen','erase']})));await p.reload();await ready();assert(await seen('#float [data-c=marks]'));assert(!await seen('#float [data-c=line]'));assert.equal(await p.locator('#float [data-c=home]').count(),0,'not on pages')
    await p.locator('#float [data-c=marks]').click();await p.click('#pop [data-c=mk-toggle]');await p.waitForSelector('.ribbon');await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=dress]');await p.click('#setup [data-pick=marks]');await p.keyboard.press('Escape');await p.reload();await ready();assert(!await seen('#float [data-c=marks]'),'taken out it stays out');await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=dress]');await p.click('#setup [data-pick=marks]');await p.keyboard.press('Escape')
    await p.click('#openTab');await p.click('#pop [data-c=newBoard]');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready()
    // Control-wheel is a trackpad pinch on Mac. Exercise normal modifier-wheel zoom.
    const modifier=await p.evaluate(()=>navigator.platform.includes('Mac')?'Meta':'Control')
    // The camera starts saving after 900 ms. Wait for the new position on disk, not the previous save indicator.
    const savedCamera=async matches=>{
      const deadline=Date.now()+5000
      let pos
      do{await wait(100);pos=await cam()}while(!matches(pos)&&Date.now()<deadline)
      return pos
    }
    const atHome=()=>savedCamera(c=>c?.[0]===0&&c[1]===0&&c[2]===1)
    const away=async()=>{await p.mouse.move(600,400);for(let i=0;i<5;i++)await p.mouse.wheel(300,420);await p.keyboard.down(modifier);await p.mouse.wheel(0,500);await p.keyboard.up(modifier);const c=await savedCamera(v=>v?.[0]>200&&v[2]<.9);assert(c[0]>200&&c[2]<.9,JSON.stringify(c))}
    await away();const [m,h]=[await p.locator('#float [data-c=marks]').boundingBox(),await p.locator('#float [data-c=home]').boundingBox()];assert(Math.abs(m.y+m.height-h.y)<8,'side by side');await p.locator('#float [data-c=home]').click();assert.deepEqual(await atHome(),[0,0,1])
    await p.click('#plain');await wait(300);await away();await p.click('#zoom [data-c=home]');assert.deepEqual(await atHome(),[0,0,1]);assert.match(await p.locator('#zoom [data-c=fit]').innerText(),/100/);await done();console.log('home ok')
  }
  // The tabs hang from the upper edge over the page, on a plate of the same make as the toolbar
  const hanging=async()=>{
    const {p,seen,line,ready,wait,snap,done}=await open(),K=p.keyboard,box=q=>p.locator(q).first().boundingBox(),make=()=>p.evaluate(()=>document.querySelector('#tabs').dataset.lid)
    assert((await box('main')).y>80);await p.click('#plain');await wait(300);assert.equal((await box('main')).y,0,'the page goes up to the edge');const l=await box('.lid');assert(l.y<0&&l.y+l.height>30&&l.y+l.height<44&&l.width<500,JSON.stringify(l))
    // Nothing of the page starts hidden below them, and between the plates the page can be used
    const leaf=await box('.leaf'),t=await box('.tab.on');assert(leaf.y>t.y+t.height,'clear of the page');await p.locator('#stage').evaluate(s=>s.scrollTop=300);await wait(100);assert.equal(await p.evaluate(()=>document.elementFromPoint(700,20).closest('#stage,#tabs')?.id),'stage');assert.equal(await p.evaluate(()=>document.elementFromPoint(100,20).closest('#stage,#tabs')?.id),'tabs')
    // They draw back while something is written right below them, and return
    await p.mouse.move(700,130);await p.mouse.down();await p.mouse.move(600,50,{steps:6});await wait(60);assert((await box('.lid')).y+(await box('.lid')).height<8,'out of the way');await p.mouse.up();await wait(900);assert((await box('.lid')).y>-30);await K.press('Control+z')
    // A new one, and the one before
    await p.click('#openTab');await p.click('#pop [data-c=new]');await p.click('#ok');await ready();assert.equal(await p.locator('.tab').count(),2);const [u,v]=[await box('.tab.on'),await box('.tab:not(.on)')];assert(Math.abs(u.y-v.y)<.6&&Math.abs(u.height-v.height)<.6,'all of one height');{const l=await box('.lid');assert(u.y+u.height<=l.y+l.height&&u.x>=l.x,'inside the plate')};await p.locator('.tab .name').first().click();await ready()
    // The same make as the bar
    const look=async(k,s)=>{await p.locator('#float [data-c=more]').click();await p.click('#pop [data-c=dress]');await p.click(`#setup [data-kind=${k}]`);if(s)await p.click(`#setup [data-stuff=${s}]`);await K.press('Escape');await wait(120)}
    assert.equal(await make(),'glass');for(const [k,s,want] of [['case','leather','wood'],['case','tin','metal'],['solid',null,'solid'],['glass',null,'glass']]){await look(k,s);assert.equal(await make(),want);await snap('-tabs-'+want)}
    // The point beside the buttons tells whether all is saved, in words when pointed at
    assert.equal(await p.locator('#title').getAttribute('data-state'),'saved');assert((await box('#status')).width<20);await p.hover('#title');await wait(300);assert((await box('#status')).width<20,'the light stays a light')
    await p.reload();await ready();assert.equal(await make(),'glass');await p.click('#plain');await wait(300);assert((await box('main')).y>80);assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.lid')).display),'contents');await done();console.log('hanging ok')
  }
  try{const bad=(await Promise.allSettled([use(),places(),rest(),dress(),hanging(),home()])).concat(await Promise.allSettled([moving()]),await Promise.allSettled([drawer()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the simple view')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
