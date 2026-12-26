// On a Mac this makes the app with its own Chromium, and with --notes the one without the laboratory. --browser and --beside make the small ones that open in Chrome.
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const fs=require('node:fs')

function target(platform,args){
  for(const arg of args)if(!['--browser','--beside','--zip','--notes'].includes(arg))throw Error('Unknown option: '+arg)
  const browser=args.includes('--browser'),beside=args.includes('--beside')
  if(browser&&beside)throw Error('Choose either --browser or --beside.')
  if((browser||beside)&&platform!=='darwin')throw Error('These are apps for macOS. Use npm run build:web for the browser version.')
  if(args.includes('--notes')){
    if(platform!=='darwin'||args.length>1)throw Error('--notes is for macOS and stands alone.')
    return 'chromium'
  }
  if(platform==='win32')return 'windows'
  if(args.includes('--zip')||browser||beside)return 'mac'
  if(platform==='darwin')return 'chromium'
  return 'web'
}

function windowsZip(){
  const {zipSync}=require('fflate')
  const {appFiles,checkZip}=require('./tools/app-files.cjs')
  const files=['SoToan.exe','HUONG-DAN.txt',...appFiles().map(f=>'app/'+f)]
  const data=Object.fromEntries(files.map(name=>['SoToan/'+name,fs.readFileSync(name)]))
  fs.writeFileSync('SoToan-Windows.zip',zipSync(data,{level:9}))
  checkZip('SoToan-Windows.zip',data)
}

function build(platform,args,run){
  const type=target(platform,args),zip=args.includes('--zip')
  run(process.execPath,['build.cjs'])
  if(type==='chromium')run(process.execPath,['chromium/build.cjs',...args.filter(a=>a==='--notes')])
  if(type==='mac')run(process.execPath,['build-mac.cjs',...args.filter(a=>a!=='--browser')])
  if(type==='windows'){
    const compiler=join(process.env.WINDIR||'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe')
    run(compiler,['/nologo','/target:winexe','/optimize+','/codepage:65001','/win32icon:src/Logo.ico',
      '/out:SoToan.exe','/r:System.Windows.Forms.dll',join('src','Launcher.cs')]) // this compiler finds no source file behind a /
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
