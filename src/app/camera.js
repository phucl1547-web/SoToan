// The infinite board: its camera, drawing it piece by piece, and the small map
import * as F from '../files.js'
import {miniMap} from '../minimap.js'
import {extent,footprint,meets,region,several,sheet,strips as shut} from '../render.js'
import {each,within} from '../runs.js'
import * as tape from '../tape.js'
import {$,base,blurry,board,book,busy,camTimer,cost,crisp,draft,fetching,gesture,hauling,leash,leaves,list,live,mod,movedAt,onPaper,paper,pending,pg,
  put,ratio,resting,rev,scale,selected,shown,slicing,stage,view,zoom} from './state.js'
import {sized} from './panels.js'
import {dirty} from './history.js'
import {aim,ctx,draw,idle,overlay,refine,setting,showing} from './canvas.js'
import {flags,flight} from './marks.js'
import {glows,seatGlow} from './writing.js'
import {land,leave,slide,sliding,stretch} from './slide.js'
export const farthest=.003
export const visible=()=>({x:view.x,y:view.y,w:live.width/ratio,h:live.height/ratio})
export function camera(x,y,z=zoom){
  put.movedAt=performance.now()
  put.zoom=put.scale=z;put.ratio=z*devicePixelRatio
  // Whole device pixels, so a moved picture stays exact
  put.view={x:Math.round(x*ratio)/ratio,y:Math.round(y*ratio)/ratio}
  sized((zoom<.1?String(+(zoom*100).toFixed(1)).replace('.',','):Math.round(zoom*100))+'%')
  put.pending||=requestAnimationFrame(travel);mini.move()
  clearTimeout(camTimer);put.camTimer=setTimeout(()=>{if(board()&&keepCamera())dirty(true,false)},900)
}
export function keepCamera(){
  const now=[view.x,view.y,zoom],moved=String(now)!==String(pg().cam)
  pg().cam=now;return moved
}
export const centre=b=>camera(b.x+b.w/2-stage.clientWidth/2/zoom,b.y+b.h/2-stage.clientHeight/2/zoom)
// Large pictures take the graphics card longer than this page can measure
export function pictured(){const a=visible();let n=0;each(pg(),a,o=>{if(o.img&&meets(o,a)){const im=F.img(o.img);if(im)n+=im.width*im.height}},true);return n>3e6}
// Draw a rectangle of the canvas, given in device pixels
export function paint(x,y,w,h){
  if(w<=0||h<=0)return
  const c=ctx(base);c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();aim(c)
  region(c,pg(),{x:view.x+x/ratio,y:view.y+y/ratio,w:w/ratio,h:h/ratio,ratio,scale},selected);c.restore()
}
const patch=o=>mend(footprint(o))
// Draw one area of a page again, at k pixels a unit: whole pixels, so that no seam is left
export function fix(c,p,k,a,skip=null){
  const x=Math.floor(a.x*k),y=Math.floor(a.y*k),w=Math.ceil((a.x+a.w)*k)-x,h=Math.ceil((a.y+a.h)*k)-y
  c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,w,h);c.clip();c.setTransform(k,0,0,k,0,0);sheet(c,p,skip,{x:x/k,y:y/k,w:w/k,h:h/k});c.restore()
}
export const slow=12,slice=5
export function piecewise(c,w,h,part,still,done){
  const id=++put.slicing,size=Math.max(256,Math.ceil(Math.sqrt(w*h/48))),todo=[];for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size)todo.push([x,y,Math.min(size,w-x),Math.min(size,h-y)])
  let spent=0
  const step=()=>{
    if(id!==slicing)return
    if(!still()){put.slicing++;return}
    const t=performance.now();do part(...todo.shift());while(todo.length&&performance.now()-t<slice)
    spent+=performance.now()-t
    if(todo.length)requestAnimationFrame(step);else{put.slicing++;put.cost=board()&&pictured()?Math.max(spent,slow):spent;done()}
  }
  requestAnimationFrame(step)
}
function sharpenView(){
  if(!board()||!blurry||cost<slow||selected||gesture&&gesture.type!=='pan')return draw()
  const w=base.width,h=base.height,at={...view,zoom},r=ratio,k=scale,p=pg(),was=rev
  put.draft||=document.createElement('canvas');if(draft.width!==w||draft.height!==h){draft.width=w;draft.height=h}
  const c=draft.getContext('2d')
  piecewise(c,w,h,(x,y,a,b)=>{
    c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x,y,a,b);c.clip();c.setTransform(r,0,0,r,-at.x*r,-at.y*r)
    region(c,p,{x:at.x+x/r,y:at.y+y/r,w:a/r,h:b/r,ratio:r,scale:k});c.restore()
  },()=>{
    if(blurry&&board()&&p===pg()&&rev===was&&!selected&&view.x===at.x&&view.y===at.y&&zoom===at.zoom&&base.width===w&&base.height===h)return true
    if(blurry&&board()){clearTimeout(crisp);put.crisp=setTimeout(sharpenView,90)}
  },()=>{
    leave();const b=base.getContext('2d');b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='copy';b.drawImage(draft,0,0);b.globalCompositeOperation='source-over'
    clearTimeout(crisp);clearTimeout(resting);put.blurry=false;put.shown=at;put.onPaper=showing();overlay();fetchView()
  })
}
// Draw one area of the paper again
export function mend(a){
  clearTimeout(resting);put.resting=setTimeout(refine,4000)
  if(!board())return fix(base.getContext('2d'),pg(),ratio,a,selected)
  settle()
  if(blurry){put.slicing++;clearTimeout(crisp);put.crisp=setTimeout(sharpenView,90);return}
  const x=Math.max(0,Math.floor((a.x-view.x)*ratio)),y=Math.max(0,Math.floor((a.y-view.y)*ratio))
  paint(x,y,Math.min(base.width,Math.ceil((a.x+a.w-view.x)*ratio))-x,Math.min(base.height,Math.ceil((a.y+a.h-view.y)*ratio))-y)
}
// The picture of the board is where the camera is, and can be drawn on
export function settle(){if(pending)travel();land()}
// After the camera moved: shift the picture and draw only the strips that came into view
export function travel(){
  cancelAnimationFrame(pending);put.pending=0
  const W=base.width,H=base.height
  if(!board()||!shown||!W||!H)return
  for(const q of glows)seatGlow(q)
  flags();tape.glue(paper,view.x,view.y,scale)
  const k=zoom/shown.zoom,dx=Math.round((shown.x-view.x)*ratio),dy=Math.round((shown.y-view.y)*ratio)
  if(k===1&&!blurry&&onPaper&&idle()){
    if(slide(dx,dy)){clearTimeout(resting);put.resting=setTimeout(refine,4000);overlay();return void fetchView()}
    leave();put.shown=null;return draw()
  }
  // While zooming over a lot of ink, stretch the last picture and redraw it once the fingers rest
  if((blurry||k!==1&&cost>=8)&&idle()&&dx<W&&dy<H&&dx+W*k>0&&dy+H*k>0){
    stretch(dx,dy,k);put.blurry=true;put.onPaper=null;clearTimeout(crisp);put.crisp=setTimeout(sharpenView,90);return overlay()
  }
  if(sliding()){land();return travel()}
  const near=Math.abs(dx)<W&&Math.abs(dy)<H
  if(k===1?!near:cost<8){put.shown=null;return draw()}
  const c=base.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy'
  c.drawImage(base,dx,dy,W*k,H*k);c.globalCompositeOperation='source-over'
  put.shown={...view,zoom}
  if(k===1){
    paint(dx>0?0:W+dx,0,Math.abs(dx),H);paint(0,dy>0?0:H+dy,W,Math.abs(dy))
    if(onPaper)onPaper.key=setting(pg())
    clearTimeout(resting);put.resting=setTimeout(refine,4000)
  }else{put.blurry=true;put.onPaper=null}
  if(blurry){clearTimeout(crisp);put.crisp=setTimeout(sharpenView,90)}
  overlay();if(!blurry)fetchView()
}
// Decode the pictures in view, one at a time and no larger than shown, and let go of the others
export async function fetchView(){
  if(fetching)return
  put.fetching=true
  try{
    while(board()){
      const a=visible(),near=within(pg(),a,true).filter(o=>o.img&&meets(o,a)),size=o=>2**Math.ceil(Math.log2(Math.max(64,o.w*ratio)))
      F.pin([{objs:near}]);if(!busy)F.trim(120e6)
      const o=near.find(o=>!F.sharp(o.img,size(o)))
      if(!o)break
      // One that can be shown already gets sharper once the view rests
      if(F.img(o.img)&&performance.now()-movedAt<160){setTimeout(fetchView,170);break}
      await F.load(o.img,size(o))
      if(board()&&list().includes(o)){patch(o);if(selected&&!gesture)overlay()}
    }
  }catch(e){console.error(e)}finally{put.fetching=false}
}
export function overview(){const {x,y,z}=allOf();camera(x,y,z)}
// From where, and how large, everything on the board can be seen
export function allOf(){
  if(!list().length)return {x:0,y:0,z:1}
  const W=stage.clientWidth,H=stage.clientHeight,round=(b,z)=>({x:b.x+b.w/2-W/2/z,y:b.y+b.h/2-H/2/z,z})
  const a=extent(pg(),0)
  const z=Math.min((W-50)/a.w,(H-150)/a.h)
  // Too far apart to show at once: go to what was added last
  if(z<farthest)return round(list().at(-1),1)
  // A little higher than the middle, clear of the toolbar
  const k=Math.min(1,z);return round({...a,y:a.y+30/k},k)
}
// The small map in the corner, see minimap.js
const leafBox=p=>leaves[book.pages.indexOf(p)]?.el.getBoundingClientRect()
export const mini=miniMap($('#mini'),{
  page:()=>book?pg():null,extent:p=>extent(p,0),calm:()=>!gesture&&!busy&&performance.now()-movedAt>200,
  visible(p){
    if(p.board)return board()?{x:view.x,y:view.y,w:stage.clientWidth/zoom,h:stage.clientHeight/zoom}:null
    const l=leafBox(p),s=stage.getBoundingClientRect();if(!l?.width)return null
    const k=l.width/p.w,x=Math.max(0,s.left-l.left)/k,y=Math.max(0,s.top-l.top)/k
    return {x,y,w:Math.max(0,Math.min(p.w,(s.left+stage.clientWidth-l.left)/k)-x),h:Math.max(0,Math.min(p.h,(s.top+stage.clientHeight-l.top)/k)-y)}
  },
  // So small, ink in its own width would fade away: what counts here is where the lines run and where they end
  paint(c,p,a,k){
    const far={...a,ratio:k*.6,scale:3*k}
    if(p.board)region(c,{...p,paper:'white'},far);else{sheet(c,{...p,objs:[]});several(c,p.objs.filter(o=>o.kind!=='tape'),far)}
    shut(c,p,true)
  },
  go(p,x,y){
    if(gesture||busy)return
    put.glide=0;flight.now=null
    if(p.board)return haulTo(x-stage.clientWidth/2/zoom,y-stage.clientHeight/2/zoom)
    const l=leafBox(p),s=stage.getBoundingClientRect(),k=l.width/p.w
    haulTo(stage.scrollLeft+l.left+x*k-s.left-stage.clientWidth/2,stage.scrollTop+l.top+y*k-s.top-stage.clientHeight/2)
  },
  // The paper still scrolls and zooms with the pointer over the map
  wheel(e){e.preventDefault();if(mod(e)||board())stage.dispatchEvent(new WheelEvent('wheel',e));else stage.scrollBy(upright()?0:e.deltaX,e.deltaY)}
})
export function haulTo(x,y){if(!hauling)requestAnimationFrame(arrive);put.hauling=[x,y]}
export function arrive(){
  if(!hauling)return
  let [x,y]=hauling;put.hauling=null;if(upright())x=board()?view.x:stage.scrollLeft
  if(board()){camera(x,y);travel()}else stage.scrollTo(x,y)
}
// Is the paper in the hand at the moment?
export const inHand=()=>gesture?.type==='pan'||leash?.x!=null
// Move the view by a distance on the screen
// Locked, the paper only goes up and down, whatever moves it. Enlarging it still works round any spot
export const upright=()=>!!book?.upright
export function scrollView(dx,dy){if(upright())dx=0;if(board())camera(view.x+dx/scale,view.y+dy/scale);else stage.scrollBy(dx,dy)}
// Pages lie one below the other. Each has a leaf; the one being edited holds #paper (the seat), the
// others near the view show a still picture, and those far away hold nothing.
// Small enough for several upright pages at once
export const leastPage=.1
