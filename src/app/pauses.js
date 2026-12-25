// Which pauses there were, for finding out later why the app stood still for a moment: a frame that took long, or a pen
// that was not heard at once. Only times, sizes and the names of tools are kept, on this computer, never what is written.
// The browser reports such frames by itself, so this does nothing at all while everything is smooth.
import {board,book,busy,gesture,mode,saving} from './state.js'
import {quiet} from './rest.js'
const at='so-toan:pauses:v1',most=60,long=100
let all=[],last='',when=0,timer=0
try{const q=JSON.parse(localStorage.getItem(at));if(Array.isArray(q))all=q.slice(-most)}catch{}
const keep=()=>{timer=0;try{localStorage.setItem(at,JSON.stringify(all))}catch{}}
export const did=what=>{last=what;when=performance.now()}
function note(q){
  const p=book?.pages,n=p?.reduce((k,p)=>k+p.objs.length,0)
  all.push({at:new Date().toISOString(),...q,tool:mode,doing:gesture?.type||'',view:(document.body.classList.contains('simple')?'simple ':'full ')+(board()?'board':'pages'),
    pages:p?.length,objects:n,quiet:Math.round(quiet()),...performance.now()-when<4000&&{after:last},...busy&&{busy:1},...saving&&{saving:1},...document.hidden&&{hidden:1},heap:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),up:Math.round(performance.now()/1000)})
  if(all.length>most)all.shift()
  timer||=setTimeout(keep,3000)
}
const ms=Math.round
export const count=()=>all.length
export const text=()=>'Sổ Toán '+navigator.userAgent.match(/Chrome\/[\d.]+/)+' '+devicePixelRatio+'x '+innerWidth+'x'+innerHeight+'\n'+all.map(q=>JSON.stringify(q)).join('\n')
export function clear(){all=[];keep()}
export function listen(){
  const watch=(type,more,f)=>{try{if(PerformanceObserver.supportedEntryTypes.includes(type))new PerformanceObserver(l=>{for(const e of l.getEntries())f(e)}).observe({type,...more})}catch{}}
  // The first seconds after the start are always full
  watch('long-animation-frame',{},e=>{
    if(e.duration<long||e.startTime<4000)return
    const end=e.startTime+e.duration
    note({took:ms(e.duration),blocked:ms(e.blockingDuration),script:ms(e.scripts.reduce((n,s)=>n+s.duration,0)),toRender:e.renderStart?ms(e.renderStart-e.startTime):-1,layout:e.styleAndLayoutStart?ms(end-e.styleAndLayoutStart):-1,
      scripts:[...e.scripts].sort((a,b)=>b.duration-a.duration).slice(0,3).map(s=>[ms(s.duration),s.invoker.slice(0,60),s.sourceCharPosition])})
  })
  watch('event',{durationThreshold:long},e=>{if(e.startTime>4000&&/^pointer(down|up)$/.test(e.name))note({took:ms(e.duration),waited:ms(e.processingStart-e.startTime),worked:ms(e.processingEnd-e.processingStart),event:e.name})})
  addEventListener('pagehide',()=>{if(timer)keep()})
}
