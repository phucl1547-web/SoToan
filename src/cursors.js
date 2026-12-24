// Pointers that look like the tool in the hand. Each says where in its 32 px picture the tool touches the paper.
const dark='#1d2f3b'
// A white rim keeps them visible on ink, photos and dark pages
const rim=(d,w=1.5)=>`<g fill="none" stroke="white" stroke-width="${w+2.6}" stroke-linejoin="round" stroke-linecap="round">${d}</g>`
const draw=(at,body)=>{
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${at[0]} ${at[1]},crosshair`
}
// The tip is at (0,0) and the tool lies along the x axis, then all is turned to point down left
const held=(x,y,s)=>`<g transform="translate(${x} ${y}) rotate(-45)" stroke-linejoin="round">${s}</g>`
const shapes={
  pen(color){
    const all='<path d="M0 0 8.5-3.7H33a2.6 2.6 0 0 1 2.6 2.6v2.2A2.6 2.6 0 0 1 33 3.7H8.5z"/>'
    // No rim at the nib, or it would hide the ink that has just been written
    const body='<path stroke-linecap="butt" d="M4.5-2 8.5-3.7H33a2.6 2.6 0 0 1 2.6 2.6v2.2A2.6 2.6 0 0 1 33 3.7H8.5L4.5 2"/>'
    return draw([2,29],held(2,29.5,rim(body)+`<g stroke="${dark}" stroke-width="1.4"><g fill="${color}">${all}</g><path fill="#fff4dc" d="M0 0 8.5-3.7V3.7z"/><path d="M28.5-3.7V3.7" fill="none"/></g><path fill="${color}" stroke="${dark}" stroke-width=".9" d="M0 0 3.9-1.7V1.7z"/>`))
  },
  fountain(color){
    const nib='<path d="M0 0C4-.9 7.5-4 12-4V4C7.5 4 4 .9 0 0z"/>',body='<path d="M12-3.4H33.4A2.4 2.4 0 0 1 35.8-1V1a2.4 2.4 0 0 1-2.4 2.4H12z"/>'
    return draw([2,29],held(2,29.5,rim('<path stroke-linecap="butt" d="M6-2.4C8-3.4 10-4 12-4M6 2.4C8 3.4 10 4 12 4"/>'+body)+`<g stroke="${dark}" stroke-width="1.3"><g fill="${color}">${body}</g><path fill="${dark}" d="M12-3.4h4.5v6.8H12z"/><g fill="#f5c451">${nib}</g><path d="M1 0H7.6" fill="none" stroke-width="1"/><circle cx="8.4" cy="0" r="1" fill="${dark}" stroke="none"/></g>`))
  },
  pencil(color){
    const body='<path d="M9.5-3.6H32a2.4 2.4 0 0 1 2.4 2.4v2.4A2.4 2.4 0 0 1 32 3.6H9.5z"/>'
    return draw([2,29],held(2,29.5,rim('<path stroke-linecap="butt" d="M5-1.9 9.5-3.6M5 1.9 9.5 3.6"/>'+body)+`<g stroke="${dark}" stroke-width="1.3"><g fill="#f2b632">${body}</g><path fill="#f7dcae" d="M0 0 9.5-3.6V3.6z"/><path fill="#ec8f9b" d="M30-3.6h2a2.4 2.4 0 0 1 2.4 2.4v2.4A2.4 2.4 0 0 1 32 3.6h-2z"/><path d="M10-1.1H29.5" fill="none" stroke-width=".8" opacity=".55"/></g><path fill="${color}" stroke="${dark}" stroke-width=".8" d="M0 0 4.2-1.6V1.6z"/>`))
  },
  marker(color){
    const all='<path d="M0-1.6 6.5-3.2 10.5-5H31a2.4 2.4 0 0 1 2.4 2.4v5.2A2.4 2.4 0 0 1 31 5H10.5L6.5 3.2H0z"/>'
    return draw([3,28],held(3,28.5,rim(all)+`<g stroke="${dark}" stroke-width="1.4"><g fill="white">${all}</g><path fill="${color}" d="M0-1.6 6.5-3.2V3.2H0zM14.5-5H25.5V5H14.5z"/></g>`))
  },
  eraser(){
    const all='<path d="M2-5.4H25a2.6 2.6 0 0 1 2.6 2.6v5.6A2.6 2.6 0 0 1 25 5.4H2A2.6 2.6 0 0 1-.6 2.8v-5.6A2.6 2.6 0 0 1 2-5.4z"/>'
    return draw([6,25],held(6,25.5,rim(all)+`<g stroke="${dark}" stroke-width="1.4"><g fill="#4f8fe0">${all}</g><path fill="#ff9fa8" d="M10.5-5.4H2A2.6 2.6 0 0 0-.6-2.8v5.6A2.6 2.6 0 0 0 2 5.4h8.5z"/></g>`))
  },
  // For the chalkboard: a block of wood with grey felt below, white with chalk where it wipes
  felt(){
    const all='<path d="M1.5-7H27a2.4 2.4 0 0 1 2.4 2.400V4.600A2.4 2.4 0 0 1 27 7H1.500A2.4 2.4 0 0 1-.9 4.600V-4.600A2.400 2.400 0 0 1 1.500-7z"/>'
    return draw([6,25],held(6,25.5,rim(all)+`<g stroke="${dark}" stroke-width="1.4"><g fill="#c98d4f">${all}</g><path fill="#6b7479" d="M9.500-7H1.500A2.400 2.400 0 0 0-.9-4.600V4.600A2.400 2.400 0 0 0 1.500 7h8z"/><path fill="none" stroke="#eef0ea" stroke-width="1.5" stroke-linecap="round" d="M.7-4.400V4.400"/><path fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.100" d="M12.500-4.600H26"/></g>`))
  },
  scissors(){
    const all='<circle cx="7.5" cy="8" r="3.6"/><circle cx="7.5" cy="24" r="3.6"/><path d="M10.2 10.6 26.5 25.5M10.2 21.4 26.5 6.5"/>'
    return draw([16,16],rim(all,2.2)+`<g fill="none" stroke="${dark}" stroke-width="2.2" stroke-linecap="round">${all}</g><circle cx="16" cy="16" r="1.5" fill="#e5484d"/>`)
  },
  laser(){return draw([16,16],'<circle cx="16" cy="16" r="9" fill="#fb354b" opacity=".25"/><circle cx="16" cy="16" r="6.6" fill="#ff9fb0"/><circle cx="16" cy="16" r="5.4" fill="white"/><circle cx="16" cy="16" r="4" fill="#fb354b"/>')}
}
// The part of a stroke that goes is as large as this circle
export const ring=r=>{
  const c=r+1.5,svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${2*c}" height="${2*c}"><circle cx="${c}" cy="${c}" r="${r}" fill="#ffffff80" stroke="#0c8e7e" stroke-width="1.5"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(c)} ${Math.round(c)},crosshair`
}
// The same on a chalkboard: a felt eraser within the circle that it wipes clean
export const feltRing=r=>{
  const c=r+1.5,w=r*1.62,h=r*1.02,x=c-w/2,y=c-h/2,e=Math.min(3.5,r*.22)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${2*c}" height="${2*c}"><circle cx="${c}" cy="${c}" r="${r}" fill="#ffffff1c" stroke="#f1f4ec" stroke-opacity=".75" stroke-width="1.2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${e}" fill="#6b7479" stroke="${dark}"/><rect x="${x}" y="${y}" width="${w}" height="${h*.62}" rx="${e}" fill="#c98d4f" stroke="${dark}"/><path d="M${x+e} ${y+h*.16}H${x+w-e}" stroke="#fff" stroke-opacity=".5"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(c)} ${Math.round(c)},crosshair`
}
export const pointer=(tool,color)=>shapes[tool](color)
