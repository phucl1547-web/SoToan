const fs=require('fs'),es=require('esbuild')
fs.mkdirSync('app',{recursive:true})
for(let n of ['index.html','config.js','mark.svg','style.css'])fs.copyFileSync('src/'+n,'app/'+n)
fs.copyFileSync('node_modules/mathjax/es5/tex-svg.js','app/math.js')
// Classic scripts also work when the app is opened offline from file://.
const bundle={bundle:true,minify:true,target:'chrome126',define:{'import.meta.url':'location.href'}}
es.buildSync({...bundle,entryPoints:['src/main.js'],outfile:'app/main.js'})
function feature(name,contents){
  es.buildSync({...bundle,stdin:{contents,resolveDir:process.cwd()},globalName:name,outfile:'app/'+name+'.js'})
}
feature('pdfReader', "export {getDocument} from 'pdfjs-dist/build/pdf.mjs'; import 'pdfjs-dist/build/pdf.worker.mjs'")
feature('pdfWriter', "export {PDFDocument,rgb,BlendMode} from 'pdf-lib'")
let notices=''
for(let d of ['pdfjs-dist','mathjax','pdf-lib','lucide','fflate','@pdf-lib/standard-fonts','@pdf-lib/upng','pako','tslib']){
  let dir='node_modules/'+d
  if(fs.existsSync(dir)){const f=fs.readdirSync(dir).find(x=>/^license/i.test(x));if(f)notices+='\n\n--- '+d+' ---\n'+fs.readFileSync(dir+'/'+f,'utf8')}
}
fs.writeFileSync('app/LICENSES.txt',notices)
