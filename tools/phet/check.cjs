// Opens every packed simulation the way Sổ Toán does and looks at all of its screens.
//   node tools/phet/check.cjs <labs folder> <results folder> [part/parts] [slug …]
const fs=require('fs'),{join}=require('path'),stand=require('./stand.cjs')
const [labs,to,part='1/1',...only]=process.argv.slice(2),[i,n]=part.split('/').map(Number)
// PhET's and, if they are there, those written anew
const listed=f=>fs.existsSync(join(labs,f))?JSON.parse(fs.readFileSync(join(labs,f),'utf8')).sims:[],sims=[...listed('packed.json'),...listed('own.json').map(s=>({...s,own:true}))]
const mine=sims.filter((s,k)=>only.length?only.includes(s.slug):k%n===i-1)
fs.mkdirSync(to,{recursive:true})
// Everything with a value in the model of the screen that is open, for writing checks and readings
const dump=()=>{
  const s=phet.joist.sim,m=s.selectedScreenProperty.value.model,out={},seen=new Set([m]),todo=[[m,'',0]]
  const show=v=>v===null||['number','boolean','string'].includes(typeof v)?(typeof v==='number'?+v.toPrecision(6):v):typeof v==='object'?typeof v.name==='string'?'<'+v.name+'>':'x' in v&&'y' in v?`(${+(+v.x).toPrecision(4)}, ${+(+v.y).toPrecision(4)})`:'{'+(v.constructor?.name||'')+'}':typeof v
  let count=0
  while(todo.length&&count<260){const [o,at,d]=todo.shift();let ks;try{ks=typeof o.get==='function'&&typeof o.length==='number'&&typeof o.forEach==='function'?[...Array(Math.min(o.length,3)).keys()].map(String):Object.keys(o)}catch{continue}
    for(const k of ks.slice(0,120)){if(/^(phetio|tandem|_|parent)/i.test(k))continue;let v;try{v=/^\d+$/.test(k)&&o.get?o.get(+k):o[k]}catch{continue}
      const p=at?at+'.'+k:k;if(typeof v==='number'){if(d<2){out[p]=+v.toPrecision(6);count++}continue}
      if(!v||typeof v!=='object'||seen.has(v))continue;seen.add(v)
      if(typeof v.link==='function'&&'value' in v){let x;try{x=v.value}catch{x='!'};out[p]=(v.isSettable?.()?'':'= ')+show(x)+(v.range?` [${v.range.min}, ${v.range.max}]`:'');count++;if(x&&typeof x==='object'&&d<2&&!seen.has(x)&&!(x.x!==undefined)){seen.add(x);todo.push([x,p+'.value',d+1])}continue}
      if(d<3&&!ArrayBuffer.isView(v)&&!(v instanceof phet.scenery.Node))todo.push([v,p,d+1])}}
  return out
}
;(async()=>{
  let d=await stand(labs)
  for(const s of mine){
    const file=join(to,s.slug+'.json'),r={slug:s.slug,id:s.id,problems:[],screens:[]},t=Date.now();d.log.length=0
    try{
      const k=await d.open(s);r.ms=Date.now()-t;r.version=k.version;r.names=k.screens;const f=d.frame()
      r.locale=s.own?'vi':await f.evaluate(()=>phet.chipper.locale)
      for(let q=0;q<k.screens.length;q++){
        await d.ask('screen',{to:q});await d.p.waitForTimeout(450)
        if((await d.ask('state')).screen!==q)r.problems.push('screen '+q+' did not open')
        const shot=await d.p.screenshot({type:'jpeg',quality:60,path:join(to,`${s.slug}-${q+1}.jpg`)})
        const pic=await d.p.evaluate(async()=>{const a=await lab.ask('picture',{},15000),g=P.png(a),c=new OffscreenCanvas(80,48),x=c.getContext('2d');x.drawImage(await createImageBitmap(new Blob([g.bytes])),0,0,80,48);const u=new Set;for(let i=0,b=x.getImageData(0,0,80,48).data;i<b.length;i+=4)u.add((b[i]>>4)<<8|(b[i+1]>>4)<<4|b[i+2]>>4);return {w:g.w,h:g.h,size:g.bytes.length,colours:u.size,url:a.png}})
        fs.writeFileSync(join(to,`${s.slug}-${q+1}-pic.png`),Buffer.from(pic.url.split(',')[1],'base64'));delete pic.url
        if(pic.colours<3)r.problems.push(`screen ${q+1}: picture is blank`)
        const kept=await d.ask('snapshot'),values=s.own?Object.fromEntries((await d.ask('read')).map(x=>[x.name,x.value])):await f.evaluate(dump)
        await d.ask('reset');await d.p.waitForTimeout(120);const back=await d.ask('restore',kept),again=await d.ask('snapshot')
        const differ=Object.keys(kept.inputs).filter(x=>JSON.stringify(kept.inputs[x])!==JSON.stringify(again.inputs[x]))
        if(!shot.length)r.problems.push('no picture of the page')
        r.screens.push({name:k.screens[q],pic,inputs:Object.keys(kept.inputs).length,back,differ,values})
      }
      await d.p.setViewportSize({width:620,height:480});await d.p.waitForTimeout(200);await d.p.setViewportSize({width:1000,height:640});await d.p.waitForTimeout(200)
      await d.p.locator('iframe').first().focus();await d.p.keyboard.press('Tab');await d.p.keyboard.press('Tab')
      r.keyboard=await f.evaluate(()=>{const a=document.activeElement;return a&&a!==document.body?(a.getAttribute('aria-label')||a.textContent||a.tagName).slice(0,60):null})
      // Some of PhET's older simulations were never made for the keyboard, and say so
      r.madeForKeys=s.own||await f.evaluate(()=>!!phet.chipper.packageObject.phet.simFeatures?.supportsInteractiveDescription);if(!r.keyboard&&r.madeForKeys)r.problems.push('Tab reaches nothing')
      await d.ask('pause');if(!(await d.ask('state')).frozen)r.problems.push('does not pause');await d.ask('resume')
    }catch(e){r.problems.push(String(e.message||e).slice(0,400));if(/crash|closed/i.test(String(e))){await d.b.close().catch(()=>{});d=await stand(labs)}}
    r.problems.push(...d.log.slice(0,5));fs.writeFileSync(file,JSON.stringify(r,null,1))
    console.log(`${r.problems.length?'LOOK':'ok  '} ${s.id.padEnd(6)}${s.slug} ${r.ms??'-'} ms, ${r.screens.length} screens${r.problems.length?'\n       '+r.problems.join('\n       ').slice(0,600):''}`)
  }
  await d.b.close()
})().catch(e=>{console.error(e);process.exit(1)})
