// The moving editing surface must never cover the page while reading.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1300,height:850}}),errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(12000)
    await p.addInitScript(()=>{
      localStorage.setItem('so-toan:pen:v1',JSON.stringify({fast:true,sound:false,scratch:false}))
      const proto=CanvasRenderingContext2D.prototype,{stroke,drawImage}=proto
      window.stats={thumb:0,reads:0,copies:0}
      proto.stroke=function(...args){
        if(this.canvas.id==='pg0')stats.thumb++
        return stroke.apply(this,args)
      }
      proto.drawImage=function(...args){
        if(this.canvas.id==='pg0'&&args[0].id==='sheet')stats.copies++
        return drawImage.apply(this,args)
      }
      const rect=Element.prototype.getBoundingClientRect
      Element.prototype.getBoundingClientRect=function(){
        if(this.id==='paper')stats.reads++
        return rect.call(this)
      }
    })
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'))
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const go=async i=>{
      await p.evaluate(i=>{
        const stage=document.querySelector('#stage'),leaf=document.querySelectorAll('.leaf')[i]
        stage.scrollBy(0,leaf.getBoundingClientRect().top-stage.getBoundingClientRect().top-22)
      },i)
      await p.waitForFunction(i=>document.querySelectorAll('.leaf')[i].contains(document.querySelector('#live')),i)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    }
    const shot=async()=>{
      const b=await p.locator('#sheet').boundingBox()
      return p.screenshot({clip:{x:Math.ceil(b.x)+30,y:Math.ceil(b.y)+30,width:470,height:280}})
    }
    // On a real graphics card a low-latency canvas with rounded corners, or inside something that clips
    // to rounded corners, hides the page behind solid black while writing. Tests without a window cannot
    // see that, so look at the styles that cause it.
    const rounded=()=>p.evaluate(()=>{
      const bad=[]
      for(let el=document.querySelector('#live'),e=el;e;e=e.parentElement){
        const s=getComputedStyle(e)
        if((e===el||s.overflow!=='visible')&&/[1-9]/.test(s.borderRadius)||s.clipPath!=='none')bad.push(e.id||e.className||e.tagName)
      }
      return bad
    })
    assert.deepEqual(await rounded(),[],'rounded corners on the ink layer')
    await go(0)
    const before=await shot()
    for(let i=0;i<3;i++){await go(1);await go(0)}
    const after=await shot()
    assert(before.equals(after),'scrolling back to an edited leaf changed its pixels')
    // Simulate a compositor displaying black in place of an idle transparent surface.
    await p.evaluate(()=>{
      const el=document.querySelector('#live'),c=el.getContext('2d')
      c.save();c.resetTransform();c.fillStyle='black';c.fillRect(0,0,el.width,el.height);c.restore()
    })
    assert(after.equals(await shot()),'idle ink layer obscured the current page')
    await p.evaluate(async()=>{
      const db=await new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>r(e.target.result))
      const store=()=>db.transaction('books','readwrite').objectStore('books')
      const [book]=await new Promise(r=>store().getAll().onsuccess=e=>r(e.target.result))
      book.index=0
      book.pages[0].objs=Array.from({length:2000},(_,i)=>({kind:'stroke',color:'#183750',size:2,smooth:true,crisp:true,
        pts:Array.from({length:25},(_,j)=>[10+(i%40)*24+j*.8,360+Math.floor(i/40)*18+6*Math.sin(j/4),1])}))
      await new Promise(r=>store().put(book,book.id).onsuccess=r);db.close()
    })
    await p.reload();await ready();await p.waitForTimeout(600)
    const results=await p.evaluate(async()=>{
      const live=document.querySelector('#live'),stage=document.querySelector('#stage'),r=live.getBoundingClientRect()
      stage.setPointerCapture=()=>{}
      let t=performance.now()
      function fire(type,x,y){
        const down=type!=='pointerup'
        const e=new PointerEvent(type,{bubbles:true,pointerId:8,pointerType:'pen',button:type==='pointermove'?-1:0,buttons:down?1:0,
          pressure:down?.5:0,clientX:r.left+x,clientY:r.top+y})
        Object.defineProperty(e,'timeStamp',{value:t+=4});live.dispatchEvent(e)
      }
      stats.thumb=stats.reads=stats.copies=0
      fire('pointerdown',50,100);fire('pointermove',120,100);fire('pointerup',120,100)
      await new Promise(r=>setTimeout(r,210))
      const hidden=getComputedStyle(live).opacity==='0'
      fire('pointerdown',50,200)
      const visible=getComputedStyle(live).opacity!=='0'
      const begin=performance.now()
      for(let i=1;i<=1600;i++)fire('pointermove',50+i*.35,200+40*Math.sin(i/10))
      const ms=performance.now()-begin
      fire('pointerup',610,200+40*Math.sin(160))
      return {...stats,hidden,visible,ms}
    })
    console.log('2000 existing strokes, 1600 pen moves',results)
    await ready()
    assert.deepEqual(errors,[])
    assert(results.hidden&&results.visible,'ink layer should only show while drawing')
    assert(results.copies>0,'missing thumbnail update')
    assert(results.reads<1650,'repeated layout reads for the same pen event')
    assert(results.thumb<100,'a thumbnail update should not replay the page')
    const ink=await shot()
    await go(1);await go(0)
    assert(ink.equals(await shot()),'ink changed on return to the dense page')
    assert.deepEqual(errors,[])
    await p.evaluate(()=>document.querySelector('[data-c=plain]').click())
    await p.waitForFunction(()=>document.body.classList.contains('simple'))
    assert.deepEqual(await rounded(),[],'rounded corners on the ink layer in the simple view')
    console.log('Passed scrolling and writing with low latency enabled')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
