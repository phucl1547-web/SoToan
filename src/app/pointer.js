// Pen, mouse and touch on the paper: down, move, up
import {ends} from '../figures.js'
import * as F from '../files.js'
import {mesh,movePoint} from '../geo.js'
import {bounds,object,parts,several,spill,transform,turn} from '../render.js'
import {slide,slider} from '../sketch.js'
import {knock,pat} from '../sound.js'
import {pane} from '../split.js'
import {active,stabilizer} from '../stabilizer.js'
import {blurry,board,book,borrowed,broad,busy,clamp,construction,doomed,figure,gesture,glide,holding,hovering,idx,inks,lastPen,lead,leadSize,leaves,
  lineStyle,list,merging,mode,nibSize,paper,penOnly,pg,pinch,put,ratio,rotate,rubber,scale,seat,selected,silky,size,sound,stage,steady,
  strength,style,tinted,view,volume,zoom} from './state.js'
import {close,hint,toast} from './panels.js'
import {changed,dirty} from './history.js'
import {draw,handlesOf,mark,overlay,press,roomy,stripAt,strips,unroll} from './canvas.js'
import {arrive,haulTo,scrollView,settle} from './camera.js'
import {activate,bring,extendAtEnd,leafAt,magnify,pageWidth,resize,thumb} from './leaves.js'
import {halves} from './pair.js'
import {editable} from './books.js'
import {cursor,gripped,setMode} from './tool.js'
import {flight} from './marks.js'
import {pickVertex} from './constructing.js'
import {brush,felt,firmness,land,lay,pressureVal,seatGlow,steadyGlows,touches,voice,write,xy,moisten} from './writing.js'
import {wetStart} from './wet.js'
import {beginSpace,previewSpace} from './spacing-gesture.js'
import {endGesture,ponder,reached,stretch,wheel} from './selecting.js'
import {pressed} from './auto-beautify.js'
import {allowed,along,erase,hover,repair,under} from './erasing.js'
import {restHand} from './hand.js'
function picture(o){
  const b=bounds(o),m=6+Math.max(...parts(o).map(spill)),fine=Math.min(ratio,4096/(Math.max(b.w,b.h)+2*m)),el=F.canvas((b.w+2*m)*fine,(b.h+2*m)*fine),c=el.getContext('2d')
  el.fine=fine;c.loose=true;c.scale(fine,fine);c.translate(m-b.x,m-b.y)
  if(o.kind==='group'&&board())several(c,o.items,{x:b.x-m,y:b.y-m,w:b.w+2*m,h:b.h+2*m,ratio:fine,scale:scale*fine/ratio});else object(c,o)
  el.margin=m;return el
}
function pinchState(){
  const [[x,y],[a,b]]=Array.from(touches.values())
  return {dist:Math.hypot(x-a,y-b)||1,cx:(x+a)/2,cy:(y+b)/2}
}
// Which part of the selection is at (x,y), if any
function grip(x,y){
  const b=selected&&bounds(selected);let type='',vertex=-1
  if(!b)return {type,vertex}
  if(selected.kind==='geo'&&!selected.round&&selected.pts.length>1&&roomy(selected)){
    vertex=mesh(selected).points.findIndex(v=>v&&Math.hypot(v[0]+b.x-x,v[1]+b.y-y)<Math.max(11,16/scale))
    if(vertex>=0&&(vertex<selected.pts.length||slider(selected,vertex))&&!rotate)type='point'
  }
  const [end,knob]=handlesOf(b)
  if(Math.hypot(x-knob[0],y-knob[1])<16/scale)return {type:'turn',vertex}
  const within=x>b.x-7&&y>b.y-7&&x<b.x+b.w+7&&y<b.y+b.h+7
  // On something small the handle would cover it all, so inside its frame a drag always moves it
  const small=Math.min(b.w,b.h)*scale<48&&x<b.x+b.w&&y<b.y+b.h
  if(Math.hypot(x-end[0],y-end[1])<18/scale&&!small)type='resize'
  else if(type!=='point'&&within)type=rotate&&selected.solid?'rotate':'move'
  return {type,vertex}
}
// Angles stick lightly to every 45°, but not to where the turn began, so small corrections are possible.
// Shift goes in steps of 15°.
function notch(a,was,steps){
  if(steps)return Math.round(a/(Math.PI/12))*Math.PI/12
  const near=Math.round(a/(Math.PI/4))*Math.PI/4
  return Math.abs(a-near)<.035&&Math.abs(near-was)>.05?near:a
}
// ---- Dragging from one page to another. The canvases end with their page, so what sticks out of it is shown by a
// picture that lies over all pages. The page that has the middle of it when it is let go gets it.
export function carry(g){
  const b=g.box??=bounds(g.original),[x,y]=xy(g.grab),r=paper.getBoundingClientRect(),place=(v,at)=>(v-at)/scale
  const top=place(leaves[0].el.getBoundingClientRect().top,r.top),end=place(leaves.at(-1).el.getBoundingClientRect().bottom,r.top),cy=b.y+b.h/2
  const dy=clamp(y-g.y,Math.min(0,top-cy),Math.max(0,end-cy)),leaf=leafAt(r.top+(cy+dy)*scale),q=leaf.el.getBoundingClientRect(),left=place(q.left,r.left)
  const dx=clamp(x-g.x,left+16-b.x-b.w,left+q.width/scale-b.x-16)
  g.dx=dx;g.dy=dy;transform(selected,g.original,dx,dy)
  if(leaf!==g.over){
    g.over?.el.classList.remove('aim');g.over=leaf;leaf.el.classList.toggle('aim',leaf!==seat)
    if(leaf.p.away)bring(leaf.p).catch(console.error)
  }
  const p=pg(),out=b.y+dy<-4||b.y+dy+b.h>p.h+4
  if(out&&!g.sheet){
    const pic=g.pic||picture(g.original),m=pic.margin,el=g.sheet=document.createElement('div'),pct=(v,all)=>v/all*100+'%'
    Object.assign(pic.style,{left:pct(4-m,b.w+8),top:pct(4-m,b.h+8),width:pct(b.w+2*m,b.w+8),height:pct(b.h+2*m,b.h+8)})
    el.className='lent';el.style.outlineColor=mark();el.append(pic)
  }
  if(out!==!!g.lent){
    g.lent=out;seat.el.classList.toggle('lending',out)
    if(out)seat.el.append(g.sheet);else g.sheet.remove()
  }
  if(out)seatGlow({el:g.sheet,x:b.x+dx-4,y:b.y+dy-4,w:b.w+8,h:b.h+8,p})
}
// Near the upper and lower edge the pages roll on, once the pointer has moved that way
function drift(g,last){
  requestAnimationFrame(t=>{
    if(gesture!==g)return
    const s=stage.getBoundingClientRect(),y=g.grab.clientY,edge=Math.min(80,s.height*.15),up=(s.top+edge-y)/edge,down=(y-s.bottom+edge)/edge
    if(up>0&&y<g.cy-12)stage.scrollTop-=Math.min(1,up)*1.1*Math.min(50,t-last);else if(down>0&&y>g.cy+12)stage.scrollTop+=Math.min(1,down)*1.1*Math.min(50,t-last)
    drift(g,t)
  })
}
export function drop(g){
  g.over.el.classList.remove('aim');g.sheet?.remove();g.sheet?.firstChild?.removeAttribute('style');seat.el.classList.remove('lending')
  const s=selected,b=bounds(s),to=g.over,p=to.p
  // Wholly on the page, unless it only sticks out a little or did so before
  const inside=(y,h,all,was)=>{const over=y+h-all;return h>all-12?y:y<-16&&!(was<=y)?6:over>16&&!(was+h-all>=over)?all-h-6:y}
  if(to===seat||p.away){
    if(to!==seat)toast('Trang này chưa mở xong. Hãy thử lại.')
    const y=inside(b.y,b.h,pg().h,g.box.y);if(y!==b.y)transform(s,g.original,g.dx,g.dy+y-b.y)
    changed();return
  }
  // The size stays; only what is too large for that page shrinks
  const r=paper.getBoundingClientRect(),q=to.el.getBoundingClientRect(),n=q.width/p.w,k=Math.min(1,(p.w-12)/b.w,(p.h-12)/b.h),w=b.w*k,h=b.h*k
  const x=clamp((r.left+(b.x+b.w/2)*scale-q.left)/n-w/2,16-w,p.w-16),y=clamp((r.top+(b.y+b.h/2)*scale-q.top)/n-h/2,6,p.h-h-6)
  const items=parts(s),gone=new Set(items),from=idx
  pg().objs=list().filter(o=>!gone.has(o));dirty();activate(to.i)
  transform(s,structuredClone(s),x-b.x,y-b.y,k,b.x,b.y,k)
  list().push(...items);setMode(mode,s);changed();thumb(from)
  toast('Đã chuyển sang trang '+(to.i+1),1600)
}

