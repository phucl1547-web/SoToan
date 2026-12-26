// Handwriting is tidied by itself once the pen has rested for a moment. The pen never waits for it: while it writes nothing
// of this runs, and when it comes down whatever is under way loses its meaning at once. What a stroke leaves behind here is
// only a note of where it lies. The work is done in a thread of its own, on copies, a few words at a time, and an answer
// is only used if the page is still exactly as it was asked about and nobody is doing anything.
import {handwritten} from '../beautify.js'
import {feature} from '../files.js'
import {pack,points} from '../pack.js'
import {bounds} from '../render.js'
import {book,busy,covered,gesture,glide,happened,hauling,leash,list,movedAt,neat,neatLevel,pg,pinch,selected,stage,turning} from './state.js'
import {changed,record} from './history.js'
import {born} from './erasing.js'
import {original,source} from './polish.js'
import {shelfEl} from './library.js'
const rest=700,most={strokes:128,points:8000},around=40,patience=4000,keep=20000
// The strokes that wait, all on one page, and how much had happened when the last of them came, see `happened` in state.js
let waiting=[],page=null,home=null,seen=0
// Goes up whenever the pen comes down. An answer that was asked for before that is not used
let run=0,timer=0,tries=0,scrolled=0

const disarm=()=>{clearTimeout(timer);timer=0}
export function pressed(){if(neat){run++;disarm()}}
export function lifted(){if(neat&&waiting.length)arm()}
// A stroke has just been put on the page. `from` is when the pen came down
export function jot(o,from){
  if(!neat)return
  // The stroke itself is one event. Was there any other since the last one, then what waited is left as it is
  if(page!==pg()||home!==book||happened!==seen+1)waiting=[]
  page=pg();home=book;seen=happened;tries=0
  if(handwritten(o)&&!o.inkSource)waiting.push({o,at:list().length-1,from,to:performance.now()})
  if(waiting.length)arm()
}
export function forget(){waiting=[];page=home=null;run++;tries=0;disarm()}

function arm(ms=rest){
  clearTimeout(timer)
  timer=setTimeout(()=>{timer=0;due().catch(e=>{console.warn('Tidying handwriting',e);forget()})},ms)
}
const same=()=>neat&&page===pg()&&home===book&&happened===seen
const calm=()=>!gesture&&!pinch&&!glide&&!hauling&&!leash&&!busy&&!turning&&!selected&&!covered()&&shelfEl.hidden&&performance.now()-Math.max(movedAt,scrolled)>250
// A moment in which the page has nothing else to do. While nothing moves the browser hardly gives any, so not for ever.
// Not every browser tells
const breath=()=>new Promise(ok=>window.requestIdleCallback?requestIdleCallback(ok,{timeout:250}):setTimeout(ok,30,{didTimeout:true}))

