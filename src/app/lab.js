// The laboratory: simulations beside the page, see ../labs/panel.js. It runs in the window that has the tabs, and what it
// writes goes to the half that is being used
import * as F from '../files.js'
import {clean as cleanLab} from '../labs/cards.js'
import {labs} from '../labs/panel.js'
import {curves} from '../math.js'
import {still as calm} from '../motion.js'
import {bounds,textObj} from '../render.js'
import {pane} from '../split.js'
import {all,board,book,btn,clamp,clickPos,color,escape,ico,list,paper,pg,put,scale,seat,stage,update,view} from './state.js'
import {close,popup,toast} from './panels.js'
import {bring} from './leaves.js'
import {halves,sorry} from './pair.js'
import {place} from './books.js'
import {float,simple} from './simple.js'
import {shelfEl} from './library.js'
import {reader} from './reading.js'
import {job} from './opening.js'
// What is put in lies below what is already in the middle of the view, not over it
function freeSpot(w,h){
  if(clickPos)return
  const b=paper.getBoundingClientRect(),s=stage.getBoundingClientRect(),dx=board()?view.x:0,dy=board()?view.y:0,k=board()?1/scale:1;w*=k;h*=k
  let x=(s.left+s.width/2-b.left)/scale+dx,y=(s.top+s.height*.43-b.top)/scale+dy;if(!board()){x=clamp(x,w/2+6,pg().w-w/2-6);y=clamp(y,h/2+6,pg().h-h/2-6)}
  const from=y,boxes=list().map(bounds)
  for(let i=0;i<60;i++){
    const hit=boxes.find(o=>o.x<x+w/2&&o.x+o.w>x-w/2&&o.y<y+h/2+8&&o.y+o.h>y-h/2-8);if(!hit)break
    y=hit.y+hit.h+h/2+12*k
  }
  if(!board()&&y+h/2>pg().h-6)y=from
  put.clickPos=[x-dx,y-dy]
}
export async function putLab(w,sure=()=>{}){
  if(reader.only)throw Error('PDF này chỉ để đọc. Nhấn Viết lên PDF trước khi chèn')
  await bring(pg())
  if(w.image){
    const img=F.add(new Blob([w.image],{type:'image/png'})),im=await F.load(img),k=Math.min(600/im.width,pg().h*.42/im.height,w.scale||1),card=cleanLab(w.card);sure()
    freeSpot(k*im.width,k*im.height);place({kind:'image',img,color,w:k*im.width,h:k*im.height,...card&&{lab:card}})
  }else if(w.tex){
    const o={kind:'formula',expr:w.tex,color,...await F.formulaImage(await F.formula(w.tex,color))};sure();freeSpot(o.w,o.h);place(o)
  }else if(w.graph){
    const {expr,x,y}=w.graph;curves(expr);sure();freeSpot(560,390)
    place({kind:'graph',expr,color,range:Math.max(...x.map(Math.abs)),xmin:x[0],xmax:x[1],...y&&{ymin:y[0],ymax:y[1]},details:false,w:560,h:390})
  }else if(w.text){const o=textObj(w.text,0,0,24,color,true);freeSpot(o.w,o.h);place(o)}
}
// Where the laboratory and the calculator put things: the half in use, whichever window it belongs to
export const into={
  where:()=>halves.active?{half:halves.id}:{id:book.id,page:pg()},
  same:t=>t.half?halves.active&&halves.id===t.half:!halves.active&&book.id===t.id&&pg()===t.page,
  put:async(w,sure,said)=>{if(halves.active){sure();halves.tell({put:w,said});return}await putLab(w,sure);toast(said,1600)},
  menu(at,html,act){popup(at,html);for(const b of all('#pop [data-l]'))b.onclick=()=>{close();act(b.dataset.l).catch(sorry)}}
}
export const lab=pane?{open:false,arrange(){},show(){}}:labs({btn,ico,update,toast,escape,job,calm,taken:()=>halves.on||!!book&&reader.active(),covered:()=>!shelfEl.hidden,
  laidOut(){if(simple()&&book&&seat)float.seat()},put:into})
