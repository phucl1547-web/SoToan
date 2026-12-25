// Loaded before every browser test by tests/run.cjs. It does three things to playwright:
// The app is taken as already running, so it opens on the paper and not on the shelf, and every tool has its button. How it
// starts otherwise, and which buttons there are then, is what home.test.cjs is about; it sets SOTOAN_FRESH.
// A browser that is there already is used when BROWSER says where; each test still has its own empty storage.
// If the test fails, what was on its pages is left in test-results/ as a picture and a list of messages.
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),{join}=require('path'),launch=chromium.launch,left=process.env.LEFT,pages=new Map()
let files,got=0;process.on('exit',()=>files&&fs.rmSync(files,{recursive:true,force:true}))
// What lies above the page, as one picture as large as the page: the stroke being written is on tiles of its own
const upper=()=>{window.upper=()=>{
  const l=document.querySelector('#live'),b=document.querySelector('#sheet'),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});if(l.width===b.width)g.drawImage(l,0,0)
  for(const t of document.querySelectorAll('.wet')){const k=t.width/parseFloat(t.style.width);g.drawImage(t,Math.round(parseFloat(t.style.left)*k),Math.round(parseFloat(t.style.top)*k))}
  return c}}
const ready=()=>{try{sessionStorage.getItem('so-toan:running')||sessionStorage.setItem('so-toan:running','1');localStorage.getItem('so-toan:app:v1')||localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'write',mini:false,bar:['space','select','pan','pen','fountain','pencil','marker','erase','line','shapes','graph','formula','text','img','laser','focus','import','export']}))}catch{}}
function watch(p){const said=[];pages.set(p,said);p.on('console',m=>{said.push(m.type()+': '+m.text());if(said.length>200)said.shift()});p.on('pageerror',e=>said.push('ERROR '+(e.stack||e.message)));p.on('close',()=>pages.delete(p))
  // In a browser that was there already a download has no path of its own, so it gets one
  if(process.env.BROWSER)p.on('download',d=>{let at;d.path=()=>at??=(async()=>{const f=join(files??=fs.mkdtempSync(join(os.tmpdir(),'sotoan-got-')),String(++got));await d.saveAs(f);return f})()})
}
async function keep(){
  if(!left)return
  await Promise.all([...pages].map(async([p,said],i)=>{pages.delete(p);await p.screenshot({path:`${left}-${i+1}.png`,timeout:2500}).catch(()=>{});fs.writeFileSync(`${left}-${i+1}.txt`,p.url()+'\n'+said.join('\n')+'\n')}))
}
chromium.launch=async function(options={}){
  const {args,channel,headless,...more}=options,b=process.env.BROWSER&&!args&&headless!==false&&!Object.keys(more).some(k=>more[k])?await chromium.connect(process.env.BROWSER):await launch.call(this,options)
  const context=b.newContext,close=b.close
  b.newContext=async function(...a){const c=await context.apply(this,a);await c.addInitScript(upper);if(!process.env.SOTOAN_FRESH)await c.addInitScript(ready);c.on('page',watch);return c}
  b.newPage=async function(...a){const c=await b.newContext(...a),p=await c.newPage(),shut=p.close;p.close=async(...q)=>{await shut.apply(p,q);await c.close()};return p}
  // Most tests close the browser on their way out, whether they failed or not. The runner throws away what is not needed
  b.close=async function(){await keep();return close.call(this)}
  return b
}
const exit=process.exit;process.exit=code=>{if(!code||!pages.size)exit(code);keep().finally(()=>exit(code))}
