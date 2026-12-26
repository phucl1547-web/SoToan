// A canvas as the bytes of a picture. The work is done in another thread: canvas.toBlob waits for moments in which the page has
// nothing to do, and while nothing moves on the screen the browser hardly gives any, so that one page of a PDF took from one to
// seven seconds. Nor does the pen wait for a picture this way. Without such a thread it is made in here, as slowly as it may be.
const here=(c,type,quality)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Không tạo được ảnh')),type,quality))
const program=()=>{
  self.onmessage=async({data:[id,picture,type,quality]})=>{
    try{
      const c=new OffscreenCanvas(picture.width,picture.height);c.getContext('bitmaprenderer').transferFromImageBitmap(picture)
      self.postMessage([id,await c.convertToBlob({type,quality})])
    }catch{self.postMessage([id])}
  }
}
let thread=null,broken=false,count=0,rest=0
const waiting=new Map()
function begin(){
  const url=URL.createObjectURL(new Blob([`(${program})()`],{type:'text/javascript'})),w=new Worker(url)
  w.onmessage=({data:[id,blob]})=>{URL.revokeObjectURL(url);waiting.get(id)?.(blob);waiting.delete(id)}
  w.onerror=e=>{e.preventDefault?.();broken=true;w.terminate();thread=null;for(const f of waiting.values())f();waiting.clear()}
  return w
}
// Its memory is given back once no picture has been asked for in a while
function quiet(){clearTimeout(rest);rest=setTimeout(()=>{if(!waiting.size){thread?.terminate();thread=null}},4000)}
async function apart(c,type,quality){
  if(broken||typeof OffscreenCanvas==='undefined')return
  try{
    const picture=await createImageBitmap(c),id=++count
    return await new Promise(ok=>{waiting.set(id,ok);try{(thread??=begin()).postMessage([id,picture,type,quality],[picture])}catch(e){waiting.delete(id);picture.close();console.warn(e);ok()}})
  }catch(e){console.warn(e)}finally{quiet()}
}
export const encode=async(c,type='image/png',quality=.94)=>await apart(c,type,quality)||here(c,type,quality)
