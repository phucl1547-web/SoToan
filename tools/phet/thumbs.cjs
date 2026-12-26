// Small pictures for the list, app/labs/thumbs.js, made from the first screens that check.cjs photographed:
//   node tools/phet/thumbs.cjs <results of check.cjs> <folder with the packs>
const {chromium}=require('playwright'),fs=require('fs'),{join}=require('path'),[,,from,to]=process.argv,parts=JSON.parse(fs.readFileSync(join(__dirname,'../../labs/parts.json'),'utf8'))
;(async()=>{
  const files=fs.readdirSync(from).filter(f=>f.endsWith('-1-pic.png')).map(f=>[f.slice(0,-10),f]),out={},b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage()
  // Those that are one screen of another show that screen
  for(const [slug,{of,screen}] of Object.entries(parts))if(fs.existsSync(join(from,`${of}-${screen}-pic.png`)))files.push([slug,`${of}-${screen}-pic.png`])
  for(let i=0;i<files.length;i+=8)await Promise.all(files.slice(i,i+8).map(async([slug,f])=>{
    out[slug]=await p.evaluate(async src=>{
      const im=new Image;im.src=src;await im.decode();const w=264,h=176,k=Math.max(w/im.width,h/im.height),c=new OffscreenCanvas(w,h),d=c.getContext('2d')
      d.imageSmoothingQuality='high';d.fillStyle='#fff';d.fillRect(0,0,w,h)
      // In steps, or thin lines vanish
      let from=im,fw=im.width,fh=im.height;while(fw>2*im.width*k){const s=new OffscreenCanvas(fw>>1,fh>>1),q=s.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(from,0,0,s.width,s.height);from=s;fw=s.width;fh=s.height}
      d.drawImage(from,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k)
      const bytes=new Uint8Array(await (await c.convertToBlob({type:'image/webp',quality:.72})).arrayBuffer());let t='';for(const x of bytes)t+=String.fromCharCode(x);return 'data:image/webp;base64,'+btoa(t)
    },'data:image/png;base64,'+fs.readFileSync(join(from,f)).toString('base64'))
  }))
  await b.close();const text=`labThumbs(${JSON.stringify(out)})\n`;fs.writeFileSync(join(to,'thumbs.js'),text);console.log(Object.keys(out).length+' ảnh, '+(text.length/1024).toFixed(0)+' KB')
})().catch(e=>{console.error(e);process.exit(1)})
