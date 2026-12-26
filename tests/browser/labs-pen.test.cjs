// Writing stays as quick as it was with a simulation beside the page: the time from a sample of the pen to its ink, half of
// them and 95 of 100, without a simulation, while one is running and while it is tucked away; with the quick pen off and on.
//   node tests/browser/labs-pen.test.cjs                    compares these with one another
//   node tests/browser/labs-pen.test.cjs --only-page        only without a simulation, also for a version that has none
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),fs=require('fs')
const bare=process.argv.includes('--only-page'),turns=process.argv.includes('--long')?3:1
;(async()=>{
  if(!bare&&!fs.existsSync(resolve('app/labs/index.js')))return console.log('bỏ qua: chưa có gói thí nghiệm trong app/labs (chạy npm run labs)')
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const run=async(fast,how)=>{
    const c=await browser.newContext({viewport:{width:1400,height:860}}),p=await c.newPage(),errors=[];p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      if(!/index\.html/.test(location.href))return
      const m=window.probe={wait:[],gap:[],asked:0};let sample=0,last=0
      const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){if(o?.desynchronized)m.asked++;return get.call(this,t,o)}
      for(const t of ['pointerrawupdate','pointermove'])addEventListener(t,e=>{sample=e.timeStamp},true)
      const stroke=CanvasRenderingContext2D.prototype.stroke;CanvasRenderingContext2D.prototype.stroke=function(){if((this.canvas.id==='live'||this.canvas.className==='wet')&&sample){m.wait.push(performance.now()-sample);sample=0}return stroke.apply(this,arguments)}
      const beat=t=>{if(last)m.gap.push(t-last);last=t;requestAnimationFrame(beat)};requestAnimationFrame(beat)
    })
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓')),press=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    if(fast){await press('settings');await press('fast');await p.reload();await ready()}
    await press('add');await ready()
    if(how!=='page'){
      await press('lab');await p.locator('[data-l="open-states-of-matter"]').click();await p.waitForFunction(()=>{const b=document.querySelector('#lab [data-l=picture]');return b&&!b.disabled},null,{timeout:30000})
      const f=p.frames().find(f=>/frame\.html/.test(f.url()));await f.evaluate(()=>{const s=phet.joist.sim;s.selectedScreenProperty.value=s.simScreens[0]});await p.waitForTimeout(600)
      if(how==='tucked')await p.locator('[data-l=tuck]').filter({visible:true}).first().click();await p.waitForTimeout(500)
    }
    await press('pen').catch(()=>{});await p.keyboard.press('Escape')
    const b=await p.locator('#live').evaluate(e=>{const r=e.getBoundingClientRect(),v=e.closest('#stage').getBoundingClientRect(),x=Math.max(r.x,v.x),y=Math.max(r.y,v.y);return {x,y,w:Math.min(r.right,v.right)-x,h:Math.min(r.bottom,v.bottom)-y}})
    const s=await c.newCDPSession(p),ev=(type,x,y)=>s.send('Input.dispatchMouseEvent',{type,x:b.x+b.w*x,y:b.y+b.h*y,button:'left',buttons:type==='mouseReleased'?0:1,pointerType:'pen',force:type==='mouseReleased'?0:.5,clickCount:type==='mouseMoved'?0:1})
    await p.evaluate(()=>{probe.wait.length=probe.gap.length=0})
    for(let k=0;k<3;k++){
      const y=.25+k*.17,at=i=>[.15+.6*i/160,y+.04*Math.sin(i/7)],sent=[];await ev('mousePressed',...at(0))
      for(let i=1;i<=160;i++){sent.push(ev('mouseMoved',...at(i)));await p.waitForTimeout(3)}
      await Promise.all(sent);await ev('mouseReleased',...at(160));await p.waitForTimeout(60)
    }
    const m=await p.evaluate(()=>probe);assert.deepEqual(errors,[]);assert.equal(m.asked,0,'no desynchronized canvas');assert(m.wait.length>100,'ink was seen: '+m.wait.length);await c.close();return m
  }
  try{
    const hows=bare?['page']:['page','running','tucked'],all={}
    // In turns, so that a busy moment of the computer does not fall on one of them only
    for(let k=0;k<turns;k++)for(const fast of [false,true])for(const how of hows){const m=await run(fast,how),a=all[how+(fast?' + quick pen':'')]??={wait:[],gap:[]};a.wait.push(...m.wait);a.gap.push(...m.gap)}
    const at=(l,q)=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*q)],told={}
    for(const [k,m] of Object.entries(all)){told[k]={p50:at(m.wait,.5),p95:at(m.wait,.95),frame:at(m.gap,.95),n:m.wait.length};console.log(`${k.padEnd(20)} ink after ${told[k].p50.toFixed(1)} ms (95%: ${told[k].p95.toFixed(1)}), frames 95% within ${told[k].frame.toFixed(1)} ms, ${m.wait.length} samples`)}
    if(!bare)for(const q of ['',' + quick pen'])for(const how of ['running','tucked']){const a=told['page'+q],b=told[how+q];assert(b.p50<a.p50+3&&b.p95<a.p95+8,`${how}${q}: ${b.p50.toFixed(1)}/${b.p95.toFixed(1)} ms, page alone ${a.p50.toFixed(1)}/${a.p95.toFixed(1)} ms`)}
    console.log('Passed writing beside a simulation')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
