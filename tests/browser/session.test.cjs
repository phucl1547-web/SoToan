// A stretch of work counted by the clock, and the calendar of the days on which there was one
const {test,assert}=require('../lib/app.cjs')
const theme='so-toan:theme:v1',withClock=()=>localStorage.getItem('so-toan:theme:v1')||localStorage.setItem('so-toan:theme:v1','{"id":"sea","own":{},"gifts":["clock"]}')
const shown=p=>p.evaluate(()=>Object.fromEntries(['#tabs','aside','#clock','nav','#float .strip'].map(q=>[q,!!document.querySelector(q)?.getClientRects().length])))
const days=p=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('so-toan:days:v1')||'{}')))
for(const simple of [false,true])test('a session leaves the paper and the tools, and fills in the day: '+(simple?'simple':'full')+' view',{width:1200,height:760,prepare:withClock},async({p,run,drag,wait,books,ready})=>{
  if(simple){await run('plain');await wait(500)}
  await run('openTab');await run('newBoard');await p.fill('#name','Khác');await p.click('#ok');await wait(500);const at=await p.locator('.tab.on').getAttribute('data-id'),count=await p.locator('.tab').count()
  const before=await shown(p);await p.clock.install();await p.click('#clock');await p.click('[data-c=clock-start]');await p.clock.runFor(600)
  let v=await shown(p);assert(!v['#tabs']&&!v.aside&&v['#clock'],JSON.stringify(v));assert(simple?v['#float .strip']:v.nav,'the tools stay')
  // Writing goes on; other notebooks and the shelf wait
  await run('pen');await drag([500,300],[560,340],[640,320]);await p.clock.runFor(1500);await ready();assert.equal((await books()).find(b=>b.id===at).pages[0].objs.length,1,'written and saved')
  for(const k of ['1','Control+Tab','Control+w','Control+,'])await p.keyboard.press(k);await run('shelf');await run('openTab');await p.clock.runFor(400);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),at);assert.equal(await p.locator('.tab').count(),count);assert(await p.locator('#shelf').isHidden()&&await p.locator('#setup').isHidden()&&await p.locator('#pop').isHidden())
  await p.clock.fastForward('24:00');await p.clock.runFor(300);assert.deepEqual(await days(p),[],'not over yet');for(let i=0;i<8;i++)await p.clock.fastForward(11000);await p.clock.runFor(300)
  // The time is up: it counts at once, but the paper stays as it is until one chooses
  assert.deepEqual(await days(p),[{m:25,n:1}]);assert.match(await p.locator('#pop').innerText(),/Xong 25 phút[^]*Hôm nay 25 phút/);assert(!(await shown(p))['#tabs'],'the line can be finished')
  await drag([500,400],[560,440],[640,420]);await p.clock.runFor(1500);assert(await p.locator('#pop').isHidden()&&!(await shown(p))['#tabs']);await p.click('#clock');await p.click('[data-c=clock-quit]');await p.clock.runFor(700)
  v=await shown(p);assert.deepEqual(v,before,'all is back')
  await run('shelf');await p.clock.runFor(500);assert.match(await p.locator('.days').innerText(),/1 ngày liền[^]*25 phút/);assert.equal(await p.locator('.weeks .now.d1').count(),1)
})
for(const simple of [false,true])test('the small map stays in a session, clear of the clock, and N turns it on and off: '+(simple?'simple':'full')+' view',{width:1200,height:760,prepare:withClock},async({p,run,drag,wait})=>{
  if(simple){await run('plain');await wait(700)}
  await run('newBoard');await p.fill('#name','Bảng');await p.click('#ok');await wait(500);await run('pen');await drag([400,300],[560,340],[700,420]);await wait(600)
  const map=()=>p.locator('#mini').isVisible(),box=q=>p.locator(q).boundingBox()
  if(!await map()){await p.keyboard.press('n');await wait(500)}assert(await map(),'there before')
  await p.click('#clock');await p.click('[data-c=clock-start]');await wait(900);assert(!(await shown(p))['#tabs'],'in a session');assert(await map(),'and still there')
  await p.locator('#clock').focus();const seen=new Set
  for(const k of ['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ArrowUp']){
    await p.keyboard.press(k);await wait(700);seen.add(await p.locator('#clock').getAttribute('data-at'))
    const a=await box('#clock'),b=await box('#mini');assert(a.x>=b.x+b.width||b.x>=a.x+a.width||a.y>=b.y+b.height||b.y>=a.y+a.height,k+JSON.stringify([a,b]))
  }
  assert.equal(seen.size,4,[...seen].join())
  await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('n');await wait(400);assert(!await map(),'N turns it off');await p.keyboard.press('n');await wait(500);assert(await map(),'and on')
})
for(const simple of [false,true])test('the bars can wait out of sight in a session until the pointer is near: '+(simple?'simple':'full')+' view',{width:1200,height:760,prepare:withClock},async({p,run,drag,wait,books,ready,box})=>{
  if(simple){await run('plain');await wait(900)}
  const seen=()=>p.evaluate(()=>Object.fromEntries(['header','#zoom','#dock','#float .strip','#clock'].map(q=>[q,document.querySelector(q)]).filter(([,e])=>e?.getClientRects().length).map(([q,e])=>[q,+getComputedStyle(e).opacity])))
  const all=async(v,why)=>{const o=await seen();delete o['#clock'];assert(Object.keys(o).length>=(simple?1:3),why+JSON.stringify(o));for(const k in o)assert.equal(o[k],v,why+' '+JSON.stringify(o))}
  const bar=simple?'#float .strip':'header';await run('pen');await p.click('#clock');assert.equal(await p.locator('[data-c=clock-hush]').getAttribute('aria-checked'),'false','off unless asked for');assert(await p.evaluate(()=>{const o=document.querySelector('#pop').getBoundingClientRect();return [...document.querySelectorAll('#pop .onoff *')].every(e=>{const b=e.getBoundingClientRect();return b.left>=o.left&&b.right<=o.right})}),'its words fit');if(process.env.SHOT)await wait(400);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+simple+'-panel.png'})
  await p.click('[data-c=clock-hush]');await all(1,'only in a session');await p.click('[data-c=clock-start]');await p.mouse.move(600,380);await wait(1300);await all(0,'away');assert((await seen())['#clock']>.5,'the clock stays');if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+simple+'.png'})
  // Near is enough, and only that bar comes
  const b=await box(bar),x=b.x+b.width/2;if(simple)await p.mouse.move(b.x>600?b.x-40:b.x+b.width+40,b.y+b.height/2);else await p.mouse.move(x,b.y+b.height+40);await wait(400);let o=await seen();assert.equal(o[bar],1,JSON.stringify(o));if(!simple)assert.equal(o['#zoom'],0)
  await p.click(`${bar} [data-c=erase]`);await p.mouse.move(600,380);await wait(1300);if(simple&&await p.locator('#dock').isVisible())await run('pen');await wait(900);await all(0,'away again')
  // A line written up to a bar is whole, and does not call it
  await run('pen');const n=(await books())[0].pages[0].objs.length;await p.mouse.move(600,380);await p.mouse.down();await p.mouse.move(x,b.y+b.height+(simple?0:30),{steps:8});await wait(200);assert.equal((await seen())[bar],0,'not while writing');await p.mouse.up();await wait(700);await ready();assert.equal((await books())[0].pages[0].objs.length,n+1)
  // Off again in the middle of it; and after the session they are always there
  await p.mouse.move(600,380);await wait(900);await p.click('#clock');await p.click('[data-c=clock-hush]');await wait(300);await all(1,'switched off');await p.click('[data-c=clock-hush]');await p.keyboard.press('Escape');await p.mouse.move(600,380);await wait(1300);await all(0,'and on')
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');await wait(500);assert((await shown(p))['#tabs']);await all(1,'after it')
})
test('leaving early takes Esc twice and counts the minutes, not the day',{width:1200,height:760,prepare:withClock},async({p,run,wait})=>{
  await p.clock.install();await p.click('#clock');await p.click('[data-c=clock-len-45]');await p.click('[data-c=clock-start]');await p.clock.runFor(300);await p.clock.fastForward('10:00');await p.clock.runFor(100)
  // Paused time does not count
  await p.click('#clock');await p.click('[data-c=clock-go]');await p.clock.fastForward('30:00');await p.clock.runFor(100);assert(!(await shown(p))['#tabs'],'still in it');await p.keyboard.press('Escape');assert(await p.locator('#pop').isHidden(),'the panel first')
  await p.keyboard.press('Escape');await p.clock.runFor(100);assert(!(await shown(p))['#tabs'],'once is not enough');await p.keyboard.press('Escape');await p.clock.runFor(300);assert((await shown(p))['#tabs']);assert.deepEqual(await days(p),[{m:10,n:0}])
  // Without the full screen the clock only counts
  await run('setup');await run('cat-general');await p.click('#setup [data-c=session]');assert.equal(await p.locator('#setup [data-c=session]').getAttribute('aria-checked'),'false');await run('setupClose');await p.clock.runFor(300);await p.click('#clock');await p.click('[data-c=clock-start]');await p.clock.runFor(300);assert((await shown(p))['#tabs'])
})
test('after the time a break, five minutes more, and on again',{width:1200,height:760,prepare:withClock},async({p})=>{
  const go=async(...k)=>{for(const c of k)await p.click(`#pop [data-c=clock-${c}]`)},on=async ms=>{for(;ms>0;ms-=11000)await p.clock.fastForward(Math.min(ms,11000));await p.clock.runFor(100)},says=()=>p.locator('#clock').getAttribute('title')
  await p.clock.install();await p.click('#clock');await go('len-15','start');await on(6e4);assert.equal(await says(),'Còn 14 phút');await p.click('#clock');await go('longer');assert.equal(await says(),'Còn 19 phút');assert(await p.locator('#pop').isVisible(),'stays open');await p.keyboard.press('Escape')
  await on(19*6e4+500);assert.deepEqual(await days(p),[{m:20,n:1}]);await go('rest');await p.clock.runFor(500);assert((await shown(p))['#tabs'],'a break is free');assert.equal(await says(),'Nghỉ, còn 5 phút')
  await on(5*6e4+500);assert.match(await p.locator('#pop').innerText(),/Hết giờ nghỉ/);assert.deepEqual(await days(p),[{m:20,n:1}],'a break is not work');await go('again');await p.clock.runFor(300);assert(!(await shown(p))['#tabs']);assert.equal(await says(),'Còn 15 phút')
})
for(const simple of [false,true])test('the clock falls into the corner it is pulled to, clear of the bars: '+(simple?'simple':'full')+' view',{width:1200,height:760,prepare:withClock},async({p,run,wait})=>{
  if(simple){await run('plain');await wait(900)}
  const box=()=>p.locator('#clock').boundingBox(),free=async why=>{const over=await p.evaluate(()=>{const a=document.querySelector('#clock').getBoundingClientRect();return ['#zoom','#mini','#dock','#float .strip','#tabs .lid','header','aside'].filter(q=>{const e=document.querySelector(q);if(!e?.getClientRects().length||q==='#dock'&&document.body.classList.contains('simple'))return false;const b=e.getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top})});assert.deepEqual(over,[],why)}
  const pull=async(x,y)=>{const b=await box();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(600,400);await p.mouse.move(x,y,{steps:4});assert(await p.locator('#clockSpot').isVisible());await p.mouse.up();await wait(600);assert(await p.locator('#clockSpot').isHidden()&&await p.locator('#pop').isHidden(),'pulled, not pressed');return box()}
  await free('at first')
  for(const f of ['ring','digits','dial','plain']){
    await p.click('#clock');await p.click(`[data-c=clock-face-${f}]`);assert.equal(await p.locator('#clock').getAttribute('data-face'),f);await p.mouse.click(600,20);await p.evaluate(()=>document.querySelector('#pop').hidden=true);await wait(100)
    for(const [x,y,l,t] of [[420,250,true,true],[1000,250,false,true],[1000,600,false,false],[420,600,true,false]]){const b=await pull(x,y);assert.equal(b.x+b.width/2<680,l,f+x);assert.equal(b.y+b.height/2<400,t,f+y);await free(f+x+','+y)}
  }
  // It is there again next time, and the arrow keys move it as well
  const at=await box();await p.reload();await wait(1000);const b=await box();assert(Math.hypot(at.x-b.x,at.y-b.y)<3,JSON.stringify([at,b]));assert.equal(await p.locator('#clock').getAttribute('data-face'),'plain')
  await p.locator('#clock').focus();await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowRight');await wait(600);assert.equal(await p.locator('#clock').getAttribute('data-at'),'tr');await free('by keys')
  // Bars that move push it aside
  await p.setViewportSize({width:900,height:600});await wait(900);await free('small window')
})
test('seconds are shown only when asked for',{width:1200,height:760,prepare:withClock},async({p})=>{
  const says=()=>p.locator('#clock b').innerText();await p.clock.install();await p.click('#clock');assert.equal(await p.locator('[data-c=clock-seconds]').getAttribute('aria-checked'),'false');await p.click('[data-c=clock-start]');await p.clock.runFor(3200);assert.equal(await says(),'25')
  await p.click('#clock');await p.click('[data-c=clock-seconds]');const a=await says();assert.match(a,/^24:5\d$/);await p.clock.runFor(2000);const b=await says();assert.equal(+a.slice(3)- +b.slice(3),2);assert.equal(await p.locator('#pop .left').innerText(),b)
})
test('days in a row forgive one missed day, and the calendar can be left out',{width:1200,height:760},async({p,run,wait})=>{
  const set=back=>p.evaluate(back=>{const o={};for(const n of back){const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);o[[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('-')]={m:25*(n%3+1),n:n%3+1}}localStorage.setItem('so-toan:days:v1',JSON.stringify(o))},back)
  const says=async()=>{if(await p.locator('#shelf').isVisible()){await p.keyboard.press('Escape');await wait(250)}await run('shelf');await wait(350);return +(await p.locator('.days b').innerText()).match(/\d+/)[0]}
  for(const [back,n] of [[[0,1,2],3],[[1,2],2],[[2,3],2],[[3,4],0],[[0,2,3],3],[[0,2,4,5],4],[[0,3,4],1]]){await set(back);assert.equal(await says(),n,JSON.stringify(back))}
  await p.keyboard.press('Escape');await run('setup');await run('cat-general');await p.click('#setup [data-c=days]');await run('setupClose');await run('shelf');await wait(300);assert.equal(await p.locator('.days').count(),0)
})
for(const simple of [false,true])test('a simulation beside the page leaves room for the pens and the clock: '+(simple?'simple':'full')+' view',{width:1280,height:800,prepare:()=>{try{localStorage.getItem('so-toan:theme:v1')||localStorage.setItem('so-toan:theme:v1','{"id":"sea","own":{},"gifts":["clock"]}')}catch{}}},async({p,run,wait,box})=>{
  if(simple){await run('plain');await wait(900)}
  await run('pen');await p.click('#clock');await p.click('[data-c=clock-start]');await run('lab');await p.waitForSelector('.labCard');await wait(900)
  const inside=async(q,why)=>{const a=await box(q),m=await box('main');assert(a.x>=m.x&&a.x+a.width<=m.x+m.width+1&&a.y+a.height<=m.y+m.height+1,why+JSON.stringify([a,m]))},apart=async(q,r)=>{const a=await box(q),b=await box(r);assert(a.x>=b.x+b.width||a.x+a.width<=b.x||a.y>=b.y+b.height||a.y+a.height<=b.y,q+' over '+r)}
  await inside('#clock','clock');if(simple)await apart('#clock','#float .strip');else{await inside('#dock','pens');await apart('#dock','#zoom');await apart('#clock','#dock');await apart('#clock','#zoom')}
  // Put away it waits in the corner of the clock
  await p.locator('.labCard button').first().click();await p.waitForSelector('#labBar [data-l=picture]:not(:disabled)',{timeout:20000});await p.click('#labBar [data-l=tuck]');await wait(900);await apart('#clock','#lab')
})
