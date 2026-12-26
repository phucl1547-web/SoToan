const assert=require('node:assert/strict')
const {basename}=require('node:path')
const {build}=require('../../build-target.cjs')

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
assert(windows[1].includes('/out:SoToan.exe')&&windows[1].some(a=>/^src[\\/]Launcher\.cs$/.test(a)))
assert.deepEqual(commands('linux'),[web])
assert.deepEqual(commands('darwin'),[web,['node','chromium/build.cjs']])
assert.deepEqual(commands('darwin','--notes'),[web,['node','chromium/build.cjs','--notes']])
assert.throws(()=>commands('win32','--notes'),/macOS/)
assert.deepEqual(commands('darwin','--browser'),[web,['node','build-mac.cjs']])
for(const flag of ['--beside','--zip'])assert.deepEqual(commands('darwin',flag),[web,['node','build-mac.cjs',flag]])
for(const flag of ['--browser','--beside'])for(const platform of ['win32','linux'])assert.throws(()=>commands(platform,flag),/macOS/)
assert.throws(()=>commands('darwin','--beside','--browser'),/either/)
assert.throws(()=>commands('darwin','--metal'),/Unknown option/)
console.log('Build targets passed')
