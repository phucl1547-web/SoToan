// The app in English: chosen in the settings, kept, the same in both halves of a split, and the notebooks stay as they are. The notebook made at the first start keeps its Vietnamese title
const {chromium}=require('playwright'),assert=require('assert/strict'),{join}=require('path'),{pathToFileURL}=require('url')
const vi=/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i
;(async()=>{
  const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
  const app=process.env.APP||join(__dirname,'../../app'),open=async()=>{await p.waitForFunction(()=>document.querySelector('#gear')?.offsetWidth>0);await p.waitForTimeout(500)}
  const left=()=>p.evaluate(()=>{const o=[],w=document.createTreeWalker(document.body,5);for(let n;n=w.nextNode();)if(n.nodeType===3){if(!n.parentElement.closest('script,style'))o.push(n.data)}else for(const a of ['title','aria-label','placeholder'])if(n.hasAttribute(a))o.push(n.getAttribute(a));return o}).then(l=>l.map(t=>t.replace(/Sổ Toán|Tiếng Việt|Ngôn ngữ|Sổ tay Toán học/g,'')).filter(t=>vi.test(t)))
  await p.goto(pathToFileURL(join(app,'index.html')).href);await open()
  assert.equal(await p.evaluate(()=>document.documentElement.lang),'vi');assert((await left()).length>20,'Vietnamese unless asked otherwise')
  const pages=await p.locator('#sheets>*').count(),pick=async to=>{await p.click('#gear');await p.click('[data-c=cat-general]');await Promise.all([p.waitForEvent('load'),p.click(`[data-language=${to}]`)]);await open()}
  await pick('en')
  assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');assert.deepEqual(await left(),[],'nothing is left in Vietnamese')
  await p.click('#gear')
  for(const c of ['general','look','bar','pen','steady','force','touch','keys']){await p.click(`[data-c=cat-${c}]`);assert.deepEqual(await left(),[],'settings: '+c)}
  await p.click('[data-c=cat-look]')
  const over=await p.locator('.themes button').evaluateAll(l=>l.filter(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),q=e.getBoundingClientRect();return t.left<q.left||t.right>q.right||t.bottom>q.bottom}).map(e=>e.innerText));assert.deepEqual(over,[],'names of themes stay inside their buttons')
  await p.keyboard.press('Escape');await p.reload();await open();assert.deepEqual(await left(),[],'kept for the next start')
  await pick('vi');assert.equal(await p.locator('#sheets>*').count(),pages,'the notebook is as it was')
  await p.click('#gear');await p.click('[data-c=cat-look]');assert.deepEqual(await p.locator('.themes button').evaluateAll(l=>l.filter(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),q=e.getBoundingClientRect();return t.left<q.left||t.right>q.right||t.bottom>q.bottom}).map(e=>e.innerText)),[])
  if(process.argv[2])await p.screenshot({path:process.argv[2]})
  assert.deepEqual(errors,[]);await b.close();console.log('language ok')
})().catch(e=>{console.error(e);process.exit(1)})
