// How soon the ink of a stroke shows, measured in the page: from the pen going down to the first ink on the upper canvas, and
// from every later sample to its ink. The same words in the same rhythm each time, with rests shorter than, about as long
// as and longer than the 700 ms after which handwriting is tidied by itself.
//   node -r ./tests/lib/start.cjs tests/browser/first-ink.test.cjs             a short check, as part of all tests
//   … first-ink.test.cjs measure <out.json> [rounds]                           to compare: APP=<folder> TIDY=off|natural FAST=on|off LATE=<ms>
// These are times of the software. What the eye sees also takes the time of the tablet and of the screen.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url'),{resolve}=require('path')
const [what,out,rounds=1]=process.argv.slice(2),measure=what==='measure',rests=[250,640,760,1150]
const at=(l,f)=>l.length?[...l].sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*f))]:null
async function run(browser,{tidy='off',fast=false,late=0}={}){
  const c=await browser.newContext({viewport:{width:1300,height:850}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({tidy,fast,late})=>{
    if(!localStorage.getItem('so-toan:pen:v1'))localStorage.setItem('so-toan:pen:v1',JSON.stringify({fast,neat:tidy!=='off',neatLevel:tidy==='off'?'natural':tidy}))
    const m=window.probe={first:[],wait:[],began:0,sent:0,got:0}
    let down=0,sample=0
    addEventListener('pointerdown',e=>{down=e.timeStamp;sample=0},true)
    for(const t of ['pointerrawupdate','pointermove'])addEventListener(t,e=>{if(e.buttons)sample=e.timeStamp},true)
    // Only ink of a pen that moves counts: the dot under a pen that has just gone down is drawn by the press itself
    const seen=c=>{if((c.id!=='live'&&c.className!=='wet')||!sample)return;const now=performance.now();if(down){m.first.push(now-down);down=0}else m.wait.push(now-sample);sample=0}
    for(const k of ['stroke','fill']){const f=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(){seen(this.canvas);return f.apply(this,arguments)}}
    // Which threads were started for it, and what went to and fro. A late answer is held back here
    const W=window.Worker;window.Worker=class extends W{
      constructor(...a){super(...a);m.began++;this.addEventListener('message',e=>{m.got++;if(late&&!e.held){e.stopImmediatePropagation();setTimeout(()=>{const n=new MessageEvent('message',{data:e.data});n.held=true;this.dispatchEvent(n)},late)}})}
      postMessage(...a){m.sent++;return super.postMessage(...a)}
    }
  },{tidy,fast,late})
  const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))
  await p.goto(pathToFileURL(resolve(process.env.APP||'app','index.html')).href);await ready()
  await p.locator('#dock [data-c="pen"], aside [data-c="pen"], nav [data-c="pen"]').first().click().catch(()=>{});await p.keyboard.press('b')
  const b=await p.locator('#live').boundingBox(),s=await c.newCDPSession(p),k=b.width/1000
  const ev=(type,x,y)=>s.send('Input.dispatchMouseEvent',{type,x:b.x+x*k,y:b.y+y*k,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,clickCount:type==='mouseMoved'?0:1})
  // Letters as they are written: a bowl, a stem, an arch. Their feet and heights differ a little, as by hand
  const bowl=(x,y,h)=>Array.from({length:25},(_,i)=>[x+h*.4+h*.4*Math.cos(-.6-i*.27),y-h/2+h/2*Math.sin(-.6-i*.27)]),stem=(x,y,h)=>Array.from({length:21},(_,i)=>[x+h*.12-i*h*.006,y-h+i*h/20])
  const arch=(x,y,h)=>Array.from({length:29},(_,i)=>i<8?[x,y-h+i*h/7]:[x+(i-8)*h*.036,y-h*.6*Math.sin(Math.min(Math.PI/2,(i-8)*.14))*(i<22?1:(29-i)/7)])
  // Eight words of five strokes, none quite on the line, so that there is something to tidy
  const strokes=[];let word=0
  for(let row=0;row<4;row++)for(const x of [130,330]){const y=150+row*95;strokes.push(bowl(x,y,24),stem(x+27,y+2,38),arch(x+38,y-3,27),bowl(x+62,y+3,23),arch(x+88,y,26))}
  for(const [i,pts] of strokes.entries()){
    await ev('mousePressed',...pts[0]);const sent=[]
    for(const [j,q] of pts.slice(1).entries()){sent.push(ev('mouseMoved',...q));if(j%2)await p.waitForTimeout(3)}
    await Promise.all(sent);await ev('mouseReleased',...pts.at(-1))
    // The strokes of a word follow quickly, then a rest
    await p.waitForTimeout(i%5===4?rests[word++%rests.length]:90)
  }
  await p.waitForTimeout(1500);await ready()
  const m=await p.evaluate(()=>probe),n=await p.evaluate(()=>new Promise(r=>indexedDB.open('SoToanOffline').onsuccess=e=>{const db=e.target.result;db.transaction('books').objectStore('books').getAll().onsuccess=e=>{r(e.target.result.flatMap(b=>b.pages.flatMap(q=>q.objs||[])).filter(o=>o.kind==='stroke').map(o=>!!o.inkSource));db.close()}}))
  assert.deepEqual(errors,[]);await c.close()
  // The first stroke after a rest, and those within a word
  const rest=m.first.filter((_,i)=>i%5===0&&i),within=m.first.filter((_,i)=>i%5)
  return {config:{tidy,fast,late,app:process.env.APP||'app'},strokes:n.length,tidied:n.filter(Boolean).length,worker:{began:m.began,sent:m.sent,got:m.got},first:m.first,wait:m.wait,
    sum:{first50:at(m.first,.5),first95:at(m.first,.95),rest50:at(rest,.5),restMax:Math.max(...rest),within50:at(within,.5),p50:at(m.wait,.5),p95:at(m.wait,.95)}}
}
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),say=r=>Object.entries(r.sum).map(([k,v])=>k+' '+v.toFixed(1)).join('  ')
  try{
    if(measure){
      const all=[],o={tidy:process.env.TIDY||'off',fast:process.env.FAST==='on',late:+process.env.LATE||0}
      for(let i=0;i<+rounds;i++){const r=await run(browser,o);all.push(r);console.log(JSON.stringify(r.config),'strokes',r.strokes,'tidied',r.tidied,JSON.stringify(r.worker),say(r))}
      fs.writeFileSync(out,JSON.stringify(all));return
    }
    const r=await run(browser);assert.equal(r.strokes,40);assert.equal(r.first.length,40,'every stroke showed ink');console.log('First ink:',say(r));console.log('Passed first ink')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
