// Colours of the app around the paper. A theme is four colours; style.css mixes all others from them.
// The paper itself stays white, so that what is written looks the same in print and on another machine. Some themes lay a
// thin tint over it, on the screen only: `veil`. `tone` is bold, with thicker signs to be seen from afar, or calm, with
// signs that hold back until the pointer is near.
export const uses={every:['Hằng ngày'],read:['Để đọc','Giấy dịu bớt chói khi đọc lâu.'],study:['Nghiên cứu','Màu trung tính, đọc và ghi chép song song lâu không mỏi.'],teach:['Giảng dạy','Tương phản mạnh, biểu tượng đậm, nhìn rõ trên máy chiếu.'],focus:['Tập trung','Màu lặng, biểu tượng mờ bớt cho tới khi đưa bút lại gần.']}
export const themes={
  jade:['Ngọc','#ffffff','#e8edef','#192e3c','#087664',{use:'every'}],
  sea:['Đại dương','#f8fbff','#d5e4f2','#15304e','#1763b8',{use:'every'}],
  cherry:['Anh đào','#fffafb','#f6dde4','#4b2435','#c03a6b',{use:'every'}],
  lilac:['Oải hương','#fcfaff','#e3dcf3','#30264f','#7048c0',{use:'every'}],
  night:['Đêm','#20272f','#13181d','#e5ebef','#52c6ab',{use:'every'}],
  cream:['Giấy ấm','#fffaf0','#ebdfca','#43321f','#ad4f24',{use:'read'}],
  book:['Sách cũ','#f7eedb','#e2d3b4','#3a2d1c','#8a5320',{use:'read',veil:'#d6a64a2e'}],
  ink:['Mực điện tử','#f3f3f0','#dcdcd7','#262624','#4f5d56',{use:'read',veil:'#8a8a7c24'}],
  coffee:['Cà phê','#3a2c24','#271c16','#f5e9da','#e5a663',{use:'read'}],
  lamp:['Đèn khuya','#2b231b','#1a1510','#efe3cf','#e0a552',{use:'read',veil:'#5a300038'}],
  draft:['Bản thảo','#fcfcfe','#dfe2ea','#1d2331','#3a49b0',{use:'study'}],
  library:['Thư viện','#f4f1e8','#cfc9b8','#25281f','#1f5f4a',{use:'study',veil:'#b8a06a1a'}],
  lab:['Đêm thí nghiệm','#242a36','#161a23','#e5e9f2','#8fa9ff',{use:'study',veil:'#10182a2e'}],
  board:['Bảng đen','#25483d','#17332b','#f1f5e8','#f3cf67',{use:'teach',tone:'bold'}],
  beam:['Máy chiếu','#ffffff','#eef1f5','#07101c','#0046c7',{use:'teach',tone:'bold'}],
  stage:['Bục giảng','#12253d','#0a1626','#ffffff','#ffc93c',{use:'teach',tone:'bold'}],
  still:['Tĩnh lặng','#eff2ef','#e4e9e5','#2f3b36','#54735f',{use:'focus',tone:'calm'}],
  forest:['Rừng sương','#20302a','#14201b','#dfe9e2','#8cc3a0',{use:'focus',tone:'calm',veil:'#0a201624'}],
  void:['Khoảng lặng','#121416','#0a0b0d','#d0d5d9','#8b9aa5',{use:'focus',tone:'calm',veil:'#0000002b'}]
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
    if(s?.white===true)t.white=true
    for(const k of Object.keys(roles))if(hex(s?.own?.[k]))t.own[k]=s.own[k]
  }catch{}
  return t
}
export const colours=t=>({...base(t.id),...t.own})
export function wear(t){
  const {panel,desk,fg,accent}=colours(t),dark=light(panel)<.18,el=document.documentElement
  const green=readable(accent,panel,3.6)
  for(const [k,v] of Object.entries({panel,desk,fg:readable(fg,panel,5),ondesk:readable(fg,desk,5),green,on:contrast('#ffffff',green)>3?'#ffffff':'#10201c'}))el.style.setProperty('--'+k,v)
  const {tone,veil}=themes[t.id][5];el.dataset.tone=tone||'';el.style.setProperty('--veil',!t.white&&veil||'#0000')
  el.classList.toggle('dark',dark);el.style.colorScheme=dark?'dark':'light'
  try{localStorage.setItem(key,JSON.stringify(t))}catch{}
}
