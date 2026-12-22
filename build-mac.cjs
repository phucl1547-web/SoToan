// Packs app/ (made by build.cjs) into SoToan-Mac.zip. Runs on any system; keeps the Unix executable bit.
const fs=require('fs'),{zipSync}=require('fflate')
const out={},add=(name,data,mode=0o644)=>out['SoToan/'+name]=[new Uint8Array(data),{os:3,attrs:(0o100000|mode)*65536}]
// A script with Windows line endings would not start on a Mac
const text=f=>Buffer.from(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'))
const app='SoToan.app/Contents/'
add(app+'Info.plist',text('src/mac/Info.plist'))
add(app+'PkgInfo',Buffer.from('APPL????'))
add(app+'MacOS/SoToan',text('src/mac/launcher.sh'),0o755)
add(app+'Resources/Logo.icns',fs.readFileSync('src/mac/Logo.icns'))
for(const f of fs.readdirSync('app'))add(app+'Resources/app/'+f,fs.readFileSync('app/'+f))
add('HUONG-DAN-MAC.txt',text('HUONG-DAN-MAC.txt'))
fs.writeFileSync('SoToan-Mac.zip',zipSync(out,{level:9}))
console.log('SoToan-Mac.zip',Object.keys(out).length,'files')
