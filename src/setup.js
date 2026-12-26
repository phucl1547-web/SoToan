// What is set for the app as a whole: where it starts, and which buttons the full view shows. Everything else on the
// page of settings belongs to the pen (main.js), the floating bar (float.js) or the colours (theme.js).
export const appKey='so-toan:app:v1'
// Sổ Toán Ghi chép is the same app without the laboratory (chromium/build.cjs --notes, which says so in config.js). It
// has the same notebooks and settings, so what is set for the laboratory there is left as it is, see keepApp
export const hasLab=!globalThis.sotoanNotes
// All that can stand in the bar of the full view, by group. What is not there is found under the three dots
export const kitsOfBar=[['space'],['select','pan'],['pen','fountain','pencil','marker','erase','line'],['shapes','graph','formula','text','img','calc','lab','laser','tape'],['clearPage','focus','import','export']].map(k=>k.filter(t=>hasLab||t!=='lab'))
const seldom=['space','graph','laser','import','tape','clearPage']
export const usualBar=kitsOfBar.flat().filter(k=>!seldom.includes(k))
export function recallApp(){
  const v={start:'shelf',pdf:'ask',melt:true,grow:true,mini:true,ahead:false,session:true,days:true,bar:usualBar}
  try{
    const s=JSON.parse(localStorage.getItem(appKey));if(s?.start==='last')v.start='last';if(['read','write'].includes(s?.pdf))v.pdf=s.pdf;if(s?.melt===false)v.melt=false;if(s?.grow===false)v.grow=false;if(s?.mini===false)v.mini=false;if(s?.ahead===true)v.ahead=true;if(s?.session===false)v.session=false;if(s?.days===false)v.days=false
    if(Array.isArray(s?.bar))v.bar=kitsOfBar.flat().filter(k=>s.bar.includes(k)||k==='lab'&&!s.lab||k==='calc'&&!s.calc)
  }catch{}
  return v
}
export const keepApp=v=>{
  try{
    const was=hasLab?null:JSON.parse(localStorage.getItem(appKey)),bar=was?.bar?.includes('lab')?[...v.bar,'lab']:v.bar
    localStorage.setItem(appKey,JSON.stringify({...v,bar,lab:hasLab||!!was?.lab,calc:true}))
  }catch{}
}
export const cats={general:['settings','Chung'],look:['palette','Màu giao diện'],bar:['panels-top-left','Thanh công cụ'],pen:['pen','Bút'],steady:['settings-2','Ổn định nét'],force:['gauge','Lực nhấn'],touch:['pointer','Cử chỉ'],keys:['keyboard','Phím tắt']}
export const shortcuts=[['Công cụ',[['B','Bút'],['F','Bút máy'],['P','Bút chì'],['M','Tô sáng'],['E','Tẩy'],['L','Đường và hình'],['C','Băng che đáp án'],['V','Chọn'],['H','Kéo trang, giữ yên để thu phóng']]],
  ['Sửa bài',[['Ctrl + Z','Hoàn tác'],['Ctrl + Shift + Z','Làm lại'],['Ctrl + C / X / V','Sao chép, cắt, dán phần đã chọn'],['Ctrl + D','Nhân đôi phần đã chọn'],['Delete','Xóa phần đã chọn'],['Ctrl + B','Đánh dấu trang hoặc vị trí'],['Esc','Bỏ chọn, đóng bảng đang mở']]],
  ['Xem và mở',[['Ctrl + + / − / 0','Phóng to, thu nhỏ, về 100%'],['Ctrl + \\','Chia đôi màn hình'],['Ctrl + Shift + \\','Đổi hai bên'],['1 … 9','Sang tab thứ 1 đến 9'],['Ctrl + Tab','Sang tab kế'],['Ctrl + W','Đóng tab'],['Ctrl + Shift + T','Mở lại tab vừa đóng'],['N','Bật, tắt bản đồ nhỏ'],['Ctrl + F','Tìm chữ trong PDF'],['Ctrl + O','Mở tệp'],['Ctrl + S','Tải bản sao .sotoan'],['Ctrl + ,','Cài đặt']]]]
