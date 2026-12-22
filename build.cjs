const fs=require('fs'),es=require('esbuild')
fs.mkdirSync('app',{recursive:true})
for(let n of ['index.html','config.js','mark.svg','style.css'])fs.copyFileSync('src/'+n,'app/'+n)
fs.copyFileSync('node_modules/mathjax/es5/tex-svg.js','app/math.js')
es.build({entryPoints:['src/main.js'],bundle:true,minify:true,target:'chrome126',outfile:'app/main.js',define:{'import.meta.url':'location.href'}}).catch(()=>process.exitCode=1)
let notices=''
for(let d of ['pdfjs-dist','mathjax','pdf-lib','lucide','fflate','@pdf-lib/standard-fonts','@pdf-lib/upng','pako','tslib']){
  let dir='node_modules/'+d
  if(fs.existsSync(dir)){const f=fs.readdirSync(dir).find(x=>/^license/i.test(x));if(f)notices+='\n\n--- '+d+' ---\n'+fs.readFileSync(dir+'/'+f,'utf8')}
}
fs.writeFileSync('app/LICENSES.txt',notices)
