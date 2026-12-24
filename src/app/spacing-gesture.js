// Making room between two lines
import * as F from '../files.js'
import {bounds,object,sheet,spacing,transform} from '../render.js'
import {applyGap,gapAt} from '../spacing.js'
import * as tape from '../tape.js'
import {base,book,gesture,idx,list,live,pg,put,ratio,scale,seat,writer} from './state.js'
import {hint,toast} from './panels.js'
import {dirty,record} from './history.js'
import {ctx,draw,mark} from './canvas.js'
import {show} from './leaves.js'
import {setMode} from './tool.js'
export const spinHint='Kéo để xoay khối. Chạm Xoay lần nữa để di chuyển.'
// Cache the ink once per drag and move that transparent layer over the original paper.
// The model changes only on pointerup, so Escape, palm rejection and capture loss are safe.
export function beginSpace(g){
  const gap=gapAt(pg(),g.y,bounds)
  if(!gap)return toast('Đặt bút phía trên phần ghi chú cần dời')
  const ink=F.canvas(base.width,base.height),c=ink.getContext('2d')
  c.loose=true;c.scale(ratio,ratio)
  for(const o of list())if(gap.below.has(o))object(c,o)
  put.gesture={...g,gap,ink,type:'space',page:pg()}
  sheet(ctx(base),pg(),{kind:'group',items:[...gap.below]});put.whole=put.onPaper=null;tape.lay(seat.el,pg(),[...gap.below])
  previewSpace(gesture,0)
}
export function previewSpace(g,distance){
  const {cut,plan}=g.gap,p=g.page,next=g.plan=plan(distance)
  const c=ctx(live),end=cut+next.dy
  c.clearRect(0,0,p.w,p.h)
  c.save()
  if(next.overflow){
    c.beginPath();c.rect(0,0,p.w,next.breakAt+next.dy);c.clip()
  }
  c.drawImage(g.ink,0,next.dy,p.w,p.h);c.restore()
  c.save();c.fillStyle=next.dy<0?'#f3992c28':'#0c8e7e20';c.fillRect(0,cut,p.w,next.dy)
  c.lineWidth=1.6/scale;c.strokeStyle=mark();c.setLineDash([7/scale,5/scale])
  for(const y of [cut,end]){c.beginPath();c.moveTo(0,y);c.lineTo(p.w,y);c.stroke();c.setLineDash([])}
  c.restore()
  const rows=Math.round(Math.abs(next.dy)/spacing(p)*10)/10
  hint(next.oversize?'Khối quá cao để chuyển trang':(next.dy<0?'Thu ':'Chèn ')+rows+' dòng'+(next.overflow?' · Phần dư sẽ sang trang sau':''))
}
export function finishSpace(g,cancel){
  g.ink.width=0;hint('')
  if(cancel||g.page!==pg()||!g.ended||Math.abs(g.plan.dy)*scale<3)return draw()
  const made=applyGap(pg(),g.gap,g.plan,transform),next=book.pages[idx+1]
  const reuse=made.length>1&&next&&!next.away&&!next.bg&&!next.objs.length&&next.slide===pg().slide&&next.w===pg().w&&next.h===pg().h
  if(reuse)made[1]={...next,objs:made[1].objs}
  if(made.length>1&&!reuse&&book.pages.length>=800){draw();return toast('Sổ đã đủ 800 trang. Hãy thu bớt khoảng trống.')}
  record();book.pages.splice(idx,reuse?2:1,...made)
  show(idx,false);dirty();setMode(writer)
  if(made.length>1)toast('Đã chuyển phần dư sang trang '+(idx+2),3800,true)
}
