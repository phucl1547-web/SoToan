// What goes from the laboratory into the notebook: pictures, tables, curves and writing, what is stored with them,
// taking them back in one step, and opening the simulation again as it was
const assert=require('node:assert/strict')
;(async()=>{
  const {browser,open}=await require('../lib/labs.cjs')(process.argv[2])
  const kinds=async t=>(await t.objects()).map(o=>o.kind).sort().join(),ohm=async()=>{
    const t=await open(),{p,l,c}=t;await t.lab('ohms-law');await l('note').click();await p.waitForSelector('.labTable')
    await t.model(m=>{m.resistanceProperty.value=250});await l('note').click();await t.until(async()=>await p.locator('.labTable tr').count()===3,'hai dòng số liệu')
    assert.match((await p.locator('.labTable').innerText()).replace(/\s+/g,' '),/4,5 500 9 .*4,5 250 18/,'4,5 V: 500 Ω ra 9 mA, 250 Ω ra 18 mA')
    await l('picture').click();await t.until(async()=>await kinds(t)==='image','hình đã vào sổ')
    const [o]=await t.objects();assert.equal(o.lab.slug,'ohms-law');assert.equal(o.lab.id,'H172');assert(Object.values(o.lab.inputs).includes(250),'giữ thông số đầu vào');assert(o.lab.readings.some(r=>r.value===18),'giữ số đọc')
    await l('table').click();await t.until(async()=>await kinds(t)==='formula,image','bảng đã vào sổ');await t.shot('card-1')
    // One step back for each thing put in
    await c('undo').click();assert.equal(await kinds(t),'image');await c('undo').click();assert.equal(await kinds(t),'');await c('redo').click();await c('redo').click();assert.equal(await kinds(t),'formula,image')
    // Away and back: the picture stays, the simulation is not kept running, and it opens again as it was
    await l('close').click();await t.until(async()=>!t.frame(),'khung đã đóng');await p.reload();await t.saved();assert.equal(t.frame(),undefined);assert.equal(await kinds(t),'formula,image')
    await t.c('select').click();const at=await p.evaluate(()=>{const r=document.querySelector('#live').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}),im=(await t.objects()).find(o=>o.kind==='image')
    const scale=await p.evaluate(()=>{const c=document.querySelector('#live').parentElement.getBoundingClientRect();return c.width/(+document.querySelector('#live').parentElement.dataset.w||1000)}),K=at.w/1000
    for(const k of [K,scale]){await p.mouse.click(at.x+(im.x+im.w/2)*k,at.y+(im.y+im.h/2)*k);await t.wait(200);if(await t.c('labOpen').isVisible())break}
    await t.c('labOpen').click();await t.ready();await t.wait(400);assert.equal(await t.model(m=>m.resistanceProperty.value),250,'mở lại đúng thông số');await t.shot('card-2');assert.deepEqual([t.errors,t.net],[[],[]]);return 'H172: ghi số, chèn hình và bảng, hoàn tác từng bước, mở lại đúng 250 Ω'
  }
  const throwing=async()=>{
    const t=await open(),{p,l}=t;await t.lab('projectile-motion');await t.model(()=>{phet.joist.sim.selectedScreenProperty.value=phet.joist.sim.simScreens[0]});await t.wait(400)
    for(const a of [30,60]){await t.model((m,a)=>{m.cannonHeightProperty.value=0;m.airResistanceOnProperty.value=false;m.initialSpeedProperty.value=15;m.cannonAngleProperty.value=a;m.fireNumProjectiles(1)},a);await t.wait(3300);await l('note').click()}
    await t.until(async()=>await p.locator('.labTable tr').count()===3,'hai lần bắn');await t.shot('card-3')
    const [a,b]=await p.evaluate(()=>[...document.querySelectorAll('.labTable tr')].slice(1).map(r=>[...r.cells].map(c=>c.textContent)));const heads=await p.locator('.labTable th').allInnerTexts(),at=n=>heads.findIndex(h=>h.startsWith(n));assert.equal(a[at('Tầm xa')],b[at('Tầm xa')],'30° và 60° cùng tầm xa')
    await l('curve').click();await t.until(async()=>await kinds(t)==='graph','đồ thị đã vào sổ');const [g]=await t.objects();assert.equal(g.expr.split(';').length,2);assert.equal(g.xmin,0);await t.shot('card-4')
    // The formula is refused where it does not hold
    await t.model(m=>{m.airResistanceOnProperty.value=true});await l('note').click();await l('curve').click();await t.until(async()=>/parabol/.test(await p.locator('#toast').innerText()),'nói rõ vì sao không vẽ');assert.equal(await kinds(t),'graph')
    assert.deepEqual([t.errors.filter(e=>!/parabol/.test(e)),t.net],[[],[]]);return 'H203: 30° và 60° cùng tầm xa, hai parabol cùng tỉ lệ, từ chối khi có cản không khí'
  }
  const writing=async()=>{
    const t=await open(),{p,l}=t;await t.lab('ohms-law');await l('draw').click();await p.locator('#labStill').waitFor();const r=await p.locator('#labStill').boundingBox()
    await p.mouse.move(r.x+80,r.y+80);await p.mouse.down();await p.mouse.move(r.x+220,r.y+150,{steps:10});await p.mouse.up()
    assert.equal(await p.evaluate(()=>{const c=document.querySelector('#labStill'),d=c.getContext('2d').getImageData(Math.round(150/c.getBoundingClientRect().width*c.width),Math.round(115/c.getBoundingClientRect().height*c.height),1,1).data;return d[0]>180&&d[1]<120}),true,'nét đỏ nằm trên hình')
    assert.equal(await kinds(t),'','nét trên hình không rơi xuống trang');await t.shot('card-5');await l('done').click();await t.until(async()=>await kinds(t)==='image','hình đã viết vào sổ');assert.equal((await t.objects())[0].lab.slug,'ohms-law');await t.wait(300);assert.equal(await p.locator('#labStill').isVisible(),false)
    // The pen writes on the page and nowhere else
    await t.c('pen').click();await t.stroke(.3,.4);assert.equal(await kinds(t),'image,stroke');const v=await t.model(m=>[m.voltageProperty.value,m.resistanceProperty.value]);assert.deepEqual(v,[4.5,500],'viết trên trang không đụng tới thí nghiệm')
    // Leaving without keeping it
    await l('draw').click();await p.locator('#labStill').waitFor();await p.keyboard.press('Escape');await l('leave').click().catch(()=>{});await t.until(async()=>!await p.locator('#labStill').isVisible(),'bỏ hình');assert.equal(await kinds(t),'image,stroke');assert.deepEqual([t.errors,t.net],[[],[]]);return 'viết lên hình, chèn, viết lên trang: mỗi nét chỉ tới một chỗ'
  }
  const odd=async()=>{
    // Metadata from a stranger's file: what is not understood is left out, the picture stays
    const t=await open(),{p}=t
    await t.lab('ohms-law');await t.l('picture').click();await t.until(async()=>await kinds(t)==='image','hình đã vào sổ');await t.l('close').click()
    const change=fn=>p.evaluate(async code=>{const f=(0,eval)('('+code+')'),db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));for(const s of db.objectStoreNames)if(s!=='img'){const st=db.transaction(s,'readwrite').objectStore(s);await new Promise(r=>{st.openCursor().onsuccess=e=>{const c=e.target.result;if(!c)return r();const v=c.value;let hit=false;const look=x=>{if(x&&typeof x==='object'&&!(x instanceof Blob)){if(x.kind==='image'&&x.lab){f(x);hit=true}Object.values(x).forEach(look)}};look(v);if(hit)c.update(v);c.continue()}})}db.close()},fn.toString())
    await change(x=>{x.lab={...x.lab,slug:'khong-co-thi-nghiem-nay',id:'H9999',title:'Bài đã gỡ'}});await p.reload();await t.saved();await t.c('select').click()
    const o=(await t.objects()).find(o=>o.kind==='image'),b=await p.locator('#live').boundingBox(),k=b.width/1000;await p.mouse.click(b.x+(o.x+o.w/2)*k,b.y+(o.y+o.h/2)*k);await t.c('labOpen').click();await t.until(async()=>/chưa có thí nghiệm/.test(await p.locator('#toast').innerText()),'nói rõ máy chưa có bài này');await t.shot('card-6');assert.equal(await kinds(t),'image')
    assert.deepEqual([t.errors.filter(e=>!/chưa có thí nghiệm/.test(e)),t.net],[[],[]]);return 'thiếu thí nghiệm: hình vẫn còn, có lời báo'
  }
  const all={ohm,throwing,writing,odd},only=process.argv[3]?.split(',')||Object.keys(all),got=await Promise.allSettled(only.map(k=>all[k]()));for(const g of got)console.log(g.status==='fulfilled'?'✓ '+g.value:'✗ '+String(g.reason.stack||g.reason).slice(0,700))
  await browser.close();if(got.some(g=>g.status!=='fulfilled'))process.exit(1)
})().catch(e=>{console.error(e);process.exit(1)})
