const assert=require('node:assert/strict')
const {basename}=require('node:path')
const {build}=require('./build-target.cjs')

function commands(platform,...args){
  const calls=[]
  build(platform,args,(cmd,argv)=>calls.push([cmd===process.execPath?'node':basename(cmd),...argv]))
  return calls
}
const web=['node','build.cjs']
const windows=commands('win32')
assert.equal(windows.length,2)
assert.deepEqual(windows[0],web)
assert.equal(windows[1][0],'csc.exe')
assert(windows[1].includes('/out:SoToan.exe')&&windows[1].includes('src/Launcher.cs'))
assert.deepEqual(commands('linux'),[web])
assert.deepEqual(commands('darwin'),[web,['node','build-mac.cjs']])
for(const flag of ['--beside','--zip'])assert.deepEqual(commands('darwin',flag),[web,['node','build-mac.cjs',flag]])
const metal=['bash','mac-metal/build.sh',__dirname]
assert.deepEqual(commands('darwin','--metal'),[metal])
assert.deepEqual(commands('darwin','--zip','--metal'),[metal,['ditto','-c','-k','--keepParent','mac-metal/SoToan Metal.app','SoToan-Metal.zip']])
for(const platform of ['win32','linux'])assert.throws(()=>commands(platform,'--metal'),/macOS/)
assert.throws(()=>commands('darwin','--beside','--metal'),/either/)
assert.throws(()=>commands('darwin','--metla'),/Unknown option/)
console.log('Build targets passed')
