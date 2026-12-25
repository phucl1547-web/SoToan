// Copies of the notebooks in a folder that the person chose, for the day this Mac or its disk fails. The page makes the
// file and sends it in pieces, so a large one is never whole in memory. The page only says which notebook it is; the folder
// and the name of the file are decided here. A file takes the place of the earlier one when it is complete, and the last one of
// an earlier day goes to a folder beside them. Nothing is deleted when a notebook is
const fs=require('fs/promises'),path=require('path'),{existsSync,readFileSync}=require('fs')
module.exports=({file,older,ask})=>{
  let kept={folder:'',done:{},at:0},job=null,turn=Promise.resolve()
  try{const k=JSON.parse(readFileSync(file,'utf8'));if(typeof k.folder==='string')kept={folder:k.folder,done:k.done&&typeof k.done==='object'?k.done:{},at:+k.at||0}}catch{}
  const keep=async()=>{await fs.writeFile(file+'.new',JSON.stringify(kept));await fs.rename(file+'.new',file)}
  const there=()=>!!kept.folder&&existsSync(kept.folder)
  const drop=async()=>{const j=job;job=null;if(j){await j.out.close().catch(()=>{});await fs.rm(j.temp,{force:true}).catch(()=>{})}}
  const day=t=>new Date(t).toDateString()
  const steps={
    state:()=>({folder:kept.folder,there:there(),done:kept.done,at:kept.at}),
    async choose(){const folder=await ask();if(folder&&folder!==kept.folder){await drop();kept={folder,done:{},at:0};await keep()}return steps.state()},
    async off(){await drop();kept={folder:'',done:{},at:0};await keep();return steps.state()},
    async start(id,title){
      if(!/^[a-f0-9-]{36}$/.test(id)||typeof title!=='string'||!there())return false
      await drop();const name=title.normalize('NFC').replace(/[\x00-\x1f<>:"/\\|?*]/g,'-').replace(/^[.\s]+/,'').slice(0,80).trim()||'So'
      const temp=path.join(kept.folder,`.${id}.part`);job={id,temp,end:` (${id.slice(0,8)}).sotoan`,name,size:0,out:await fs.open(temp,'w')};return true
    },
    async part(bytes){
      if(!job||!(bytes instanceof Uint8Array))return false
      await job.out.writeFile(bytes);job.size+=bytes.byteLength;return true
    },
    async finish(stamp){
      if(!job||typeof stamp!=='string')return false
      const {id,temp,end,name,size,out}=job;await out.sync();await out.close();job.out={close:async()=>{}}
      if((await fs.stat(temp)).size!==size||!size)throw Error('The copy is not complete')
      const now=path.join(kept.folder,name+end)
      for(const f of await fs.readdir(kept.folder))if(f.endsWith(end)){
        const was=path.join(kept.folder,f),old=await fs.stat(was)
        if(day(old.mtime)!==day(Date.now())){
          const dir=path.join(kept.folder,older());await fs.mkdir(dir,{recursive:true})
          for(const g of await fs.readdir(dir))if(g.endsWith(end))await fs.rm(path.join(dir,g))
          await fs.rename(was,path.join(dir,f))
        }else if(was!==now)await fs.rename(was,now)
      }
      await fs.rename(temp,now);job=null;kept.done[id]=stamp;kept.at=Date.now();await keep();return true
    },
    stop:drop
  }
  // One step after the other, also when the page asks for the next before the last is done
  return (step,...rest)=>{
    if(!Object.hasOwn(steps,step))return Promise.resolve(false)
    const run=turn.then(()=>steps[step](...rest)).catch(async e=>{await drop();return {error:String(e.code||e.message)}})
    turn=run;return run
  }
}
