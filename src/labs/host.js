// Opens simulations: loads their packs, gives them to a sandboxed frame, and asks it things. One at a time
import {V,understood} from './protocol.js'
const packs=new Map,wanted=new Map;let index
// Pages opened from a disk may load scripts but not read files, so everything arrives as a small script that calls one of these
function script(src){
  return new Promise((done,no)=>{const s=document.createElement('script');s.onload=()=>{s.remove();done()};s.onerror=()=>{s.remove();no(Error('Thiếu tệp '+src))};s.src=src;document.head.append(s)})
}
globalThis.labPack=(name,text)=>wanted.get(name)?.(text)
globalThis.labIndex=o=>{index=o}
// The list of simulations and what each needs. Null where the simulations were not installed
let asked
export const catalogue=(base='labs/')=>asked??=script(base+'index.js').then(()=>index,()=>null)
async function pack(base,name){
  // The shared code stays in memory, still compressed; the rest is read again when needed
  const kept=packs.get(name);if(kept)return unpack(kept)
  let text;const got=new Promise(r=>wanted.set(name,r))
  try{await script(`${base}p/${name}.js`);text=await Promise.race([got,new Promise(r=>setTimeout(r,0))])}finally{wanted.delete(name)}
  if(!text)throw Error('Gói thí nghiệm bị hỏng: '+name)
  const zip=await (await fetch('data:application/octet-stream;base64,'+text)).blob(),want=index?.sums?.[name]
  if(want){const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',await zip.arrayBuffer()));if([...sum.slice(0,8)].map(b=>b.toString(16).padStart(2,'0')).join('')!==want)throw Error('Gói thí nghiệm bị hỏng: '+name)}
  if(/^(before|licences|first|lib-core|adapter|startup)$/.test(name))packs.set(name,zip)
  return unpack(zip)
}
const unpack=async zip=>new Blob([await new Response(zip.stream().pipeThrough(new DecompressionStream('gzip'))).blob()],{type:'text/javascript'})

// `on` hears: screen(index), error(text), escape()
export function openLab(sim,into,on={},{base='labs/',patience=25000}={}){
  const frame=document.createElement('iframe'),session=crypto.randomUUID(),waiting=new Map;let port,n=0,over=false,ready
  frame.className='lab';frame.title=sim.title;frame.setAttribute('sandbox','allow-scripts');frame.allow='';frame.referrerPolicy='no-referrer'
  const settle=(id,how,what)=>{const w=waiting.get(id);if(!w)return;waiting.delete(id);clearTimeout(w.clock);w[how](what)}
  function ask(want,with_,ms=8000){
    return new Promise((ok,no)=>{
      if(over||!port)return no(Error('Thí nghiệm đã đóng.'))
      const id=++n;waiting.set(id,{ok,no,clock:setTimeout(()=>settle(id,'no',Error('Thí nghiệm không trả lời.')),ms)})
      port.postMessage({lab:V,session,id,want,with:with_})
    })
  }
  function close(){
    if(over)return;if(port)port.postMessage({lab:V,session,id:0,want:'dispose'})
    over=true;removeEventListener('message',greet);clearTimeout(clock);for(const id of [...waiting.keys()])settle(id,'no',Error('Thí nghiệm đã đóng.'))
    // It lets go of the graphics card first, then goes, and its port with it
    frame.inert=true;frame.style.visibility='hidden';setTimeout(()=>{frame.remove();port?.close()},80);fail(Error('Thí nghiệm đã đóng.'))
  }
  let start,fail;const begun=new Promise((ok,no)=>{start=ok;fail=no});begun.catch(()=>{})
  const clock=setTimeout(()=>{fail(Error(told||'Thí nghiệm mở quá lâu.'));close()},patience)
  let told=''
  const code=Promise.all(sim.packs.map(name=>pack(base,name)));code.catch(e=>{fail(e);close()})
  async function greet(e){
    if(e.source!==frame.contentWindow||e.data?.lab!==V||e.data.kind!=='hello')return
    removeEventListener('message',greet)
    const list=await code.catch(()=>null);if(!list||over)return
    const line=new MessageChannel;port=line.port1
    port.onmessage=({data:m})=>{
      if(over||!understood(m,session))return
      if(m.kind==='answer')settle(m.id,m.ok?'ok':'no',m.ok?m.data:Error(String(m.text||'Thí nghiệm gặp lỗi.').slice(0,300)))
      else if(m.kind==='ready'){if(ready||m.slug!==(sim.of||sim.slug))return;ready=true;clearTimeout(clock);start({screens:m.screens.map(s=>s.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'')),at:m.at,version:m.version,reads:m.reads===true})}
      else if(m.kind==='error'){told||=m.text;on.error?.(m.text)}
      else if(m.kind==='screen')on.screen?.(m.to)
      else if(m.kind==='escape')on.escape?.()
    }
    frame.contentWindow.postMessage({lab:V,kind:'load',session,packs:list},'*',[line.port2])
  }
  addEventListener('message',greet)
  frame.src=base+'frame.html?locale='+(document.documentElement.lang==='en'?'en':'vi')+(sim.query?'&'+sim.query:'')
  into.append(frame)
  return {frame,ready:begun,ask,close,get over(){return over}}
}
