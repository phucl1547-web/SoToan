// The PDF parser as the app sees it. The work itself is done in another thread by pdfserve.js; what comes back has the
// form that pdf.js gives, as far as files.js uses it. `pdfCore` makes the parser. Its text is the program of the thread, as a
// page opened from file:// cannot load one. Without such a thread, or for a page that it cannot draw, all goes on in here.
let thread=null,calls=new Map(),count=0,docs=0,rest=0,core=null
const here=o=>(core??=globalThis.pdfCore()).getDocument(o)
function begin(){
  const url=URL.createObjectURL(new Blob([`const send=self.postMessage.bind(self);self.postMessage=undefined;const core=(${globalThis.pdfCore})();delete self.postMessage;core.serve(core.getDocument,send)`],{type:'text/javascript'}))
  const w=new Worker(url),end=e=>{for(const [,no] of calls.values())no(e);calls=new Map();thread=null;w.terminate()}
  w.onmessage=({data:[call,out,error]})=>{const c=calls.get(call);calls.delete(call);URL.revokeObjectURL(url);if(!c)return void out?.close?.();if(error)c[1](Object.assign(Error(error.message),{name:error.name}));else c[0](out)}
  w.onerror=e=>{e.preventDefault?.();end(Object.assign(Error(e.message||'The PDF thread stopped'),{name:'Stopped'}))}
  return w
}
function ask(what,args,move=[]){
  thread??=begin();const call=++count
  return new Promise((ok,no)=>{calls.set(call,[ok,no]);thread.postMessage([call,what,...args],move)})
}
// Its memory, which grows with scanned books, is given back once no PDF is open
function quiet(){clearTimeout(rest);rest=setTimeout(()=>{if(!docs&&!calls.size){thread?.terminate();thread=null}},4000)}
const at=([a,b,c,d,e,f],x,y)=>[a*x+c*y+e,b*x+d*y+f]
function viewport(p,scale){
  const m=p.transform.map(v=>v*scale)
  return {scale,width:p.width*scale,height:p.height*scale,transform:m,convertToViewportPoint:(x,y)=>at(m,x,y),convertToViewportRectangle:([x,y,u,v])=>[...at(m,x,y),...at(m,u,v)]}
}
function remote(id,{numPages,fingerprints}){
  let own=null,open=true
  const pages=new Map(),local=new Set(),call=(what,...a)=>open?ask(what,[id,...a]):Promise.reject(Error('PDF closed'))
  // The same file once more in this thread, for the few pages that need it
  const inside=()=>own??=call('data').then(data=>here({data}).promise)
  const draw=async(n,o)=>{
    if(!local.has(n))try{
      const im=await call('draw',n,o.viewport.scale,o.canvas.width,o.canvas.height,o.transform);o.canvasContext.drawImage(im,0,0);im.close();return
    }catch(e){if(e.name!=='Apart')throw e;local.add(n)}
    const p=await (await inside()).getPage(n)
    try{await p.render({...o,viewport:p.getViewport({scale:o.viewport.scale})}).promise}finally{p.cleanup()}
  }
  return {numPages,fingerprints,getOutline:()=>call('outline'),getDestination:d=>call('destination',d),getPageIndex:r=>call('index',r),
    getPage(n){
      if(!pages.has(n)){const p=call('size',n).then(s=>({view:s.view,getViewport:({scale})=>viewport(s,scale),getTextContent:()=>call('text',n),getAnnotations:()=>call('links',n),render:o=>({promise:draw(n,o)}),cleanup(){}}));p.catch(()=>pages.delete(n));pages.set(n,p)}
      return pages.get(n)
    },
    async destroy(){
      if(!open)return
      open=false;docs--;quiet();if(own)await own.then(d=>d.destroy()).catch(()=>{});if(thread)await ask('close',[id]).catch(()=>{})
    }}
}
export function getDocument({data}){
  let doc=null
  const promise=(async()=>{
    const copy=data.slice(),id=++count
    try{doc=remote(id,await ask('open',[id,data],[data.buffer]));docs++;clearTimeout(rest);return doc}
    catch(e){
      quiet();if(!['Stopped','SecurityError','ReferenceError','TypeError'].includes(e.name))throw e
      console.warn('PDF without a thread of its own',e);return doc=await here({data:copy}).promise
    }
  })()
  return {promise,destroy:async()=>{await promise.catch(()=>{});await doc?.destroy()}}
}
