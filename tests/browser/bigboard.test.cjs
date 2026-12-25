// A board of thousands of strokes: what is on the disk is what is on the board after any change, only a small part of it
// is written each time, and a picture drawn with stretches passed over is the same as one drawn from everything
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{zipSync,strToU8}=require('fflate'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const n=6000,c=await b.newContext({viewport:{width:1300,height:850},reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000)
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),saved=async()=>{await wait(500);await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('✓'))}
  // What the disk has: the strokes in their order, and which records hold them
  await p.addInitScript(()=>{
    const put=IDBObjectStore.prototype.put;window.wrote=0;IDBObjectStore.prototype.put=function(v,k){if(this.name==='books')window.wrote+=Array.isArray(v)?v.length:(v.pages?.[0]?.objs?.length||0);return put.call(this,v,k)}
    window.disk=async()=>{const get=r=>new Promise(ok=>r.onsuccess=()=>ok(r.result)),db=await get(indexedDB.open('SoToanOffline')),s=db.transaction('books').objectStore('books'),all=await get(s.getAll()),keys=await get(s.getAllKeys());db.close();const b=all.find(b=>b.title==='Lon'),of=keys.filter(k=>k.startsWith(b.id+'/'));const parts=b.runs?b.runs.map(k=>all[keys.indexOf(b.id+'/'+k)]):[b.pages[0].objs];return {n:parts.flat().length,runs:b.runs?.length||0,left:of.length,sum:parts.flat().map(o=>[o.kind,o.color,Math.round(o.x*10),Math.round(o.y*10),Math.round((o.w||0)*10)].join()).join('|')}}
  })
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(900)
  const objs=Array.from({length:n},(_,i)=>({kind:'stroke',color:['#183750','#c0392b'][i%2],size:2,smooth:true,crisp:true,pts:Array.from({length:12},(_,j)=>[40+(i%100)*30+j*1.6,60+Math.floor(i/100)*24+6*Math.sin(j/2+i),1])}))
  const [f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles({name:'Lon.sotoan',mimeType:'application/zip',buffer:Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555555',title:'Lon',pages:[{w:1000,h:1414,paper:'dots',board:true,objs}]}))},{level:1}))})
  await p.waitForFunction(()=>document.body.classList.contains('board'));await saved();let d=await p.evaluate(()=>disk());assert.equal(d.n,n);assert(d.runs>=n/200&&d.runs===d.left,'in stretches '+[d.runs,d.left])
  // The board as the app has it now, through a copy of everything: drawn anew it must look the same
  const s=await p.locator('#stage').boundingBox(),at=(x,y)=>[s.x+x,s.y+y],drag=async(...q)=>{await p.mouse.move(...at(...q[0]));await p.mouse.down();for(const z of q.slice(1))await p.mouse.move(...at(...z),{steps:6});await p.mouse.up();await wait(60)}
  const shot=()=>p.evaluate(()=>document.querySelector('#sheet').toDataURL()),same=async what=>{
    await p.keyboard.press('Escape');await run('pen');await wait(250);const was=await p.evaluate(()=>disk()),pic=await shot()
    await p.reload();await wait(900);await p.waitForFunction(()=>document.body.classList.contains('board'));await saved();await run('pen');await wait(300);const now=await p.evaluate(()=>disk())
    assert.equal(now.sum,was.sum,what+': unchanged by opening again');assert.equal(now.left,now.runs,what+': nothing left over');const again=await shot()
    const off=await p.evaluate(async([a,b])=>{const read=async u=>{const i=new Image;i.src=u;await i.decode();const c=Object.assign(document.createElement('canvas'),{width:i.width,height:i.height}).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data};const x=await read(a),y=await read(b);let n=x.length===y.length?0:1e9;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])>40)n++;return n},[pic,again]);assert(off<60,`${what}: looks the same after opening again, ${off} pixels differ`)
    return now
  }
  const step=async(what,f,most)=>{await p.evaluate(()=>{wrote=0});await f();await saved();const w=await p.evaluate(()=>wrote);console.log(what.padEnd(28),'objects written',w);if(most)assert(w<=most,`${what} wrote ${w}`)}
  await run('pen');await step('one stroke',()=>drag([300,300],[420,340]),400);d=await p.evaluate(()=>disk());assert.equal(d.n,n+1)
  await step('ten strokes',async()=>{for(let i=0;i<10;i++)await drag([200+i*30,500],[215+i*30,540])},900)
  d=await same('writing');assert.equal(d.n,n+11)
  await run('erase');await step('erasing',()=>drag([250,150],[500,170],[260,190]),2500);await same('erasing')
  // A selection changes in place while it is moved: twice, with a rest on the disk in between, then let go
  await run('select');await step('moving',async()=>{await drag([300,250],[450,250],[450,400],[300,400],[300,250]);await wait(200);await drag([370,320],[520,460])});const one=(await p.evaluate(()=>disk())).sum
  await step('moving again',()=>drag([520,460],[620,500]));const two=(await p.evaluate(()=>disk())).sum;assert.notEqual(one,two,'moved again is written');await same('moving')
  await step('undo ×3',async()=>{await run('pen');await drag([700,300],[760,350]);await drag([700,400],[760,450]);await run('undo');await run('undo');await run('redo')});await same('undo')
  // Many different changes in a row, some before the last one is on the disk
  let r=7;const any=k=>(r=r*16807%2147483647)%k
  await step('mixed',async()=>{for(let i=0;i<22;i++){const x=150+any(800),y=150+any(450),k=any(5);if(k===0){await run('pen');await drag([x,y],[x+60,y+30])}else if(k===1){await run('erase');await drag([x,y],[x+80,y+10])}else if(k===2){await run('undo')}else if(k===3){await run('select');await drag([x,y],[x+90,y],[x+90,y+70],[x,y+70],[x,y]);await wait(80);await drag([x+45,y+35],[x+100,y+80])}else{await p.mouse.move(...at(x,y));await p.mouse.wheel(any(300)-150,any(300)-150)}if(any(3)===0)await wait(450)}});await same('mixed')
  // Selected from far away, thousands of strokes look as they did, and each takes one plain line, not one for every bit of it
  await run('pen');await run('overview');await wait(900);const seen=()=>p.evaluate(()=>{const l=document.querySelector('#sheet'),c=Object.assign(document.createElement('canvas'),{width:l.width,height:l.height}).getContext('2d'),r=l.getBoundingClientRect();for(const e of [l,document.querySelector('#live')]){const q=e.getBoundingClientRect(),k=l.width/r.width;c.drawImage(e,(q.x-r.x)*k,(q.y-r.y)*k,q.width*k,q.height*k)}const w=Math.round(l.width/2),h=Math.round(l.height/2),d=c.getImageData(w-150,h-100,300,200).data;let n=0;for(let i=0;i<d.length;i+=4)n+=255-d[i];return n/(d.length/4)})
  const plain=await seen();await p.evaluate(()=>{window.lines=0;const f=CanvasRenderingContext2D.prototype.stroke;CanvasRenderingContext2D.prototype.stroke=function(...a){lines++;return f.apply(this,a)}});const drew=()=>p.evaluate(()=>{const n=lines;lines=0;return n})
  await run('select');await drew();await drag([20,20],[s.width-20,20],[s.width-20,s.height-20],[20,s.height-20],[20,24]);await wait(200)
  const first=await drew(),picked=+/chọn (\d+)/.exec(await p.locator('#dock').innerText())?.[1];assert(picked>4000,'picked '+picked)
  const lit=await seen();assert(plain>3&&Math.abs(lit-plain)<plain*.1,`selected ink looks the same: ${plain} ${lit}`)
  await drag([s.width/2,s.height/2],[s.width/2+30,s.height/2+10]);await wait(200);const then=await drew();console.log('selected',picked,'lines drawn',first,'to move',then);assert(first<picked*2&&then<picked*3,'one plain line for each stroke: '+[first,then])
  await p.keyboard.press('Escape');await run('undo');await saved()
  // Emptied, it is a small board again
  await run('clearPage');await wait(200);await p.locator('dialog[open] #ok').click();await saved();d=await p.evaluate(()=>disk());assert.deepEqual([d.n,d.runs,d.left],[0,0,0],'emptied');await run('undo');await saved();d=await p.evaluate(()=>disk());assert(d.n>4000&&d.runs===d.left);await same('undo of emptying')
  assert.deepEqual(errors,[]);console.log('Passed a big board')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
