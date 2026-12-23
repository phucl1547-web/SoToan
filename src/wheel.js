// The colour wheel: hold the pen still and the colours open round it. Moving towards one lights it up, letting go
// takes it, and going back to the middle leaves everything as it was. At the edge of the window the colours
// arrange themselves on the side where there is room.
const tau=2*Math.PI,spring='cubic-bezier(.3,1.65,.45,1)',grown=26
// A ring that runs down in `ms`
export function countdown(host,color,ms){
  host.insertAdjacentHTML('beforeend',`<svg class="wait" viewBox="-34 -34 68 68" style="--ink:${color}"><circle r="27"/><circle r="27" pathLength="1"/></svg>`);const el=host.lastElementChild
  el.lastElementChild.animate([{strokeDashoffset:0},{strokeDashoffset:-1}],{duration:ms,fill:'both'});el.animate([{opacity:0},{opacity:1}],{duration:140})
}
export function colourWheel(root,{calm,tick}){
  let w=null
  // Directions in which a colour is wholly inside the window
  function spread(x,y,n){
    for(let R=76;;R+=14){
      const free=Array.from({length:72},(_,i)=>{const a=i/72*tau,u=x+(R+11)*Math.cos(a),v=y+(R+11)*Math.sin(a);return u>30&&v>30&&u<innerWidth-30&&v<innerHeight-30})
      if(free.every(Boolean))return {R,at:Array.from({length:n},(_,i)=>-tau/4+i/n*tau)}
      let best=[0,0];for(let s=0;s<72;s++){let l=0;while(l<72&&free[(s+l)%72])l++;if(l>best[1])best=[s,l]}
      const [s,l]=best,from=s/72*tau,span=Math.max(0,l-1)/72*tau
      if(span/(n-1)*R>=43||R>230)return {R,at:Array.from({length:n},(_,i)=>from+span*i/(n-1))}
    }
  }
  // A ring round the pen runs down while it rests: when nothing is left of it the wheel opens. It says how long that takes,
  // so it also moves for those who want little movement
  function charge(x,y,color,ms){
    drop();root.hidden=false;root.style.translate=`${x}px ${y}px`;countdown(root,color,ms)
  }
  function drop(){if(w)return;root.hidden=true;root.innerHTML=''}
  function open(x,y,colors,now){
    const {R,at}=spread(x,y,colors.length);w=null
    root.hidden=false;root.style.translate=`${x}px ${y}px`
    root.innerHTML=`<i class="halo" style="--R:${R}px"></i><i class="heart" style="--ink:${now}"></i>`+colors.map(([v,shown],i)=>`<b class="${shown===now?'now':''}" style="--ink:${shown};translate:${R*Math.cos(at[i])}px ${R*Math.sin(at[i])}px"></b>`).join('')
    w={x,y,R,at,colors,on:-1,petals:[...root.querySelectorAll('b')],heart:root.querySelector('.heart'),now}
    if(calm())return
    w.petals.forEach((p,i)=>p.animate([{translate:'0 0',scale:.2,opacity:0},{opacity:1,offset:.35},{translate:p.style.translate,scale:1,opacity:1}],{duration:260,delay:i*12,easing:'cubic-bezier(.2,1.25,.4,1)',fill:'backwards'}))
    root.querySelector('.halo').animate([{scale:.2,opacity:0},{scale:1,opacity:1}],{duration:260,easing:'cubic-bezier(.2,1,.3,1)'});w.heart.animate([{scale:.2},{scale:1}],{duration:420,easing:spring})
  }
  function move(x,y){
    if(!w)return
    const dx=x-w.x,dy=y-w.y,far=Math.hypot(dx,dy);let on=-1
    if(far>(w.on<0?grown:grown-8)){
      const a=Math.atan2(dy,dx),off=w.at.map(b=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))),i=off.indexOf(Math.min(...off))
      if(off[i]<Math.max(tau/w.at.length,.7))on=i
      // Halfway between two colours the hand trembles: the one that is lit stays so until the other is clearly nearer
      if(on>=0&&w.on>=0&&on!==w.on&&off[w.on]-off[on]<.24)on=w.on
    }
    w.heart.style.translate=on<0?'0 0':`${Math.cos(w.at[on])*Math.min(16,far/5)}px ${Math.sin(w.at[on])*Math.min(16,far/5)}px`
    if(on===w.on)return
    // One that is still on its way out gets there at once, or it would not light up before it has arrived
    if(on>=0)for(const a of w.petals[on].getAnimations())if(!(a instanceof CSSTransition))a.finish()
    w.on=on;w.petals.forEach((p,i)=>{const r=w.R+(i===on?11:0);p.classList.toggle('on',i===on);p.style.translate=`${r*Math.cos(w.at[i])}px ${r*Math.sin(w.at[i])}px`})
    w.heart.style.setProperty('--ink',on<0?w.now:w.colors[on][1]);if(on>=0){tick(on);if(!calm())w.heart.animate([{scale:.8},{scale:1.18},{scale:1}],{duration:260,easing:'ease-out'})}
  }
  // Returns the colour taken and where it was, or null
  function close(take){
    if(!w)return drop(),null
    const {on,colors,petals,heart,at,R,x,y}=w,got=take&&on>=0?{color:colors[on][0],shown:colors[on][1],x:x+R*Math.cos(at[on]),y:y+R*Math.sin(at[on])}:null;w=null
    if(calm()){drop();return got}
    // The colour bursts, the others are drawn back into the middle
    const old=document.createElement('div');old.className='wheel leaving';old.style.translate=root.style.translate;old.append(...root.childNodes);root.after(old);drop()
    petals.forEach((p,i)=>p.animate(i===on&&got?[{scale:1.35},{scale:1.7,opacity:.9,offset:.3},{scale:.1,opacity:0}]:[{},{translate:'0 0',scale:.1,opacity:0}],{duration:i===on&&got?300:190,easing:'ease-in',fill:'forwards'}))
    heart.animate(got?[{scale:1,opacity:.75},{scale:5.5,opacity:0}]:[{},{scale:.1,opacity:0}],{duration:got?430:170,easing:'cubic-bezier(.1,.8,.3,1)',fill:'forwards'}).onfinish=()=>old.remove()
    old.querySelector('.halo').animate([{},{scale:got?1.15:.3,opacity:0}],{duration:220,fill:'forwards'});return got
  }
  return {charge,drop,open,move,close,get on(){return !!w}}
}
// A drop of the colour flies to the tool that now has it
export function splash(got,to,done){
  const r=to?.getBoundingClientRect();if(!r?.width)return
  const el=document.createElement('i'),dx=r.left+r.width/2-got.x,dy=r.top+r.height/2-got.y;el.className='drop';el.style.cssText=`left:${got.x}px;top:${got.y}px;--ink:${got.shown}`;document.body.append(el)
  const lift=Math.min(90,Math.hypot(dx,dy)*.22),steps=Array.from({length:13},(_,i)=>{const t=i/12,e=t*t*(3-2*t);return {translate:`${dx*e}px ${dy*e-lift*Math.sin(Math.PI*t)}px`,scale:1.1-.55*t+.25*Math.sin(Math.PI*t)}})
  el.animate(steps,{duration:Math.min(620,320+Math.hypot(dx,dy)*.35),easing:'cubic-bezier(.45,0,.75,1)'}).onfinish=()=>{el.remove();done?.()}
}
