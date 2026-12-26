// Automatic copies of the notebooks in a folder, in the finished Mac app: complete, up to date, and never in the way
const {_electron}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),{join}=require('path'),{zipSync,unzipSync,strToU8,strFromU8}=require('fflate')
const exe=process.env.SOTOAN_EXE||join(__dirname,'Sổ Toán.app/Contents/MacOS/Electron'),tmp=fs.mkdtempSync(join(os.tmpdir(),'sotoan-backup-')),to=join(tmp,'Bản sao');fs.mkdirSync(to)
;(async()=>{let a;try{
  a=await _electron.launch({executablePath:exe,env:{...process.env,SOTOAN_DATA:join(tmp,'d'),SOTOAN_OLDER:join(tmp,'none'),SOTOAN_BACKUP:to}});const p=await a.firstWindow(),errors=[],wait=t=>p.waitForTimeout(t);p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.stack))
  const run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),ready=()=>p.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('✓'))
  const files=(d=to)=>(fs.existsSync(d)?fs.readdirSync(d):[]).filter(f=>f.endsWith('.sotoan')).sort(),book=f=>{const z=unzipSync(fs.readFileSync(join(to,f)));return {z,b:JSON.parse(strFromU8(z['book.json']))}}
  const state=()=>p.evaluate(()=>sotoanMac.backup('state')),until=async(f,what,ms=12000)=>{for(const t=Date.now();Date.now()-t<ms;await wait(150))if(await f())return;throw Error('waited for '+what)}
  await ready();await p.click('#shelf .resume');await wait(400)
  // Nothing happens without a folder, and the page cannot name one, nor any other file
  await run('pen');await p.mouse.move(500,400);await p.mouse.down();await p.mouse.move(700,430,{steps:6});await p.mouse.up();await wait(700);await ready()
  assert.equal((await state()).folder,'');assert.equal(await p.evaluate(()=>sotoanMac.backup('start','11111111-2222-4333-8444-555555555555','x')),false)
  // A large board and a notebook with a picture
  const pts=i=>[[i%50*30,(i/50|0)*30,.4],[i%50*30+9,(i/50|0)*30+8,1]],objs=[];for(let i=0;i<2600;i++)objs.push({kind:'stroke',color:'#12313f',size:3,pts:pts(i)})
  const load=async(name,b,more={})=>{const f=join(tmp,name);fs.writeFileSync(f,zipSync({'book.json':strToU8(JSON.stringify(b)),...more}));const [fc]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await fc.setFiles(f);await wait(1300);await ready()}
  await load('b.sotoan',{id:'x',title:'Bảng: lớn/nhỏ',pages:[{w:1000,h:1414,paper:'white',board:true,objs}]})
  const png=new Uint8Array(await p.evaluate(async()=>{const c=new OffscreenCanvas(60,40);c.getContext('2d').fillRect(0,0,60,40);return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())]})),im='11111111-2222-4333-8444-666666666666',pages=[];for(let i=0;i<30;i++)pages.push({w:1000,h:1414,paper:'grid',objs:[{kind:'stroke',color:'#12313f',size:3,pts:pts(i)},...i===3?[{kind:'image',color:'#12313f',size:1,img:im,x:10,y:10,w:60,h:40}]:[]]})
  await load('n.sotoan',{id:'y',title:'Vở',pages},{[im]:png})
  // The folder is chosen in the settings
  await run('cat-general');await p.locator('[data-safe=choose]').click()
  await until(async()=>files().length===3,'three copies');await until(async()=>/Mọi sổ đã có bản sao/.test(await p.locator('#safe').innerText()),'the settings to say so')
  if(process.argv[2])await p.screenshot({path:process.argv[2]})
  assert.deepEqual(fs.readdirSync(to).filter(f=>f.endsWith('.part')),[]);const big=files().find(f=>f.startsWith('Bảng- lớn-nhỏ (')),vo=files().find(f=>f.startsWith('Vở ('));assert(big&&vo,files().join())
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);{const {b}=book(big);assert.equal(b.pages[0].objs.length,2600);assert(b.pages[0].objs.every((o,i)=>o.pts.every((q,k)=>q.every((v,m)=>Math.abs(v-objs[i].pts[k][m])<.01))),'every stroke');assert.equal(b.runs,undefined)}
  {const {b,z}=book(vo);assert.equal(b.pages.length,30);assert(b.pages.every(q=>q.objs[0].kind==='stroke'));const id=b.pages[3].objs[1].img;assert(same([...z[id]],[...png]),'the picture')}
  console.log('complete copies ok')
  // The copies open again, as any notebook
  await run('setupClose');{const [fc]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await fc.setFiles(join(to,vo));await wait(1500);await ready();assert.equal(await p.locator('.tab.on').innerText().then(t=>t.trim().startsWith('Vở')),true)}
  console.log('opens again ok')
  // Only what changed is written; the copy of an earlier day is kept beside, once
  const t0=fs.statSync(join(to,big)).mtimeMs,long=new Date(Date.now()-3*864e5);fs.utimesSync(join(to,vo),long,long)
  await p.locator('.tab',{hasText:'Vở'}).first().click();await wait(500);await run('pen');await p.mouse.move(600,500);await p.mouse.down();await p.mouse.move(760,520,{steps:6});await p.mouse.up();await wait(900);await ready()
  // Out of the way of the mouse of whoever is at the Mac, which would count as someone being busy here
  const away=v=>a.evaluate(({BrowserWindow},v)=>{const w=BrowserWindow.getAllWindows()[0];if(v)w.hide();else w.showInactive()},v);await away(true)
  const n=files().length,began=Date.now();await until(async()=>files(join(to,'Bản trước')).length===1,'the copy made in a quiet moment',40000).catch(async e=>{throw Error(e.message+' '+JSON.stringify([fs.readdirSync(to),await state()]))})
  assert(Date.now()-began>15000,'not while someone may go on');assert.deepEqual(files(join(to,'Bản trước')),[vo]);await until(async()=>files().includes(vo),'the new one');assert.equal(book(vo).b.pages.reduce((k,q)=>k+q.objs.length,0),32);assert.equal(fs.statSync(join(to,big)).mtimeMs,t0,'the board was left alone')
  console.log('in quiet moments ok',n)
  await until(async()=>files().length===4,'the opened copy as well');await away(false);await wait(600)
  // A folder that is gone is told, never made anew, and the copies go on when it is back
  fs.renameSync(to,to+'-away');await run('cat-general');if(await p.locator('#safe .lost').count()===0)await p.locator('[data-safe=now]').click();await p.locator('#safe .lost').waitFor();assert(!fs.existsSync(to));fs.renameSync(to+'-away',to)
  await run('setupClose');await run('cat-general');await p.locator('[data-safe=off]').click();await until(async()=>(await state()).folder==='','off');assert(files().length>=3,'turning it off keeps the copies')
  assert.deepEqual(errors,[]);console.log('Passed the copies in a folder')
}catch(e){console.error(e);process.exitCode=1}finally{await a?.close().catch(()=>{});fs.rmSync(tmp,{recursive:true,force:true});process.exit()}})()
