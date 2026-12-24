// Movement shared by both views. All of it is short, and none of it happens for people who ask for less motion.
const calm=matchMedia('(prefers-reduced-motion:reduce)')
export const still=()=>calm.matches
const soft='cubic-bezier(.2,1,.3,1)'
// Something opens: from the button it belongs to, or in its place
export function appear(el,from,how){
  if(still())return
  if(how==='rise'){el.animate([{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}],{duration:300,easing:soft});return}
  if(from){const r=el.getBoundingClientRect();el.style.transformOrigin=`${from.left+from.width/2-r.left}px ${from.top+from.height/2-r.top}px`}
  el.animate([{opacity:0,scale:from?.88:.95},{opacity:1,scale:1}],{duration:from?210:240,easing:soft})
}
// A menu rolls out from the edge next to its button. It never leaves its own place, so it does not pass over the tools.
export function unfold(el,side){
  if(still())return
  const shut={below:'-1px -40px 45% -40px',above:'45% -40px -1px -40px',right:'-40px 45% -40px -1px',left:'-40px -1px -40px 45%'}[side],open={below:'-1px -40px -50px -40px',above:'-50px -40px -1px -40px',right:'-40px -50px -50px -1px',left:'-40px -1px -50px -50px'}[side]
  el.animate([{opacity:0,clipPath:`inset(${shut})`},{opacity:1,clipPath:`inset(${open})`}],{duration:190,easing:soft})
}
// One view turns into the other: the browser shows the old picture melting into the new one
export function swap(change){
  if(still()||!document.startViewTransition)return change()
  const root=document.documentElement;root.classList.add('swapping')
  document.startViewTransition(change).finished.finally(()=>root.classList.remove('swapping'))
}
// A button answers with a small jump
export function pop(b){
  if(!b||still())return
  b.animate([{scale:1},{scale:1.24,offset:.32},{scale:.93,offset:.62},{scale:1}],{duration:380,easing:'ease-out'})
}
// The tool just taken up swings into the hand; in the pencil case it is pulled out while the last one slips back in
function takeUp(on,off){
  const t=on.querySelector('.thing'),css=t&&getComputedStyle(t),at=k=>css.getPropertyValue(k).trim()
  if(t){
    t.animate([{translate:at('--in'),rotate:at('--turn')},{translate:at('--far'),rotate:`calc(${at('--turn')} - 7deg)`,offset:.42},{translate:at('--in2'),rotate:`calc(${at('--turn')} + 3deg)`,offset:.68},{translate:at('--out'),rotate:at('--turn')}],{duration:520,easing:'cubic-bezier(.3,.7,.4,1)'})
  }else on.querySelector('svg')?.animate([{scale:.62,rotate:'-22deg'},{scale:1.28,rotate:'9deg',offset:.42},{scale:.94,rotate:'-4deg',offset:.68},{scale:1,rotate:'0deg'}],{duration:480,easing:'ease-out'})
  const old=off?.querySelector('.thing');if(old){const c=getComputedStyle(old);old.animate([{translate:c.getPropertyValue('--out')},{translate:c.getPropertyValue('--in')}],{duration:240,easing:'cubic-bezier(.5,0,.6,1.4)'})}
}
// A highlight behind the button that is on. It slides over when another one is chosen
export function glider(host){
  const el=document.createElement('div');el.className='glide';let was=null
  return jump=>{
    if(jump)was=null
    const box=host(),on=box?.querySelector('button.on')
    if(!on||!on.offsetWidth){el.remove();was=null;return}
    const last=was?.tool;const now={tool:on.dataset.c,x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight}
    if(el.parentNode!==box)box.prepend(el)
    Object.assign(el.style,{left:now.x+'px',top:now.y+'px',width:now.w+'px',height:now.h+'px'})
    if(was&&!still()&&(was.x!==now.x||was.y!==now.y)&&was.box===box){
      // Like a drop: it stretches on the way, runs a little too far and settles
      const dx=was.x-now.x,dy=was.y-now.y,flat=Math.abs(dx)>=Math.abs(dy),far=Math.min(1,Math.hypot(dx,dy)/160),long=1+.5*far,thin=1-.24*far,go=k=>`${dx*k}px ${dy*k}px`,s=(a,b)=>flat?`${a} ${b}`:`${b} ${a}`
      el.animate([{translate:go(1),scale:`${was.w/now.w} 1`},{translate:go(.45),scale:s(long,thin),offset:.32},{translate:go(-.045),scale:s(.9,1.09),offset:.62},{translate:go(.012),scale:s(1.03,.98),offset:.82},{translate:'0 0',scale:1}],{duration:460,easing:'cubic-bezier(.35,.1,.4,1)'})
    }
    if(last&&last!==now.tool&&!still())takeUp(on,box.querySelector(`[data-c="${last}"]`))
    was={...now,box}
  }
}
