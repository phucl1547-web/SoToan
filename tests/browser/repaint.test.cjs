// After erasing, undoing, moving and changing tools only parts of the page are drawn again, and the page must look
// as if all of it had been. Its picture must also lie pixel on pixel on the screen, or ink turns soft.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true}),wait=t=>new Promise(r=>setTimeout(r,t))
  try{for(const board of [false,true]){
    const c=await browser.newContext({viewport:{width:1300,height:850},deviceScaleFactor:2}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message))
    const ready=()=>p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓')),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
    await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready();await run(board?'newBoard':'add');await wait(300);if(board){await p.click('#ok');await wait(400)}
    const b=await p.locator('#stage').boundingBox(),line=async pts=>{await p.mouse.move(b.x+pts[0][0],b.y+pts[0][1]);await p.mouse.down();for(const [x,y] of pts.slice(1))await p.mouse.move(b.x+x,b.y+y);await p.mouse.up()}
    const wave=(x,y,w,h,n=14)=>Array.from({length:n+1},(_,i)=>[x+w*i/n,y+h*Math.sin(i*.9)])
    const look=()=>p.evaluate(()=>{const s=document.querySelector('#sheet'),q=document.createElement('canvas');q.width=s.width;q.height=s.height-2;const x=q.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,q.width,q.height);x.drawImage(s,0,0);const d=x.getImageData(0,0,q.width,q.height).data,g=new Uint8Array(d.length/4);for(let i=0;i<g.length;i++)g[i]=d[i*4+1];let t='';for(let i=0;i<g.length;i+=8192)t+=String.fromCharCode(...g.subarray(i,i+8192));return btoa(t)}).then(t=>Buffer.from(t,'base64'))
    await run('pen');for(let i=0;i<7;i++)await line(wave(150+i*14,100+i*62,560,16))
    for(const m of ['pencil','fountain','marker']){await run(m);await line(wave(200,130+m.length*40,400,50))}
    await run('erase');await run('rub-whole');await line([[300,150],[330,240]]);await run('undo');await run('redo')
    await run('rub-part');await line([[420,90],[430,420]]);await run('rub-trim');await line([[560,300],[566,330]])
    await run('undo');await run('pen');await line(wave(220,480,300,30));await run('undo');await run('undo');await run('redo')
    await run('select');await line([[180,300],[190,300]]);await run('pen');await wait(900);await ready()
    const parts=await look(),size=await p.evaluate(()=>{const s=document.querySelector('#sheet'),r=s.getBoundingClientRect();return [s.width-r.width*devicePixelRatio,s.height-r.height*devicePixelRatio]})
    assert(size.every(v=>Math.abs(v)<.01),'pixels '+size)
    await p.reload();await ready();await wait(700);const all=await look()
    assert.equal(parts.length,all.length);let far=0;for(let i=0;i<all.length;i++)if(Math.abs(parts[i]-all[i])>90)far++
    assert(all.reduce((n,v)=>n+(v<120),0)>3000,'nothing drawn');assert(far<60,far+' pixels differ');assert.deepEqual(errors,[]);console.log((board?'board':'page')+' ok, '+far+' pixels differ');await c.close()
  }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
