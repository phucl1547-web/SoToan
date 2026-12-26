// Makes chromium/Sổ Toán.app from Electron and the page in app/. First: npm install --prefix chromium
// With --notes it is Sổ Toán Ghi chép: without the laboratory, with an icon of its own, and with the same notebooks
const fs=require('fs'),{join}=require('path'),{execFileSync}=require('child_process')
const dist=join(__dirname,'node_modules/electron/dist/Electron.app'),notes=process.argv.includes('--notes'),title=notes?'Sổ Toán Ghi chép':'Sổ Toán',out=join(__dirname,title+'.app'),web=join(__dirname,'..','app')
if(process.platform!=='darwin')throw Error('This build is for macOS.')
if(!fs.existsSync(dist))throw Error('Electron is missing. Run: npm install --prefix chromium')
if(!fs.existsSync(join(web,'index.html')))throw Error('app/ is missing. Run: npm run build:web')
fs.rmSync(out,{recursive:true,force:true})
execFileSync('/usr/bin/ditto',[dist,out])
const inside=(...p)=>join(out,'Contents',...p),res=(...p)=>inside('Resources',...p)
fs.rmSync(res('default_app.asar'),{force:true});fs.rmSync(res('electron.icns'),{force:true})
fs.copyFileSync(join(__dirname,'..',notes?'src/mac/Logo-notes.icns':'src/mac/Logo.icns'),res('Logo.icns'))
fs.mkdirSync(res('app'));for(const f of ['main.cjs','preload.cjs','backup.cjs'])fs.copyFileSync(join(__dirname,f),res('app',f));for(const f of require('../tools/app-files.cjs').appFiles(web)){if(notes&&f.startsWith('labs/'))continue;const to=res('app/app',f);fs.mkdirSync(join(to,'..'),{recursive:true});fs.copyFileSync(join(web,f),to)}
if(notes)fs.appendFileSync(res('app/app/config.js'),'\nwindow.sotoanNotes=true\n')
const {name,version,main}=require('./package.json');fs.writeFileSync(res('app/package.json'),JSON.stringify({name,productName:title,version,main}))
// Handwriting to text. Without Apple's command line tools the app is made without it
try{execFileSync('/usr/bin/xcrun',['swiftc','-O','-target',(process.arch==='arm64'?'arm64':'x86_64')+'-apple-macos12.0',join(__dirname,'readtext.swift'),'-o',res('app/readtext')],{stdio:['ignore','ignore','inherit']})}
catch{console.warn('No swiftc (xcode-select --install): built without "Chuyển thành chữ"')}
const set=(k,v)=>execFileSync('/usr/bin/plutil',['-replace',k,'-string',v,inside('Info.plist')])
set('CFBundleName',title);set('CFBundleDisplayName',title);set('CFBundleIdentifier',notes?'local.sotoan.notes':'local.sotoan.chromium');set('CFBundleIconFile','Logo');set('CFBundleShortVersionString',version);set('CFBundleVersion',version)
// The languages of Chromium's own menus that nobody here needs
for(const dir of [res(),inside('Frameworks/Electron Framework.framework/Versions/A/Resources')])for(const f of fs.readdirSync(dir))if(f.endsWith('.lproj')&&!['vi.lproj','en.lproj'].includes(f))fs.rmSync(join(dir,f),{recursive:true})
execFileSync('/usr/bin/codesign',['--force','--deep','--sign','-',out],{stdio:'ignore'})
execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',out])
console.log(`chromium/${title}.app`)
