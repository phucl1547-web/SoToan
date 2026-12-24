// Handwriting to typed text. The Mac app reads the words with what macOS has built in, see chromium/readtext.swift; nowhere
// else is there anything to read with, and nothing is offered there. Nothing of this runs before it is asked for.
import {parts,bounds,renderArea,textObj} from './render.js'
import {canvas} from './files.js'
import {pack,points} from './pack.js'
export const reads=()=>!!globalThis.sotoanMac?.readText
const written=q=>q.kind==='stroke'&&!q.marker
export const readable=o=>parts(o).some(q=>written(q)||q.img)
const middle=a=>a.length?a.sort((x,y)=>x-y)[a.length>>1]:0
const board=items=>{const l=items.map(bounds),x=Math.min(...l.map(b=>b.x)),y=Math.min(...l.map(b=>b.y));return {x,y,w:Math.max(...l.map(b=>b.x+b.w))-x,h:Math.max(...l.map(b=>b.y+b.h))-y}}
// Words that lie at the same height are one line, from left to right
export function rows(found){
  const out=[]
  for(const f of [...found].sort((a,b)=>a.y+a.h/2-b.y-b.h/2)){
    const r=out.at(-1),m=f.y+f.h/2;if(r&&m<r.y+r.h*.75&&m>r.y+r.h*.25)r.all.push(f);else out.push({y:f.y,h:f.h,all:[f]})
  }
  return out.map(r=>r.all.sort((a,b)=>a.x-b.x)).map(all=>({text:all.map(f=>f.text.trim()).join(' '),h:Math.max(...all.map(f=>f.h)),w:Math.max(...all.map(f=>f.x+f.w))-all[0].x}))
}
async function lookAt(picture){
  const png=await new Promise((ok,no)=>picture.toBlob(b=>b?ok(b):no(Error('Không tạo được ảnh'))))
  const r=await globalThis.sotoanMac.readText(await png.arrayBuffer());if(r.error)throw Error(r.error)
  const lines=rows(r.lines);return {lines,text:lines.map(l=>l.text).join('\n')}
}
// How large typed text must be to be as wide as the lines in the picture, unless its letters would become much taller
const sizeOf=(text,lines,scale)=>Math.min(100*Math.max(...lines.map(l=>l.w))/scale/textObj(text,0,0,100).w,1.1*middle(lines.map(l=>l.h))/scale)
// A piece of a PDF page. One of its pixels would be `k` units large on the paper
export async function readPiece(piece,k){
  const s=Math.min(2,Math.max(1,1600/piece.width)),picture=canvas(piece.width*s,piece.height*s),c=picture.getContext('2d')
  c.imageSmoothingQuality='high';c.drawImage(piece,0,0,picture.width,picture.height)
  const {lines,text}=await lookAt(picture);return text.trim()?{text,size:sizeOf(text,lines,s/k),picture}:null
}
// The strokes are what the text takes the place of. A picture is read too, but stays, with the text below it
export async function readWriting(o){
  const ink=parts(o).filter(written),items=ink.length?ink:parts(o).filter(q=>q.img),a=board(items)
  const tall=ink.length?middle(ink.map(q=>bounds(q).h).filter(h=>h>a.h*.02)):0,pad=Math.max(tall*.6,Math.max(a.w,a.h)*.03)
  // Letters some 70 pixels high are read best. More only takes longer
  const area={x:a.x-pad,y:a.y-pad,w:a.w+2*pad,h:a.h+2*pad},scale=Math.min(2800/Math.max(area.w,area.h),tall?70/tall:Infinity)
  // Black on white, whatever the colour and the paper. Ink on a page has no frame of its own as that on a board has, and
  // without one it would be taken for being out of sight
  const picture=await renderArea({objs:items.map(q=>q.img?q:pack({...q,q:undefined,pts:points(q),color:'#000000'}))},area,scale)
  const {lines,text}=await lookAt(picture);if(!text.trim())return null
  const size=sizeOf(text,lines,scale)
  return {text,size,picture,ink,x:a.x,y:ink.length?a.y:a.y+a.h+size*.4,color:ink[0]?.color}
}
