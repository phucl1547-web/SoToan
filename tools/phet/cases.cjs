// The test that PLAN-PHET.md gives each simulation, run on the packed simulation itself:
//   node tools/phet/cases.cjs <labs folder> <results.json> [part/parts] [slug …]
// The cases are in labs/cases/*.cjs, {slug: async t=>{…}}. They work on the simulation's own model, with its clock turned by
// hand, so they do not depend on how fast the computer is.
const fs=require('fs'),{join}=require('path'),stand=require('./stand.cjs'),dir=join(__dirname,'../../labs/cases')
const [labs,to,part='1/1',...only]=process.argv.slice(2),[i,n]=part.split('/').map(Number)
const cases=Object.assign({},...fs.readdirSync(dir).filter(f=>f.endsWith('.cjs')).map(f=>require(join(dir,f)))),{sims}=JSON.parse(fs.readFileSync(join(labs,'packed.json'),'utf8')),read=f=>JSON.parse(fs.readFileSync(join(dir,'..',f),'utf8'))
// Those that are one screen of another
for(const [slug,{of,screen}] of Object.entries(read('parts.json'))){const s=sims.find(s=>s.slug===of);if(s)sims.push({...s,slug,of,query:'screens='+screen,id:read('catalog.json').sims.find(c=>c.slug===slug&&c.id[0]==='H').id})}
const mine=sims.filter(s=>cases[s.slug]).filter((s,k)=>only.length?only.includes(s.slug):k%n===i-1),out={}
const near=(a,b,by=.01)=>Math.abs(a-b)<=Math.max(Math.abs(b)*by,1e-9)
;(async()=>{
  let d=await stand(labs)
  for(const s of mine)for(let again=0;again<2;again++){
    const r=out[s.slug]={id:s.id,passed:[],failed:[]};d.log.length=0;let gone=false
    try{
      await d.open(s);const f=d.frame();await d.ask('pause')
      const t={near,ok(yes,what){(yes?r.passed:r.failed).push(what)},
        // Runs in the simulation with the model of the open screen, the simulation, and what is given
        run:(fn,arg)=>f.evaluate(([code,arg])=>{
          // One of the values a setting may have, by its name; a dot on the way, by its place
          window.pick??=(p,rx)=>(p.validValues||p.value.constructor.enumeration?.values||[]).find(v=>rx.test(v?.name??v?.tandemName??v));window.at??=(like,x,y)=>like.copy().setXY(x,y)
          const sim=phet.joist.sim,m=sim.selectedScreenProperty.value.model;return (0,eval)('('+code+')')(m,sim,arg)},[fn.toString(),arg]),
        screen:async to=>{await d.ask('screen',{to});await d.p.waitForTimeout(150);await t.step(.1)},
        step:(seconds,by=1/60)=>f.evaluate(([n,by])=>{const s=phet.joist.sim;s.activeProperty.value=true;for(let i=0;i<n;i++)s.stepSimulation(by);s.activeProperty.value=false},[Math.round(seconds/by),by]),
        read:async()=>Object.fromEntries((await d.ask('read')).map(x=>[x.name,x.value])),
        snapshot:()=>d.ask('snapshot'),restore:k=>d.ask('restore',k),reset:()=>d.ask('reset'),wait:ms=>d.p.waitForTimeout(ms),shot:p=>d.p.screenshot({path:p})}
      // Those with several screens begin at PhET's own list of them
      if((await d.ask('state')).screen<0)await t.screen(0)
      await cases[s.slug](t);r.reads=await d.ask('read')
    }catch(e){gone=/crash|closed|detached/i.test(e.message);r.failed.push('lỗi: '+String(e.message||e).split('\n').slice(0,3).join(' ').slice(0,400))}
    r.failed.push(...d.log.slice(0,3))
    // What went wrong in one must not count against the next: a new browser after a failure. If the page itself was lost,
    // which happens when memory is short, the case gets one more try
    if(r.failed.length){await d.b.close().catch(()=>{});d=await stand(labs)}
    if(gone&&!again){console.log(`       ${s.slug}: trang bị mất, chạy lại`);continue}
    console.log(`${r.failed.length?'FAIL':'ok  '} ${s.id.padEnd(6)}${s.slug}: ${r.passed.join('; ')}${r.failed.length?'\n       ✗ '+r.failed.join('\n       ✗ '):''}\n       ${r.reads?.length?r.reads.map(x=>`${x.name}=${x.value}${x.unit}`).join(', '):'(không có số)'}`)
    break
  }
  await d.b.close();fs.writeFileSync(to,JSON.stringify(out,null,1))
})().catch(e=>{console.error(e);process.exit(1)})