// What this module waits for
export function listen(){
  stage.onpointerdown=e=>{
    if(e.target.closest('button')||busy||e.button>0&&e.button!==2&&e.button!==5&&!(e.button===1&&board()))return
    // The room may have changed just now, as when the other half opens: the ink has to land where the pen is
    if(book&&seat&&!board()&&!gesture&&Math.abs(seat.el.offsetWidth-pageWidth(seat.p))>1)resize()
    const rolling=!!glide;close();put.glide=0;flight.now=null;arrive();if(borrowed)borrowed.used=true
    // A PDF opened as a tab can also share the desk with a notebook. Leave
    // ordinary paper writable and restore PDF annotation when the pair closes.
    const leaf=e.target.closest('.leaf')?.leaf,reference=(pane||halves.on)&&leaf?.p.bg
    if(e.pointerType==='pen'){
      put.lastPen=Date.now()
      if(gesture?.touch)endGesture(true)
      touches.clear();put.pinch=null
    }
    if(e.pointerType==='touch'){
      if(gesture&&!gesture.touch||Date.now()-lastPen<420)return
      touches.set(e.pointerId,[e.clientX,e.clientY]);stage.setPointerCapture(e.pointerId)
      if(mode==='space'&&!reference&&!gesture?.reference&&touches.size>=2){
        if(touches.size===2){
          const [a,b]=[...touches.values()],y=(a[1]+b[1])/2,leaf=leafAt(y)
          endGesture(true);activate(leaf.i)
          beginSpace({touch:true,id:e.pointerId,pair:[...touches.keys()],span:Math.abs(a[1]-b[1]),y:(y-paper.getBoundingClientRect().top)/scale})
        }
        return
      }
      if(touches.size>=2){endGesture(true);put.pinch=pinchState();return}
    }
    if(gesture)return
    pressed();stage.setPointerCapture(e.pointerId)
    const touch=e.pointerType==='touch',free=board()
    if(reference||mode==='pan'||(touch&&penOnly&&mode!=='space')||!leaf&&!free||e.button===1){
      put.gesture={id:e.pointerId,touch,reference:!!reference,type:'pan',reach:0,leaf,at:e.timeStamp,tap:e.button===0&&!rolling&&!reference,sideways:zoom>1,cx:e.clientX,cy:e.clientY,sx:free?view.x:stage.scrollLeft,sy:free?view.y:stage.scrollTop,path:[[e.clientY,e.timeStamp,e.clientX]]}
      if(!touch&&mode==='pan')restHand('press',e.clientX,e.clientY)
      return
    }
    const had=!!selected
    if(!free){activate(leaf.i);if(pg().away)return}
    else if(blurry)draw()
    else settle()
    const [x,y]=xy(e),g={id:e.pointerId,touch,x,y,cx:e.clientX,cy:e.clientY,at:e.timeStamp,reach:0}
    if(mode==='space'&&!free&&e.button===0)return beginSpace(g)
    const on=mode!=='select'&&e.button===0&&stripAt(x,y,touch?18:12,mode==='tape')
    if(mode==='tape'&&e.button===0||on&&mode==='erase')return press(g,on)
    if(mode==='erase'||e.button===2||e.button===5){
      if(selected)setMode(holding())
      put.gesture={...g,type:'erase',pointer:e.pointerType};put.doomed=null;if(felt())pat(volume/100)
      if(rubber!=='whole'&&list().findLast(o=>allowed(o)&&under(o,x,y))?.fill)toast('Hình tô đặc chỉ xóa được bằng Cả nét')
      erase(gesture,x,y);repair(gesture);overlay();return
    }
    if(mode==='select'||selected){
      const {type,vertex}=grip(x,y)
      if(construction)return pickVertex(vertex)
      if(type==='turn'){const b=bounds(selected);put.gesture={...g,type,pivot:[b.x+b.w/2,b.y+b.h/2],original:selected};return}
      if(selected&&!type)setMode(mode)
      if(type||mode==='select'){put.gesture={...g,type:type||'lasso',vertex,original:selected,loop:[[x,y]]};return}
    }
    g.fresh=had
    if(on&&mode!=='laser')return press(g,on)
    const laser=mode==='laser',high=mode==='marker'
    if(mode==='line'&&!(figure in ends)){put.gesture={...g,type:'figure',obj:null};ponder(gesture);overlay();return}
    if(laser)steadyGlows(true)
    const obj={kind:'stroke',color:laser?'#fb354b':tinted(),size:laser?5:high?broad:mode==='fountain'?nibSize:mode==='pencil'?leadSize:size,marker:high,line:mode==='line',smooth:silky&&mode!=='line',pts:[[x,y,pressureVal(e)]]}
    if(obj.smooth)obj.crisp=true
    if(high&&merging)obj.merge=true
    if(laser){obj.bare=true;obj.rim='#ff9fb0'}
    if(mode==='fountain')obj.nib=true
    if(mode==='pencil'){obj.lead=lead/100;obj.even=true}
    const dash=laser||high||obj.nib||mode==='pencil'?'solid':obj.line?lineStyle:style
    if(dash!=='solid')obj.dash=dash
    if(obj.line&&ends[figure])obj.tip=ends[figure]
    put.gesture={...g,type:'ink',laser,obj,raw:obj.pts.slice(),pen:obj.pts[0],done:0,run:[0],trace:[[x,y,e.timeStamp]],late:[],painted:0,
      stab:obj.smooth&&active(steady)?stabilizer(steady,scale,...obj.pts[0],e.timeStamp):null,
      filter:{scale,level:strength,times:[e.timeStamp]}}
    if(!laser){ponder(gesture);if(sound&&voice()==='chalk')knock(firmness(e),volume/100)}
    if(obj.line){obj.pts[0]=[...land(gesture,x,y,null),1];lay(gesture)}
    else{overlay();wetStart();moisten(obj)}
  }
  stage.oncontextmenu=e=>e.preventDefault()
  stage.onpointermove=e=>{
    if(e.pointerType==='touch'&&touches.has(e.pointerId)){
      touches.set(e.pointerId,[e.clientX,e.clientY])
      if(gesture?.pair){
        const [a,b]=gesture.pair.map(id=>touches.get(id))
        if(a&&b)previewSpace(gesture,(Math.abs(a[1]-b[1])-gesture.span)/scale)
        return
      }
      if(pinch&&touches.size>=2){
        const next=pinchState()
        magnify(zoom*next.dist/pinch.dist,pinch.cx,pinch.cy);scrollView(pinch.cx-next.cx,pinch.cy-next.cy);put.pinch=next;return
      }
    }
    const g=gesture
    if(!g&&!selected&&strips.length&&mode!=='select'&&e.pointerType!=='touch'){
      const on=stripAt(...xy(e),12,mode==='tape'||mode==='pan'||mode==='laser')
      if(!on!==(gripped!=='strip'))cursor(on?'strip':'')
      if(on){cancelAnimationFrame(hovering);if(doomed){put.doomed=null;overlay()}return}
    }
    if(!g&&mode==='erase'&&rubber==='trim'&&e.pointerType!=='touch')return hover(e)
    if(!g&&selected&&inks(mode)&&e.pointerType!=='touch'){const {type}=grip(...xy(e));if(type!==gripped)cursor(type);return}
    if(!g||e.pointerId!==g.id)return
    if(g.type==='dial')return wheel.move(e.clientX,e.clientY)
    reached(g,e)
    if(g.type==='ink'){
      // Samples received via pointerrawupdate must not be drawn twice.
      if(!g.early){
        const all=e.getCoalescedEvents?.()||[]
        write(g,e,all.length?all:[e])
      }else if(g.late.length)write(g,e,g.late)
      return
    }
    let [x,y]=xy(e),dx=x-g.x,dy=y-g.y
    if(g.type==='space')return previewSpace(g,dy)
    if(g.type==='pan'){
      // A finger that goes up or down never does so quite straight. Pages follow it sideways only once it means to
      if(g.touch&&!board()&&!g.sideways){const u=e.clientX-g.cx;if(Math.abs(u)>12&&Math.abs(u)>Math.abs(e.clientY-g.cy)*.6){g.sideways=true;g.cx=e.clientX}}
      const k=board()?scale:1;haulTo(g.sx+(g.touch&&!board()&&!g.sideways?0:g.cx-e.clientX)/k,g.sy+(g.cy-e.clientY)/k)
      if(!board()&&g.cy-e.clientY>12&&e.clientY<g.path.at(-1)[0])extendAtEnd(g)
      g.path.push([e.clientY,e.timeStamp,e.clientX]);if(g.path.length>12)g.path.shift()
      return
    }
    if(g.type==='erase'){
      if(rubber==='whole'){
        const n=Math.min(80,Math.ceil(Math.hypot(dx,dy)/8))
        // On the way only what lies near is looked at, anew after something is gone
        for(let i=1;i<=n;i++){g.near||=along([g.x,g.y],[x,y],12/scale+1);erase(g,g.x+dx*i/n,g.y+dy*i/n)}
        g.x=x;g.y=y;g.near=null;brush(g,e);repair(g);return
      }
      const all=e.getCoalescedEvents?.()||[]
      for(const ev of all.length?all:[e]){const [u,v]=xy(ev);erase(g,u,v);g.x=u;g.y=v}
      brush(g,e);repair(g)
      if(g.pointer!=='mouse')overlay()
      return
    }
    if(g.type==='figure')return stretch(g,x,y,e.shiftKey)
    if(g.type==='cover'){if(g.draws)unroll(g,x,y);return}
    if(g.type==='lasso'){
      const all=e.getCoalescedEvents?.()||[]
      for(const ev of all.length?all:[e]){
        const p=xy(ev),q=g.loop.at(-1)
        if(Math.hypot(p[0]-q[0],p[1]-q[1])*scale>2)g.loop.push(p)
      }
      overlay();return
    }
    if(!g.mutated){
      if(Math.hypot(dx,dy)*scale<(g.type==='move'?4:2))return
      editable();g.mutated=true
      // Lines keep their width while a group grows, which a scaled picture cannot show; only huge groups use one
      if(selected.kind==='group'&&(g.type!=='resize'||selected.items.reduce((n,o)=>n+(o.q?o.q.length/3:o.pts?.length||0),0)>12000))g.pic=picture(selected)
    }
    const orig=g.original,s=selected
    if(g.type==='turn'){
      const [u,v]=g.pivot,was=orig.angle||0
      g.turn=notch(Math.atan2(y-v,x-u)-Math.atan2(g.y-v,g.x-u)+was,was,e.shiftKey)-was
      if(!g.pic)turn(s,orig,g.turn,u,v)
      hint('Xoay '+Math.round(Math.atan2(Math.sin(g.turn+was),Math.cos(g.turn+was))*180/Math.PI)+'°')
    }else if(g.type==='point'){
      delete s.raw
      if(g.vertex>=s.pts.length)slide(s,g.vertex,x,y)
      else{s.pts[g.vertex]=orig.pts[g.vertex].slice();movePoint(s,g.vertex,dx,dy,e.shiftKey)}
    }else if(g.type==='rotate'){
      delete s.raw;s.yaw=orig.yaw+dx*.013;s.pitch=clamp(orig.pitch+dy*.012,-1.56,1.56)
    }else if(g.type==='resize'&&s.kind==='tape'&&!s.angle){
      // Only the size of a strip matters, not its proportions
      s.w=Math.max(20/scale,orig.w+dx);s.h=Math.max(12/scale,orig.h+dy);if(!board()){s.w=Math.min(s.w,pg().w-s.x);s.h=Math.min(s.h,pg().h-s.y)}
    }else if(g.type==='resize'){
      const b=bounds(orig),k=clamp(1+(dx*b.w+dy*b.h)/(b.w**2+b.h**2),Math.min(1,32/Math.max(b.w,b.h)),board()?60:Math.min(pg().w/b.w,pg().h/b.h))
      transform(s,orig,0,0,k,b.x,b.y)
    }else if(board())transform(s,orig,dx,dy)
    else{
      if(!g.grab)requestAnimationFrame(t=>drift(g,t))
      g.grab={clientX:e.clientX,clientY:e.clientY};carry(g)
    }
    overlay()
  }
}
