// Colours of the app around the paper. A theme is four colours; style.css mixes all others from them.
// The paper itself stays white, so that what is written looks the same on screen, in print and on another machine.
export const themes={
  jade:['Ngọc','#ffffff','#e8edef','#192e3c','#087664'],
  cream:['Giấy ấm','#fffaf0','#ebdfca','#43321f','#ad4f24'],
  sea:['Đại dương','#f8fbff','#d5e4f2','#15304e','#1763b8'],
  cherry:['Anh đào','#fffafb','#f6dde4','#4b2435','#c03a6b'],
  lilac:['Oải hương','#fcfaff','#e3dcf3','#30264f','#7048c0'],
  coffee:['Cà phê','#3a2c24','#271c16','#f5e9da','#e5a663'],
  board:['Bảng đen','#25483d','#17332b','#f1f5e8','#f3cf67'],
  night:['Đêm','#20272f','#13181d','#e5ebef','#52c6ab']
}
export const roles={accent:'Màu nhấn',panel:'Thanh công cụ',desk:'Mặt bàn',fg:'Chữ'}
export const accents=['#087664','#1763b8','#7048c0','#c03a6b','#d2452f','#ad4f24','#c98a12','#4c7a1f','#f3cf67']
const key='so-toan:theme:v1',hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))
const light=v=>{const [r,g,b]=rgb(v).map(c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
export const contrast=(a,b)=>{const x=light(a),y=light(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
// Move a colour towards black or white until it can be read on `on`
export function readable(v,on,least){
  const end=light(on)>.18?0:255
  for(let k=0;k<=1;k+=.05){const c='#'+rgb(v).map(q=>Math.round(q+(end-q)*k).toString(16).padStart(2,'0')).join('');if(contrast(c,on)>=least)return c}
  return end?'#ffffff':'#000000'
}
export const base=id=>{const [,panel,desk,fg,accent]=themes[id];return {panel,desk,fg,accent}}
export function recall(){
  const t={id:'jade',own:{}}
  try{
    const s=JSON.parse(localStorage.getItem(key))
    if(Object.hasOwn(themes,s?.id))t.id=s.id
    for(const k of Object.keys(roles))if(hex(s?.own?.[k]))t.own[k]=s.own[k]
  }catch{}
  return t
}
export const colours=t=>({...base(t.id),...t.own})
export function wear(t){
  const {panel,desk,fg,accent}=colours(t),dark=light(panel)<.18,el=document.documentElement
  const green=readable(accent,panel,3.6)
  for(const [k,v] of Object.entries({panel,desk,fg:readable(fg,panel,5),ondesk:readable(fg,desk,5),green,on:contrast('#ffffff',green)>3?'#ffffff':'#10201c'}))el.style.setProperty('--'+k,v)
  el.classList.toggle('dark',dark);el.style.colorScheme=dark?'dark':'light'
  try{localStorage.setItem(key,JSON.stringify(t))}catch{}
}
