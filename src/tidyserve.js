// The thread that tidies handwriting, see app/auto-beautify.js. It only ever gets copies: strokes as rows of x, y and pressure,
// in the order written, and gives back how many of them are done and new x and y for those that change.
// `skip`: they are part of something too large to be writing, and nothing is changed.
import {portion,tidy} from './autowriting.js'
const rows=(a,n)=>Array.from({length:a.length/n},(_,i)=>a.subarray(i*n,i*n+n))
function box({pts,from,to}){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return {l,t,r,b,n:pts.length,from,to}
}
export function answer({level,strokes,more}){
  const all=strokes.map(s=>({...s,pts:rows(s.pts,3).map(p=>[p[0],p[1],p[2]])})),around=all.filter(s=>s.fixed),fresh=all.filter(s=>!s.fixed)
  // When others wait behind these, the last word may not be complete yet: it is cut off and comes again with them
  const {take,skip}=more?portion(fresh.map(box),{strokes:Math.max(1,fresh.length-1),points:Infinity}):{take:fresh.length,skip:false}
  if(skip)return {take,skip,moved:[]}
  const lot=[...around,...fresh.slice(0,take)],out=tidy(lot,level)
  return {take,moved:out.slice(around.length).map(pts=>pts&&Float64Array.from(pts.flatMap(p=>[p[0],p[1]])))}
}
export function serve(self){
  self.onmessage=({data:{id,...job}})=>{
    try{const a=answer(job);self.postMessage({id,...a},a.moved.filter(Boolean).map(m=>m.buffer))}
    catch(e){self.postMessage({id,error:String(e?.message||e)})}
  }
}
