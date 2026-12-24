
// Only in test builds, where panes.test.cjs puts it beside the modules of src/app. It puts a PDF, a notebook or a board in each half, works in one half with real input and
// checks that it does what it should there and nothing in the other. Every check is recorded; none stops the run.
import * as F from '../files.js'
import {blank,bounds} from '../render.js'
import {pane} from '../split.js'
import {$,all,base,board,book,borrowed,busy,gesture,idx,leash,leaves,list,mode,paper,pg,put,rev,saved,scale,scratch,selected,size,stage,style,
  tabs,turning,view,zoom} from './state.js'
import {draw} from './canvas.js'
import {centreAcross} from './leaves.js'
import {beside,halves,pushed} from './pair.js'
import {fresh,goTab,switchBook} from './books.js'
import {letGo,savePen,setMode} from './tool.js'
import {simple} from './simple.js'
import {attach,reader} from './reading.js'
import {command} from './commands.js'
import {weigh} from './writing.js'
import {endGesture} from './selecting.js'
{
const drive=c=>window.qaDrive(c)
const kindOf=()=>board()?'board':pg().bg?'pdf':'notebook'
window.qa={
  ready:()=>!!book&&!busy&&!turning&&!gesture&&rev===saved,
  state(){const s=stage.getBoundingClientRect();return {kind:kindOf(),id:book.id,zoom,scale,room:[s.left,s.top,s.width,s.height].map(Math.round),pos:board()?[view.x,view.y]:[stage.scrollLeft,stage.scrollTop],n:book.pages.reduce((n,p)=>n+p.objs.length,0),mode,picked:!!selected,window:[visualViewport.scale,devicePixelRatio]}},
  // What is at a point: on a board its place there, on pages the page and the place on it in parts of its width
  at(x,y){
    if(board()){const r=stage.getBoundingClientRect();return [0,view.x+(x-r.left)/scale,view.y+(y-r.top)/scale,scale]}
    let best=null;leaves.forEach((l,i)=>{const r=l.el.getBoundingClientRect(),d=y<r.top?r.top-y:y>r.bottom?y-r.bottom:0;if(!best||d<best[0])best=[d,i,(x-r.left)/r.width,(y-r.top)/r.width,r.width]});return best.slice(1)
  },
  // Where that is on the screen now
  where([i,u,v]){if(board()){const r=stage.getBoundingClientRect();return [r.left+(u-view.x)*scale,r.top+(v-view.y)*scale]}const r=leaves[i].el.getBoundingClientRect();return [r.left+u*r.width,r.top+v*r.width]},
  last(){const o=list().at(-1);if(!o)return null;const b=bounds(o),r=(board()?stage:paper).getBoundingClientRect();return [r.left+(b.x-view.x)*scale,r.top+(b.y-view.y)*scale,r.left+(b.x+b.w-view.x)*scale,r.top+(b.y+b.h-view.y)*scale]},
  sum:()=>JSON.stringify(book.pages.map(p=>p.objs)).length,
  // Where the ink on the page's own canvas is, near [l,t,r,b] in this window; null without any
  inkBox([l,t,r,b]){
    const q=base.getBoundingClientRect(),k=base.width/q.width,x=Math.max(0,Math.floor((l-q.left)*k)),y=Math.max(0,Math.floor((t-q.top)*k)),w=Math.min(base.width,Math.ceil((r-q.left)*k))-x,h=Math.min(base.height,Math.ceil((b-q.top)*k))-y;if(w<1||h<1)return null
    const d=base.getContext('2d').getImageData(x,y,w,h).data;let a=1e9,c=1e9,e=-1,f=-1;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=4*(j*w+i);if(d[n+3]>100&&d[n]+d[n+1]<240){a=Math.min(a,i);c=Math.min(c,j);e=Math.max(e,i+1);f=Math.max(f,j+1)}}
    return e<0?null:[q.left+(x+a)/k,q.top+(y+c)/k,q.left+(x+e)/k,q.top+(y+f)/k]
  },
  pen:()=>({mode,leash:!!leash,borrowed:!!borrowed,cursor:(c=>/svg/.test(c)?'tool':c)(getComputedStyle(board()?stage:$('.leaf')).cursor)}),radius:()=>size*scale/2,blank(){pg().objs=[];draw()},centre(){if(!board())centreAcross()},roomAt:y=>board()||all('.leaf').some(l=>{const r=l.getBoundingClientRect();return r.top<y-12&&r.bottom>y+60}),
  setMode,command,pages:()=>book.pages.map(p=>JSON.stringify(p.objs)),letGo:()=>letGo(),objs:()=>JSON.stringify(list()),stored:async()=>{const b=await F.read(book.id);return b&&JSON.stringify(b.pages[idx].objs)},end:c=>endGesture(c),busy:()=>gesture?.type||'',raw:()=>gesture?.raw?.map(p=>p[2]),weigh:f=>weigh(f),plainPen(){put.scratch=false;savePen()},
  button(k){const b=all(`[data-c="${k}"]`).find(b=>b.checkVisibility({visibilityProperty:true,opacityProperty:true}));if(!b)return null;const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
}
if(!pane)setTimeout(async()=>{
  const sleep=ms=>drive({do:'wait',ms}),store='qa-split',say=(tag,v)=>drive({do:'log',text:tag+' '+JSON.stringify(v)})
  const until=async(ok,ms=9000)=>{for(let t=0;t<ms;t+=40){try{if(ok())return true}catch{}await sleep(40)}return false}
  const plan=window.qaPlan||JSON.parse((await drive({do:'plan'}))||'null')
  let run=JSON.parse(sessionStorage.getItem(store)||'null')||{i:0,phase:'new'}
  const save=()=>sessionStorage.setItem(store,JSON.stringify(run))
  const near=(a,b,by)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=by)
  let name='',half=''
  const rec=(check,ok,detail)=>say('RESULT',{name,half,check,ok:ok===null?null:!!ok,...ok===true?{}:{detail}})
  // One half, whichever window it lives in, always in the coordinates of the whole window
  const frame=()=>document.querySelector('#pane'),make=inner=>{
    const w=()=>inner?frame().contentWindow.qa:qa,off=()=>{if(!inner)return [0,0];const r=frame().getBoundingClientRect();return [r.left,r.top]}
    return {inner,q:w,state:()=>w().state(),at(x,y){const [a,b]=off();return w().at(x-a,y-b)},where(p){const [a,b]=off(),r=w().where(p);return [r[0]+a,r[1]+b]},last(){const [a,b]=off(),r=w().last();return r&&[r[0]+a,r[1]+b,r[2]+a,r[3]+b]},
      button(k){const [a,b]=off(),r=w().button(k);return r&&[r[0]+a,r[1]+b]},
      pt(u,v){const [a,b]=off(),r=w().state().room;return [Math.round(a+r[0]+r[2]*u),Math.round(b+r[1]+r[3]*v)]},
      same(a){const b=w().state();return a.zoom===b.zoom&&near(a.pos,b.pos,.6)&&a.n===b.n&&near(a.window,b.window,0)},settled:()=>until(()=>w().ready(),2500)}
  }
  // The PDF of the reading view, which is no window of its own
  const slides=document.querySelector('#slides'),reading={inner:false,ref:true,q:()=>qa,
    state(){const r=slides.getBoundingClientRect();return {kind:'pdf',zoom:book.reader.zoom,room:[r.left,r.top,r.width,r.height],pos:[slides.scrollLeft,slides.scrollTop],n:qa.state().n,window:qa.state().window}},
    at(x,y){let best;[...slides.children].forEach((el,i)=>{const r=el.getBoundingClientRect(),d=y<r.top?r.top-y:y>r.bottom?y-r.bottom:0;if(!best||d<best[0])best=[d,i,(x-r.left)/r.width,(y-r.top)/r.width,r.width]});return best.slice(1)},
    where([i,u,v]){const r=slides.children[i].getBoundingClientRect();return [r.left+u*r.width,r.top+v*r.width]},last:()=>null,
    button:k=>qa.button({plus:'refIn',minus:'refOut',fit:'refFit'}[k]||k),pt(u,v){const r=slides.getBoundingClientRect();return [Math.round(r.left+r.width*u),Math.round(r.top+r.height*v)]},
    same(a){const b=reading.state();return a.zoom===b.zoom&&near(a.pos,b.pos,.6)},settled:()=>until(()=>qa.ready(),2500)}
  const drag=async(pts,held)=>{await drive({do:'mouse',t:'move',x:pts[0][0],y:pts[0][1]});await drive({do:'mouse',t:'down',x:pts[0][0],y:pts[0][1]});for(const [x,y] of pts.slice(1)){await drive({do:'mouse',t:'drag',x,y});await sleep(12)}const seen=held?await held():null;await drive({do:'mouse',t:'up',x:pts.at(-1)[0],y:pts.at(-1)[1]});await sleep(130);return seen}
  const line=(a,b,n=9)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])
  const mode=async m=>{for(const w of [qa,...frame()?.contentWindow.qa?[frame().contentWindow.qa]:[]])w.setMode(m);await sleep(60)}
  const wake=async h=>{await drive({do:'key',key:'Escape'});await mode('pan');const p=h.pt(.5,.6);await drag([p,p]);await sleep(60)}
  const wheel=(p,dx,dy,mod='')=>drive({do:'wheel',x:p[0],y:p[1],dx,dy,mod})

  // Everything that is done in half H while nothing may happen in O
  async function work(H,O,label){
    half=label;const kind=H.state().kind,reads=kind==='pdf'&&(H.ref||run.paired)
    await wake(H);await sleep(200)
    const guarded=async(check,act,good)=>{
      await H.settled();const was=H.state(),o=O.state();let d
      try{d=await act()}catch(e){return rec(check,false,'threw '+e)}
      await sleep(170);const now=H.state();let ok,why
      try{[ok,why]=good(was,now,d)}catch(e){ok=false;why='threw '+e}
      const alone=O.same(o),whole=near(was.window,now.window,0)
      rec(check,ok&&alone&&whole,{why,was:[was.zoom,...was.pos],now:[now.zoom,...now.pos],...alone?{}:{leaked:[o,O.state()]},...whole?{}:{window:now.window}})
    }
    const keeps=(p,c)=>{const q=H.where(c);return [Math.hypot(q[0]-p[0],q[1]-p[1]),q]}
    const zoomed=(p,by)=>async()=>{const c=H.at(...p);await by();return c}
    const about=(p,up=true)=>(was,now,c)=>{const [d]=keeps(p,c);return [(up?now.zoom>was.zoom*1.03:now.zoom<was.zoom*.97)&&d<2.5,`zoom ${was.zoom.toFixed(3)} -> ${now.zoom.toFixed(3)}, off pointer ${d.toFixed(2)} px`]}
    const P=H.pt(.62,.42)
    await guarded('scroll',()=>wheel(P,0,-90),(a,b)=>[Math.abs(b.pos[1]-a.pos[1]-(kind==='board'?90/a.zoom:90))<45&&a.zoom===b.zoom,'moved '+(b.pos[1]-a.pos[1])])
    await guarded('pan by hand',async()=>{const c=H.at(...P);await drag(line(P,[P[0]-50,P[1]-70]));return c},(a,b,c)=>{let [d,q]=keeps([P[0]-50,P[1]-70],c);/* a PDF that fits its frame has nowhere to go sideways */if(H.ref&&a.zoom<=1)d=Math.abs(q[1]-P[1]+70);return [d<2.5&&a.n===b.n&&a.zoom===b.zoom,`off ${d.toFixed(2)} px`]})
    await guarded('zoom Cmd+wheel',zoomed(P,async()=>{for(let i=0;i<4;i++){await wheel(P,0,60,'cmd');await sleep(20)}}),about(P))
    await guarded('zoom Ctrl+wheel',zoomed(P,async()=>{for(let i=0;i<3;i++){await wheel(P,0,-6,'ctrl');await sleep(20)}}),about(P,false))
    await guarded('zoom pinch',zoomed(P,()=>drive({do:'pinch',x:P[0],y:P[1],by:.03,n:8})),about(P))
    // Keys are about the half below the pointer, wherever something was pressed last
    for(const [where,X] of [['used here',H],['used in the other half',O]]){
      await guarded('zoom keys, last '+where,async()=>{await wake(X);await drive({do:'mouse',t:'move',x:P[0],y:P[1]});await sleep(60);const z=H.state().zoom;await drive({do:'key',key:'=',mod:'cmd'});await sleep(80);return z},(a,b,z)=>[Math.abs(b.zoom/z-1.2)<.02,`${z.toFixed(3)} -> ${b.zoom.toFixed(3)}`])
      await guarded('zoom key 0, last '+where,async()=>{await wake(X);await drive({do:'mouse',t:'move',x:P[0],y:P[1]});await sleep(60);await drive({do:'key',key:'0',mod:'cmd'})},(a,b)=>[b.zoom===1,'zoom '+b.zoom])
    }
    await wake(H)
    await guarded('zoom buttons',async()=>{
      let b=H.button('plus');if(!b){const m=H.button('more');if(m){await drag([m,m]);await sleep(120);b=H.button('plus')}}
      if(b){await drag([b,b]);await sleep(80)}return !!b},(a,b,there)=>[there&&b.zoom>a.zoom*1.1,there?`${a.zoom} -> ${b.zoom}`:'no zoom button to press'])
    await wake(H)
    // Ink, eraser and selection while enlarged and moved
    for(let i=0;i<3;i++){await wheel(P,0,45,'cmd');await sleep(20)}await sleep(200)
    const A=H.pt(.42,.36),B=[A[0]+90,A[1]+46]
    await marks(H,guarded,A,B,reads,'')
    half='';
  }
  async function marks(H,guarded,A,B,reads,tag){
    await mode('pen')
    if(reads){await guarded('a PDF takes no ink'+tag,()=>drag(line(A,B)),(a,b)=>[a.n===b.n&&!near(a.pos,b.pos,.6),'objects '+a.n+' -> '+b.n]);await mode('pan');return}
    await guarded('draw'+tag,async()=>{await drag(line(A,B,12),null);return H.last()},(a,b,r)=>{const e=r?Math.max(...[A[0]-r[0],A[1]-r[1],B[0]-r[2],B[1]-r[3]].map(Math.abs)):99;return [b.n===a.n+1&&e<4,`objects ${a.n} -> ${b.n}, off ${e.toFixed(2)} px`]})
    const M=[(A[0]+B[0])/2,(A[1]+B[1])/2]
    await mode('select');await guarded('select'+tag,()=>drag([M,M]),(a,b)=>[b.picked,'picked '+b.picked]);H.q().letGo();await sleep(60)
    await mode('erase');await guarded('erase'+tag,()=>drag(line([M[0]+8,M[1]-24],[M[0]-8,M[1]+24],10)),(a,b)=>[b.n!==a.n,'objects '+a.n+' -> '+b.n])
    await mode('pan')
  }
  // ---- Is the ink where the pointer is? Dot, line, page and saved points against the place that was pressed, all in window px
  const place=async(H,O,tag,opt={})=>{
    const q=H.q(),f=(()=>{if(!H.inner)return [0,0];const r=frame().getBoundingClientRect();return [r.left,r.top]})(),P=[.4,.52,.28,.64].map(v=>H.pt(.42,v).map(n=>n+.5)).find(p=>q.roomAt(p[1]-f[1]))||H.pt(.42,.4),B=[P[0]+64,P[1]+38],mid=opt.during||(async()=>{})
    const out={},pen=q.pen()
    await down(P);const r=q.radius(),off=(b,by=r)=>b?Math.max(Math.abs(b[0]+by-P[0]),Math.abs(b[1]+by-P[1]),Math.abs(b[2]-by-B[0]),Math.abs(b[3]-by-B[1])):99
    for(let i=1;i<=12;i++){await to([P[0]+64*i/12,P[1]+38*i/12]);if(i===5)await mid()}
    await sleep(70);await up(B)
    const b=q.inkBox([P[0]-f[0]-50,P[1]-f[1]-50,B[0]-f[0]+50,B[1]-f[1]+50]);out.page=off(b&&[b[0]+f[0],b[1]+f[1],b[2]+f[0],b[3]+f[1]]);out.saved=off(H.last(),0)
    const good=q.objs()!=='[]'&&out.page<=1.5&&out.saved<=1&&pen.mode==='pen'&&pen.cursor==='tool'
    rec('ink under the pointer: '+tag,good,{...out,pen,r,P});if(good)seen.push(out);await sleep(30);q.end(true);await until(()=>q.ready());q.blank();q.centre();await sleep(20)
  }
  const seen=[]
  const hkey=(only)=>drive({do:'key',key:'h',only})
  async function drifts(H,O){
    const Q=H.q(),W=(dx,dy,more={})=>{const p=H.pt(.42,.4);return drive({do:'wheel',x:p[0],y:p[1],dx,dy,...more})},P=()=>H.pt(.5,.5),hand=async(n=9,k=9)=>{const p=P();await drive({do:'mouse',t:'move',x:p[0],y:p[1]});await down(p);for(let i=1;i<=n;i++)await to([p[0]-k*i,p[1]-7*i+.5]);await up([p[0]-k*n,p[1]-7*n+.5])}
    await drive({do:'key',key:'Escape'});await mode('pan');await hand(2);await mode('pen');Q.blank();await until(()=>Q.ready())
    await place(H,O,'at rest')
    await mode('pan');await hand();await mode('pen');await place(H,O,'right after the hand')
    // H held, the pointer moves without a button, H let go
    let p=P();await drive({do:'mouse',t:'move',x:p[0],y:p[1]});await hkey(0);for(let i=0;i<12;i++)await drive({do:'mouse',t:'move',x:p[0]+6*i,y:p[1]+4.5*i});await hkey(1);await place(H,O,'right after H was held')
    p=P();await drive({do:'mouse',t:'move',x:p[0],y:p[1]});await hkey(0);await hand(6);await hkey(1);await place(H,O,'H held and dragged')
    // H is held in this half while the other one has the keyboard
    const o=O?.pt(.5,.5);if(o){await mode('pan');await drag([o,o]);await mode('pen');await drive({do:'mouse',t:'move',x:p[0],y:p[1]});await hkey(0);await sleep(30);await hand(5);await hkey(1);await sleep(30);await place(H,O,'H held, pressed in the other half');rec('the other half has its pen back',O.q().pen().mode==='pen'&&O.q().pen().cursor===(O.state().kind==='pdf'?'grab':'tool'),O.q().pen())}
    // Two fingers, let go, and the paper still coasting while the pen writes
    const throwIt=async()=>{await W(0,-6,{phase:1});for(let i=0;i<6;i++)await W(-3,-14,{phase:2});await W(0,0,{phase:4});await W(-2,-13,{coast:1});for(let i=0;i<3;i++)await W(-2,-12,{coast:2})}
    await throwIt();await place(H,O,'pen down while the paper coasts',{during:async()=>{for(let i=0;i<6;i++)await W(-1,-9+i,{coast:2})}});await W(0,0,{coast:3});await sleep(120)
    await throwIt();await W(0,0,{coast:3});await place(H,O,'right after coasting')
    p=P();await drive({do:'pinch',x:p[0],y:p[1],by:.023,n:6});await place(H,O,'right after a pinch')
    for(let i=0;i<3;i++)await W(0,17,{mod:'cmd'});await place(H,O,'right after zooming')
    await W(3,-37);await place(H,O,'scrolled by an odd amount');
    await drive({do:'key',key:'0',mod:'cmd'})
  }
  const most=tag=>rec('largest offsets'+tag+': '+['page','saved'].map(k=>k+' '+Math.max(0,...seen.map(o=>o[k])).toFixed(2)).join(', '),true)
  async function drift(left,right,side){
    if(!right){const b=await book2(left,'một');tabs.push({id:b.id,title:b.title,board:left==='board'});await goTab(b.id);await sleep(500);const M=make(false);await drifts(M,null);return most('')}
    if(!side){await openRead(right);await sleep(300);half='right';await drifts(make(false),null);half='';return most('')}
    if(!await pairUp(left,right,side))return
    const D=document.querySelector('#desk');let [l,r]=sides();if(left!=='pdf'){half='left';await drifts(l,r)}if(right!=='pdf'){half='right';await drifts(r,l)}
    // The line at an odd place, then the sides swapped
    D.style.setProperty('--part','46.37%');await sleep(150)
    for(const [H,O,s] of [[l,r,'left'],[r,l,'right']])if(H.state().kind!=='pdf'){half=s;await mode('pen');H.q().blank();await place(H,O,'line at 46.37%')}
    halves.flip();await sleep(200);[l,r]=sides();for(const [H,O,s] of [[l,r,'left'],[r,l,'right']])if(H.state().kind!=='pdf'){half=s;H.q().blank();await place(H,O,'swapped')}
    half='';most('')
  }
  const down=p=>drive({do:'mouse',t:'down',x:p[0],y:p[1]}),to=p=>drive({do:'mouse',t:'drag',x:p[0],y:p[1]}),up=p=>drive({do:'mouse',t:'up',x:p[0],y:p[1]})
  const book2=async(kind,k)=>{
    const t={pdf:'PDF',notebook:'Vở',board:'Bảng'}[kind]+' '+k,b=fresh(t,kind==='board'?[{...blank(),board:true}]:[blank(),blank(),blank()])
    if(kind==='pdf')for(const p of b.pages){const c=F.canvas(500,707),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,500,707);x.fillStyle='#1b7fcb';x.fillRect(60,80,380,240);x.fillStyle='#c33';x.fillRect(200,430,90,60);p.bg=F.add(await F.encode(c))}
    await F.save(b);return b
  }
  const snapshotOf=h=>{const s=h.state();return {zoom:s.zoom,pos:s.pos,kind:s.kind,at:h.at(...h.pt(.5,.5))}}
  const kept=(h,w,by=.02)=>{const n=h.state(),p=h.at(...h.pt(.5,.5));return [Math.abs(n.zoom-w.zoom)<.001&&p[0]===w.at[0]&&near(p.slice(1,3),w.at.slice(1,3),n.kind==='board'?2.5:by),{was:w,now:snapshotOf(h)}]}
  const sides=()=>{const f=make(true),m=make(false),left=halves.side==='left';return left?[f,m]:[m,f]}
  async function pairUp(left,right,side){
    // `side` is where the frame stands; what is in it differs, so both kinds of half meet every kind of book
    run.paired=true;const L=await book2(left,'trái'),R=await book2(right,'phải'),T=await book2('notebook','khác');const main=side==='right'?L:R,other=side==='right'?R:L
    for(const b of [main,other,T])tabs.push({id:b.id,title:b.title,board:!!b.pages[0].board})
    await goTab(main.id);await beside(other.id,side);half='';run.other={id:T.id}
    const up=await until(()=>frame().contentWindow.qa.ready()),[l,r]=sides()
    rec('opened side by side',up&&l.state().kind===left&&r.state().kind===right&&halves.side===side,up&&[l.state(),r.state()]);if(!up)return false
    // Beside the narrow toolbar there must be room for the points used
    await sleep(500);return true
  }
  async function paired(left,right,side){
    if(!await pairUp(left,right,side))return false
    let [l,r]=sides();const main=book,T=run.other
    await work(l,r,'left');await work(r,l,'right')
    // The line between them
    half='';const d=document.querySelector('#divide').getBoundingClientRect(),z=[l.state(),r.state()],D=[d.left+5,560]
    await drag(line(D,[D[0]-90,D[1]]));await sleep(250);const e=document.querySelector('#divide').getBoundingClientRect()
    rec('divider',Math.abs(e.left-d.left+90)<6&&l.state().zoom===z[0].zoom&&r.state().zoom===z[1].zoom&&l.state().kind===left,[d.left,e.left,l.state(),r.state()])
    for(const [h,o,s] of [[l,r,'left'],[r,l,'right']]){half=s;await wake(h);await sleep(120);const A=h.pt(.45,.4);await marks(h,once(h,o),A,[A[0]+70,A[1]+40],h.state().kind==='pdf',' after the divider')}
    // The sides change places: what was left stands right, looking the same
    half='';const was=[l,r].map(snapshotOf);halves.flip();await sleep(300);const [l2,r2]=sides(),k1=kept(r2,was[0]),k2=kept(l2,was[1])
    rec('swap sides',l2.state().kind===right&&r2.state().kind===left&&k1[0]&&k2[0],[k1[1],k2[1]])
    for(const [h,o,s] of [[l2,r2,'left'],[r2,l2,'right']]){half=s;await wake(h);await sleep(120);const A=h.pt(.45,.4);await marks(h,once(h,o),A,[A[0]+70,A[1]+40],h.state().kind==='pdf',' after swapping')}
    halves.flip();await sleep(300);[l,r]=sides();half=''
    // Another tab and back again, both enlarged by different amounts and moved
    for(const [h,n] of [[l,3],[r,6]]){const p=h.pt(.6,.4);await wake(h);for(let i=0;i<n;i++){await wheel(p,0,40,'cmd');await sleep(20)}await wheel(p,0,-150);await sleep(250)}
    await sleep(500);await until(()=>qa.ready()&&frame().contentWindow.qa.ready());const seen=[l,r].map(snapshotOf);await command('tab-'+T.id);await sleep(350);const alone=!halves.on&&book.id===T.id;await command('tab-'+main.id);await until(()=>halves.on&&frame().contentWindow.qa.ready());await sleep(400);[l,r]=sides()
    const t1=kept(l,seen[0]),t2=kept(r,seen[1]);rec('another tab and back',alone&&halves.side===side&&t1[0]&&t2[0],{alone,left:t1,right:t2})
    // What was open when the app was closed comes back
    await until(()=>qa.ready()&&frame().contentWindow.qa.ready());await sleep(1100);await until(()=>qa.ready()&&frame().contentWindow.qa.ready())
    run.expect={side,part:halves.part,ids:[l.state().id,r.state().id],seen:[l,r].map(snapshotOf)};return true
  }
  const once=(H,O)=>async(check,act,good)=>{const was=H.state(),o=O.state(),d=await act();await sleep(150);const now=H.state(),[ok,why]=good(was,now,d),alone=O.same(o);rec(check,ok&&alone,{why,...alone?{}:{leaked:[o,O.state()]}})}
  async function restored(){
    half='';const ok=await until(()=>halves.on&&frame().contentWindow.qa.ready());await sleep(500);const w=run.expect;if(!ok)return rec('session restored',false,'not side by side')
    const [l,r]=sides(),k=[kept(l,w.seen[0]),kept(r,w.seen[1])]
    rec('session: books, sides and widths',halves.side===w.side&&Math.abs(halves.part-w.part)<.01&&l.state().id===w.ids[0]&&r.state().id===w.ids[1],[halves.side,halves.part,w.side,w.part])
    half='left';rec('session: zoom and place',...k[0]);half='right';rec('session: zoom and place',...k[1])
    half='';await pushed(halves.side);await until(()=>!halves.on&&qa.ready())
  }
  async function openRead(kind){
    run.paired=false;const b=await book2(kind,'đọc'),c=F.canvas(500,707),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,500,707);x.fillStyle='#1b7fcb';x.fillRect(60,80,380,240);const bg=F.add(await F.encode(c))
    attach(b,Array.from({length:4},()=>({bg,w:500,h:707})));tabs.push({id:b.id,title:b.title,board:kind==='board'});await switchBook(b);await until(()=>qa.ready());await sleep(500);half=''
    rec('opened side by side',reader.active()&&qa.state().kind===kind,qa.state())
    return b
  }
  async function read(kind){
    const b=await openRead(kind)
    const N=make(false);await work(reading,N,'left');await work(N,reading,'right')
    half='';const g=document.querySelector('#divider').getBoundingClientRect(),z=[reading.state().zoom,N.state().zoom],D=[g.left+5,300];await drag(line(D,[D[0]-80,D[1]]));await sleep(250);const e=document.querySelector('#divider').getBoundingClientRect()
    rec('divider',Math.abs(e.left-g.left+80)<14&&reading.state().zoom===z[0]&&N.state().zoom===z[1],[g.left,e.left])
    half='right';await wake(N);const A=N.pt(.45,.4);await marks(N,once(N,reading),A,[A[0]+70,A[1]+40],false,' after the divider');half=''
    rec('swap sides',null,'the reading view always keeps the PDF on the left')
    for(const [h,n] of [[reading,3],[N,6]]){const p=h.pt(.6,.4);await wake(h);for(let i=0;i<n;i++){await wheel(p,0,40,'cmd');await sleep(20)}await wheel(p,0,-150);await sleep(250)}
    await sleep(500);const seen=[snapshotOf(reading),snapshotOf(N)],T=await book2('notebook','khác');tabs.push({id:T.id,title:T.title});await until(()=>qa.ready());await command('tab-'+T.id);await sleep(300);await command('tab-'+b.id);await until(()=>reader.active()&&qa.ready());await sleep(500)
    const t=[kept(reading,seen[0]),kept(N,seen[1])];rec('another tab and back',t[0][0]&&t[1][0],t)
    await sleep(1100);await until(()=>qa.ready());run.expect={seen:[snapshotOf(reading),snapshotOf(N)]};return true
  }
  async function readAgain(){
    await until(()=>reader.active()&&qa.ready());await sleep(600);half='left';rec('session: zoom and place',...kept(reading,run.expect.seen[0]));half='right';rec('session: zoom and place',...kept(make(false),run.expect.seen[1]))
  }
  try{
    if(!plan)return
    if(run.i===0&&run.phase==='new')say('START',{agent:navigator.userAgent,size:[innerWidth,innerHeight,devicePixelRatio],webgl:(()=>{const g=document.createElement('canvas').getContext('webgl'),e=g?.getExtension('WEBGL_debug_renderer_info');return g?g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER):null})(),focus:document.hasFocus()})
    if(!simple()&&!sessionStorage.getItem('qa-view')){sessionStorage.setItem('qa-view','1')}
    put.scratch=false;put.style='solid'
    while(run.i<plan.length){
      const [how,left,right,side]=plan[run.i];name=`${how} ${left}`+(right?`|${right}`:'')+(side?` frame ${side}`:'')
      if(how==='drift')await drift(left,right,side);else if(run.phase==='new'){const go=how==='pair'?await paired(left,right,side):await read(right);if(go){run.phase='again';save();await sleep(80);location.reload();return}}
      else{await (how==='pair'?restored():readAgain());run.phase='new'}
      run.i++;run.expect=null;save()
    }
    await say('END',{ok:true})
  }catch(e){await say('END',{ok:false,at:name,error:String(e),stack:e.stack?.slice(0,600)})}
},1300)
}
