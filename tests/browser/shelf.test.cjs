// The shelf with its folders and covers, themes, the size of the ruling, zooming by keyboard, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs'),os=require('os'),{PDFDocument}=require('pdf-lib')
const shot=process.argv[2]
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async(size={width:1300,height:860})=>{
    const c=await browser.newContext({viewport:size,acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),wait=ms=>p.waitForTimeout(ms),click=k=>p.locator(`[data-c="${k}"]`).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const db=(store)=>p.evaluate(async store=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result));const v=await new Promise(r=>db.transaction(store).objectStore(store).getAll().onsuccess=e=>r(e.target.result));db.close();return v},store)
    const info=async n=>(await db('info')).find(b=>b.title===n),item=n=>p.locator('#shelf .item',{hasText:n}).first(),names=()=>p.locator('#shelf .item:not(.add) .tag b').allInnerTexts()
    const shelf=async()=>{if(!await p.locator('#shelf').isVisible()){await click('shelf');await p.waitForSelector('#shelf .item')}},menu=async(n,act)=>{await item(n).hover();await item(n).locator('.more').click();await p.locator(`#pop [data-c^="bk-${act}-"]`).click()}
    const make=async(n,how=async()=>{})=>{await shelf();await click('bk-new');await p.fill('#name',n);await how();await p.click('#ok');await p.waitForSelector('#shelf',{state:'hidden'});await ready()}
    return {p,c,click,db,info,item,names,shelf,menu,make,ready,wait,snap:n=>shot&&p.screenshot({path:shot+n+'.png'}),errors,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const same=(a,b,m)=>assert.deepEqual([...a].sort(),[...b].sort(),m)
  const books=async()=>{
    const {p,click,db,info,item,names,shelf,menu,make,ready,wait,snap,done}=await open()
    await make('Giải tích',async()=>{await p.click('[data-kind=leather]');await p.click('[data-dye="#b63f5c"]');await p.click('[data-spine=coil]')})
    let b=await info('Giải tích');assert.deepEqual([b.cover.style,b.cover.color,b.cover.spine,b.cover.age],['leather','#b63f5c','coil','auto']);assert(b.made>Date.now()-9000);assert.equal(await p.locator('.tab.on').innerText(),'Giải tích')
    // Writing in it keeps what the shelf knows
    await p.mouse.move(600,400);await p.mouse.down();await p.mouse.move(700,450,{steps:5});await p.mouse.up();await wait(500);await ready();assert.equal((await info('Giải tích')).cover.style,'leather')
    await make('Đại số');await shelf();same(await names(),['Giải tích','Đại số','Sổ tay Toán học'])
    // Tools have no keys here, and Escape leads back
    await p.keyboard.press('e');await p.keyboard.press('Escape');assert(!await p.locator('#shelf').isVisible());assert.equal(await p.locator('nav .on').getAttribute('data-c'),'pen');await shelf()
    // Folders: by dragging, by the menu, and what is made inside one stays there
    await click('bk-folder');await p.fill('#name','Học kỳ 1');await p.click('#ok');await wait(300)
    const drag=async(n,to)=>{
      // The shelf slides into place. Wait before measuring the narrow home target.
      await p.locator('#shelf').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
      const source=item(n),target=p.locator(to).first()
      const folder=await target.evaluate(el=>el.closest('[data-folder]')?.dataset.folder||null)
      await source.locator('canvas').first().hover()
      await p.mouse.down()
      const f=await target.boundingBox()
      await p.mouse.move(f.x+f.width/2,f.y+f.height/2,{steps:8})
      await p.mouse.up()
      await source.waitFor({state:'detached'})
      assert.equal((await info(n)).folder,folder)
    }
    await drag('Giải tích','.folder .face');same(await names(),['Học kỳ 1','Đại số','Sổ tay Toán học']);assert(await p.locator('#shelf').isVisible(),'a drag does not open')
    await menu('Đại số','move');await p.locator('#pop button',{hasText:'Học kỳ 1'}).click();await wait(300);same(await names(),['Học kỳ 1','Sổ tay Toán học']);assert.match(await item('Học kỳ 1').innerText(),/2 quyển/);await snap('-folder')
    await item('Học kỳ 1').locator('.face').click();same(await names(),['Giải tích','Đại số']);await make('Xác suất');const f=(await db('info')).find(q=>q.kind==='folder');assert.equal((await info('Xác suất')).folder,f.id)
    await shelf();same(await names(),['Giải tích','Đại số','Xác suất']);await drag('Đại số','[data-home]');same(await names(),['Giải tích','Xác suất']);await p.locator('[data-home]').click();same(await names(),['Học kỳ 1','Đại số','Sổ tay Toán học'])
    // Names, of a book that is open and of one that is closed
    await p.locator('.folder .face').click();await menu('Xác suất','name');await p.fill('#name','XSTK');await p.click('#ok');await wait(400);assert(await info('XSTK'));assert((await db('books')).some(q=>q.title==='XSTK'));await p.locator('[data-home]').click();await menu('Đại số','name');await p.fill('#name','Đại số B');await p.click('#ok');await wait(400);assert((await db('books')).some(q=>q.title==='Đại số B'))
    // Covers can be changed later
    await menu('Đại số B','cover');await p.click('[data-kind=page]');await p.selectOption('#age','old');await snap('-cover');await p.click('#ok');await wait(500);b=await info('Đại số B');assert.equal(b.cover.style,'page');assert.equal(b.cover.age,'old');assert.match(b.thumb.src,/^data:image\/jpeg/)
    // The folder goes, its books stay
    await menu('Học kỳ 1','drop');await wait(400);same(await names(),['Giải tích','XSTK','Đại số B','Sổ tay Toán học'])
    // A deleted book can be taken back at once, or for a month; the open book gives way to another
    const open1=await p.locator('.tab.on').getAttribute('data-id');await menu('XSTK','drop');await wait(600);assert(!(await names()).includes('XSTK'));assert((await info('XSTK')).gone);await p.locator('#toast button').click();await wait(400);assert((await names()).includes('XSTK'));assert(!(await info('XSTK')).gone)
    await menu('XSTK','drop');await wait(600);await click('bk-gone');assert.match(await p.locator('.goneList li').innerText(),/XSTK[^]*30 ngày/);await p.click('.goneList [data-back]');await wait(300);assert.match(await p.locator('.goneList').innerText(),/Không có/);await p.click('#ok');assert((await names()).includes('XSTK'));await menu('XSTK','drop');await wait(600)
    // For good only at the second press
    await click('bk-gone');await p.click('.goneList [data-wipe]');await wait(200);assert(await info('XSTK'));await p.click('.goneList [data-wipe]');await wait(500);await p.click('#ok')
    assert.equal(await info('XSTK'),undefined);assert.equal((await db('books')).length,3);assert.notEqual(await p.locator('.tab.on').getAttribute('data-id'),open1);await item('Đại số B').locator('.face').click();await p.waitForSelector('#shelf',{state:'hidden'});await ready();assert.equal(await p.locator('.tab.on').innerText(),'Đại số B')
    await p.reload();await ready();await shelf();assert.equal((await names()).length,3);await done();console.log('books ok')
  }
  // Files go to the folder that is open, a book travels with its cover
  const files=async()=>{
    const {p,click,db,info,names,item,shelf,menu,make,ready,wait,snap,done}=await open(),dir=fs.mkdtempSync(os.tmpdir()+'/st-')
    const doc=await PDFDocument.create();for(const t of ['A','B']){const g=doc.addPage([400,560]);g.drawText('De thi '+t,{x:60,y:440,size:60})}fs.writeFileSync(dir+'/de.pdf',await doc.save())
    await make('Mang đi',async()=>{await p.click('[data-kind=geo]');await p.selectOption('#age','fresh')});await click('export');const [d]=await Promise.all([p.waitForEvent('download'),click('backup')]);await d.saveAs(dir+'/m.sotoan')
    await shelf();await click('bk-folder');await p.fill('#name','Đề');await p.click('#ok');await wait(300);await p.locator('.folder .face').click();await wait(200)
    const [ch]=await Promise.all([p.waitForEvent('filechooser'),click('bk-import')]);await ch.setFiles([dir+'/de.pdf',dir+'/m.sotoan']);await p.waitForFunction(()=>document.querySelectorAll('#shelf .book').length===2,null,{timeout:20000});await wait(900);await snap('-pdf')
    same(await names(),['de','Mang đi']);const f=(await db('info')).find(q=>q.kind==='folder'),pdf=await info('de'),all=(await db('info')).filter(q=>q.title==='Mang đi');assert.equal(pdf.folder,f.id);assert(pdf.pdf);assert.match(pdf.thumb.src,/^data:image/);assert.equal(all.length,2);assert(all.every(q=>q.cover.style==='geo'&&q.cover.age==='fresh'));assert.equal(await p.locator('.tab').count(),2,'nothing was opened')
    assert(!(await db('books')).some(b=>'shelf' in b));assert(await item('de').locator('canvas').evaluate(c=>{const d=c.getContext('2d').getImageData(c.width*.15,c.height*.08,c.width*.7,c.height*.3).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<120)n++;return n>40}),'the first page is on the cover');await item('de').locator('.face').click();await p.waitForSelector('#shelf',{state:'hidden'});await ready();assert.equal(await p.textContent('#count'),'2');await done();console.log('files ok')
  }
  const ages=async()=>{
    const {p,db,info,item,shelf,make,ready,wait,snap,done}=await open()
    const {wornBy,clean}=await import(pathToFileURL(resolve('src/covers.js')).href),day=864e5,now=Date.now();assert.equal(wornBy(now-3*day,now),0);assert(wornBy(now-30*day,now)>.1&&wornBy(now-200*day,now)>.65&&wornBy(now-900*day,now)<1);const bad=clean({style:'__proto__',color:'red;x',spine:3,age:'constructor'},'id');assert(/^#[a-f0-9]{6}$/.test(bad.color)&&['cloth','leather','school','marble','geo','plain'].includes(bad.style)&&bad.age==='auto')
    await make('Lâu',async()=>{await p.click('[data-kind=plain]');await p.click('[data-dye="#2b5c9e"]')});await shelf();const look=()=>item('Lâu').locator('canvas').evaluate(c=>[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]);const fresh=await look()
    const set=d=>p.evaluate(async made=>{const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result)),st=()=>db.transaction('info','readwrite').objectStore('info'),b=(await new Promise(r=>st().getAll().onsuccess=e=>r(e.target.result))).find(b=>b.title==='Lâu');b.made=made;await new Promise(r=>st().put(b,b.id).onsuccess=r);db.close()},Date.now()-d*day)
    const differ=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n/a.length*4},again=async()=>{await p.keyboard.press('Escape');await shelf();await wait(150);return look()}
    await set(60);const some=await again();await set(500);const much=await again();const one=differ(fresh,some),two=differ(fresh,much);assert(one>.004&&two>one*1.5,`${one} ${two}`);assert.equal(differ(much,await again()),0,'the same marks every time');await done();console.log('ages ok',one.toFixed(3),two.toFixed(3))
  }
  const themes=async()=>{
    const {p,click,ready,wait,snap,done}=await open(),{themes,readable,contrast}=await import(pathToFileURL(resolve('src/theme.js')).href)
    for(const [n,panel,desk,fg,accent] of Object.values(themes))assert(contrast(fg,panel)>7&&contrast(readable(fg,desk,5),desk)>=5&&contrast(readable(accent,panel,3.6),panel)>=3.6,n)
    const v=k=>p.evaluate(k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim(),k),bg=q=>p.locator(q).first().evaluate(e=>getComputedStyle(e).backgroundColor)
    await click('setup');await click('cat-look');await p.click('[data-theme=night]');assert.equal(await v('--panel'),'#20272f');assert.equal(await bg('main'),'rgb(19, 24, 29)');assert.equal(await bg('.leaf'),'rgb(255, 255, 255)','paper stays white');assert(await p.locator('#setup').isVisible());await snap('-night')
    await p.click('[data-accent="#c03a6b"]');const pink=await v('--green');assert(contrast(pink,'#20272f')>=3.6);await p.locator('[data-role=fg]').evaluate(e=>{e.value='#30363d';e.dispatchEvent(new Event('input'))});assert(contrast(await v('--fg'),'#20272f')>=5,'text can always be read')
    await p.reload();await ready();assert.equal(await v('--green'),pink);await click('setup');await click('cat-look');await p.click('#best');assert.equal(await v('--green'),'#52c6ab');await p.click('[data-theme=jade]');assert.equal(await v('--panel'),'#ffffff')
    // A theme for reading lays a tint over the paper on the screen, which can be left out, and the paper itself stays white
    const veil=()=>p.evaluate(()=>getComputedStyle(document.querySelector('main'),':after').backgroundColor),clear='rgba(0, 0, 0, 0)';assert.equal(await veil(),clear);assert(await p.locator('#veiled').isDisabled())
    await p.click('[data-theme=book]');assert.notEqual(await veil(),clear);assert.equal(await bg('.leaf'),'rgb(255, 255, 255)');await p.click('#veiled');assert.equal(await veil(),clear);await p.reload();await ready();assert.equal(await veil(),clear,'remembered');await click('setup');await click('cat-look');await p.click('#veiled');assert.notEqual(await veil(),clear)
    // Light signs on glass over white paper: what lies behind is dimmed
    await p.click('[data-theme=stage]');assert.equal(await p.evaluate(()=>document.documentElement.dataset.tone),'bold');await click('setupClose');await click('plain');await wait(700);assert.match(await p.locator('#float .strip').evaluate(e=>getComputedStyle(e).backdropFilter),/brightness\(0\.42\)/)
    {const r=await p.locator('#float .strip').boundingBox(),png=(await p.screenshot({clip:{x:r.x+7,y:r.y+r.height/2-60,width:5,height:120}})).toString('base64'),most=await p.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let s=0;for(let k=0;k<d.length;k+=4)s+=(d[k]+d[k+1]+d[k+2])/3;return s/(d.length/4)},png);assert(most<125,'the glass is dark enough: '+most)}
    await done();console.log('themes ok')
  }
  const ruling=async()=>{
    const {p,click,db,ready,wait,snap,done}=await open(),page=async()=>{await wait(450);await ready();const b=(await db('books'))[0];return b.pages}
    await click('add');await wait(300);await click('paper');await click('paper-grid');await wait(200)
    // Distance between lines, seen on the sheet
    const gap=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),k=c.width/1000,d=c.getContext('2d').getImageData(0,Math.round(700*k)+3,c.width,1).data,at=[];for(let i=1;i<c.width-1;i++){const v=j=>d[j*4];if(v(i)<246&&v(i)<=v(i-1)&&v(i)<v(i+1))at.push(i/k)}const g=at.slice(1).map((v,i)=>v-at[i]).filter(v=>v>4).sort((a,b)=>a-b);return g[g.length>>1]})
    const near=(a,b)=>assert(Math.abs(a-b)<1.6,`${a} ${b}`);near(await gap(),25);await click('paper');await snap('-paper');await p.click('[data-size=large]');near(await gap(),36.25);await p.click('[data-size=small]');near(await gap(),17.5);assert.equal((await page())[1].rule,.7)
    await p.fill('#exact','10');near(await gap(),10/.21);assert.match(await p.locator('output[for=gap]').innerText(),/^10 mm/);await p.keyboard.press('Escape');await p.locator('#stage').evaluate(()=>document.activeElement.blur());await p.keyboard.press('Control+z');near(await gap(),25)
    // For all pages, and new pages follow
    await click('paper');await p.click('[data-size=large]');await p.click('#everywhere');let all=await page();assert(all.every(q=>q.rule===1.45&&q.paper==='grid'));await click('add');all=await page();assert.equal(all.length,4);assert(all.every(q=>q.rule===1.45))
    await click('shelf');await click('bk-board');await p.selectOption('#paperType','lines');await p.selectOption('#ruleSize','small');await p.click('#ok');await p.waitForFunction(()=>document.body.classList.contains('board'));await ready();await click('paper');assert.match(await p.locator('output[for=gap]').innerText(),/5,9 mm/);assert.equal(await p.locator('#everywhere').count(),0);await done();console.log('ruling ok')
  }
  const boards=async()=>{
    const {p,click,db,info,item,shelf,menu,ready,wait,snap,done}=await open(),make=async(n,slate)=>{await shelf();await click('bk-board');await p.fill('#name',n);await p.click(`[data-slate=${slate}]`);if(n==='Đen')await snap('-slate');await p.click('#ok');await p.waitForSelector('#shelf',{state:'hidden'});await ready()}
    await make('Xanh','green');await make('Đen','black');await make('Trắng','white');await shelf();await wait(200);await snap('-boards')
    // The middle of the picture is the colour of that board, set in a frame
    const at=(n,x,y)=>item(n).locator('canvas').evaluate((c,[x,y])=>[...c.getContext('2d').getImageData(c.width*x,c.height*y,1,1).data],[x,y]),mean=c=>(c[0]+c[1]+c[2])/3
    const g=await at('Xanh',.12,.5),k=await at('Đen',.12,.5),w=await at('Trắng',.12,.5);assert(g[1]>g[0]+12&&mean(g)<130,'green '+g);assert(mean(k)<110&&Math.abs(k[0]-k[2])<22,'black '+k);assert(mean(w)>215,'white '+w);const edge=await at('Xanh',.03,.5);assert(edge[0]>edge[2]+30,'wood '+edge)
    await menu('Trắng','cover');await p.click('[data-dye="#b63f5c"]');await p.click('[data-slate=black]');await p.selectOption('#age','old');await p.click('#ok');await wait(400);const c=(await info('Trắng')).cover;assert.deepEqual([c.slate,c.frame,c.age],['black','#b63f5c','old']);const red=await at('Trắng',.03,.5);assert(red[0]>red[1]+40,'frame '+red);await snap('-boards2')
    // The board itself has the colour of its picture, also one that is not open when that changes, and the one that is
    const ground=async n=>{const {id}=await info(n);return p.evaluate(id=>new Promise((r,j)=>{const q=indexedDB.databases().then(l=>{const o=indexedDB.open(l[0].name);o.onsuccess=()=>{const g=o.result.transaction('books').objectStore('books').get(id);g.onsuccess=()=>{r(g.result.pages[0].ground||'');o.result.close()}};o.onerror=j})}),id)}
    assert.deepEqual([await ground('Xanh'),await ground('Đen')],['green','black']);await wait(600);assert.equal(await ground('Trắng'),'black');await menu('Xanh','cover');await p.click('[data-slate=white]');await p.click('#ok');await wait(300);assert.equal(await ground('Xanh'),'');await menu('Xanh','cover');await p.click('[data-dye="#b63f5c"]');await p.click('#ok');await wait(200);assert.equal(await ground('Đen'),'black')
    await item('Đen').locator('.face').click();await p.waitForSelector('#shelf',{state:'hidden'});await ready();assert.deepEqual(await p.evaluate(()=>[...document.querySelector('#sheet').getContext('2d').getImageData(3,3,1,1).data].slice(0,3).every(v=>v<90)),true);await done();console.log('boards ok')
  }
  const zoom=async()=>{
    const {p,click,wait,done}=await open(),K=p.keyboard,at=()=>p.locator('[data-c=fit]').innerText()
    await K.press('Control+Equal');assert.equal(await at(),'120%');await K.press('Control+NumpadAdd');assert.equal(await at(),'144%');await K.press('Control+Minus');await K.press('Control+Minus');await K.press('Control+NumpadSubtract');assert.equal(await at(),'83%');await K.press('Control+0');assert.equal(await at(),'100%')
    assert(await p.evaluate(()=>['=','+','-','0'].every(key=>{const e=new KeyboardEvent('keydown',{key,ctrlKey:true,bubbles:true,cancelable:true});document.body.dispatchEvent(e);return e.defaultPrevented})));await p.locator('#thick').focus();await K.press('Control+0');await K.press('Control+Equal');assert.equal(await at(),'120%','also after a slider was used');await done();console.log('zoom ok')
  }
  try{const bad=(await Promise.allSettled([books(),files(),ages(),themes(),ruling(),boards(),zoom()])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed the shelf, themes, ruling and zoom keys')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
