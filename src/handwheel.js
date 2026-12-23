// The zoom wheel: hold the hand still and it opens round the pointer. Three sizes lie on top, and resting on one takes it.
// Below, one enlarges and one shrinks for as long as the pointer is over it. It looks like the colour wheel, see wheel.js.
import {countdown} from './wheel.js'
const R=92,reach=30,deg=Math.PI/180
// From the left over the top to the right, then below: left for larger, right for smaller, as above
const items=[['near','pen-line','Gần',-140],['normal','book-open','Vừa',-90],['wide','scan','Rộng',-40],['in','plus','',135],['out','minus','',45]]
export const dwell=650
export function zoomWheel(root,{calm,icon,update,tick,pick,spin}){
  let w=null
  const text=z=>(z<.1?String(+(z*100).toFixed(1)).replace('.',','):Math.round(z*100))+'%'
  function charge(x,y,ms){
    drop();root.hidden=false;root.style.translate=`${x}px ${y}px`;countdown(root,'var(--green)',ms)
  }
  function drop(){if(w)return;root.hidden=true;root.innerHTML=''}
  function open(px,py,z){
    // Wholly inside the window
    const m=R+reach+8,into=(v,n)=>n<2*m?n/2:Math.min(n-m,Math.max(m,v)),x=into(px,innerWidth),y=into(py,innerHeight)
    w=null;root.hidden=false;root.style.translate=`${x}px ${y}px`
    root.innerHTML=`<i class="halo" style="--R:${R}px"></i><i class="much">${text(z)}</i>`+items.map(([k,i,name,a])=>`<b data-zoom="${k}" style="translate:${R*Math.cos(a*deg)}px ${R*Math.sin(a*deg)}px">${icon(i)}${name&&`<span>${name}</span>`}</b>`).join('');update()
    w={x,y,on:-1,petals:[...root.querySelectorAll('b')],much:root.querySelector('.much'),timer:0,skip:-1}
    // At the edge of the window it may open with the pointer on something. That does not count until it has been left once
    w.skip=under(px,py)
    if(calm())return
    w.petals.forEach((p,i)=>p.animate([{translate:'0 0',scale:.2,opacity:0},{opacity:1,offset:.35},{translate:p.style.translate,scale:1,opacity:1}],{duration:260,delay:i*12,easing:'cubic-bezier(.2,1.25,.4,1)',fill:'backwards'}))
    root.querySelector('.halo').animate([{scale:.2,opacity:0},{scale:1,opacity:1}],{duration:260,easing:'cubic-bezier(.2,1,.3,1)'})
  }
  function under(px,py){
    const dx=px-w.x,dy=py-w.y,far=Math.hypot(dx,dy);if(far<36||far>R+reach+18)return -1
    const a=Math.atan2(dy,dx),off=items.map(q=>Math.abs(Math.atan2(Math.sin(a-q[3]*deg),Math.cos(a-q[3]*deg)))),i=off.indexOf(Math.min(...off))
    return off[i]<.45?i:-1
  }
  function move(px,py){
    if(!w)return
    let on=under(px,py);if(on===w.skip&&on>=0)on=-1;else w.skip=-1
    if(on===w.on)return
    leave();w.on=on;w.petals.forEach((p,i)=>p.classList.toggle('on',i===on));if(on<0)return
    tick(on);const k=items[on][0]
    if(k==='in'||k==='out')return spin(k==='in'?1:-1)
    countdown(w.petals[on],'var(--green)',dwell);w.timer=setTimeout(()=>{close(true);pick(k)},dwell)
  }
  function leave(){clearTimeout(w.timer);spin(0);if(w.on>=0)w.petals[w.on].querySelector('.wait')?.remove()}
  function show(z){if(w)w.much.textContent=text(z)}
  function close(taken=false){
    if(!w)return drop()
    leave();const {petals,on}=w;w=null;if(calm())return drop()
    const old=document.createElement('div');old.className='wheel zoomer leaving';old.style.translate=root.style.translate;old.append(...root.childNodes);root.after(old);drop()
    petals.forEach((p,i)=>p.animate(taken&&i===on?[{},{scale:1.5,opacity:0}]:[{},{translate:'0 0',scale:.1,opacity:0}],{duration:taken&&i===on?280:190,easing:'ease-in',fill:'forwards'}))
    old.querySelector('.much').animate([{},{opacity:0}],{duration:150,fill:'forwards'});old.querySelector('.halo').animate([{},{scale:.3,opacity:0}],{duration:220,fill:'forwards'});setTimeout(()=>old.remove(),300)
  }
  return {charge,drop,open,move,show,close,get on(){return !!w}}
}
