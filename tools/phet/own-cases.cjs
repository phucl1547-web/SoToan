// Checks the simulations of labs/own: their models against known formulas (in Node), then the packed ones as Sổ Toán opens them.
//   node tools/phet/own-cases.cjs <out> [--models | --look] [slug …]
// <out> is a folder of its own made by own.mjs, with a copy of src/labs/frame.html. --models needs no browser.
// labs/own/cases/<slug>.cjs may export: models(spec,t,kit), pages(d,t), looks:[{screen,inputs,run}]
const fs=require('fs'),{join}=require('path'),vm=require('vm'),root=join(__dirname,'..','..'),from=join(root,'labs/own')
const [out,...rest]=process.argv.slice(2),only=rest.filter(a=>!a.startsWith('--')),how=rest.find(a=>a.startsWith('--')),shots=join(out,'shots')
const {sims}=JSON.parse(fs.readFileSync(join(out,'own.json'),'utf8')),mine=sims.filter(s=>!only.length||only.includes(s.slug));fs.mkdirSync(shots,{recursive:true})
const cases=slug=>{const f=join(from,'cases',slug+'.cjs');return fs.existsSync(f)?require(f):{}}
function book(slug){const bad=[];let n=0;const t={bad,get n(){return n},ok(name,yes,more=''){n++;if(!yes)bad.push(name+(more!==''?': '+more:''))},near(name,got,want,part=.01,flat=1e-9){n++;if(!(Math.abs(got-want)<=Math.abs(want)*part+flat))bad.push(`${name}: ${got}, wanted ${want}`)}};return t}
function models(s,t){
  const c=vm.createContext({console,structuredClone,performance});for(const p of s.packs)vm.runInContext(fs.readFileSync(join(from,p.slice(4)+'.js'),'utf8'),c);const spec=c.kit.made
  // set up screen i with some values changed, as its controls would
  const at=(i,v={})=>{const q=spec.screens[i],w={};for(const k of q.controls)if(k.k)w[k.k]=k.at;const a={s:q,v:w,m:q.model?q.model(w):{},run:false};for(const k in v){w[k]=v[k];q.changed?.(a.m,w,k,a)}return {q,v:w,get m(){return a.m},a,run(sec){const dt=q.dt||1/60;for(let i=Math.round(sec/dt);i>0;i--)if(a.m.step(dt,w)===false)break;return a.m},read(){return Object.fromEntries((a.m.read?.(w)||[]).map(r=>[r[0],r[1]]))}}}
  for(const [i,q] of spec.screens.entries()){
    const a=at(i);for(const r of a.m.read?.(a.v)||[])t.ok(`screen ${i+1} reading ${r[0]}`,typeof r[1]==='string'&&r[1].length<=60||Number.isFinite(r[1])||typeof r[1]==='number',r[1])
    for(const c of q.controls)if(c.max!==undefined)t.ok(`screen ${i+1} ${c.name} starts within its range`,c.at>=c.min&&c.at<=c.max)
    if(q.time)a.run(1)
    for(const k of q.keep||[])t.ok(`screen ${i+1} keeps ${k}`,a.m[k]!==undefined)
  }
  cases(s.slug).models?.(spec,t,c.kit,at)
}
async function pages(d,s,t){
  const c=cases(s.slug),k=await d.open(s),f=d.p.frames().filter(f=>f!==d.p.mainFrame()).at(-1),rest=ms=>d.p.waitForTimeout(ms);d.f=f
  t.ok('answers for itself',k.reads&&k.screens.length>0);t.ok('white page',await f.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(255, 255, 255)')
  const press=what=>f.evaluate(w=>{const b=[...document.querySelectorAll('button')].find(b=>b.dataset.do===w||b.textContent.trim()===w);if(!b)return false;b.click();return true},what);d.press=press;d.rest=rest
  d.setup=async(screen,inputs,sec)=>{await d.ask('restore',{screen,inputs});if(sec){const on=await f.evaluate(()=>document.querySelector('[data-do=run]')?.textContent);if(on&&on!=='Dừng')await press('run');await rest(sec*1000);if(await f.evaluate(()=>document.querySelector('[data-do=run]')?.textContent)==='Dừng')await press('run')}await rest(60)}
  const looks=c.looks||k.screens.map((_,i)=>({screen:i,run:1.2}))
  let pics=[]
  for(const [i,l] of looks.entries()){
    for(const [w,h] of [[480,600],[1000,640]]){
      await d.p.setViewportSize({width:w,height:h});await d.setup(l.screen,l.inputs||{},l.run)
      pics.push([w,h,'data:image/png;base64,'+(await d.p.screenshot()).toString('base64')])
      const wide=await f.evaluate(()=>({over:document.documentElement.scrollWidth>innerWidth+1,panel:document.getElementById('panel').scrollWidth>document.getElementById('panel').clientWidth+1,low:[...document.querySelectorAll('button,select,.tick,.seg label,input[type=range]')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<39.5).length,small:[...document.querySelectorAll('#panel *,#clock *')].filter(e=>e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<14).length}))
      t.ok(`look ${i+1} at ${w}: nothing sticks out`,!wide.over&&!wide.panel);t.ok(`look ${i+1} at ${w}: controls are 40 px high`,!wide.low,wide.low);t.ok(`look ${i+1} at ${w}: words are 14 px or more`,!wide.small,wide.small)
    }
    // two looks on one sheet
    if(i%2===0&&i<looks.length-1)continue
    const sheet=await d.p.evaluate(async pics=>{const c=document.createElement('canvas');c.width=1490;c.height=pics.length>2?1288:640;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,1490,1288);for(const [n,[w,h,u]] of pics.entries()){const i=new Image;i.src=u;await i.decode();x.drawImage(i,n%2*490,(n>>1)*648)}return c.toDataURL('image/png')},pics)
    fs.writeFileSync(join(shots,`${s.slug}-${(i>>1)+1}.png`),Buffer.from(sheet.split(',')[1],'base64'));pics=[]
  }
  if(how==='--look')return
  for(let i=0;i<k.screens.length;i++){
    await d.ask('screen',{to:i});await rest(60);t.ok(`screen ${i+1} opens`,(await d.ask('state')).screen===i)
    const mine=looks.find(l=>l.screen===i);await d.setup(i,mine?.inputs||{},.35)
    const pic=await d.p.evaluate(async()=>{const a=await lab.ask('picture',{},15000),g=P.png(a),c=new OffscreenCanvas(120,72),x=c.getContext('2d');x.drawImage(await createImageBitmap(new Blob([g.bytes])),0,0,120,72);const u=new Set;for(let i=0,b=x.getImageData(0,0,120,72).data;i<b.length;i+=4)u.add(b[i]>>4<<8|b[i+1]>>4<<4|b[i+2]>>4);return {w:g.w,h:g.h,colours:u.size,url:a.png}})
    fs.writeFileSync(join(shots,`${s.slug}-pic${i+1}.png`),Buffer.from(pic.url.split(',')[1],'base64'));t.ok(`screen ${i+1}: its picture is not blank and has a fit size`,pic.colours>3&&pic.w<=2400&&pic.h<=1800&&pic.w>=700,`${pic.w}×${pic.h}, ${pic.colours} colours`)
    const said=await d.p.evaluate(async()=>{const r=await lab.ask('read');return {n:r.length,ok:P.readings(r).length}});t.ok(`screen ${i+1}: its numbers can be read`,said.n>0&&said.n===said.ok,`${said.ok} of ${said.n}`)
    const kept=await d.ask('snapshot'),clean=await d.p.evaluate(k=>Object.keys(P.inputs(k.inputs)).length===Object.keys(k.inputs).length,kept);t.ok(`screen ${i+1}: a notebook can keep it`,clean)
    await d.ask('reset');await rest(60);const back=await d.ask('restore',kept),again=await d.ask('snapshot'),differ=Object.keys(kept.inputs).filter(x=>kept.inputs[x]!==again.inputs[x]);t.ok(`screen ${i+1}: comes back as it was`,back.asked===back.took&&!differ.length&&again.screen===i,`${back.took} of ${back.asked}; ${differ.slice(0,4)}`)
    // Paused by the notebook, nothing moves although it runs
    if(await f.evaluate(()=>!!document.querySelector('[data-do=run]'))){
      await d.ask('reset');if(mine?.inputs)await d.ask('restore',{screen:i,inputs:mine.inputs});if(await f.evaluate(()=>document.querySelector('[data-do=run]').textContent)!=='Dừng')await press('run');await rest(150);await d.ask('pause');await rest(40);const a=JSON.stringify(await d.ask('snapshot'));await rest(250);const b=JSON.stringify(await d.ask('snapshot'));t.ok(`screen ${i+1}: stands still when paused`,a===b);t.ok(`screen ${i+1}: says it is paused`,(await d.ask('state')).frozen);await d.ask('resume');await rest(250)
      if(!mine?.ends)t.ok(`screen ${i+1}: goes on after the pause`,JSON.stringify(await d.ask('snapshot'))!==b)
    }
    // Tab goes over everything there is to use
    await d.ask('reset');await d.p.locator('iframe').first().focus();await rest(150);await f.evaluate(()=>{const e=document.querySelector('nav button')||document.querySelector('.grip,button');e?.focus();window.first=e});const names=new Set;for(let q=0;q<45;q++){await d.p.keyboard.press('Tab');const n=await f.evaluate(()=>{const a=document.activeElement;return a&&a!==document.body?(a.closest('.grip,label,button,select')?.className||'')+a.tagName+(a.getAttribute('aria-label')||a.closest('label')?.textContent||a.textContent).slice(0,50):null});if(n===null)break;names.add(n)}names.add('first')
    const want=await f.evaluate(()=>[...document.querySelectorAll('.grip,button:not(:disabled),select,input[type=range],input[type=checkbox]')].filter(e=>e.offsetParent).length);t.ok(`screen ${i+1}: Tab reaches its controls`,names.size>=Math.min(want,40)*.8,`${names.size} of ${want}: ${[...names].join(' / ').slice(0,700)}`)
  }
  await c.pages?.(d,t)
}
;(async()=>{
  let bad=0,d
  const look=how==='--look';if(how!=='--models')d=await require('./stand.cjs')(out)
  for(const s of mine){
    const t=book(s.slug),t0=Date.now()
    try{if(!look)models(s,t);if(d){d.log.length=0;await pages(d,s,t);t.ok('no errors and no network',!d.log.length,d.log.slice(0,3).join(' | '))}}catch(e){t.ok('ran to its end',false,String(e.stack||e).slice(0,400)+(d?.log.length?' || '+d.log.slice(0,2).join(' | '):''))}
    bad+=!!t.bad.length;console.log(`${t.bad.length?'LOOK':'ok  '} ${s.id.padEnd(5)}${s.slug}: ${t.n-t.bad.length} of ${t.n}, ${((Date.now()-t0)/1000).toFixed(1)} s${t.bad.map(b=>'\n       '+b).join('')}`)
  }
  await d?.b.close();process.exitCode=bad?1:0
})().catch(e=>{console.error(e);process.exit(1)})