async function due(){
  if(!waiting.length)return
  if(broken||!same())return forget()
  // Something lies open over the page, or it is still moving: look again, though not for ever
  if(!calm()){return ++tries<40?arm(400):forget()}
  tries=0
  // One question at a time. The next is made up when this one is answered, out of all that waits by then
  if(asked)return
  const mine=run,level=neatLevel,lot=await gather(mine)
  if(mine!==run||asked)return
  // Nothing to ask about, or the page changed while it was gathered
  if(!lot?.fresh.length)return forget()
  ask({level,strokes:lot.strokes,more:lot.more},a=>{
    // The pen came down meanwhile: these strokes are looked at again, together with the new ones
    if(mine!==run)return
    if(!same()||level!==neatLevel||!lot.fresh.every(w=>list()[w.at]===w.o))return forget()
    if(!calm())return arm(400)
    const n=a?a.take:lot.fresh.length;waiting=waiting.slice(lot.passed+n)
    if(a?.skip)pass(lot.fresh.slice(0,n))
    else if(a)use(lot.fresh.slice(0,n),a.moved)
    if(waiting.length)arm(60)
  })
}
// More in one heap than is ever looked at is a drawing. What belongs to it goes with it, or its end would be taken for a word
function pass(heap){
  const near=(f,g)=>{const m=Math.max(8,Math.min(f.h,g.h)*.6);return f.x<g.x+g.w+m&&g.x<f.x+f.w+m&&f.y<g.y+g.h+m&&g.y<f.y+f.h+m}
  const all=heap.map(w=>bounds(w.o));let n=0
  for(;n<waiting.length;n++){const f=bounds(waiting[n].o);if(!all.some(g=>near(f,g)))break;all.push(f)}
  waiting=waiting.slice(n)
}
// Copies of what is to be looked at, made in several moments if it is much. What lies right beside it goes along as a
// neighbour that stays: a late mark belongs to the word before, words above and below a bar are a fraction, and a line
// pulled straight below a word is meant for it
async function gather(mine){
  let when=await breath(),n=0,passed=0,left=0,l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  const go=async()=>{if(when.didTimeout?left++%24===23:when.timeRemaining()<3)when=await breath();return mine===run&&same()}
  const copy=(o,pts,w)=>{
    const a=new Float64Array(pts.length*3)
    for(let i=0;i<pts.length;i++){const p=pts[i];a[i*3]=p[0];a[i*3+1]=p[1];a[i*3+2]=p[2]}
    return {pts:a,size:o.size,...w}
  }
  const fresh=[],strokes=[],beside=[]
  for(const w of waiting){
    if(!await go())return
    const pts=points(w.o)
    // An endless scribble is no writing
    if(pts.length>most.points){if(fresh.length)break;passed++;continue}
    if(fresh.length>=most.strokes||n+pts.length>most.points)break
    fresh.push(w);n+=pts.length;strokes.push(copy(w.o,pts,{from:w.from,to:w.to}))
    const f=bounds(w.o);l=Math.min(l,f.x);t=Math.min(t,f.y);r=Math.max(r,f.x+f.w);b=Math.max(b,f.y+f.h)
  }
  if(!fresh.length)return {fresh}
  const all=list(),own=new Set(waiting.map(w=>w.at)),aside=Math.max(b-t,(r-l)*.1)*.7,reach=Math.max(aside,Math.min(b-t,60)*2.2),before=fresh[0].from-6e4
  for(let i=all.length-1,k=0;i>=0&&k<around&&n<most.points*1.5;i--){
    const o=all[i];if(own.has(i))continue
    if(i<fresh[0].at)k++
    if(o.kind!=='stroke'||o.marker)continue
    const f=bounds(o);if(f.x>r+aside||f.x+f.w<l-aside||f.y>b+reach||f.y+f.h<t-reach)continue
    if(!await go())return
    const pts=points(o);n+=pts.length;beside.push(copy(o,pts,{from:before,to:before,fixed:true}))
  }
  return {fresh,strokes:[...beside.reverse(),...strokes],passed,more:waiting.length>passed+fresh.length}
}
// All in one step of undo, each in its place in the pile, and drawn once. The stroke as it was written goes along.
// One that stays where it is, such as the mark on a letter that was only smoothed, is not touched
function use(lot,moved){
  const next=new Map()
  lot.forEach(({o,at},i)=>{
    const m=moved[i];if(!m)return
    const raw=original(o);if(m.length!==raw.pts.length*2||!m.every(Number.isFinite)||raw.pts.every((p,j)=>m[j*2]===p[0]&&m[j*2+1]===p[1]))return
    const now={...raw,pts:raw.pts.map((p,j)=>[m[j*2],m[j*2+1],p[2]]),inkSource:source(o)}
    next.set(at,o.q?pack(now):now)
  })
  if(!next.size)return
  record();seen=happened
  const all=list().slice()
  for(const [at,o] of next){if(born.has(all[at]))born.set(o,born.get(all[at]));all[at]=o}
  pg().objs=all;changed()
}

// ---- The thread
let thread=null,asked=null,count=0,failed=0,broken=false,resting=0
function stop(){clearTimeout(resting);if(!thread)return;thread.w.terminate();URL.revokeObjectURL(thread.url);thread=null}
// It did not start, broke down or takes for ever: the ink stays as it was written. After three times it is not tried again
function fail(e){
  console.warn('Tidying handwriting',e)
  const q=asked;asked=null;clearTimeout(q?.late);stop();if(++failed>=3)broken=true
  q?.then(null);again()
}
// Strokes that came while it was busy
const again=()=>{if(!broken&&waiting.length&&!asked&&!gesture&&!timer)arm()}
// Not while the pen is down
const idle=()=>{resting=setTimeout(()=>gesture?idle():stop(),keep)}
const drop=()=>{clearTimeout(asked?.late);asked=null;stop()}
async function begin(){
  const program=await feature('handwriting'),url=URL.createObjectURL(new Blob([`(${program})().serve(self)`],{type:'text/javascript'}));let w
  try{w=new Worker(url)}catch(e){URL.revokeObjectURL(url);throw e}
  w.onmessage=({data})=>{
    const q=asked;if(!q||data.id!==q.id)return
    if(data.error)return fail(data.error)
    asked=null;clearTimeout(q.late);failed=0
    // Its memory is given back when nothing has been written for a while
    clearTimeout(resting);idle()
    q.then(data);again()
  }
  w.onerror=e=>{e.preventDefault?.();if(asked)fail(e.message||'stopped');else if(thread?.w===w)stop()}
  return {w,url}
}
async function ask(job,then){
  const q=asked={id:++count,then};clearTimeout(resting)
  const late=()=>{if(asked!==q)return;if(gesture)q.late=setTimeout(late,400);else fail('no answer')}
  q.late=setTimeout(late,patience)
  try{
    if(!thread){
      const made=await begin()
      if(asked!==q){made.w.terminate();URL.revokeObjectURL(made.url);return}
      thread=made
    }
    thread.w.postMessage({id:q.id,...job},job.strokes.map(s=>s.pts.buffer))
  }catch(e){if(asked===q)fail(e)}
}
// Switched on or off, or to another level
export function neatly(){broken=false;failed=0;forget();if(!neat)drop()}

// What this module waits for
export function listen(){
  const roll=()=>{scrolled=performance.now()}
  stage.addEventListener('scroll',roll,{passive:true});stage.addEventListener('wheel',roll,{passive:true})
  addEventListener('pagehide',()=>{forget();drop()})
}
