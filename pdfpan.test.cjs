// Real browser pointer capture, including a drag that crosses the split.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{PDFDocument}=require('pdf-lib')
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
  const doc=await PDFDocument.create()
  for(let i=0;i<5;i++)doc.addPage([600,840]).drawText('Practice '+(i+1))
  const file={name:'Practice.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())}
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    for(const tabs of [false,true]){
      const ctx=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true,reducedMotion:'reduce'})
      const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p),errors=[]
      p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))
      const wait=t=>p.waitForTimeout(t)
      const saved=async()=>{await wait(600);await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))}
      const books=async()=>{await saved();return p.evaluate(async()=>{
        const get=req=>new Promise(ok=>req.onsuccess=()=>ok(req.result)),db=await get(indexedDB.open('SoToanOffline'))
        const all=await get(db.transaction('books').objectStore('books').getAll());db.close()
        return Object.fromEntries(all.map(b=>[b.id,b.pages.map(page=>page.objs)]))
      })}
      const drag=async(kind,x,y,dx,dy)=>{
        for(let i=0;i<=9;i++){
          const pt={x:x+dx*Math.min(1,i/8),y:y+dy*Math.min(1,i/8)}
          if(kind==='touch')await cdp.send('Input.dispatchTouchEvent',{type:!i?'touchStart':i===9?'touchEnd':'touchMove',touchPoints:i===9?[]:[{...pt,id:2}]})
          else await cdp.send('Input.dispatchMouseEvent',{...pt,type:!i?'mousePressed':i===9?'mouseReleased':'mouseMoved',pointerType:kind,button:'left',buttons:i===9?0:1,force:i===9?0:.5,clickCount:1})
          await wait(18)
        }
        await wait(180)
      }
      await p.goto(pathToFileURL(resolve('app/index.html')).href);await saved()
      const note=await p.locator('.tab.on').getAttribute('data-id')
      const [choose]=await Promise.all([p.waitForEvent('filechooser'),p.click(tabs?'[data-c=import]':'#splitView')])
      await choose.setFiles(file)
      if(tabs){
        await p.waitForSelector('.leaf.pdf');await saved()
        await p.locator('.tab[data-id="'+note+'"] .name').click();await saved();await p.click('#splitView')
        await p.frameLocator('#pane').locator('.leaf.pdf').first().waitFor()
      }else await p.waitForSelector('.slide.active')
      await saved();await p.keyboard.press('b')
      const pdf=tabs?p.frameLocator('#pane').locator('#stage'):p.locator('#slides')
      const pos=el=>el.evaluate(s=>s.scrollTop),paper=p.locator('#stage')
      const box=await pdf.boundingBox(),r=await paper.boundingBox()
      const x=box.x+box.width*.52,y=box.y+box.height*.68,ny=await pos(paper),before=await books()
      for(const kind of ['touch','pen','mouse']){
        const was=await pos(pdf)
        await drag(kind,x,y,0,-110)
        assert(await pos(pdf)>was+70,kind+' should pan PDF')
        assert.equal(await pos(paper),ny,'notebook moved')
      }
      await drag('pen',x,y,r.x+r.width/2-x,-95)
      assert.deepEqual(await books(),before,'PDF drag added or changed ink')
      await drag('pen',r.x+r.width*.4,r.y+r.height*.42,105,35)
      const after=await books(),count=pages=>pages.flat().length
      assert.equal(count(after[note]),count(before[note])+1,'pen stays active in notebook')
      for(const id in before)if(id!==note)assert.deepEqual(after[id],before[id])
      assert.deepEqual(errors,[]);console.log('PASS',tabs?'PDF tab':'PDF reference','finger, pen, mouse, divider, saved ink')
      await ctx.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
