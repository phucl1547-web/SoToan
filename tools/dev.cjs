// npm run dev             the app in the browser, made anew after every change in src, with the source as it was written
// npm run dev -- --app    the Mac app instead, started again after every change
// Both keep their notebooks apart from the real ones. In the console there is `sotoan`, see tools/debug.js
const fs=require('fs'),es=require('esbuild'),{join,resolve}=require('path'),{spawn}=require('child_process'),{bundle,pages,copy,features}=require('../build.cjs')
process.chdir(join(__dirname,'..'))
const out=resolve('dev/web'),mac=process.argv.includes('--app'),port=+(process.env.PORT||8765);fs.mkdirSync(out,{recursive:true})
let app=null
function reopen(){
  if(app){app.once('exit',()=>{app=null;reopen()});return app.kill()}
  app=spawn('chromium/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron',[resolve('dev/electron')],{stdio:'inherit',env:{...process.env,SOTOAN_DATA:resolve('dev/data'),SOTOAN_OLDER:resolve('dev/none'),SOTOAN_DEV:'1'}})
}
function stage(){
  const d='dev/electron';fs.mkdirSync(d,{recursive:true});for(const f of ['main.cjs','preload.cjs','package.json'])fs.copyFileSync(join('chromium',f),join(d,f))
  if(!fs.existsSync(join(d,'app')))fs.symlinkSync(out,join(d,'app'),'dir')
}
;(async()=>{
  if(mac&&process.platform!=='darwin')throw Error('--app is for macOS')
  copy(out);if(!fs.existsSync(join(out,'pdfWriter.js')))features(out)
  const said={name:'said',setup(b){b.onEnd(r=>{if(r.errors.length)return;console.log(new Date().toLocaleTimeString()+'  built');if(mac&&!process.argv.includes('--once')){stage();reopen()}})}}
  const reload=mac?'':"\nnew EventSource('/esbuild').addEventListener('change',()=>location.reload())"
  const c=await es.context({...bundle,minify:false,sourcemap:'inline',stdin:{contents:"import './src/main.js'\nimport './tools/debug.js'"+reload,resolveDir:process.cwd(),sourcefile:'dev.js'},outfile:join(out,'main.js'),plugins:[said]})
  fs.writeFileSync(join(out,'main.en.js'),"document.head.append(Object.assign(document.createElement('script'),{src:'main.js'}))") // here it always speaks Vietnamese
  if(process.argv.includes('--once')){await c.rebuild();return c.dispose()}
  await c.watch()
  // The page and its styles are not part of the bundle
  for(const f of pages)fs.watchFile(join('src',f),{interval:400},()=>{copy(out,[f]);c.rebuild()})
  if(!mac){await c.serve({servedir:out,host:'127.0.0.1',port});console.log(`http://127.0.0.1:${port}  (Ctrl+C to stop)`)}
  process.on('SIGINT',()=>{app?.kill();process.exit()})
})().catch(e=>{console.error(e.message);process.exit(1)})
