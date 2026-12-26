// The looks of the app around the paper. A theme is four colours, from which style.css mixes all others, a set of inks and
// what lies on its desk (`art`, painted once and never moving, so that it costs nothing). `face` is its lettering, `side`
// the list of pages where the desk and the bars would mix to grey.
// The paper itself stays white, so that what is written looks the same in print and on another machine. Some themes lay a
// thin tint over it, on the screen only: `veil`. `tone` is bold, with thicker signs to be seen from afar, or calm, with
// signs that hold back until the pointer is near. Every use brings a tool of its own, its `gift`, see app/gifts.js.
export const uses={
  every:['Hằng ngày'],
  read:['Để đọc','Giấy dịu, chữ kiểu sách. Có thước đọc giữ mắt đúng dòng.','rule'],
  study:['Nghiên cứu','Màu tô có tên: định nghĩa, định lý, ví dụ, chú ý, hỏi lại.','names'],
  teach:['Giảng dạy','Tương phản mạnh, biểu tượng đậm. Cầm laser thì có đèn rọi.','spot'],
  focus:['Tập trung','Màu lặng, biểu tượng mờ bớt. Có đồng hồ cho từng phiên học.','clock']
}
export const gifts={
  rule:['Thước đọc','Khi cầm bàn tay hoặc đọc PDF, dòng đang trỏ sáng, phần trên và dưới mờ đi'],
  names:['Tên cho màu tô','Mỗi màu bút tô sáng ghi rõ dùng cho việc gì'],
  spot:['Đèn rọi','Khi cầm laser, chỉ vùng quanh bút sáng để cả lớp nhìn đúng chỗ'],
  clock:['Đồng hồ tập trung','Đếm một phiên học ở góc màn hình. Nhấn để chọn giờ và kiểu, kéo để đổi góc']
}
export const meanings=['Chú ý','Ví dụ','Định nghĩa','Định lý','Hỏi lại']
// Six inks each, in the same order: dark, blue, red, green, purple, orange
const inks={
  classic:['#183750','#2060cf','#dc473e','#087664','#904ac4','#ef961e'],
  sea:['#0b2f4a','#0a78b5','#dd4f3b','#0b8379','#5a5fcf','#b9740f'],
  cherry:['#3f1d2e','#3e6fc4','#cf2f62','#3f8560','#a044a8','#d0692a'],
  sunset:['#43203a','#3a5fb0','#cf3a3a','#2f7f6a','#8b3c94','#cf651c'],
  sepia:['#3b2a1a','#2f5583','#a3342a','#4a6b36','#6d4473','#a8641b'],
  grey:['#222222','#3c5a78','#8c3a34','#47664e','#63527a','#86693a'],
  tea:['#26331c','#2f6a8a','#b5472f','#4c7a24','#7a5590','#a87414'],
  plan:['#10264d','#1f5fd0','#d03b3b','#0f7f73','#6a48c2','#bf7014'],
  library:['#1f2d26','#27598c','#a12f2b','#1c6b4b','#6b3f7d','#a06a12'],
  lab:['#12263a','#0f7fc4','#d93a6a','#0b8573','#7446d8','#bd720c'],
  strong:['#0a0f18','#0a3fd6','#d3121b','#00753a','#8420bd','#c95a00'],
  play:['#2b2350','#1e74dc','#e03a2b','#1b8a40','#9b3fd0','#cf6a08'],
  sand:['#37342c','#4d6a86','#9a4f43','#5a7352','#6f5f83','#8f6b31'],
  mist:['#21352b','#39698a','#a34f3f','#2f7a55','#6a5b94','#966c26'],
  rain:['#1d2a40','#3b6bb0','#ab4a5a','#357a75','#6657a6','#966c2a'],
  lacquer:['#3a1210','#2a5d8f','#b5161f','#2f6b45','#7a3a78','#a86a10'],
  lotus:['#3d1a2b','#2f6fa8','#cf2f5f','#1f7a5c','#94418f','#c4661f'],
  bat:['#14265c','#1d3fae','#bf3b32','#2c7560','#5b45b0','#b06a1c'],
  clay:['#45210f','#1f6386','#b5321e','#17706b','#7c3f6d','#b0600f'],
  sorbet:['#3a1d5c','#2b6fd6','#e02f6e','#0f8568','#7a35dc','#cf6410'],
  aurora:['#18224a','#2f66cf','#c43a68','#148262','#8a58dc','#a86c1c'],
  neon:['#2a1245','#1f6be0','#e0246e','#0a8472','#8a2be2','#cc6200'],
  citrus:['#2f2408','#1b66c9','#d12f1c','#1f7a34','#8a35a8','#c25a00']
}
const book='ui-serif,Cambria,"Palatino Linotype",Georgia,serif',round='ui-rounded,"Segoe UI",system-ui,sans-serif'
const dot=(x,y,r,c)=>`radial-gradient(circle at ${x}% ${y}%,${c} ${r}px,#0000 ${r+.8}px)`
export const themes={
  jade:['Ngọc','#ffffff','#e8edef','#192e3c','#087664',{use:'every'}],
  sea:['Đại dương','#f3fbff','#1b6391','#0e2f47','#0b6ea8',{use:'every',inks:'sea',art:'radial-gradient(circle at 50% 100%,#0000 61%,#ffffff24 63% 67%,#0000 69%) 0 0/48px 24px,linear-gradient(#2f86b8,#0f4468)'}],
  cherry:['Anh đào','#fff7f9','#f4c3d0','#4b1f33','#c2336b',{use:'every',inks:'cherry',face:round,art:'radial-gradient(ellipse 5px 9px at 24% 30%,#ffffffb8 92%,#0000) 0 0/92px 84px,radial-gradient(ellipse 8px 5px at 70% 74%,#e98aa666 92%,#0000) 0 0/118px 102px,linear-gradient(160deg,#fbdbe3,#efb0c2)'}],
  sunset:['Hoàng hôn','#fff6ee','#d9705a','#43203a','#b8355a',{use:'every',inks:'sunset',art:'linear-gradient(168deg,#f8b878,#e0705f 46%,#7c3f6e)'}],
  night:['Đêm','#20272f','#13181d','#e5ebef','#52c6ab',{use:'every',art:`${dot(20,30,.8,'#ffffff66')} 0 0/170px 150px,${dot(70,60,1.1,'#ffffff40')} 0 0/230px 210px,${dot(45,85,.7,'#9fe8d880')} 0 0/290px 170px,linear-gradient(#0000,#0000)`}],
  sorbet:['Kem trái cây','#fff0f6','#a9ecd9','#3a1d5c','#7a35dc',{use:'every',side:'#f6e3f7',inks:'sorbet',face:round,art:'linear-gradient(135deg,#ffd0a8,#ffb3d1 34%,#c9b8ff 67%,#a3f0da)'}],
  lotus:['Hồ sen','#fdeef1','#2c6e5f','#3d1a2b','#cf3f76',{use:'every',side:'#fbe1e8',inks:'lotus',face:round,art:'radial-gradient(ellipse 16px 10px at 30% 40%,#5fa88c80 94%,#0000) 0 0/130px 96px,radial-gradient(ellipse 7px 9px at 74% 66%,#f7a8c4cc 92%,#0000) 0 0/150px 124px,linear-gradient(#3d8a76,#1f5146)'}],
  lacquer:['Sơn mài','#3b0f12','#1c0607','#fbead0','#ecb944',{use:'every',inks:'lacquer',face:book,art:'radial-gradient(circle at 20% 30%,#ecb94459 1.6px,#0000 2.4px) 0 0/58px 52px,radial-gradient(circle at 70% 70%,#ecb94433 2.6px,#0000 3.4px) 0 0/94px 88px,linear-gradient(150deg,#6d1418,#1c0607 70%)'}],
  book:['Sách cũ','#f7eedb','#76502f','#3a2714','#8a5320',{use:'read',veil:'#d6a64a2e',inks:'sepia',face:book,art:'repeating-linear-gradient(91deg,#0000 0 21px,#00000020 22px,#0000 25px 43px,#ffffff12 44px,#0000 46px 70px),linear-gradient(90deg,#825a37,#6d4828 50%,#7d5533)'}],
  ink:['Mực điện tử','#f3f3f0','#c9c9c3','#262624','#3f3f3c',{use:'read',veil:'#8a8a7c24',inks:'grey',face:book,art:'linear-gradient(#0000,#0000)'}],
  tea:['Vườn trà','#f7f8ea','#a5bb86','#26331a','#4a7526',{use:'read',veil:'#a9c06a26',inks:'tea',face:book,art:'repeating-linear-gradient(28deg,#0000 0 30px,#ffffff2b 31px 32px,#0000 33px 60px),repeating-linear-gradient(-28deg,#0000 0 30px,#4a752621 31px 32px,#0000 33px 60px)'}],
  lamp:['Đèn khuya','#2b1f14','#150e07','#f4dfbd','#f0a23c',{use:'read',veil:'#6a380040',inks:'sepia',face:book,art:'radial-gradient(ellipse 70% 90% at 50% 0,#a8661f8c,#0000)'}],
  clay:['Đất nung','#fbe5d3','#a2432a','#45210f','#17706b',{use:'read',veil:'#c9764021',inks:'clay',face:book,art:'repeating-linear-gradient(0deg,#0000 0 27px,#0000001f 28px 30px),repeating-linear-gradient(90deg,#0000 0 62px,#ffffff14 63px 65px),linear-gradient(#cb6440,#a24325)'}],
  draft:['Bản vẽ','#f6f9ff','#1f4f9c','#14274d','#1f55c4',{use:'study',inks:'plan',art:'linear-gradient(#ffffff38 1px,#0000 1px) 0 0/90px 90px,linear-gradient(90deg,#ffffff38 1px,#0000 1px) 0 0/90px 90px,linear-gradient(#ffffff17 1px,#0000 1px) 0 0/18px 18px,linear-gradient(90deg,#ffffff17 1px,#0000 1px) 0 0/18px 18px'}],
  library:['Thư viện','#f5efe0','#21463a','#23302a','#1f6b4f',{use:'study',veil:'#b8a06a1a',inks:'library',face:book,art:'repeating-linear-gradient(45deg,#0000 0 26px,#d9b45e2b 27px,#0000 28px 54px),repeating-linear-gradient(-45deg,#0000 0 26px,#d9b45e2b 27px,#0000 28px 54px)'}],
  lab:['Đêm thí nghiệm','#141b2b','#0a0f1a','#e3ecff','#37d0e6',{use:'study',veil:'#10182a2e',inks:'lab',art:`${dot(50,50,1,'#37d0e673')} 0 0/24px 24px,radial-gradient(ellipse at 100% 100%,#7446d84d,#0000 60%)`}],
  neon:['Phố đêm','#2a1245','#170829','#fdeaff','#ffb04a',{use:'study',inks:'neon',art:'linear-gradient(#ff5fa238 1px,#0000 1px) 0 0/40px 40px,linear-gradient(90deg,#ff5fa238 1px,#0000 1px) 0 0/40px 40px,linear-gradient(#3a1470,#c2337f 62%,#ff9d5c)'}],
  bat:['Gốm Bát Tràng','#f6f9ff','#dfe8f6','#14265c','#1d3fae',{use:'study',inks:'bat',art:'radial-gradient(circle at 50% 50%,#0000 8px,#1d3fae40 9px 10.5px,#0000 11.5px 14px,#1d3fae2b 15px 16px,#0000 17px) 0 0/54px 54px'}],
  board:['Bảng đen','#25483d','#17332b','#f1f5e8','#f3cf67',{use:'teach',tone:'bold',inks:'strong',face:round,art:'linear-gradient(102deg,#0000 12%,#ffffff14 26%,#0000 41%),linear-gradient(96deg,#0000 52%,#ffffff10 70%,#0000 86%)'}],
  beam:['Máy chiếu','#ffffff','#d5dfed','#07101c','#0046c7',{use:'teach',tone:'bold',inks:'strong',art:'linear-gradient(#0000,#0000)'}],
  stage:['Bục giảng','#12253d','#0a1626','#ffffff','#ffc93c',{use:'teach',tone:'bold',inks:'strong',art:'conic-gradient(from 160deg at 50% -12%,#0000 0,#ffe39a30 9deg 31deg,#0000 40deg)'}],
  play:['Lớp vui','#fffdf4','#ffd257','#2b2350','#d8372a',{use:'teach',tone:'bold',inks:'play',face:round,art:`${dot(18,24,6,'#e8402fb8')} 0 0/150px 130px,${dot(66,58,8,'#1e7be0b0')} 0 0/190px 170px,${dot(40,82,5,'#1f9447b0')} 0 0/130px 150px,${dot(84,16,4,'#ffffff')} 0 0/110px 90px`}],
  citrus:['Vườn cam','#fff6cf','#f08a24','#3a2606','#27763a',{use:'teach',tone:'bold',inks:'citrus',face:round,art:'radial-gradient(circle at 30% 30%,#ffd23f 9px,#0000 10px) 0 0/110px 100px,radial-gradient(circle at 78% 74%,#2f8a4680 6px,#0000 7px) 0 0/126px 118px'}],
  still:['Tĩnh lặng','#f3efe7','#d8cfbd','#37342c','#6a6247',{use:'focus',tone:'calm',inks:'sand',art:'repeating-radial-gradient(circle at 14% 108%,#0000 0 15px,#6a624733 16px,#0000 17.5px 22px)'}],
  forest:['Rừng sương','#20302a','#14201b','#dfe9e2','#8cc3a0',{use:'focus',tone:'calm',veil:'#0a201624',inks:'mist',art:'linear-gradient(#4d6f60,#22352c 46%,#0e1713)'}],
  rain:['Mưa đêm','#1c2433','#101725','#dbe4f2','#86a8dc',{use:'focus',tone:'calm',veil:'#0a14302b',inks:'rain',art:'repeating-linear-gradient(104deg,#0000 0 33px,#9cbcf02e 34px,#0000 35px 61px),repeating-linear-gradient(104deg,#0000 0 87px,#9cbcf04d 88px,#0000 89.5px 140px),linear-gradient(#25344f,#0d1320)'}],
  void:['Khoảng lặng','#121416','#0a0b0d','#d0d5d9','#8b9aa5',{use:'focus',tone:'calm',veil:'#0000002b',inks:'grey',art:'linear-gradient(#0000,#0000)'}],
  aurora:['Cực quang','#171c38','#0b1026','#eaf0ff','#6ff0b8',{use:'focus',tone:'calm',veil:'#0a143026',inks:'aurora',art:'radial-gradient(ellipse 60% 55% at 22% 0,#37e0a56b,#0000),radial-gradient(ellipse 55% 70% at 78% 8%,#8b5cff80,#0000),linear-gradient(#101a3a,#070a18)'}]
}
// Themes there were before, and what is closest to them now
const former={lilac:'sunset',cream:'book',coffee:'lamp'}
// The colours to write with. The two lists stay the same ones, so that everybody sees a change
export const colors=[...inks.classic],markers=['#ffda40','#66eda2','#67d4ff','#ffa9cd','#f99a42']
export const inksOf=t=>inks[!t.plain&&themes[t.id][5].inks]||inks.classic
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
  const t={id:'jade',own:{},gifts:[]}
  try{
    const s=JSON.parse(localStorage.getItem(key))
    const id=former[s?.id]||s?.id;if(Object.hasOwn(themes,id))t.id=id
    if(s?.plain===true)t.plain=true;t.gifts=Object.keys(gifts).filter(k=>Array.isArray(s?.gifts)&&s.gifts.includes(k))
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
  const {tone,veil,art,face,side}=themes[t.id][5];el.dataset.tone=tone||'';el.style.setProperty('--veil',!t.white&&veil||'#0000')
  for(const [k,v] of [['art',!t.own.desk&&art],['face',face],['side',!t.own.desk&&!t.own.panel&&side]])v?el.style.setProperty('--'+k,v):el.style.removeProperty('--'+k)
  colors.splice(0,colors.length,...inksOf(t))
  el.classList.toggle('dark',dark);el.style.colorScheme=dark?'dark':'light'
  try{localStorage.setItem(key,JSON.stringify(t))}catch{}
}
