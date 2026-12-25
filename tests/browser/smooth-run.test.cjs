// What keeps the app smooth: PDFs are read in a thread of their own, and the stroke that is being written lies on small tiles
const {test,assert}=require('../lib/app.cjs'),{PDFDocument,PDFName}=require('pdf-lib')
// Page 1 is plain. Page 2 shows a black area through a soft mask of brightness, of which only the left half is light;
// that is a filter, which only the page itself has
async function masked(){
  const d=await PDFDocument.create(),c=d.context;d.addPage([400,300]).drawRectangle({x:50,y:50,width:300,height:200})
  const p=d.addPage([400,300]),g=c.register(c.stream('1 g 0 0 200 300 re f',{Type:'XObject',Subtype:'Form',BBox:[0,0,400,300],Group:{S:'Transparency',CS:'DeviceGray'}}))
  p.node.set(PDFName.of('Resources'),c.obj({ExtGState:{M:{SMask:{Type:'Mask',S:'Luminosity',G:g}}}}));p.node.set(PDFName.of('Contents'),c.register(c.stream('/M gs 0 g 0 0 400 300 re f')))
  return {name:'a.pdf',mimeType:'application/pdf',buffer:Buffer.from(await d.save())}
}
const count=()=>{
  const W=window.Worker;window.threads=0;window.Worker=class extends W{constructor(...a){super(...a);threads++}}
  localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'read',start:'last'}))
}
const shade=(p,n,x,y)=>p.waitForFunction(n=>{const c=document.querySelectorAll('.slide')[n].firstChild;return c.width>50},n).then(()=>p.evaluate(([n,x,y])=>{const c=document.querySelectorAll('.slide')[n].firstChild;return c.getContext('2d').getImageData(c.width*x,c.height*y,1,1).data[0]},[n,x,y]))
async function look({p,run}){
  const file=await masked(),[f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles(file);await p.locator('.slide').nth(1).waitFor()
  assert(await shade(p,0,.5,.5)<10,'page 1');assert(await shade(p,0,.02,.5)>250);assert(await shade(p,1,.2,.5)<10,'seen through the mask');assert(await shade(p,1,.8,.5)>250,'hidden by the mask')
}
test('a PDF is drawn in its own thread, and in the page what only that can draw',{prepare:count},async q=>{
  await look(q);assert(await q.p.evaluate(()=>threads)>=1);q.errors.length=0
})
test('without threads PDFs open as well',{prepare:()=>{window.Worker=class{constructor(){throw new DOMException('no','SecurityError')}};localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'read',start:'last'}))}},look)
test('the stroke being written lies on tiles, and then in the page',{deviceScaleFactor:2},async({p,run,box,wait,ready,books})=>{
  const s=await box('#paper'),at=(x,y)=>[s.x+x,s.y+y],ink=()=>p.evaluate(()=>{
    const n=c=>{let k=0;if(c.width){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>99)k++}return k},all=[...document.querySelectorAll('#paper .wet')];return {tiles:all.reduce((t,c)=>t+n(c),0),big:Math.max(0,...all.map(c=>c.width)),live:n(document.querySelector('#live'))}})
  for(const tool of ['pen','fountain','pencil']){
    await run(tool);await p.mouse.move(...at(150,200));await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(...at(150+i*35,200+(i%2)*60))
    await wait(60);const now=await ink();assert(now.tiles>900,tool+' '+JSON.stringify(now));assert.equal(now.live,0);assert(now.big<=768)
    await p.mouse.up();await wait(150);assert.equal((await ink()).tiles,0,tool+' is dry');await run('undo')
  }
  // Zoomed, the ink is still right under the pen
  await run('pen');for(let i=0;i<3;i++)await run('plus');await wait(500);const t=await box('#stage'),x=t.x+t.width/2,y=t.y+t.height/2
  await p.mouse.move(x-120,y);await p.mouse.down();await p.mouse.move(x,y,{steps:8});await p.mouse.move(x+120,y,{steps:8});await wait(60)
  const under=await p.evaluate(([x,y])=>[...document.querySelectorAll('#paper .wet')].some(c=>{const r=c.getBoundingClientRect(),k=c.width/r.width;if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return false;return c.getContext('2d').getImageData((x-r.left)*k,(y-r.top)*k,1,1).data[3]>200}),[x,y]);assert(under,'under the pen')
  await p.mouse.up();await ready();assert.equal((await ink()).tiles,0)
  // Put away after a while
  await wait(4300);assert.equal(await p.locator('#paper .wet').count(),0)
})
test('a board that moves is pushed along, and is pixel for pixel what a new drawing gives',{width:1000,height:700,deviceScaleFactor:2},async({p,run,wait,ready,books,choose})=>{
  const {zipSync,strToU8}=require('fflate'),objs=[];for(let i=0;i<900;i++){const x=i%45*60-1200,y=(i/45|0)*90-800,pts=[];for(let k=0;k<20;k++)pts.push([x+k*3,y+16*Math.sin(k/2+i),.6+.5*Math.sin(k)]);objs.push({kind:'stroke',color:['#12313f','#c0392b','#2060cf'][i%3],size:i%7?3:14,smooth:true,marker:i%31===0,pts})}
  await choose('import','b.sotoan',Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555555',title:'B',pages:[{w:1000,h:1414,paper:'dots',board:true,objs}]}))})),'application/zip');await wait(1200)
  // What is seen of the board, whether it lies in one piece or is on its way
  const grab=n=>p.evaluate(n=>{
    const s=document.querySelector('#sheet'),c=Object.assign(document.createElement('canvas'),{width:s.width,height:s.height}),g=c.getContext('2d',{willReadFrequently:true}),d=devicePixelRatio,put=(e,x,y)=>{const m=new DOMMatrix(getComputedStyle(e.className==='slid'?e:e.parentNode.className==='slid'?e.parentNode:e).transform);g.drawImage(e,Math.round((m.e+x)*d),Math.round((m.f+y)*d))}
    const tiles=document.querySelectorAll('.slid canvas');for(const t of tiles)put(t,parseFloat(t.style.left),parseFloat(t.style.top));put(s,0,0);window[n]=g.getImageData(0,0,c.width,c.height).data;return tiles.length},n)
  const off=(a,b)=>p.evaluate(([a,b])=>{let n=0;for(let i=0;i<window[a].length;i++)if(Math.abs(window[a][i]-window[b][i])>40)n++;return n},[a,b])
  await p.mouse.move(500,350)
  for(const [dx,dy] of [[41,0],[0,-47],[-33,61]]){
    for(let i=0;i<10;i++){await p.mouse.wheel(dx,dy);await wait(16)}
    assert(await grab('moving')>0,'on tiles');await wait(400);assert.equal(await grab('landed'),0,'in one piece');await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(200);await grab('anew')
    for(const k of ['moving','landed']){const n=await off(k,'anew');assert(n<60,k+' '+[dx,dy]+' differs in '+n)}
  }
  // On a long way only what is in sight and what comes next is kept, and turning back finds all of it again
  for(let i=0;i<40;i++){await p.mouse.wheel(60,45);await wait(12)}
  const kept=await p.locator('.slid canvas').count();assert(kept>=12&&kept<=30,'tiles kept on the way '+kept)
  for(let i=0;i<14;i++){await p.mouse.wheel(-60,-45);await wait(12)}
  assert(await grab('moving')>0);await wait(400);await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(200);await grab('anew');{const n=await off('moving','anew');assert(n<60,'after turning back differs in '+n)}
  // The pen comes down while the board still moves: the ink is where the pen is, and stays there
  await run('pen');await run('#c0392b');await p.mouse.wheel(60,40);await wait(20);await p.mouse.move(400,300);await p.mouse.down();await p.mouse.move(620,300,{steps:8});await p.mouse.up()
  let cam;for(let i=0;i<40;i++){cam=(await books()).find(b=>b.title==='B').pages[0];if(cam.objs.length>900)break;await wait(100)}
  const o=cam.objs.at(-1),z=await p.evaluate(()=>{const r=document.querySelector('#stage').getBoundingClientRect(),s=document.querySelector('#sheet'),d=s.getContext('2d').getImageData(Math.round((500-r.x)*2)-3,Math.round((300-r.y)*2)-3,6,6).data;return [d[0],d[1],d[2],s.style.transform]})
  assert(z[0]>150&&z[1]<110,'red under the pen '+z);assert.equal(z[3],'');assert.equal(cam.objs.length,901,'the stroke is kept');assert.equal(o.kind,'stroke')
  // Enlarged, and sharp once it rests
  await p.keyboard.down('Control');for(let i=0;i<6;i++){await p.mouse.wheel(0,-60);await wait(16)}await p.keyboard.up('Control');await wait(900);assert.equal(await grab('landed'),0);await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(250);await grab('anew');assert(await off('landed','anew')<60,'sharp again')
})
test('a page drawn in pieces beside the others is whole, and is what the page in hand looks like',{width:1100,height:800,deviceScaleFactor:2},async({p,run,wait,ready,choose})=>{
  const {zipSync,strToU8}=require('fflate'),page=n=>({w:1000,h:700,paper:'grid',objs:Array.from({length:700},(_,i)=>({kind:'stroke',color:['#12313f','#c0392b','#2060cf'][(i+n)%3],size:i%9?3:12,smooth:true,marker:i%41===0,pts:Array.from({length:22},(_,k)=>[40+i%28*33+k*1.5,40+(i/28|0)*25+9*Math.sin(k/2+i+n),.6+.4*Math.sin(k)])}))})
  await choose('import','p.sotoan',Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555555',title:'P',pages:[0,1,2].map(page)}))})),'application/zip')
  await p.waitForFunction(()=>document.querySelectorAll('.leaf').length===3);await ready();await p.evaluate(()=>document.querySelector('#stage').scrollTop=0);await wait(900)
  const still=()=>p.evaluate(()=>{const c=[...document.querySelectorAll('.leaf')][1].querySelector(':scope>canvas');if(!c)return false;const d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0);window.aside=g.getImageData(0,0,d.width,d.height);return true})
  await p.waitForFunction(()=>[...document.querySelectorAll('.leaf')][1].querySelector(':scope>canvas'));await wait(400);assert(await still(),'the next page has a picture')
  // The pen comes down on it: now it is drawn as the page in hand, all of it anew
  await run('pen');await p.evaluate(()=>[...document.querySelectorAll('.leaf')][1].scrollIntoView({block:'center'}));await wait(700)
  await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(400)
  const off=await p.evaluate(()=>{const s=document.querySelector('#sheet'),l=s.closest('.leaf'),d=document.createElement('canvas');d.width=s.width;d.height=s.height;const g=d.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);const a=g.getImageData(0,0,d.width,d.height).data,b=window.aside;if(b.width!==d.width||b.height!==d.height)return 'other size';let n=0,ink=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b.data[i])>40||Math.abs(a[i+2]-b.data[i+2])>40)n++;if(a[i]<120)ink++}return {second:[...document.querySelectorAll('.leaf')].indexOf(l)===1,n,ink}})
  assert(off.second&&off.ink>20000&&off.n<60,'the same picture '+JSON.stringify(off))
})
test('a highlight is drawn a piece at a time, and looks the same as when it is done',{deviceScaleFactor:2,wait:300},async({p,run,box,wait})=>{
  await run('add');await wait(400)
  const s=await box('#paper'),clip={x:s.x+100,y:s.y+80,width:600,height:320},shot=async()=>(await p.screenshot({clip})).toString('base64')
  // The furthest that a pixel is off, and how many are by more than can be seen
  const apart=(a,b)=>p.evaluate(async([a,b])=>{const px=async v=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+v)).blob()),c=new OffscreenCanvas(im.width,im.height).getContext('2d');c.drawImage(im,0,0);return c.getImageData(0,0,im.width,im.height).data},x=await px(a),y=await px(b);let far=0,inked=0;for(let i=0;i<x.length;i+=4){const d=Math.max(...[0,1,2].map(k=>Math.abs(x[i+k]-y[i+k])));if(d>24)far++;if(Math.min(y[i],y[i+1],y[i+2])<235)inked++}return {far,inked}},[a,b])
  await run('pen');await p.mouse.move(s.x+140,s.y+180);await p.mouse.down();await p.mouse.move(s.x+640,s.y+220,{steps:9});await p.mouse.up();await run('marker')
  for(const how of ['one','other']){
    if(how==='other')await run('merging')
    // Across the line of ink and across itself
    await p.mouse.move(s.x+150,s.y+140);await p.mouse.down();for(const [x,y] of [[620,150],[600,260],[320,280],[300,120],[420,330]])await p.mouse.move(s.x+x,s.y+y,{steps:14});await wait(160)
    const wet=await shot()
    const last=wet;await p.mouse.up();await wait(200);await p.mouse.move(s.x+20,s.y+700);const q=await apart(last,await shot());assert(q.inked>30000,'there is a highlight '+q.inked);assert(q.far<q.inked*.004,how+': '+JSON.stringify(q));await run('undo');await wait(150)
  }
  // However long it gets, only its end is drawn again
  await p.evaluate(()=>{window.drawn=0;const f=CanvasRenderingContext2D.prototype.bezierCurveTo;CanvasRenderingContext2D.prototype.bezierCurveTo=function(...a){drawn++;return f.apply(this,a)}})
  await p.mouse.move(s.x+120,s.y+100);await p.mouse.down();for(let j=0;j<5;j++){const y=s.y+100+j*90,[a,b]=j%2?[640,120]:[120,640];await p.mouse.move(s.x+a,y,{steps:8});await p.mouse.move(s.x+b,y,{steps:60})}
  await wait(100);await p.evaluate(()=>{drawn=0});for(let i=1;i<=10;i++)await p.mouse.move(s.x+640-i*9,s.y+520);const drawn=await p.evaluate(()=>drawn);await p.mouse.up();assert(drawn>0&&drawn<10*110,'of some 340 pieces, for each of ten samples '+drawn/10)
})
test('undo and redo bring back exactly what there was, whatever was done',{wait:300},async({p,run,drag,wait,books,ready})=>{
  let seed=11;const any=k=>(seed=seed*16807%2147483647)%k,now=async()=>{await ready();await wait(80);await ready();return JSON.stringify((await books()).filter(b=>b.pages).map(b=>b.pages.map(q=>[q.paper,q.w,q.objs])))}
  const past=[await now()];await run('pen')
  for(let i=0;i<14;i++){
    const x=150+any(500),y=150+any(300),k=any(6)
    if(k===0)await run('add');else if(k===1){await run('erase');await drag([x,y],[x+90,y+40])}else if(k===2){await run('duplicate')}else{await run(['pen','marker','pencil'][any(3)]);await drag([x,y],[x+80,y+50],[x+140,y])}
    await wait(60);const s=await now();if(s!==past.at(-1))past.push(s)
  }
  assert(past.length>8,'steps '+past.length)
  for(const round of [1,2]){
    for(let i=past.length-2;i>=0;i--){await run('undo');assert.equal(await now(),past[i],`round ${round}, back to ${i}`)}
    for(let i=1;i<past.length;i++){await run('redo');assert.equal(await now(),past[i],`round ${round}, forth to ${i}`)}
  }
})
test('round the board is prepared only if it is wished for, again after a new drawing, and changes no picture',{width:1000,height:700,deviceScaleFactor:2},async({p,run,wait,ready,choose})=>{
  const {zipSync,strToU8}=require('fflate');await choose('import','b.sotoan',Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555555',title:'B',pages:[{w:1000,h:1414,paper:'white',board:true,objs:[]}]}))})),'application/zip');await wait(900)
  await run('pen');for(let i=0;i<5;i++){await p.mouse.move(150+i*140,200);await p.mouse.down();await p.mouse.move(230+i*140,420,{steps:6});await p.mouse.up()}
  const tiles=()=>p.evaluate(()=>document.querySelectorAll('.slid canvas').length),nudge=async()=>{await p.mouse.wheel(3,0);await wait(60);await p.mouse.wheel(-3,0)}
  await run('pan');await nudge();await wait(2500);assert.equal(await tiles(),0,'not asked for')
  await run('ahead');await nudge();await p.waitForFunction(()=>document.querySelectorAll('.slid canvas').length>20)
  await wait(4500);await p.waitForFunction(()=>document.querySelectorAll('.slid canvas').length>20,null,{timeout:3000})
  const dark=()=>p.evaluate(()=>{const c=document.querySelector('#paper canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,x=0;for(let i=0;i<d.length;i+=4)if(d[i]<90){n++;x+=i/4%c.width}return [n,x/n|0]})
  for(const [x,y] of [[260,0],[-260,120],[0,-120]]){await p.mouse.wheel(x,y);await wait(40)}await wait(400)
  const a=await dark();await run('ahead');assert.equal(await tiles(),0,'given back at once');await p.evaluate(()=>dispatchEvent(new Event('resize')));await wait(500);const b=await dark()
  assert(a[0]>2000&&Math.abs(a[0]-b[0])<a[0]*.02&&Math.abs(a[1]-b[1])<3,JSON.stringify([a,b]))
})
test('pages that fly past are drawn lighter, and sharply as soon as the paper slows down',{width:1300,height:850,deviceScaleFactor:2},async({p,run,wait,choose})=>{
  const {zipSync,strToU8}=require('fflate'),pages=[];for(let n=0;n<24;n++){const objs=[];for(let i=0;i<120;i++){const pts=[];for(let k=0;k<16;k++)pts.push([80+i%15*56+k*2.4,80+(i/15|0)*150+15*Math.sin(k/2+i),.7]);objs.push({kind:'stroke',color:'#12313f',size:3,smooth:true,pts})}pages.push({w:1000,h:1414,paper:'grid',objs})}
  await choose('import','n.sotoan',Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555555',title:'N',pages}))})),'application/zip');await wait(1500)
  // How sharp the pictures of the pages in sight are: 1 is a pixel of the picture for each of the screen
  const seen=()=>p.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect(),out=[];for(const l of document.querySelectorAll('.leaf')){const r=l.getBoundingClientRect();if(r.bottom<=s.top+4||r.top>=s.bottom-4)continue;const c=l.querySelector('#paper')?document.querySelector('#sheet'):l.querySelector(':scope>canvas');out.push(c?+(c.width/r.width/devicePixelRatio).toFixed(2):0)}return out})
  await p.mouse.move(700,450);const light=[];for(let i=0;i<45;i++){await p.mouse.wheel(0,140);await wait(12);light.push(...await seen())}
  assert(light.some(v=>v>.4&&v<.6),'lighter on the way: '+[...new Set(light)]);assert(light.filter(v=>v===0).length<light.length*.35,'hardly ever empty')
  const t=Date.now();await p.waitForFunction(()=>{const s=document.querySelector('#stage').getBoundingClientRect();return [...document.querySelectorAll('.leaf')].filter(l=>{const r=l.getBoundingClientRect();return r.bottom>s.top+4&&r.top<s.bottom-4}).every(l=>{const c=l.querySelector('#paper')?document.querySelector('#sheet'):l.querySelector(':scope>canvas');return c&&Math.abs(c.width/l.getBoundingClientRect().width/devicePixelRatio-1)<.02})},null,{timeout:3000,polling:16});console.log('sharp after',Date.now()-t,'ms')
  // Slowly there is nothing light at all, once the pages near by are ready
  await wait(900);for(let i=0;i<30;i++){await p.mouse.wheel(0,12);await wait(30);for(const v of await seen())assert(v>.97,'slow and light: '+v)}
})
test('changing the view draws a board once, for its new size',{width:1200,height:800,deviceScaleFactor:2},async({p,wait,choose,run})=>{
  const {zipSync,strToU8}=require('fflate'),objs=[];for(let i=0;i<200;i++){const x=i%20*60-500,y=(i/20|0)*70-300,pts=[];for(let k=0;k<20;k++)pts.push([x+k*2,y+16*Math.sin(k/2+i),.8]);objs.push({kind:'stroke',color:'#12313f',size:3,smooth:true,pts})}
  await choose('import','b.sotoan',Buffer.from(zipSync({'book.json':strToU8(JSON.stringify({id:'11111111-2222-4333-8444-555555555556',title:'V',pages:[{w:1000,h:1414,paper:'dots',board:true,objs}]}))})),'application/zip');await wait(1000)
  await p.evaluate(()=>{window.inks=0;for(const k of ['fill','stroke','drawImage']){const o=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(...a){if(this.canvas.id==='sheet')inks++;return o.apply(this,a)}}})
  const inks=()=>p.evaluate(()=>{const n=window.inks;window.inks=0;return n}),anew=async()=>{await p.evaluate(()=>document.querySelector('#sheet').dispatchEvent(new Event('contextrestored')));await wait(250);return inks()}
  const seen=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),s=document.querySelector('#stage');return {fits:c.width===Math.round(s.clientWidth*devicePixelRatio)&&c.height===Math.round(s.clientHeight*devicePixelRatio),data:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%4===3&&i%28===3)).join('')}})
  const once=await (await inks(),anew());assert(once>0)
  for(const step of ['simple','full','smaller window']){
    if(step==='smaller window')await p.setViewportSize({width:1000,height:700});else await run('plain')
    await wait(900);const n=await inks();assert(n>0&&n<=once+3,step+' drew '+n+', once is '+once)
    const was=await seen();assert(was.fits,step+' fits');await anew();const now=await seen();assert(was.data===now.data,step+' looks as if drawn anew')
  }
})
test('changing the view is one short movement to its end, both ways',{width:1200,height:800,reducedMotion:'no-preference'},async({p,wait,run})=>{
  await p.evaluate(()=>{const o=document.startViewTransition.bind(document);document.startViewTransition=f=>{const t=o(f);window.V=new Promise(ok=>t.ready.then(()=>{
    const s=performance.now(),all=document.getAnimations().filter(a=>a.effect?.pseudoElement?.includes('view-transition')),long=Math.max(...all.map(a=>a.effect.getComputedTiming().endTime));let ended=0;for(const a of all)a.finished.then(()=>ended++,()=>{})
    t.finished.then(()=>ok({took:performance.now()-s,long,all:all.length,ended,still:document.documentElement.className}))}));return t}})
  for(let i=0;i<4;i++){
    await run('plain');const v=await p.evaluate(()=>V),to=(i%2?'to full ':'to simple ')+JSON.stringify(v)
    assert(v.all>4&&v.long<=230,to);assert.equal(v.ended,v.all,'broken off '+to);assert(v.took>=v.long*.9,to);await wait(300)
    assert.equal(await p.evaluate(()=>document.body.classList.contains('simple')),i%2===0);assert.equal(await p.locator('#dock').isVisible(),i%2===1);assert.equal(await p.locator('#float .strip').isVisible(),i%2===0)
  }
})
