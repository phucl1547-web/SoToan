// Pictures of pages are made without waiting for the page to have nothing to do, see src/encode.js
const {test,assert,pdf}=require('../lib/app.cjs')
const pages=async(p,n)=>{await p.waitForFunction(n=>{const l=[...document.querySelectorAll('.slide canvas')];return l.length>=n&&l[0].width>0},n)}
// As on a page where nothing moves: the browser puts canvas.toBlob off, here for good
test('a PDF comes in while the browser puts its own compression off',{prepare:()=>{HTMLCanvasElement.prototype.toBlob=function(){window.put=(window.put||0)+1}}},async({p,choose,wait})=>{
  await wait(300);const t=Date.now();await choose('besidePdf','a.pdf',await pdf(6));await pages(p,1);assert.ok(Date.now()-t<8000,'took '+(Date.now()-t)+' ms');assert.equal(await p.evaluate(()=>window.put||0),0,'nothing waits for the browser')
})
test('a PDF comes in where there is no thread to make its pictures',{prepare:()=>{delete window.OffscreenCanvas;const own=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(...a){window.put=(window.put||0)+1;const beat=()=>window.still||requestAnimationFrame(beat);beat();return own.apply(this,a)}}},async({p,choose})=>{
  await choose('besidePdf','a.pdf',await pdf(3));await pages(p,1);assert.ok(await p.evaluate(()=>window.put)>=3)
})
