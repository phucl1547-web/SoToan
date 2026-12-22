// Puts app/ (made by build.cjs) into SoToan.app, ready to open. With --zip it makes SoToan-Mac.zip instead, for
// sending to someone else: that also runs on Windows, keeps the Unix executable bit, and has a note on how to open
// an app that macOS blocks because it was downloaded.
const fs=require('fs'),{dirname}=require('path'),zip=process.argv.includes('--zip')
const out={},add=(name,data,mode=0o644)=>out[name]=[data,mode]
// A script with Windows line endings would not start on a Mac
const text=f=>Buffer.from(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'))
const app='SoToan.app/Contents/'
add(app+'Info.plist',text('src/mac/Info.plist'))
add(app+'PkgInfo',Buffer.from('APPL????'))
add(app+'MacOS/SoToan',text('src/mac/launcher.sh'),0o755)
add(app+'Resources/Logo.icns',fs.readFileSync('src/mac/Logo.icns'))
for(const f of fs.readdirSync('app'))add(app+'Resources/app/'+f,fs.readFileSync('app/'+f))
if(zip){
  add('HUONG-DAN-MAC.txt',text('HUONG-DAN-MAC.txt'))
  const packed=Object.entries(out).map(([name,[data,mode]])=>['SoToan/'+name,[new Uint8Array(data),{os:3,attrs:(0o100000|mode)*65536}]])
  fs.writeFileSync('SoToan-Mac.zip',require('fflate').zipSync(Object.fromEntries(packed),{level:9}))
  console.log('SoToan-Mac.zip')
}else if(process.platform!=='win32'){
  fs.rmSync('SoToan.app',{recursive:true,force:true})
  for(const [name,[data,mode]] of Object.entries(out)){fs.mkdirSync(dirname(name),{recursive:true});fs.writeFileSync(name,data);fs.chmodSync(name,mode)}
  console.log('SoToan.app')
}
