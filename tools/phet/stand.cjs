// A small stand-in for Sổ Toán, for the checks: a page opened from the disk, with the same rules as src/index.html, that
// opens simulations with the app's own src/labs/host.js. Needs playwright (NODE_PATH) and Microsoft Edge
const fs=require('fs'),{join}=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright')
const root=join(__dirname,'..','..'),csp=fs.readFileSync(join(root,'src/index.html'),'utf8').match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0]
module.exports=async(labs,{width=1000,height=640,headless=true}={})=>{
  require(join(root,'node_modules/esbuild')).buildSync({stdin:{contents:`import {openLab,catalogue} from './src/labs/host.js';import * as P from './src/labs/protocol.js';Object.assign(window,{openLab,P,lab:null,heard:[],async open(sim){lab?.close();heard.length=0;lab=openLab(sim,document.body,{error:t=>heard.push(t),escape:()=>heard.push('escape'),screen:n=>heard.push('screen '+n)},{base:''});return lab.ready}})`,resolveDir:root},bundle:true,outfile:join(labs,'stand.js'),target:'chrome126'})
  fs.writeFileSync(join(labs,'stand.html'),`<!doctype html><meta charset="utf-8">${csp}<style>body{margin:0;overflow:hidden}iframe{position:absolute;border:0;width:100vw;height:100vh}</style><body><script src="stand.js"></script></body>`)
  const b=await chromium.launch({channel:'msedge',headless,args:['--mute-audio']}),p=await b.newPage({viewport:{width,height}}),log=[]
  p.on('console',m=>{if(m.type()==='error')log.push('console: '+m.text().slice(0,300))});p.on('pageerror',e=>log.push('error: '+String(e.stack||e).slice(0,500)))
  p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))log.push('network: '+r.url().slice(0,200))})
  await p.goto(pathToFileURL(join(labs,'stand.html')).href)
  return {b,p,log,open:s=>p.evaluate(s=>open(s),s),ask:(w,x,ms)=>p.evaluate(([w,x,ms])=>lab.ask(w,x,ms),[w,x,ms]),frame:()=>p.frames().filter(f=>f!==p.mainFrame()).at(-1),heard:()=>p.evaluate(()=>[...heard])}
}
