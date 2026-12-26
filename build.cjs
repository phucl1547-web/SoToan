// npm run build:web: makes app/, the finished page. tools/dev.cjs uses the same steps for the one to work on.
const fs=require('fs'),es=require('esbuild'),{join,resolve}=require('path')
// Classic scripts also work when the app is opened offline from file://.
const bundle={bundle:true,minify:true,target:'chrome126',define:{'import.meta.url':'location.href'}}
const pages=['index.html','config.js','mark.svg','style.css']
const copy=(out,names=pages)=>{for(const n of names)fs.copyFileSync(join('src',n),join(out,n))}
// Large parts that are loaded when they are first needed
function features(out){
  fs.copyFileSync('node_modules/mathjax/es5/tex-svg.js',join(out,'math.js'))
  const feature=(name,contents)=>es.buildSync({...bundle,loader:{'.wasm':'binary'},stdin:{contents,resolveDir:process.cwd()},globalName:name,outfile:join(out,name+'.js')})
  // Scanned books keep their pages as JPEG 2000 or JBIG2. Without these decoders such a page is drawn white, without an error.
  // They are part of the file, as a page opened from file:// cannot fetch them
  const part=(name,contents)=>es.buildSync({...bundle,write:false,loader:{'.wasm':'binary'},stdin:{contents,resolveDir:process.cwd()},globalName:name}).outputFiles[0].text
  // One function that makes the parser. pdfremote.js starts a thread with it, and calls it itself when that is not possible
  const core=part('made', `import {getDocument as open} from 'pdfjs-dist/build/pdf.mjs'; import 'pdfjs-dist/build/pdf.worker.mjs'; import {serve} from './src/pdfserve.js'
    import jpx from 'pdfjs-dist/wasm/openjpeg.wasm'; import jbig2 from 'pdfjs-dist/wasm/jbig2.wasm'
    const own={'openjpeg.wasm':jpx,'jbig2.wasm':jbig2}
    class WasmFactory{async fetch({filename}){if(!own[filename])throw Error('No '+filename);return own[filename].slice()}}
    const getDocument=o=>open({...o,WasmFactory,useWorkerFetch:false,isEvalSupported:false,useSystemFonts:true})
    export {getDocument,serve}`)
  fs.writeFileSync(join(out,'pdfReader.js'),`function pdfCore(){${core}\nreturn made}\n`+part('pdfReader',"export {getDocument} from './src/pdfremote.js'"))
  // One function that makes the thread for tidying handwriting, see auto-beautify.js
  fs.writeFileSync(join(out,'handwriting.js'),`function handwriting(){${part('made',"export {serve} from './src/tidyserve.js'")}\nreturn made}\n`)
  feature('calculator',"export {createCalculator} from './src/calc/engine.js';export {face} from './src/calc/face.js';export {paint} from './src/calc/lcd.js'")
  feature('pdfWriter', "export {PDFDocument,rgb,BlendMode} from 'pdf-lib'")
}
function licences(out){
  let notices=''
  for(let d of ['pdfjs-dist','mathjax','pdf-lib','lucide','fflate','@pdf-lib/standard-fonts','@pdf-lib/upng','pako','tslib']){
    let dir='node_modules/'+d
    if(fs.existsSync(dir)){const f=fs.readdirSync(dir).find(x=>/^license/i.test(x));if(f)notices+='\n\n--- '+d+' ---\n'+fs.readFileSync(dir+'/'+f,'utf8')}
  }
  for(const f of fs.readdirSync('node_modules/pdfjs-dist/wasm').filter(f=>/^LICENSE.*(JBIG2|OPENJPEG)$/.test(f)))notices+='\n\n--- '+f.slice(8)+' ---\n'+fs.readFileSync('node_modules/pdfjs-dist/wasm/'+f,'utf8')
  fs.writeFileSync(join(out,'LICENSES.txt'),notices)
}
// The same code with its texts in English. What index.html says is exchanged when it starts
function english(out){
  const {source,each,words,english:into,files}=require('./tools/language.cjs'),dir=fs.mkdtempSync(join(require('os').tmpdir(),'sotoan-en-')),change=into(words()),still={}
  try{
    for(const f of files()){fs.mkdirSync(join(dir,f,'..'),{recursive:true});fs.writeFileSync(join(dir,f),source(fs.readFileSync(f,'utf8'),change))}
    each(fs.readFileSync('src/index.html','utf8'),(k,raw)=>{const to=change(k,raw);if(to!==undefined)still[k]=to})
    fs.writeFileSync(join(dir,'src/still.js'),`const all=${JSON.stringify(still)},say=t=>{const k=t.trim();return Object.hasOwn(all,k)?t.replace(k,()=>all[k]):t}
const w=document.createTreeWalker(document,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();)if(n.nodeType===3)n.data=say(n.data);else for(const a of ['title','aria-label','placeholder'])if(n.hasAttribute(a))n.setAttribute(a,say(n.getAttribute(a)))
`)
    fs.writeFileSync(join(dir,'src/both.js'),"import './still.js'\nimport './main.js'")
    es.buildSync({...bundle,entryPoints:[join(dir,'src/both.js')],outfile:join(out,'main.en.js'),nodePaths:[resolve('node_modules')]})
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={bundle,pages,copy,features}
if(require.main===module){
  fs.mkdirSync('app',{recursive:true});copy('app')
  es.buildSync({...bundle,entryPoints:['src/main.js'],outfile:'app/main.js'})
  english('app')
  features('app');licences('app')
}
