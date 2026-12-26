// Shared by the scripts in tools/phet
import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
export const root=join(dirname(fileURLToPath(import.meta.url)),'..','..')
export const work=process.env.PHET_WORK||join(root,'labs/.work')
const lockFile=join(root,'labs/sources.lock.json')
export const readLock=()=>JSON.parse(fs.readFileSync(lockFile,'utf8'))
export const writeLock=l=>fs.writeFileSync(lockFile,JSON.stringify(l,null,1)+'\n')
// So many at a time
export const pool=(list,size,job)=>{const left=[...list];return Promise.all(Array.from({length:Math.min(size,left.length)},async()=>{while(left.length)await job(left.shift())}))}
