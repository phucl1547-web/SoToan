// npm run build:web: makes app/, the finished page. tools/dev.cjs uses the same steps for the one to work on.
const fs=require('fs'),es=require('esbuild'),{join}=require('path')
// Classic scripts also work when the app is opened offline from file://.
const bundle={bundle:true,minify:true,target:'chrome126',define:{'import.meta.url':'location.href'}}
const pages=['index.html','config.js','mark.svg','style.css']
const copy=(out,names=pages)=>{for(const n of names)fs.copyFileSync(join('src',n),join(out,n))}
// Large parts that are loaded when they are first needed
function features(out){
  fs.copyFileSync('node_modules/mathjax/es5/tex-svg.js',join(out,'math.js'))
  const feature=(name,contents)=>es.buildSync({...bundle,stdin:{contents,resolveDir:process.cwd()},globalName:name,outfile:join(out,name+'.js')})
  feature('pdfReader', "export {getDocument} from 'pdfjs-dist/build/pdf.mjs'; import 'pdfjs-dist/build/pdf.worker.mjs'")
  feature('pdfWriter', "export {PDFDocument,rgb,BlendMode} from 'pdf-lib'")
}
function licences(out){
  let notices=''
  for(let d of ['pdfjs-dist','mathjax','pdf-lib','lucide','fflate','@pdf-lib/standard-fonts','@pdf-lib/upng','pako','tslib']){
    let dir='node_modules/'+d
    if(fs.existsSync(dir)){const f=fs.readdirSync(dir).find(x=>/^license/i.test(x));if(f)notices+='\n\n--- '+d+' ---\n'+fs.readFileSync(dir+'/'+f,'utf8')}
  }
  fs.writeFileSync(join(out,'LICENSES.txt'),notices)
}
module.exports={bundle,pages,copy,features}
if(require.main===module){
  fs.mkdirSync('app',{recursive:true});copy('app')
  es.buildSync({...bundle,entryPoints:['src/main.js'],outfile:'app/main.js'})
  features('app');licences('app')
}
