// PDF, notebook and board in every order side by side, each half worked in while the other must not notice, in Edge.
// The steps are in split-audit/scenario.js. mac-metal/split.sh does the same in the real Mac app.
// node panes.test.cjs [plan.json] [checkout]
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),http=require('http'),{join,resolve,extname}=require('path'),{execFileSync}=require('child_process')
const root=resolve(process.argv[3]||'.'),{named}=require('./split-audit/plan.cjs'),given=process.argv[2]
const plan=named[given]||(given?JSON.parse(given):require('./split-audit/plan.cjs'))
;(async()=>{
  // A build of its own with the steps in it, which app/ never has
  const dir=fs.mkdtempSync(join(os.tmpdir(),'panes-'))
  let server,browser
  try{
    fs.cpSync(join(root,'src'),join(dir,'src'),{recursive:true});fs.copyFileSync(join(root,'build.cjs'),join(dir,'build.cjs'));fs.symlinkSync(fs.realpathSync(join(root,'node_modules')),join(dir,'node_modules'),process.platform==='win32'?'junction':'dir')
    fs.appendFileSync(join(dir,'src/main.js'),fs.readFileSync(join(__dirname,'split-audit/scenario.js')));execFileSync(process.execPath,['build.cjs'],{cwd:dir})
    // From a server, because the two halves of a page opened from a file may not look into each other here
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}
    server=http.createServer((q,r)=>{const f=join(dir,'app',q.url.split('?')[0].replace(/\/$/,'/index.html').replace(/\.\./g,''));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':types[extname(f)]||'application/octet-stream'});r.end(e?'':d)})});await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
    browser=await chromium.launch({channel:'msedge',headless:true})
    const failed=[],counts={};let passed=0
    const worker=async part=>{
      const c=await browser.newContext({viewport:{width:1120,height:740},reducedMotion:'reduce'}),p=await c.newPage(),K=p.keyboard;let over;const end=new Promise((ok,no)=>{over=ok;setTimeout(()=>no(Error('took too long')),100000*part.length).unref()})
      p.on('pageerror',e=>failed.push('page error: '+e.message))
      const wheel=async(m,dx,dy,mod)=>{if(mod)await K.down(mod==='cmd'?'Meta':'Control');await p.mouse.move(...m);await p.mouse.wheel(dx,dy);if(mod)await K.up(mod==='cmd'?'Meta':'Control');await p.waitForTimeout(16)}
      await p.exposeFunction('qaDrive',async o=>{
        switch(o.do){
          case 'wait':await p.waitForTimeout(o.ms);return true
          case 'plan':return JSON.stringify(part)
          case 'layers':return []
          case 'ink':return {pixels:0,box:[],hidden:true}
          case 'mouse':if(o.t==='down'){await p.mouse.move(o.x,o.y);await p.mouse.down()}else if(o.t==='up')await p.mouse.up();else await p.mouse.move(o.x,o.y);return true
          case 'wheel':await wheel([o.x,o.y],-o.dx,-o.dy,o.mod);return true
          // This is how Chromium reports a trackpad pinch
          case 'pinch':for(let i=0;i<o.n;i++)await wheel([o.x,o.y],0,-100*o.by,'ctrl');return true
          case 'key':if('only' in o){await K[o.only?'up':'down'](o.key);return true}await K.press((o.mod?'Meta+':'')+o.key);return true
          case 'log':{
            const [,tag,json]=o.text.match(/^(\w+) (.*)$/s),v=JSON.parse(json);if(process.env.PANES_LOG)fs.appendFileSync(process.env.PANES_LOG,'TEST '+o.text+'\n')
            if(tag==='RESULT'){counts[v.name]||=[0,0];if(v.ok)passed++,counts[v.name][0]++;else if(v.ok===false){counts[v.name][1]++;failed.push(`${v.name} ${v.half} | ${v.check} | ${JSON.stringify(v.detail)?.slice(0,400)}`)}}
            if(tag==='END'){if(!v.ok)failed.push('stopped: '+json);over()}
            return true
          }
        }
      })
      // Whatever the app lets through would enlarge the whole window
      await p.addInitScript(()=>{window.leaks=0;addEventListener('wheel',e=>{if((e.ctrlKey||e.metaKey)&&!e.defaultPrevented)leaks++})})
      await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);await end
      const box=await p.locator('#tabs').boundingBox();await p.evaluate(()=>window.leaks=0);for(const at of [[box.x+box.width-200,12],[560,400]])await wheel(at,0,-60,'ctrl');const leaks=await p.evaluate(()=>window.leaks);if(leaks)failed.push('the wheel over the tabs enlarges the whole window')
      await c.close()
    }
    const n=Math.min(4,plan.length),parts=Array.from({length:n},(_,i)=>plan.filter((_,j)=>j%n===i));await Promise.all(parts.map(worker))
    for(const [k,[a,b]] of Object.entries(counts))console.log(k+':',a,'passed',b,'failed')
    if(failed.length)throw Error(failed.length+' failed\n'+failed.join('\n'))
    console.log('panes ok,',passed,'checks')
  }finally{await browser?.close();server?.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message);process.exitCode=1})
