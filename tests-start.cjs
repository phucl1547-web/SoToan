// Loaded before every browser test by run-tests.cjs: the app is taken as already running, so it opens on the paper and
// not on the shelf, and every tool has its button. How it starts otherwise, and which buttons there are then, is what
// home.test.cjs is about; it sets SOTOAN_FRESH.
const {chromium}=require('playwright'),launch=chromium.launch
const ready=()=>{try{sessionStorage.getItem('so-toan:running')||sessionStorage.setItem('so-toan:running','1');localStorage.getItem('so-toan:app:v1')||localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'write',mini:false,bar:['space','select','pan','pen','fountain','pencil','marker','erase','line','shapes','graph','formula','text','img','laser','focus','import','export']}))}catch{}}
if(!process.env.SOTOAN_FRESH)chromium.launch=async function(...a){
  const b=await launch.apply(this,a),context=b.newContext
  b.newContext=async function(...a){const c=await context.apply(this,a);await c.addInitScript(ready);return c}
  b.newPage=async function(...a){const c=await b.newContext(...a),p=await c.newPage(),close=p.close;p.close=async(...q)=>{await close.apply(p,q);await c.close()};return p}
  return b
}
