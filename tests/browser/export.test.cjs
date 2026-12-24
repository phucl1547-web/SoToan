// What leaves the app as a PDF looks like the page on the screen: print, ink, and highlights over both, also when the PDF was locked against changes, in Edge
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path'),crypto=require('crypto'),fs=require('fs')
const shot=process.argv[2],md5=b=>crypto.createHash('md5').update(b).digest()
const rc4=(key,data)=>{const s=[...Array(256).keys()],o=Buffer.alloc(data.length);let a=0,b=0;for(let i=0,j=0;i<256;i++){j=(j+s[i]+key[i%key.length])&255;[s[i],s[j]]=[s[j],s[i]]}for(let k=0;k<data.length;k++){a=(a+1)&255;b=(b+s[a])&255;[s[a],s[b]]=[s[b],s[a]];o[k]=data[k]^s[(s[a]+s[b])&255]}return o}
// Two pages of print. With `lock` it can be read by anyone but changed only with a password, as exam papers often are; `turned` pages lie on their side
function paper({lock,turned}={}){
  const pad=Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A','hex'),id=md5(Buffer.from('paper')),rights=-44,objs=[],O=rc4(md5(Buffer.concat([Buffer.from('owner'),pad]).subarray(0,32)).subarray(0,5),pad)
  const p=Buffer.alloc(4);p.writeInt32LE(rights);const key=md5(Buffer.concat([pad,O,p,id])).subarray(0,5),seal=(n,b)=>lock?rc4(md5(Buffer.concat([key,Buffer.from([n,0,0,0,0])])).subarray(0,10),b):b
  objs[1]='<</Type/Catalog/Pages 2 0 R>>';objs[2]='<</Type/Pages/Count 2/Kids[4 0 R 6 0 R]>>';objs[3]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'
  for(const n of [4,6]){const text=seal(n+1,Buffer.from(`BT /F1 26 Tf 60 740 Td (Bai ${n/2-1}: phuong trinh bac hai) Tj ET BT /F1 26 Tf 60 445 Td (Cau a: tinh dien tich hinh phang) Tj ET 0.8 0 0 rg 60 640 200 20 re f`));objs[n]=`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]${turned?'/Rotate 90':''}/Resources<</Font<</F1 3 0 R>>>>/Contents ${n+1} 0 R>>`;objs[n+1]=Buffer.concat([Buffer.from(`<</Length ${text.length}>>\nstream\n`),text,Buffer.from('\nendstream')])}
  if(lock)objs[8]=`<</Filter/Standard/V 1/R 2/O<${O.toString('hex')}>/U<${rc4(key,pad).toString('hex')}>/P ${rights}>>`
  const out=[Buffer.from('%PDF-1.4\n')],at=[];let len=out[0].length;for(let n=1;n<objs.length;n++){at.push(String(len).padStart(10,'0')+' 00000 n \n');const b=Buffer.concat([Buffer.from(n+' 0 obj\n'),Buffer.from(objs[n]),Buffer.from('\nendobj\n')]);out.push(b);len+=b.length}
  return Buffer.concat([...out,Buffer.from(`xref\n0 ${objs.length}\n0000000000 65535 f \n${at.join('')}trailer\n<</Size ${objs.length}/Root 1 0 R/ID[<${id.toString('hex')}><${id.toString('hex')}>]${lock?'/Encrypt 8 0 R':''}>>\nstartxref\n${len}\n%%EOF`)])
}
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  const open=async()=>{
    const c=await browser.newContext({viewport:{width:1300,height:950},acceptDownloads:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))
    const wait=ms=>p.waitForTimeout(ms),ready=()=>p.waitForFunction(()=>document.querySelector('#status').textContent.includes('✓'));await p.goto(pathToFileURL(resolve('app/index.html')).href);await ready()
    const click=k=>p.locator(`[data-c="${k}"]`).filter({visible:true}).first().click()
    const load=async(name,buffer)=>{const ch=p.waitForEvent('filechooser');await click('import');await (await ch).setFiles({name,mimeType:'application/pdf',buffer});await p.waitForFunction(()=>document.querySelectorAll('.tab').length>1);await wait(600);await ready()}
    const line=async(a,b)=>{const o=await p.locator('#live').boundingBox(),k=o.width/1000;await p.mouse.move(o.x+a[0]*k,o.y+a[1]*k);await p.mouse.down();await p.mouse.move(o.x+b[0]*k,o.y+b[1]*k,{steps:10});await p.mouse.up();await wait(60)}
    // The page being read as rough dots, so that a dot more or less at an edge does not count
    const look=()=>p.evaluate(()=>{const s=document.querySelector('#sheet'),c=Object.assign(document.createElement('canvas'),{width:250,height:175}),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,250,175);x.imageSmoothingQuality='high';x.drawImage(s,0,0,s.width,s.width*.7,0,0,250,175);return [...x.getImageData(0,0,250,175).data]})
    return {c,p,wait,ready,click,load,line,look,done:async()=>{assert.deepEqual(errors,[]);await c.close()}}
  }
  const trip=async(kind,how)=>{
    const {p,wait,ready,click,load,line,look,done}=await open();await load('De.pdf',paper(how));const print=await look()
    // A graph, ink on it and on the page, then both sorts of highlight over the print, the ink and the graph
    await click('graph');await p.fill('#source','x^2-3');await p.click('#ok');await wait(200);await click('pen');await line([120,520],[880,560]);await line([200,300],[700,300])
    await click('marker');await line([90,172],[620,172]);await line([150,300],[600,302]);await line([300,420],[640,440]);await line([90,655],[620,657]);await click('merging');await line([90,350],[330,350]);await line([400,520],[860,550]);await click('merging');await click('pen');await wait(500);await ready()
    const seen=await look(),d=p.waitForEvent('download',{timeout:20000});await click('export');await click('pdf');const file=fs.readFileSync(await (await d).path())
    if(shot)await p.screenshot({path:`${shot}-${kind}-screen.png`})
    const q=await open();await q.load('Xuat.pdf',file);const got=await q.look();if(shot)await q.p.screenshot({path:`${shot}-${kind}-pdf.png`})
    const apart=(a,b,far)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))>far)n++;return n}
    assert(apart(print,seen,60)>400,kind+': something was written');const off=apart(seen,got,60);assert(off<=45,`${kind}: ${off} dots of the PDF differ from the screen`)
    await done();await q.done();console.log(kind,'ok',off)
  }
  try{const bad=(await Promise.allSettled([trip('plain'),trip('locked',{lock:true}),trip('turned',{turned:true})])).filter(r=>r.reason);for(const r of bad)console.error(r.reason);if(bad.length)throw Error(bad.length+' failed');console.log('Passed exporting pages of a PDF')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
