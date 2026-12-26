// Write, revise and turn pages while the worker takes its time.
// SEED=... picks other actions and pauses, always the same for one seed. Edge still decides when to deliver input and run
// idle callbacks.
const {test,assert}=require('../lib/app.cjs')
const seed=process.env.SEED??'1'
let state=1
for(const c of seed)state=(Math.imul(state,31)+c.charCodeAt(0))>>>0
const roll=n=>Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)*n)
const pick=a=>a[roll(a.length)]
function shuffle(a){
  for(let i=a.length-1;i;i--){const j=roll(i+1),v=a[i];a[i]=a[j];a[j]=v}
  return a
}

// Add read access in this tab only. A quiet worker alone cannot tell us whether any ink is still waiting.
async function watch({p,start}){
  const {bundle}=require('../../build.cjs'),fs=require('node:fs')
  const result=await require('esbuild').build({...bundle,write:false,plugins:[{
    name:'waiting',setup(b){
      b.onLoad({filter:/auto-beautify\.js$/},({path})=>({contents:fs.readFileSync(path,'utf8')+
        '\nwindow.queue=()=>({waiting:waiting.length,timer:!!timer,asked:!!asked})'}))
    }
  }],stdin:{resolveDir:process.cwd(),contents:`
    import './src/main.js'
    import * as s from './src/app/state.js'
    import {points} from './src/pack.js'
    const plain=({q,x,y,w,h,...o})=>q?{...o,pts:points({q,x,y,w,h})}:o
    window.ink={
      page:()=>s.list(),
      pointer:()=>{
        const r=s.stage.getBoundingClientRect()
        return s.stage.contains(document.elementFromPoint(...eye.last))?eye.last:[r.left+r.width/2,r.top+r.height*.43]
      },
      read:()=>JSON.stringify({
        pages:s.book.pages.map(p=>p.objs.map(plain)),index:s.idx,history:s.history.length,future:s.future.length,
        selected:s.selected?(s.selected.items||[s.selected]).map(o=>s.list().indexOf(o)):[],
        neat:s.neat,level:s.neatLevel,queue:queue(),answers:eye.answers.splice(0),peak:eye.peak,sent:eye.sent,
        written:eye.written.splice(0),zoom:s.zoom,top:s.board()?s.view.y:s.stage.scrollTop
      }),
      drawn:()=>s.board()?(!s.base.style.transform&&s.pg().cam?.every((n,i)=>n===[s.view.x,s.view.y,s.zoom][i])):
        s.base.width===Math.round(s.pg().w*s.scale*devicePixelRatio),
      ready:name=>s.book?.title===name&&!s.busy&&!s.covered()&&!s.gesture&&!s.pending&&!s.blurry,
      origin:()=>{
        const r=(s.board()?s.stage:s.paper).getBoundingClientRect()
        return [r.left-s.view.x*s.scale,r.top-s.view.y*s.scale,s.scale]
      }
    }
    // Remember the pen gesture before the app lets it go, including its final point on pointerup.
    let pen
    document.addEventListener('pointerdown',e=>{const [x,y,k]=ink.origin();eye.down=[(e.clientX-x)/k,(e.clientY-y)/k]},true)
    document.addEventListener('pointermove',e=>{eye.last=[e.clientX,e.clientY]},true)
    document.addEventListener('pointerup',()=>{pen=s.gesture?.type==='ink'&&s.gesture.obj},true)
    document.addEventListener('pointerup',()=>{if(pen)eye.written.push(structuredClone(pen))})
  `}})
  await p.route('**/main.js',r=>r.fulfill({body:result.outputFiles[0].text,contentType:'text/javascript'}))
  await start()
}

