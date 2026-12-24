// What keeps the app smooth: PDFs are read in a thread of their own, and the stroke that is being written lies on small tiles
const {test,assert}=require('../lib/app.cjs'),{PDFDocument,PDFName}=require('pdf-lib')
// Page 1 is plain. Page 2 shows a black area through a soft mask of brightness, of which only the left half is light;
// that is a filter, which only the page itself has
async function masked(){
  const d=await PDFDocument.create(),c=d.context;d.addPage([400,300]).drawRectangle({x:50,y:50,width:300,height:200})
  const p=d.addPage([400,300]),g=c.register(c.stream('1 g 0 0 200 300 re f',{Type:'XObject',Subtype:'Form',BBox:[0,0,400,300],Group:{S:'Transparency',CS:'DeviceGray'}}))
  p.node.set(PDFName.of('Resources'),c.obj({ExtGState:{M:{SMask:{Type:'Mask',S:'Luminosity',G:g}}}}));p.node.set(PDFName.of('Contents'),c.register(c.stream('/M gs 0 g 0 0 400 300 re f')))
  return {name:'a.pdf',mimeType:'application/pdf',buffer:Buffer.from(await d.save())}
}
const count=()=>{
  const W=window.Worker;window.threads=0;window.Worker=class extends W{constructor(...a){super(...a);threads++}}
  localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'read',start:'last'}))
}
const shade=(p,n,x,y)=>p.waitForFunction(n=>{const c=document.querySelectorAll('.slide')[n].firstChild;return c.width>50},n).then(()=>p.evaluate(([n,x,y])=>{const c=document.querySelectorAll('.slide')[n].firstChild;return c.getContext('2d').getImageData(c.width*x,c.height*y,1,1).data[0]},[n,x,y]))
async function look({p,run}){
  const file=await masked(),[f]=await Promise.all([p.waitForEvent('filechooser'),run('import')]);await f.setFiles(file);await p.locator('.slide').nth(1).waitFor()
  assert(await shade(p,0,.5,.5)<10,'page 1');assert(await shade(p,0,.02,.5)>250);assert(await shade(p,1,.2,.5)<10,'seen through the mask');assert(await shade(p,1,.8,.5)>250,'hidden by the mask')
}
test('a PDF is drawn in its own thread, and in the page what only that can draw',{prepare:count},async q=>{
  await look(q);assert(await q.p.evaluate(()=>threads)>=1);q.errors.length=0
})
test('without threads PDFs open as well',{prepare:()=>{window.Worker=class{constructor(){throw new DOMException('no','SecurityError')}};localStorage.setItem('so-toan:app:v1',JSON.stringify({pdf:'read',start:'last'}))}},look)
test('the stroke being written lies on tiles, and then in the page',{deviceScaleFactor:2},async({p,run,box,wait,ready,books})=>{
  const s=await box('#paper'),at=(x,y)=>[s.x+x,s.y+y],ink=()=>p.evaluate(()=>{
    const n=c=>{let k=0;if(c.width){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>99)k++}return k},all=[...document.querySelectorAll('#paper .wet')];return {tiles:all.reduce((t,c)=>t+n(c),0),big:Math.max(0,...all.map(c=>c.width)),live:n(document.querySelector('#live'))}})
  for(const tool of ['pen','fountain','pencil']){
    await run(tool);await p.mouse.move(...at(150,200));await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(...at(150+i*35,200+(i%2)*60))
    await wait(60);const now=await ink();assert(now.tiles>900,tool+' '+JSON.stringify(now));assert.equal(now.live,0);assert(now.big<=768)
    await p.mouse.up();await wait(150);assert.equal((await ink()).tiles,0,tool+' is dry');await run('undo')
  }
  // Zoomed, the ink is still right under the pen
  await run('pen');for(let i=0;i<3;i++)await run('plus');await wait(500);const t=await box('#stage'),x=t.x+t.width/2,y=t.y+t.height/2
  await p.mouse.move(x-120,y);await p.mouse.down();await p.mouse.move(x,y,{steps:8});await p.mouse.move(x+120,y,{steps:8});await wait(60)
  const under=await p.evaluate(([x,y])=>[...document.querySelectorAll('#paper .wet')].some(c=>{const r=c.getBoundingClientRect(),k=c.width/r.width;if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return false;return c.getContext('2d').getImageData((x-r.left)*k,(y-r.top)*k,1,1).data[3]>200}),[x,y]);assert(under,'under the pen')
  await p.mouse.up();await ready();assert.equal((await ink()).tiles,0)
  // Put away after a while
  await wait(4300);assert.equal(await p.locator('#paper .wet').count(),0)
})
