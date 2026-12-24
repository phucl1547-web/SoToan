// The small map: what it shows, going somewhere with it, and turning it off
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),shot=process.argv[2]
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const p=await b.newPage({viewport:{width:1300,height:850},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k)
  // The frame and the red ink on the map, as parts of its size
  const map=()=>p.evaluate(()=>{const c=document.querySelector('#mini canvas'),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,box=f=>{let a=1e9,b=1e9,x=-1,y=-1;for(let i=0;i<d.length;i+=4)if(f(d[i],d[i+1],d[i+2],d[i+3])){const n=i/4,u=n%W,v=n/W|0;a=Math.min(a,u);x=Math.max(x,u);b=Math.min(b,v);y=Math.max(y,v)}return x<0?null:{x:a/W,y:b/H,r:x/W,b:y/H,w:(x-a)/W,h:(y-b)/H}};return {frame:box((r,g,b,a)=>r<50&&g>140&&g<180&&b>110&&b<150&&a>240),red:box((r,g,b,a)=>r>190&&r-g>40&&r-b>40&&a>120)}})
  const line=async(x,y,u,v)=>{const s=await p.locator('#stage').boundingBox();await p.mouse.move(s.x+x,s.y+y);await p.mouse.down();await p.mouse.move(s.x+u,s.y+v,{steps:6});await p.mouse.up();await wait(80)}
  const snap=async n=>{if(shot)await p.screenshot({path:`${shot}-${n}.png`})}
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(700)
  assert(!await p.locator('#mini').isVisible());await p.keyboard.press('n');await wait(500);assert(!await p.locator('#mini').isVisible(),'not over a page that is seen in its width')
  // A page: enlarged, the frame shrinks and follows the scrolling; a press goes there
  for(let i=0;i<4;i++)await run('plus');await wait(600);assert(await p.locator('#mini').isVisible());const page0=(await map()).frame;for(let i=0;i<5;i++)await run('plus');await wait(500);let m=(await map()).frame;assert(m.w<page0.w*.8,'smaller frame '+m.w);await snap('page')
  const at=()=>p.evaluate(()=>[document.querySelector('#stage').scrollLeft,document.querySelector('#stage').scrollTop]),box=await p.locator('#mini').boundingBox(),press=async(u,v)=>{const b=await p.locator('#mini').boundingBox();await p.mouse.click(b.x+b.width*u,b.y+b.height*v);await wait(400)}
  await press(.7,.6);m=(await map()).frame;assert(Math.abs(m.x+m.w/2-.7)<.04&&Math.abs(m.y+m.h/2-.6)<.04,'gone there '+JSON.stringify(m))
  {const q=await at();await p.mouse.move(box.x+50,box.y+50);await p.mouse.wheel(0,90);await wait(300);assert((await at())[1]>q[1]+40,'the wheel over the map scrolls')}
  // A board
  await run('newBoard');await wait(300);if(await p.locator('dialog[open] #ok').isVisible())await p.click('#ok');await wait(500)
  await run('pen');await run('#dc473e');await line(300,300,420,380);await run('pan');await line(900,600,100,200);await wait(200);await line(900,600,100,200);await run('pen');await line(700,300,800,400);await wait(900)
  m=await map();await snap('board');assert(m.red&&m.red.w>.4,'both strokes are on the map '+JSON.stringify(m));assert(m.frame.w<.75&&m.frame.r>.6,'and where we are')
  // Back to the first stroke by the map
  await press(m.red.x+.03,m.red.y+.04);const red=()=>p.evaluate(()=>{const c=document.querySelector('#sheet'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,x=0,y=0;for(let i=0;i<d.length;i+=4)if(d[i]>190&&d[i+1]<110&&d[i+2]<110&&d[i+3]>200){n++;x+=i/4%c.width;y+=(i/4/c.width|0)}return n?[x/n/c.width,y/n/c.height]:null})
  {const r=await red();assert(r&&Math.abs(r[0]-.5)<.2&&Math.abs(r[1]-.5)<.25,'the stroke is in the middle '+r)}
  // Dragging the map does not run away; empty space can be gone to
  {const b=await p.locator('#mini').boundingBox();await p.mouse.move(b.x+60,b.y+60);await p.mouse.down();await p.mouse.move(b.x+b.width-4,b.y+60,{steps:10});await wait(300);const f=(await map()).frame;await p.mouse.up();assert(f.r>.95)}
  await p.keyboard.press('Control+z');await wait(900);assert((await map()).red,'one stroke is left')
  // The pen that writes up to it makes it fade
  await run('pen');{const b=await p.locator('#mini').boundingBox();await p.mouse.move(b.x-150,b.y+60);await p.mouse.down();await p.mouse.move(b.x+40,b.y+60,{steps:8});assert(await p.locator('#mini.melted').count());await p.mouse.up();await p.waitForFunction(()=>!document.querySelector('#mini.melted'))}
  // The simple view, dark board, the buttons and a new start
  await run('plain');await wait(600);const o=await p.evaluate(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),m=r('#mini');return [...document.querySelectorAll('#tabs .lid,#float .strip')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.left<m.right&&b.right>m.left&&b.top<m.bottom&&b.bottom>m.top}).length});assert.equal(o,0,'it covers no bar');await snap('simple')
  await run('plain');await wait(400);await p.click('#zoom [data-c=mini]');assert(!await p.locator('#mini').isVisible());await p.reload();await wait(800);assert(!await p.locator('#mini').isVisible());await p.click('#zoom [data-c=mini]');assert(await p.locator('#mini').isVisible())
  assert.deepEqual(errors,[]);console.log('Passed the small map')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