function prepare(){
  if(!localStorage.getItem('so-toan:pen:v1'))localStorage.setItem('so-toan:pen:v1',JSON.stringify({sound:false,scratch:false,wipe:7,steady:{avg:'none',pre:'none'}}))
  const eye=window.eye={written:[],answers:[],sent:0,live:0,peak:0,hold:false,held:[],
    release(fail){this.hold=false;for(const send of this.held.splice(0))send(fail)}}
  // A tool change can also land between the rest timer and the first idle moment.
  const idle=window.requestIdleCallback
  window.requestIdleCallback=(f,options)=>{
    if(eye.delay&&options?.timeout===250&&window.queue&&queue().waiting&&!queue().timer&&!queue().asked){
      eye.delay=false;eye.resume=()=>{eye.resume=null;idle(f,options)}
      return 0
    }
    return idle(f,options)
  }
  window.Worker=class extends Worker{
    constructor(...args){
      super(...args);eye.peak=Math.max(eye.peak,++eye.live)
      this.addEventListener('message',e=>{
        if(!eye.hold)return
        e.stopImmediatePropagation()
        eye.held.push(fail=>this.dispatchEvent(fail?new ErrorEvent('error',{message:'lost worker',cancelable:true}):new MessageEvent('message',{data:e.data})))
      })
    }
    terminate(){if(!this.dead)eye.live--;this.dead=true;super.terminate()}
    postMessage(job,...args){
      eye.sent++
      this.fresh=job.strokes.filter(o=>!o.fixed).map(o=>Array.from(o.pts))
      super.postMessage(job,...args)
    }
    set onmessage(f){
      super.onmessage=e=>{
        const before=ink.page()
        f(e)
        if(before!==ink.page())eye.answers.push({fresh:this.fresh,moved:e.data.moved.map(m=>m&&Array.from(m))})
      }
    }
  }
}

const bowl=(x,y,h)=>Array.from({length:18},(_,i)=>[x+h*.4+h*.4*Math.cos(-.6-i*.38),y-h/2+h/2*Math.sin(-.6-i*.38)])
const stem=(x,y,h)=>Array.from({length:12},(_,i)=>[x+h*.12-i*h*.01,y-h+i*h/11])
const arch=(x,y,h)=>Array.from({length:18},(_,i)=>i<6?[x,y-h*.7+i*h*.14]:[x+(i-6)*h*.05,y-h*.62*Math.sin(Math.min(Math.PI/2,(i-6)*.22))*(i<14?1:(18-i)/5)])
const word=(x,y)=>[bowl(x,y,24),stem(x+27,y+2,38),arch(x+38,y-3,27),bowl(x+62,y+3,23),arch(x+88,y,26)]
const source=({pts,size,smooth,crisp})=>({pts,size,smooth,crisp})
const raw=({inkSource,...o})=>({...o,...inkSource})
function shift(o,dx,dy){
  const move=pts=>pts.map(([x,y,p])=>[x+dx,y+dy,p])
  return {...o,pts:move(o.pts),...o.inkSource&&{inkSource:{...o.inkSource,pts:move(o.inkSource.pts)}}}
}
function samePoints(a,b,why){
  assert.equal(a.length,b.length,why+' point count')
  a.forEach(([x,y,p],i)=>{
    const [u,v,w]=b[i]
    assert(Math.abs(x-u)<1e-7&&Math.abs(y-v)<1e-7,`${why} point ${i}: ${x},${y} expected ${u},${v}`)
    // A copy from a board keeps three decimals, see unpack
    assert(Math.abs(p-w)<6e-4,`${why} pressure ${i}: ${p} expected ${w}`)
  })
}
function sameInk(o,w,why){
  assert.equal(o.kind,'stroke',why)
  assert.equal(o.color,w.color,why+' colour')
  assert.equal(o.size,w.size,why+' size')
  assert.equal(!!o.inkSource,!!w.inkSource,why+' tidied')
  if(o.inkSource){
    assert.equal(o.inkSource.size,o.size,why+' source size')
    samePoints(o.inkSource.pts,w.inkSource.pts,why+' source')
    assert(o.pts.every((p,i)=>Math.abs(p[2]-o.inkSource.pts[i][2])<6e-4),why+' pressure changed')
  }
  samePoints(o.pts,w.pts,why)
}

