// This side of the PDF parser runs in a thread of its own, see pdfremote.js. It reads the files and draws their pages, so
// that a heavy page, such as a scanned one, never holds up the pen or the scrolling.
// What needs an SVG filter cannot be drawn here. The page is asked to draw it instead.
class Apart extends Error{constructor(){super('needs the page');this.name='Apart'}}
class Canvases{
  create(w,h){if(!(w>0&&h>0))throw Error('Invalid canvas size');const canvas=new OffscreenCanvas(w,h);return {canvas,context:canvas.getContext('2d',{willReadFrequently:true})}}
  reset(c,w,h){if(!(w>0&&h>0))throw Error('Invalid canvas size');c.canvas.width=w;c.canvas.height=h}
  destroy(c){c.canvas.width=c.canvas.height=0;c.canvas=c.context=null}
}
class Filters{
  addFilter(maps){if(maps)throw new Apart;return 'none'}
  addHCMFilter(){return 'none'}
  addAlphaFilter(){throw new Apart}
  addLuminosityFilter(){throw new Apart}
  addHighlightHCMFilter(){return 'none'}
  destroy(){}
}
export function serve(getDocument,send){
  const docs=new Map(),page=(id,n)=>docs.get(id).getPage(n)
  const does={
    async open(id,data){
      const task=getDocument({data,CanvasFactory:Canvases,FilterFactory:Filters,ownerDocument:{fonts:self.fonts}})
      try{const doc=await task.promise;docs.set(id,doc);return {numPages:doc.numPages,fingerprints:doc.fingerprints}}
      catch(e){await task.destroy().catch(()=>{});throw e}
    },
    async size(id,n){const p=await page(id,n),v=p.getViewport({scale:1});return {view:p.view,transform:v.transform,width:v.width,height:v.height}},
    outline:id=>docs.get(id).getOutline(),destination:(id,name)=>docs.get(id).getDestination(name),index:(id,ref)=>docs.get(id).getPageIndex(ref),
    text:async(id,n)=>(await page(id,n)).getTextContent(),
    links:async(id,n)=>(await (await page(id,n)).getAnnotations()).map(({subtype,rect,url,dest})=>({subtype,rect,url,dest})),
    data:id=>docs.get(id).getData(),
    async draw(id,n,scale,w,h,transform){
      const p=await page(id,n),canvas=new OffscreenCanvas(w,h)
      try{
        await p.render({canvas,canvasContext:canvas.getContext('2d',{willReadFrequently:true}),viewport:p.getViewport({scale}),transform}).promise
        return canvas.transferToImageBitmap()
      }finally{p.cleanup();canvas.width=0}
    },
    async close(id){const d=docs.get(id);docs.delete(id);await d?.destroy()}
  }
  self.onmessage=async({data:[call,what,...rest]})=>{
    try{const out=await does[what](...rest);send([call,out],out instanceof ImageBitmap?[out]:out instanceof Uint8Array?[out.buffer]:[])}
    catch(e){send([call,null,{name:e?.name||'Error',message:String(e?.message||e)}])}
  }
}
