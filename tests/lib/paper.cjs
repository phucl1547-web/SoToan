// A PDF with a table of contents, links inside it and to the outside, and a word to look for on page 21
const {PDFDocument,PDFName,PDFString,PDFNumber,StandardFonts}=require('pdf-lib')
async function paper(n=30){
  const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica),c=d.context,pages=[];for(let i=0;i<n;i++){const g=d.addPage([595,842]);pages.push(g);g.drawText('Page '+(i+1)+(i===20?' lemma':''),{x:60,y:760,size:24,font})}
  const dest=(i,y)=>c.obj([pages[i].ref,PDFName.of('XYZ'),null,y,null]),link=(rect,more)=>c.register(c.obj({Type:'Annot',Subtype:'Link',Rect:rect,Border:[0,0,0],...more}))
  pages[0].node.set(PDFName.of('Annots'),c.obj([link([60,600,260,640],{Dest:dest(Math.min(11,n-1),421)}),link([60,500,260,540],{A:c.obj({S:'URI',URI:PDFString.of('https://example.com/a')})})]))
  const root=c.nextRef(),refs=[0,1,2].map(()=>c.nextRef()),sub=c.nextRef(),names=['Mo dau','Chuong 1','Phu luc'],to=[0,9,24].map(i=>Math.min(i,n-1))
  refs.forEach((r,i)=>c.assign(r,c.obj({Title:PDFString.of(names[i]),Parent:root,Dest:dest(to[i],842),...i?{Prev:refs[i-1]}:{},...i<2?{Next:refs[i+1]}:{},...i===1?{First:sub,Last:sub,Count:PDFNumber.of(1)}:{}})))
  c.assign(sub,c.obj({Title:PDFString.of('Muc 1.1'),Parent:refs[1],Dest:dest(Math.min(14,n-1),842)}));c.assign(root,c.obj({Type:'Outlines',First:refs[0],Last:refs[2],Count:PDFNumber.of(4)}));d.catalog.set(PDFName.of('Outlines'),root)
  return Buffer.from(await d.save())
}
module.exports={paper}