// Keep whole pages in undo order. Only new gestures may be replaced by a worker answer.
async function lesson(a,board,log){
  const {p,c,run,wait,ready,start,errors}=a,name=board?'Board':'Paper'
  const {pack,points,unpack}=await import('../../src/pack.js'),{rub}=await import('../../src/eraser.js')
  const {bounds,hit}=await import('../../src/render.js'),{beautify}=await import('../../src/beautify.js')
  const stored=o=>board?{...o,pts:points(pack(o))}:o
  const cdp=await c.newCDPSession(p)
  await run(board?'newBoard':'new');await p.fill('#name',name);await p.click('#ok')
  const idle=()=>p.waitForFunction(n=>ink.ready(n),name)
  await idle()
  let pages=[[]],index=0,neat=false,fresh=[],now
  let level=await p.evaluate(()=>JSON.parse(localStorage.getItem('so-toan:pen:v1')).neatLevel||'natural')
  const past=[],future=[],list=()=>pages[index],snapshot=()=>({pages:structuredClone(pages),index})
  const record=()=>{past.push(snapshot());future.length=0}
  function apply({fresh:asked,moved}){
    assert(neat&&asked.length&&asked.length===fresh.length,'late or unexpected worker answer')
    record()
    asked.forEach((pts,i)=>{
      const at=fresh[i],o=list()[at],m=moved[i]
      assert.deepEqual(pts,o.pts.flat(),'worker input '+at)
      if(m&&!o.pts.every((q,j)=>m[2*j]===q[0]&&m[2*j+1]===q[1]))list()[at]=stored({...o,inkSource:source(o),pts:o.pts.map((q,j)=>[m[2*j],m[2*j+1],q[2]])})
    })
    fresh=[]
  }
  async function check(writing=[]){
    now=JSON.parse(await p.evaluate(()=>ink.read()))
    assert.deepEqual(errors,[])
    assert(now.peak<=1,'simultaneous workers '+now.peak)
    assert.equal(now.written.length,writing.length,'pen gestures')
    for(const answer of now.answers)apply(answer)
    now.written.forEach((o,i)=>{
      assert(!o.inkSource&&o.pts.length>2,'original pen stroke')
      assert(Math.hypot(o.pts[0][0]-writing[i][0][0],o.pts[0][1]-writing[i][0][1])<1,'stroke start')
      record();if(neat)fresh.push(list().length)
      list().push(stored(o))
    })
    assert.equal(now.index,index,'active page')
    assert.equal(now.pages.length,pages.length,'page count')
    pages.forEach((page,i)=>{
      assert.equal(now.pages[i].length,page.length,'strokes on page '+i)
      page.forEach((o,j)=>sameInk(now.pages[i][j],o,`page ${i} stroke ${j}`))
    })
    assert.equal(now.history,past.length,'undo steps')
    assert.equal(now.future,future.length,'redo steps')
    assert.equal(now.neat,neat,'switch');assert.equal(now.level,level,'level')
    if(!now.queue.waiting&&!now.queue.asked)fresh=[]
  }
  async function rest(ms=roll(4)?roll(200):roll(1201)){
    log.push(ms);await wait(ms);await check()
  }
  async function settled(){
    await idle()
    await p.waitForFunction(()=>{const q=queue();return !q.waiting&&!q.asked&&!q.timer&&!eye.held.length},null,{timeout:3500})
      .catch(async e=>{throw Error(e.message+' '+JSON.stringify(await p.evaluate(()=>queue())))})
    await check()
  }
  async function step(k){
    log.push(k);await run(k)
    if(k==='undo'||k==='redo'){
      const [from,to]=k==='undo'?[past,future]:[future,past]
      if(from.length){to.push(snapshot());const s=from.pop();pages=s.pages;index=s.index;fresh=[]}
    }else if(k==='add'){record();pages.splice(++index,0,[]);fresh=[]}
    else if(k==='prev'||k==='next'){index+=k==='prev'?-1:1;fresh=[]}
    else if(k==='neat'){neat=!neat;fresh=[]}
    else if(['erase','pan','select','marker'].includes(k))fresh=[]
    await idle();await check()
  }
  async function draw(q,writing=false){
    const [l,t,k]=await p.evaluate(()=>ink.origin())
    const send=(type,[u,v],i)=>cdp.send('Input.dispatchMouseEvent',{type,x:l+u*k,y:t+v*k,button:'left',
      buttons:type==='mouseReleased'?0:1,clickCount:type==='mouseMoved'?0:1,force:writing ? .2+.06*(i%10):.5})
    await Promise.all([send('mousePressed',q[0],0),...q.slice(1).map((v,i)=>send('mouseMoved',v,i+1)),send('mouseReleased',q.at(-1),0)])
  }
  async function write(x,y,one=false){
    log.push([one?'stroke':'word',x,y])
    await run('pen')
    const q=one?[stem(x,y,68)]:word(x,y)
    for(const line of q){await draw(line,true);await wait(12)}
    await check(q)
  }
  async function settings(change){
    log.push(change?'level':'settings');await run('settings')
    await p.waitForSelector('#setup')
    if(change){
      level=pick(['light','natural','strong'].filter(v=>v!==level))
      await p.locator(`#setup [data-neat=${level}]`).click();fresh=[]
    }
    await wait(roll(200));await p.keyboard.press('Escape');await idle();await check()
  }
  async function hold(x,y){
    log.push('hold');await p.evaluate(()=>eye.hold=true);await write(x,y)
    await p.waitForFunction(()=>eye.held.length===1);await check()
  }
  async function release(fail=false){
    log.push(fail?'fail':'release');await p.evaluate(b=>eye.release(b),fail);await check()
  }
  async function select(at){
    await step('select')
    const {x,y,w,h}=bounds({kind:'group',items:at.map(i=>list()[i])})
    const l=x-18,t=y-18,r=x+w+18,b=y+h+18
    await draw([[l,t],[x,t],[r,t],[r,y],[r,b],[x,b],[l,b],[l,y],[l,t+2]])
    await check();assert.deepEqual(now.selected,at,'lasso')
    return [x+w/2,y+h/2]
  }
  async function move(at){
    const [x,y]=await select(at),dx=18+roll(30),dy=roll(30)-15
    log.push(['move',dx,dy]);await draw([[x,y],[x+dx/2,y+dy/2],[x+dx,y+dy]])
    const [u,v]=await p.evaluate(()=>{
      const [x,y,k]=ink.origin()
      return [(eye.last[0]-x)/k-eye.down[0],(eye.last[1]-y)/k-eye.down[1]]
    })
    assert(Math.hypot(u-dx,v-dy)<.001,'drag distance')
    record();for(const i of at)list()[i]=shift(list()[i],u,v)
    await check();await step('pen')
  }
  async function manual(at,restore){
    await select(at)
    const cmd=restore?'originalInk':'beautify'
    log.push(cmd);await run(cmd)
    if(!restore){await p.waitForFunction(()=>document.querySelector('#handPreview')?.width>300);await p.click('#ok')}
    await idle()
    const pens=at.map(i=>raw(list()[i])),next=beautify(pens.map(o=>o.pts))
    record()
    at.forEach((i,j)=>{
      const o=pens[j],pts=next[j],same=pts.every(([x,y],k)=>x===o.pts[k][0]&&y===o.pts[k][1])
      list()[i]=stored(restore||same?o:{...o,pts,inkSource:source(o)})
    })
    await check();await step('pen')
  }
  async function paste(at,x,y){
    await select(at);log.push(['paste',x,y])
    const [l,t,k]=await p.evaluate(()=>ink.origin())
    // The selection toolbar can cover the target. Then paste uses the middle of the stage.
    const target=[l+x*k,t+y*k]
    await p.mouse.move(...target,{steps:2})
    // Use the real clipboard handlers without sharing the system clipboard between parallel tests.
    const [u,v]=await p.evaluate(()=>{
      const clipboardData=new DataTransfer(),send=k=>document.dispatchEvent(new ClipboardEvent(k,{clipboardData,bubbles:true,cancelable:true}))
      const [x,y]=ink.pointer()
      send('copy');send('paste')
      if(!clipboardData.getData('application/x-sotoan'))throw Error('nothing copied')
      const [l,t,k]=ink.origin()
      return [(x-l)/k,(y-t)/k]
    })
    await idle()
    const items=at.map(i=>board?unpack(pack(list()[i])):list()[i]),b=bounds({kind:'group',items})
    record();list().push(...items.map(o=>stored(shift(o,u-b.x-b.w/2,v-b.y-b.h/2))))
    await check();await step('pen')
  }
  async function erase(i,part){
    await step('erase');await step(part?'rub-part':'rub-whole')
    const o=list()[i],[x,y]=o.pts[Math.floor(o.pts.length/2)]
    const [l,t,k]=await p.evaluate(()=>ink.origin())
    await p.mouse.click(l+x*k,t+y*k)
    const q=await p.evaluate(()=>eye.down)
    record()
    if(part){
      const cut=rub(o,q,q,7/k)
      assert.equal(cut?.left.length,2,'two ends left')
      list().splice(i,1,...cut.left.map(stored))
    }else{
      const at=list().findLastIndex(o=>hit(o,...q,12/k))
      assert(at>=0,'eraser hit');list().splice(at,1)
    }
    await check();await step('pen')
  }
  async function scroll(){
    const d=50+roll(75),top=now.top
    log.push(['scroll',d]);await p.mouse.move(680,410);await p.mouse.wheel(0,d);await wait(90);await check()
    assert(now.top>top,'scrolled')
    await p.mouse.wheel(0,-d);await wait(90);await check()
  }
  async function reload(){
    // A quick zoom can leave a stretched canvas on screen until the sharp picture is ready.
    log.push('reload');await settled();await p.waitForFunction(()=>ink.drawn());await ready()
    const before=await p.evaluate(()=>document.querySelector('#sheet').toDataURL())
    await start();await idle();await p.waitForFunction(()=>ink.drawn());await wait(200)
    past.length=future.length=0;await check()
    const diff=await p.evaluate(async url=>{
      const c=document.querySelector('#sheet'),im=new Image()
      im.src=url;await im.decode()
      if(c.width!==im.width||c.height!==im.height)throw Error('canvas size changed')
      const tmp=document.createElement('canvas');tmp.width=c.width;tmp.height=c.height
      // The fractional last row of white paper can have different alpha after page turns.
      const g=tmp.getContext('2d',{willReadFrequently:true})
      const pixels=el=>{g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(el,0,0);return g.getImageData(0,0,c.width,c.height).data}
      const a=pixels(c),b=pixels(im)
      let off=0
      for(let i=0;i<a.length;i+=4){
        if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>60)off++
      }
      return off
    },before)
    assert(diff<40,'pixels changed on reload '+diff);await settled()
  }

  log.push(name);await check()
  const at=n=>Array.from({length:5},(_,i)=>n+i)
  const x=110+roll(60),y=165+roll(35)
  await write(x,y);await rest()
  await step('neat');await settings(true);await step(board?'#3049a2':'#a32d46')
  await write(x+215,y);await settled()
  assert(list().filter(o=>o.inkSource).length>=2,'word tidied')
  const sent=now.sent
  await step('undo');await rest(900+roll(301));await settled()
  assert.equal(now.sent,sent,'undo restarted the worker')
  await step('redo');await rest()
  // Leave space between the words so any order of the edits has a known selection.
  const edits=shuffle(['move','paste','copy raw','cut','beautify'])
  for(const edit of edits){
    if(edit==='move')await move(at(5))
    if(edit==='paste')await paste(at(5),690,180)
    if(edit==='copy raw')await paste(at(0),710,300)
    if(edit==='cut'){
      const i=list().length
      await write(540,340,true);await erase(i,true);await rest();await erase(i+1,false)
    }
    if(edit==='beautify')await manual(at(5),false)
    await rest()
  }
  await manual(at(5),true)

  // Let another word finish resting before the older answer fails.
  await hold(130,330);await write(345,330)
  await rest(850+roll(330));await release(true);await settled()
  assert(list().slice(-5).some(o=>o.inkSource),'newer word after failure')
  await step('undo');await rest()
  await hold(135,450)
  if(board)await step(pick(['pan','marker','select']))
  else{await step('add');await step('prev')}
  await release();await step('pen');await settled()
  if(!board){await step('next');await write(180,175);await rest();await step('prev')}
  else{
    log.push('busy before sending')
    await p.evaluate(()=>eye.delay=true);await write(365,450)
    await p.waitForFunction(()=>!!eye.resume)
    await step(pick(['pan','marker','select']));await p.evaluate(()=>eye.resume())
    await step('pen');await settled()
  }

  const actions=shuffle(['word','word','stroke','scroll','zoom','undo','redo','tool','settings','level','switch','word',board?'scroll':'turn'])
  let slot=0
  for(const action of actions){
    if(action==='word'||action==='stroke')await write(130+(slot++)*190,545+roll(32),action==='stroke')
    if(action==='scroll')await scroll()
    if(action==='zoom'){await step('plus');assert(now.zoom>1,'zoomed in');await rest();await step('fit')}
    if(action==='turn'){await step(index?'prev':'next');await rest();await step(index?'prev':'next')}
    if(action==='tool'){await step(pick(['marker','pan','select']));await rest();await step('pen')}
    if(action==='undo'||action==='redo')await step(action)
    if(action==='settings'||action==='level')await settings(action==='level')
    if(action==='switch'){await step('neat');await rest();await step('neat')}
    await rest()
  }
  await reload()
  await step('neat');await cdp.detach()
}

test('random handwriting, SEED='+seed,{prepare:`(${prepare})()`},async a=>{
  const log=[]
  try{
    await watch(a)
    for(const board of (state%2?[true,false]:[false,true]))await lesson(a,board,log)
  }catch(e){console.error('SEED='+seed,JSON.stringify(log));throw e}
})
