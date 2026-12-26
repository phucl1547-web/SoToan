// Packs again what is Sổ Toán's own, without PhET's source and its 6 GB: src/labs/adapter.js and frame.html, the simulations
// in labs/own, and the list with everything that labs/catalog.json, curves.json and levels.json say.
//   node tools/phet/repack.mjs [folder] [--keep]      app/labs unless another is given; --keep leaves packed.json and own.json,
//                                                     which the checks read, beside the packs. Give it a copy of app/labs then
// Corrections to PhET's own code (labs/patches.mjs) go in with mend.mjs, before this.
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import esbuild from 'esbuild'
import {root} from './common.mjs'
const args=process.argv.slice(2),keep=args.includes('--keep'),out=resolve(args.find(a=>!a.startsWith('--'))||join(root,'app/labs')),here=f=>join(root,'tools/phet',f),left=['packed.json','own.json'].map(f=>join(out,f))
const text=fs.readFileSync(join(out,'index.js'),'utf8').trim(),list=JSON.parse(text.slice('labIndex('.length,-1)),of=own=>Object.fromEntries(Object.entries(list.sums).filter(([k])=>k.startsWith('own-')===own))
const sums=of(false),zip=gzipSync(esbuild.transformSync(fs.readFileSync(join(root,'src/labs/adapter.js'),'utf8'),{minify:true,target:'chrome126'}).code,{level:9})
fs.writeFileSync(join(out,'p/adapter.js'),`labPack("adapter","${zip.toString('base64')}")`);sums.adapter=createHash('sha256').update(zip).digest('hex').slice(0,16)
fs.copyFileSync(join(root,'src/labs/frame.html'),join(out,'frame.html'))
fs.writeFileSync(left[0],JSON.stringify({sims:list.sims.filter(s=>!s.own&&!s.of).map(({id,slug,version,packs})=>({id,slug,version,packs})),sums}))
try{
  for(const step of ['own.mjs','index.mjs']){const r=spawnSync(process.execPath,[here(step),out],{stdio:'inherit'});if(r.status)throw Error(step+' failed')}
}finally{if(!keep)for(const f of left)fs.rmSync(f,{force:true})}
