// A second copy of every notebook, in a folder of the Mac that was chosen in the settings: see chromium/backup.cjs. Only
// what changed is written, one notebook at a time, when nobody has moved for a while, and it waits as soon as someone does.
import * as F from '../files.js'
import {setupEl} from './state.js'
import {allKept} from './history.js'
import {toast} from './panels.js'
import {quiet} from './rest.js'
// So long nobody moves before it begins. In a lesson that may never come, so after some minutes a short pause is enough
let since=0
const calm=()=>since&&performance.now()-since>180000?3000:20000
export const mac=()=>globalThis.sotoanMac?.backup
export let state={folder:'',there:false,done:{},at:0},busy=false
let timer=0,told=false,again=false
const stampOf=b=>JSON.stringify([b.wrote||0,b.title,b.cover||null])
const missing=async()=>(await F.books()).filter(b=>state.done[b.id]!==stampOf(b))
const show=()=>{if(!setupEl.hidden)dispatchEvent(new Event('safe'))}
const nap=ms=>new Promise(ok=>setTimeout(ok,ms))
async function copy(b,hurry){
  const ask=async(...q)=>{const r=await mac()(...q);if(r!==true)throw Error(r?.error||'stopped')}
  const stamp=stampOf(b);await ask('start',b.id,b.title)
  try{
    for await(const bytes of F.pieces(b.id)){await ask('part',bytes);if(!hurry)while(quiet()<1500)await nap(400)}
    await ask('finish',stamp)
  }catch(e){await mac()('stop');throw e}
}
// All that changed since the last time. `hurry` is for someone who pressed the button and looks on
export async function backUp(hurry=false){
  if(busy||!mac())return
  busy=true;let n=0,bad=0
  try{
    state=await mac()('state');if(!state.folder)return
    if(!state.there){if(hurry||!told)toast('Không thấy thư mục sao lưu. Hãy cắm lại ổ hoặc chọn thư mục khác trong Cài đặt',6500);told=true;return}
    show();if(hurry)await allKept()
    for(const b of await missing()){
      if(!hurry)while(quiet()<calm()/2)await nap(1000)
      try{await copy(b,hurry);n++}catch(e){console.warn('backup',e);bad++;if(/ENOSPC|EACCES|EPERM|EROFS/.test(e.message))break}
      state=await mac()('state');show()
    }
    if(bad&&(hurry||!told)){toast('Có sổ chưa sao lưu được. Hãy xem thư mục còn chỗ trống và cho phép ghi không',6500);told=true}
    else if(hurry)toast(n?'Đã sao lưu xong':'Mọi sổ đều đã có bản sao mới nhất')
  }finally{busy=false;show();if(again){again=false;later()}else if(bad)timer||=setTimeout(look,120000)}
}
export async function setFolder(what){if(busy)return toast('Đang sao lưu, hãy chờ một chút');state=await mac()(what);told=false;show();if(state.folder)backUp(true)}
export const left=async()=>state.folder?(await missing()).length:0
function look(){
  timer=0;const left=calm()-quiet();if(left>0)return void(timer=setTimeout(look,left+200))
  backUp().then(()=>since=0,e=>console.warn('backup',e))
}
// Something was written to the disk
function later(){if(!mac()||!state.folder)return;if(busy)again=true;else{since||=performance.now();timer||=setTimeout(look,calm())}}
export async function listen(){if(!mac())return;F.watch.wrote=later;state=await mac()('state');later()}
