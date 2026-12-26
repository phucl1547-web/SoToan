// Plays with every packed simulation as a pupil would, without knowing it: presses and drags all over each screen, and looks
// at what check.cjs, which only opens them, cannot see: errors while it is used, slow frames, and drawing left behind.
//   node tools/phet/play.cjs <labs folder> <results folder> [part/parts] [slug …]
// The labs folder needs packed.json and own.json, see repack.mjs --keep. Pictures of every screen are left with the results.
const fs=require('fs'),{join}=require('path'),stand=require('./stand.cjs')
const [labs,to,part='1/1',...only]=process.argv.slice(2),[i,n]=part.split('/').map(Number),W=760,H=560
const listed=f=>JSON.parse(fs.readFileSync(join(labs,f),'utf8')).sims,sims=[...listed('packed.json'),...listed('own.json').map(s=>({...s,own:true}))].filter((s,k)=>only.length?only.includes(s.slug):k%n===i-1)
fs.mkdirSync(to,{recursive:true})
;(async()=>{
  let d=await stand(labs,{width:W,height:H})
  // How much of two pictures differs, and where
  const differ=(a,b)=>d.p.evaluate(async([a,b])=>{
    const read=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height)}
    const p=await read(a),q=await read(b);let n=0,l=1e9,t=1e9,r=0,m=0;for(let k=0;k<p.data.length;k+=4)if(Math.abs(p.data[k]-q.data[k])+Math.abs(p.data[k+1]-q.data[k+1])+Math.abs(p.data[k+2]-q.data[k+2])>150){n++;const x=k/4%p.width,y=k/4/p.width|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);m=Math.max(m,y)}
    return {share:+(100*n/(p.data.length/4)).toFixed(3),box:n?[l,t,r,m]:null}},[a.toString('base64'),b.toString('base64')])
  for(const s of sims){
    const r={slug:s.slug,own:!!s.own,screens:[],problems:[]};d.log.length=0
    try{
      const k=await d.open(s),f=d.frame();let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
      await f.evaluate(()=>{let l=performance.now();window.playFrames=[];(function t(){const n=performance.now();playFrames.push(n-l);l=n;requestAnimationFrame(t)})()})
      for(let q=0;q<k.screens.length;q++){
        await d.ask('screen',{to:q});await d.p.waitForTimeout(350);await f.evaluate(()=>{playFrames.length=0})
        for(let g=0;g<10;g++){
          const x=20+rnd()*(W-40),y=20+rnd()*(H-90);await d.p.mouse.move(x,y);await d.p.mouse.down();if(g%2){await d.p.mouse.move(x+(rnd()-.5)*260,Math.min(H-60,Math.max(10,y+(rnd()-.5)*200)),{steps:6})}
          await d.p.mouse.up();await d.p.waitForTimeout(60)
        }
        await d.p.mouse.move(W/2,H-3);await d.p.waitForTimeout(500)
        const frames=(await f.evaluate(()=>playFrames.slice(1))).sort((a,b)=>a-b),at=(await d.ask('state')).screen
        await d.ask('pause');await d.p.waitForTimeout(150);const seen=await d.p.screenshot()
        fs.writeFileSync(join(to,`${s.slug}-${q+1}.png`),seen)
        // Every canvas is emptied and drawn once more from what the simulation says is there
        if(!s.own)await f.evaluate(([w,h])=>{const s=phet.joist.sim;s.resize(w-60,h-40);s.display.updateDisplay();s.resize(w,h);s.display.updateDisplay();dispatchEvent(new Event('resize'))},[W,H])
        else{await d.p.setViewportSize({width:W-90,height:H-70});await d.p.waitForTimeout(100);await d.p.setViewportSize({width:W,height:H})}
        await d.p.waitForTimeout(250)
        const anew=await d.p.screenshot(),change=await differ(seen,anew);if(change.share>.15)fs.writeFileSync(join(to,`${s.slug}-${q+1}-anew.png`),anew)
        await d.ask('resume')
        const gl=await f.evaluate(()=>[...document.querySelectorAll('canvas')].some(c=>{try{return !c.getContext('2d')}catch{return false}}))
        r.screens.push({at,p50:+frames[frames.length>>1]?.toFixed(1),p95:+frames[frames.length*.95|0]?.toFixed(1),most:+frames.at(-1)?.toFixed(0),slow:frames.filter(v=>v>50).length,left:change.share,box:change.box,gl})
        if(change.share>.15)r.problems.push(`screen ${q+1}: ${change.share}% looks different when drawn anew, at ${change.box}`)
        if(frames[frames.length*.95|0]>34)r.problems.push(`screen ${q+1}: slow, 95% of frames under ${frames[frames.length*.95|0].toFixed(0)} ms`)
      }
    }catch(e){r.problems.push('broke: '+String(e.message||e).slice(0,300));await d.b.close().catch(()=>{});d=await stand(labs,{width:W,height:H})}
    r.problems.push(...new Set(d.log.slice(0,6)));fs.writeFileSync(join(to,s.slug+'.json'),JSON.stringify(r))
    console.log(`${r.problems.length?'LOOK':'ok  '} ${s.slug}${r.problems.map(p=>'\n       '+p.slice(0,300)).join('')}`)
  }
  await d.b.close()
})().catch(e=>{console.error(e);process.exit(1)})
