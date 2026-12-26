// Puts app/ (made by build.cjs) into SoToan.app, ready to open. With --zip it makes SoToan-Mac.zip instead, for
// sending to someone else: that also runs on Windows, keeps the Unix executable bit, and has a note on how to open
// an app that macOS blocks because it was downloaded.
// With --beside it makes "SoToan Nhanh.app", to try this version next to the usual one: another name, and notebooks and
// settings of its own in another folder, so that neither can touch the other.
const fs=require('fs'),{dirname}=require('path'),zip=process.argv.includes('--zip'),beside=process.argv.includes('--beside')
const out={},add=(name,data,mode=0o644)=>out[name]=[data,mode]
// A script with Windows line endings would not start on a Mac
const text=f=>Buffer.from(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'))
const bundle=beside?'SoToan Nhanh.app':'SoToan.app',app=bundle+'/Contents/'
function swap(data,pairs){
  if(!beside)return data
  let s=data.toString();for(const [a,b] of pairs){if(!s.includes(a))throw Error('Missing: '+a);s=s.replaceAll(a,b)}
  return Buffer.from(s)
}
add(app+'Info.plist',swap(text('src/mac/Info.plist'),[['<string>Sổ Toán</string>','<string>Sổ Toán Nhanh</string>'],['local.sotoan.app','local.sotoan.beside']]))
add(app+'PkgInfo',Buffer.from('APPL????'))
add(app+'MacOS/SoToan',swap(text('src/mac/launcher.sh'),[['Application Support/SoToan"','Application Support/SoToan Nhanh"'],['with title \\"Sổ Toán\\"','with title \\"Sổ Toán Nhanh\\"']]),0o755)
add(app+'Resources/Logo.icns',fs.readFileSync('src/mac/Logo.icns'))
const {appFiles,checkZip}=require('./tools/app-files.cjs')
for(const f of appFiles())add(app+'Resources/app/'+f,f==='index.html'?swap(fs.readFileSync('app/'+f),[['<title>Sổ Toán</title>','<title>Sổ Toán Nhanh</title>']]):fs.readFileSync('app/'+f))
if(zip){
  add('HUONG-DAN-MAC.txt',text('HUONG-DAN-MAC.txt'))
  const packed=Object.entries(out).map(([name,[data,mode]])=>['SoToan/'+name,[new Uint8Array(data),{os:3,attrs:(0o100000|mode)*65536}]])
  fs.writeFileSync('SoToan-Mac.zip',require('fflate').zipSync(Object.fromEntries(packed),{level:9}))
  checkZip('SoToan-Mac.zip',Object.fromEntries(packed.map(([name,[data]])=>[name,data])))
  console.log('SoToan-Mac.zip')
}else if(process.platform!=='win32'){
  fs.rmSync(bundle,{recursive:true,force:true})
  for(const [name,[data,mode]] of Object.entries(out)){fs.mkdirSync(dirname(name),{recursive:true});fs.writeFileSync(name,data);fs.chmodSync(name,mode)}
  console.log(bundle)
}
