// The laboratory beside the page: finding a simulation, where it stands, sharing the window, thinking first and trying
// after, what the simulation cannot reach, and that nothing is left running
const assert=require('node:assert/strict'),{PDFDocument}=require('pdf-lib')
;(async()=>{
  const {browser,open}=await require('../lib/labs.cjs')(process.argv[2])
  const mode=t=>t.p.locator('#lab').getAttribute('data-as'),box=(t,s)=>t.p.locator(s).boundingBox(),clean=t=>assert.deepEqual([t.errors,t.net],[[],[]])
  const finding=async()=>{
    const t=await open(),{p,l,c}=t;await c('lab').click();await p.waitForSelector('.labCard');const whole=await p.locator('.labCard').count();assert(whole>=120,'đủ danh mục');await t.wait(400);await t.shot('host-list')
    const first=async q=>{await p.fill('#labQuery',q);return p.locator('.labCard b').first().textContent()} // innerText is empty until a card has been drawn once
    for(const [q,want] of [['dinh luat om','Định luật Ohm'],['nem xien','Chuyển động ném xiên'],['projectile motion','Chuyển động ném xiên'],['mat do','Khối lượng riêng'],['lo xo','Con lắc lò xo'],['H173','Thang đo pH']])assert((await first(q)).startsWith(want),`tìm “${q}” ra ${await first(q)}`)
    await p.fill('#labQuery','khong co gi ca');assert.match(await p.locator('#labCards').innerText(),/Không tìm thấy/);await p.fill('#labQuery','');await l('star-ph-scale').click();await l('subject-fav').click();assert.equal(await p.locator('.labCard').count(),1);await l('subject-Hóa').click();const n=await p.locator('.labCard').count();assert(n>10&&n<whole/2,'lọc theo môn: '+n+' / '+whole)
    // By school. What is for two of them is found under both, and the choice is remembered
    await l('subject-').click();const of=async k=>{await l('level-'+k).click();return p.locator('.labCard .star').evaluateAll(b=>b.map(x=>x.dataset.l.slice(5)))},[m,h,u]=[await of('m'),await of('h'),await of('c')]
    assert(m.includes('fractions-intro')&&!h.includes('fractions-intro')&&!u.includes('fractions-intro'));assert(u.includes('quantum-tunneling')&&!h.includes('quantum-tunneling'));assert(h.includes('collision-lab')&&u.includes('collision-lab')&&!m.includes('collision-lab'));assert.equal(new Set([...m,...h,...u]).size,whole,'bài nào cũng có cấp học')
    assert.equal(await p.locator('[data-l^=level-][aria-pressed=true]').count(),1);await t.shot('host-level')
    await p.reload();await t.saved();await c('lab').click();assert.equal(await l('level-c').getAttribute('aria-pressed'),'true','nhớ cấp học');await l('level-').click();await l('subject-fav').click();assert.equal(await p.locator('.labCard').count(),1,'nhớ yêu thích');clean(t);return 'tìm không dấu, tên trường học, yêu thích, cấp học'
  }
  // Rabbits once left a trail: the canvas has to be wiped before each frame, although its last one is kept for pictures
  const wiped=async()=>{
    const t=await open(),{p}=t;await t.lab('natural-selection');const f=p.frames().filter(f=>f!==p.mainFrame()).at(-1)
    const n=await f.evaluate(async()=>{
      let clears=0,draws=0;const G=WebGLRenderingContext.prototype;for(const k of ['clear','drawElements','drawArrays']){const was=G[k];G[k]=function(...a){k==='clear'?clears++:draws++;return was.apply(this,a)}}
      const s=phet.joist.sim;s.selectedScreenProperty.value=s.simScreens[0];await new Promise(r=>setTimeout(r,400));s.simScreens[0].model.addAMate();clears=draws=0;await new Promise(r=>setTimeout(r,2500));return {clears,draws}
    });assert(n.draws>10&&n.clears>=n.draws*.3&&n.clears>10,'xóa trước mỗi khung hình: '+JSON.stringify(n));
    // Other screens take over the canvases of the ones before. There the arrows of a magnetic field piled up, and showed it as strong far away as near by
    await t.l('list').click();await t.lab('faradays-electromagnetic-lab');const g=p.frames().filter(f=>f!==p.mainFrame()).at(-1),bad=await g.evaluate(async()=>{
      const s=phet.joist.sim,P=phet.scenery.WebGLBlock.prototype,was=P.update,out=new Set;let n=0,on=-1;P.update=function(){const r=was.call(this);n++;if(!this.preserveDrawingBuffer)out.add(on);return r}
      for(on=0;on<s.simScreens.length;on++){s.selectedScreenProperty.value=s.simScreens[on];await new Promise(r=>setTimeout(r,500))}return {bad:[...out],n}
    });assert(bad.n>20&&!bad.bad.length,'màn dùng lại khung vẽ: '+JSON.stringify(bad));clean(t);return 'không để lại vệt, cả khi đổi màn'
  }
  const standing=async()=>{
    const t=await open(),{p,l,c}=t,whole=(await box(t,'#stage')).width;await t.lab('ohms-law');assert.equal(await mode(t),'side');let a=await box(t,'#lab'),b=await box(t,'#stage');assert(Math.abs(a.width-b.width)<30&&a.x<b.x,'chia đôi, thí nghiệm bên trái')
    const g=await box(t,'#labGrip');await p.mouse.move(g.x+g.width/2,g.y+300);await p.mouse.down();await p.mouse.move(500,g.y+300,{steps:5});await p.mouse.up();a=await box(t,'#lab');assert(Math.abs(a.width-500)<12,'kéo thanh giữa');await t.stroke();assert.equal((await t.objects()).length,1,'vẫn viết được bên cạnh')
    await l('more').click();await t.shot('host-more');await p.locator('[data-l=side]').last().click();await t.wait(200);a=await box(t,'#lab');b=await box(t,'#stage');assert(a.x>b.x,'đổi bên');await p.keyboard.press('Escape')
    await l('wide').click();a=await box(t,'#lab');assert(a.width>1380,'toàn màn hình');await t.shot('host-wide');await l('labName').count();await p.locator('#labBar button').first().focus();await p.keyboard.press('Escape');assert.equal(await mode(t),'side','Esc về cạnh trang')
    await l('tuck').click();assert.equal(await mode(t),'tucked');b=await box(t,'#stage');assert(b.width>=whole-1,'thu gọn trả lại cả trang: '+b.width+' / '+whole);await t.shot('host-tucked');await p.locator('#labPill').click();assert.equal(await mode(t),'side')
    await l('more').click();await p.locator('[data-l=float]').last().click();await t.wait(200);assert.equal(await mode(t),'float');await t.shot('host-float');a=await box(t,'#lab');const bar=await p.locator('#labBar .gap').first().boundingBox();await p.mouse.move(bar.x+bar.width/2,bar.y+20);await p.mouse.down();await p.mouse.move(bar.x+bar.width/2-300,bar.y+120,{steps:5});await p.mouse.up();b=await box(t,'#lab');assert(Math.abs(a.x-300-b.x)<3&&Math.abs(a.y+100-b.y)<3,'dời khung nổi')
    await p.reload();await t.saved();await t.lab('ohms-law');a=await box(t,'#lab');assert.equal(await mode(t),'float');assert(Math.abs(a.x-b.x)<3,'nhớ chỗ khung nổi');assert.equal(await p.evaluate(()=>matchMedia('(max-width:760px)').matches),false)
    await p.setViewportSize({width:700,height:900});await t.wait(300);assert.equal(await mode(t),'tabs');await t.shot('host-narrow-1');await p.locator('[data-l=faceBook]').click();await t.wait(300);assert(await p.locator('#live').isVisible());await t.stroke(.3,.6);assert.equal((await t.objects()).length,2,'thẻ Sổ viết được');await t.shot('host-narrow-2');await p.locator('[data-l=faceLab]').click()
    for(const s of await p.locator('#labBar button:visible,#labFoot button:visible').all()){const r=await s.boundingBox();assert(r.height>=40&&r.width>=28,'nút đủ lớn để chạm: '+await s.getAttribute('data-l')+' '+JSON.stringify(r))}
    clean(t);return 'cạnh trang, đổi bên, toàn màn hình, thu gọn, nổi, màn hẹp'
  }
  const thinking=async()=>{
    const t=await open(),{p,l}=t;await t.lab('pendulum-lab');await t.model(()=>{phet.joist.sim.selectedScreenProperty.value=phet.joist.sim.simScreens[0]});await t.wait(300);await t.model(m=>{m.pendula[0].angleProperty.value=.3;m.pendula[0].isUserControlledProperty.value=false;m.isPlayingProperty.value=true});const angle=()=>t.model(m=>m.pendula[0].angleProperty.value)
    await l('more').click();await p.locator('[data-l="step-1"]').last().click();await t.wait(300);assert(await p.locator('#labCover').isVisible(),'kết quả được che lúc dự đoán');await t.shot('host-guess');const a=await angle();await t.wait(400);assert.equal(await angle(),a,'đứng yên trong lúc dự đoán')
    await l('stepTitle').click();await t.until(async()=>(await t.objects()).some(o=>/^Dự đoán/.test(o.text)),'tiêu đề vào sổ');await l('step-2').click();await t.wait(400);assert.equal(await p.locator('#labCover').isVisible(),false);assert.notEqual(await angle(),a,'chạy lại khi thử')
    await l('pause').click();await t.wait(150);const b=await angle();await t.wait(300);assert.equal(await angle(),b,'dừng hình');await l('pause').click();await t.wait(300);assert.notEqual(await angle(),b)
    // Hidden away it does not go on using the computer; Esc goes back one thing at a time, in the end to the page
    await l('tuck').click();await t.wait(200);const d=await angle();await t.wait(300);assert.equal(await angle(),d,'thu gọn thì nghỉ');await p.locator('#labPill').click();await l('step-3').focus();await p.keyboard.press('Escape');assert.equal(await p.locator('.steps').count(),0);await p.locator('#labBar button').first().focus();await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName),'stage')
    clean(t);return 'dự đoán, thử, giải thích; dừng thật khi không nhìn thấy; Esc từng bước'
  }
  const sharing=async()=>{
    // Beside a PDF, and beside a second notebook, the laboratory floats and takes neither away
    const pdf=async()=>{
      const t=await open(),{p,l,c}=t,doc=await PDFDocument.create();doc.addPage([400,500]);const [f]=await Promise.all([p.waitForEvent('filechooser'),c('splitView').click()]);await f.setFiles({name:'de.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())});await p.waitForSelector('.slide.active',{timeout:20000});await t.wait(500)
      await t.lab('ohms-law');assert.equal(await mode(t),'float','có PDF bên cạnh thì khung nổi');assert(await p.locator('.slide.active').isVisible(),'PDF vẫn còn');await t.shot('host-pdf');await l('note').click();await p.waitForSelector('.labTable');await l('picture').click();await t.until(async()=>(await t.objects()).some(o=>o.lab),'hình vào trang ghi chú');await l('close').click();assert(await p.locator('.slide.active').isVisible());clean(t)
    }
    const two=async()=>{
      const t=await open(),{p,l,c}=t;await p.click('#openTab');await p.click('#pop [data-c=new]');await p.fill('#name','Sổ thứ hai');await p.click('#ok');await t.wait(500);await t.saved();await c('splitView').click();await p.waitForSelector('#pane',{timeout:15000});await t.wait(1500);await t.shot('host-split-0')
      await t.lab('ohms-law');assert.equal(await mode(t),'float','đang chia đôi thì khung nổi');assert(await p.locator('#pane').isVisible());await t.shot('host-split');await l('picture').click();await t.until(async()=>(await t.objects()).some(o=>o.lab),'hình vào nửa đang viết');await l('close').click();clean(t)
    }
    await Promise.all([pdf(),two()]);return 'chung cửa sổ với PDF và sổ thứ hai, không lấy mất bên nào'
  }
  const closed=async()=>{
    const t=await open(),{p,l}=t;await t.lab('ohms-law');const f=t.frame();assert.equal(await p.locator('#labView iframe').getAttribute('sandbox'),'allow-scripts')
    const reach=await f.evaluate(async()=>{const r={};try{parent.document.title;r.parent='tới được'}catch{r.parent='chặn'}try{localStorage.length;r.storage='riêng'}catch{r.storage='chặn'}try{await fetch('https://example.com/');r.net='tới được'}catch{r.net='chặn'}try{const w=open('https://example.com/');r.window=w?'mở được':'chặn'}catch{r.window='chặn'}return r});assert.equal(reach.parent,'chặn');assert.equal(reach.net,'chặn');assert.equal(reach.window,'chặn')
    // Messages that are not part of the talk are not listened to
    await f.evaluate(()=>{for(const m of [{lab:1,kind:'hello'},{lab:1,kind:'ready',slug:'x'},'x',{lab:1,kind:'answer',id:1,ok:true,data:{png:'x'}}])parent.postMessage(m,'*')});await t.wait(200);await l('note').click();await p.waitForSelector('.labTable')
    t.errors.length=0;assert.deepEqual(t.net,[]);await l('close').click()
    // Opened and closed again and again: no frame stays, and what the page itself keeps does not keep growing
    const size=async()=>{const s=await p.context().newCDPSession(p);await s.send('HeapProfiler.collectGarbage');const m=(await s.send('Performance.enable'),await s.send('Performance.getMetrics')).metrics;await s.detach();return m.find(x=>x.name==='JSHeapUsedSize').value/1e6}
    const seen=[];for(let i=0;i<20;i++){await t.lab(i%2?'ohms-law':'friction');await l('close').click();await t.until(async()=>p.frames().length===1,'khung lần '+(i+1)+' đã đóng');if(i===5||i===19)seen.push(await size())}
    assert(seen[1]<seen[0]*1.25+4,`bộ nhớ của trang ${seen.map(x=>x.toFixed(1)).join(' → ')} MB`);await t.stroke();assert.equal((await t.objects()).length,1,'viết được sau 20 lần mở');clean(t);return `cách ly; mở và đóng 20 lần, bộ nhớ ${seen.map(x=>x.toFixed(1)).join(' → ')} MB`
  }
  // The other two ways to work: the simple view, whose tools are in one floating bar, and the board without edges
  const views=async()=>{
    const t=await open(),{p,l}=t,put=async n=>{await l('picture').click();await t.until(async()=>(await t.objects()).filter(o=>o.lab).length===n,'hình thứ '+n)}
    const go=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    if(!await p.evaluate(()=>document.body.classList.contains('simple')))await go('plain');await p.waitForFunction(()=>document.body.classList.contains('simple'))
    await t.lab('ohms-law');await put(1);await t.shot('host-simple');await go('pen');await t.stroke();assert.equal((await t.objects()).filter(o=>o.kind==='stroke').length,1,'viết được khi mở thí nghiệm ở giao diện đơn giản')
    // Neither the floating bar nor the row of tabs may lie over the buttons of the laboratory
    const hit=await p.evaluate(()=>[...document.querySelectorAll('#lab [data-l]')].filter(b=>b.offsetParent&&!b.disabled).map(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&b.contains(e)?null:b.dataset.l+' under '+(e?.closest('[id]')?.id||'?')}).filter(Boolean));assert.deepEqual(hit,[],'nút của thí nghiệm bị che')
    await l('close').click();await go('plain');await p.waitForFunction(()=>!document.body.classList.contains('simple'))
    await p.click('#openTab');await p.click('#pop [data-c=newBoard]');await p.click('#ok');await t.wait(700);await t.lab('ohms-law');await put(2);await t.shot('host-board')
    const [a]=(await t.objects()).filter(o=>o.lab).slice(-1);assert(a.w>150&&a.h>90,'hình trên bảng đủ lớn');await go('pen');await t.stroke();await p.keyboard.press('Control+z');await p.keyboard.press('Control+z');await t.until(async()=>(await t.objects()).filter(o=>o.lab).length===1,'hoàn tác trên bảng');clean(t);return 'giao diện đơn giản và bảng vô hạn: chèn, viết, hoàn tác'
  }
  const all={finding,wiped,standing,thinking,sharing,views,closed},only=process.argv[3]?.split(',')||Object.keys(all),got=[]
  for(let i=0;i<only.length;i+=3)got.push(...await Promise.allSettled(only.slice(i,i+3).map(k=>all[k]())))
  for(const g of got)console.log(g.status==='fulfilled'?'✓ '+g.value:'✗ '+String(g.reason.stack||g.reason).slice(0,700))
  await browser.close();if(got.some(g=>g.status!=='fulfilled'))process.exit(1)
})().catch(e=>{console.error(e);process.exit(1)})
