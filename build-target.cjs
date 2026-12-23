// The browser bundle stays independent: the Metal build also uses build.cjs in a temporary checkout.
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const fs=require('node:fs')

function target(platform,args){
  for(const arg of args)if(!['--metal','--beside','--zip'].includes(arg))throw Error('Unknown option: '+arg)
  const metal=args.includes('--metal'),beside=args.includes('--beside')
  if(metal&&beside)throw Error('Choose either --metal or --beside.')
  if((metal||beside)&&platform!=='darwin')throw Error('Metal and Nhanh require macOS. Use npm run build for the browser version.')
  if(metal)return 'metal'
  if(platform==='win32')return 'windows'
  if(platform==='darwin'||args.includes('--zip'))return 'mac'
  return 'web'
}

function windowsZip(){
  const {zipSync}=require('fflate')
  const files=['SoToan.exe','HUONG-DAN.txt',...fs.readdirSync('app',{withFileTypes:true})
    .filter(f=>f.isFile()&&!f.name.startsWith('.')).map(f=>'app/'+f.name)]
  const data=Object.fromEntries(files.map(name=>['SoToan/'+name,fs.readFileSync(name)]))
  fs.writeFileSync('SoToan-Windows.zip',zipSync(data,{level:9}))
}

function build(platform,args,run){
  const type=target(platform,args),zip=args.includes('--zip')
  if(type==='metal'){
    run('/bin/bash',['mac-metal/build.sh',__dirname])
    if(zip)run('/usr/bin/ditto',['-c','-k','--keepParent','mac-metal/SoToan Metal.app','SoToan-Metal.zip'])
    return zip?'SoToan-Metal.zip':'mac-metal/SoToan Metal.app'
  }
  run(process.execPath,['build.cjs'])
  if(type==='mac')run(process.execPath,['build-mac.cjs',...args])
  if(type==='windows'){
    const compiler=join(process.env.WINDIR||'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe')
    run(compiler,['/nologo','/target:winexe','/optimize+','/codepage:65001','/win32icon:src/Logo.ico',
      '/out:SoToan.exe','/r:System.Windows.Forms.dll','src/Launcher.cs'])
    if(zip)windowsZip()
    return zip?'SoToan-Windows.zip':'SoToan.exe + app/'
  }
}

if(require.main===module){
  process.chdir(__dirname)
  try{
    const output=build(process.platform,process.argv.slice(2),(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'}))
    if(output)console.log(output)
  }catch(e){
    console.error(e.message)
    process.exitCode=1
  }
}
module.exports={build}
