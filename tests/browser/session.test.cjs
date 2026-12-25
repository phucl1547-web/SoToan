// A stretch of work counted by the clock, and the calendar of the days on which there was one
const {test,assert}=require('../lib/app.cjs')
const theme='so-toan:theme:v1',withClock=()=>localStorage.getItem('so-toan:theme:v1')||localStorage.setItem('so-toan:theme:v1','{"id":"sea","own":{},"gifts":["clock"]}')
const shown=p=>p.evaluate(()=>Object.fromEntries(['#tabs','aside','#clock','nav','#float .strip'].map(q=>[q,!!document.querySelector(q)?.getClientRects().length])))
const days=p=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('so-toan:days:v1')||'{}')))
for(const simple of [false,true])test('a session leaves the paper and the tools, and fills in the day: '+(simple?'simple':'full')+' view',{width:1200,height:760,prepare:withClock},async({p,run,drag,wait,books,ready})=>{
  if(simple){await run('plain');await wait(500)}
  await run('openTab');await run('newBoard');await p.fill('#name','Khác');await p.click('#ok');await wait(500);const at=await p.locator('.tab.on').getAttribute('data-id'),count=await p.locator('.tab').count()
  const before=await shown(p);await p.clock.install();await p.click('#clock');await p.click('[data-c=clock-25]');await p.clock.runFor(600)
  let v=await shown(p);assert(!v['#tabs']&&!v.aside&&v['#clock'],JSON.stringify(v));assert(simple?v['#float .strip']:v.nav,'the tools stay')
  // Writing goes on; other notebooks and the shelf wait
  await run('pen');await drag([500,300],[560,340],[640,320]);await p.clock.runFor(1500);await ready();assert.equal((await books()).find(b=>b.id===at).pages[0].objs.length,1,'written and saved')
  for(const k of ['1','Control+Tab','Control+w','Control+,'])await p.keyboard.press(k);await run('shelf');await run('openTab');await p.clock.runFor(400);assert.equal(await p.locator('.tab.on').getAttribute('data-id'),at);assert.equal(await p.locator('.tab').count(),count);assert(await p.locator('#shelf').isHidden()&&await p.locator('#setup').isHidden()&&await p.locator('#pop').isHidden())
  await p.clock.fastForward('24:00');await p.clock.runFor(300);assert.deepEqual(await days(p),[],'not over yet');for(let i=0;i<8;i++)await p.clock.fastForward(11000);await p.clock.runFor(300)
  assert.deepEqual(await days(p),[{m:25,n:1}]);v=await shown(p);assert.deepEqual(v,before,'all is back');assert.match(await p.locator('#toast').innerText(),/Xong 25 phút/)
  await run('shelf');await p.clock.runFor(500);assert.match(await p.locator('.days').innerText(),/1 ngày liền[^]*25 phút/);assert.equal(await p.locator('.weeks .now.d1').count(),1)
})
test('leaving early takes Esc twice and counts the minutes, not the day',{width:1200,height:760,prepare:withClock},async({p,run,wait})=>{
  await p.clock.install();await p.click('#clock');await p.click('[data-c=clock-45]');await p.clock.runFor(300);await p.clock.fastForward('10:00');await p.clock.runFor(100)
  // Paused time does not count
  await p.click('#clock');await p.click('[data-c=clock-go]');await p.clock.fastForward('30:00');await p.clock.runFor(100);assert(!(await shown(p))['#tabs'],'still in it')
  await p.keyboard.press('Escape');await p.clock.runFor(100);assert(!(await shown(p))['#tabs'],'once is not enough');await p.keyboard.press('Escape');await p.clock.runFor(300);assert((await shown(p))['#tabs']);assert.deepEqual(await days(p),[{m:10,n:0}])
  // Without the full screen the clock only counts
  await run('setup');await run('cat-general');await p.click('#setup [data-c=session]');assert.equal(await p.locator('#setup [data-c=session]').getAttribute('aria-checked'),'false');await run('setupClose');await p.clock.runFor(300);await p.click('#clock');await p.click('[data-c=clock-15]');await p.clock.runFor(300);assert((await shown(p))['#tabs'])
})
test('days in a row forgive one missed day, and the calendar can be left out',{width:1200,height:760},async({p,run,wait})=>{
  const set=back=>p.evaluate(back=>{const o={};for(const n of back){const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);o[[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('-')]={m:25*(n%3+1),n:n%3+1}}localStorage.setItem('so-toan:days:v1',JSON.stringify(o))},back)
  const says=async()=>{if(await p.locator('#shelf').isVisible()){await p.keyboard.press('Escape');await wait(250)}await run('shelf');await wait(350);return +(await p.locator('.days b').innerText()).match(/\d+/)[0]}
  for(const [back,n] of [[[0,1,2],3],[[1,2],2],[[2,3],2],[[3,4],0],[[0,2,3],3],[[0,2,4,5],4],[[0,3,4],1]]){await set(back);assert.equal(await says(),n,JSON.stringify(back))}
  await p.keyboard.press('Escape');await run('setup');await run('cat-general');await p.click('#setup [data-c=days]');await run('setupClose');await run('shelf');await wait(300);assert.equal(await p.locator('.days').count(),0)
})
