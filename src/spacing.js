// Rows are islands of overlapping ink. Never tear a letter, image or diagram in two.
// Objects keep their original order, including transparent highlighter strokes.
export function gapAt(page,y,box){
  const spans=page.objs.map(o=>{
    const b=box(o),pad=o.kind==='stroke'?Math.max(2,o.size||0):o.kind==='geo'?Math.max(3,o.size||o.pen||0):1
    return {o,top:b.y-pad,bottom:b.y+b.h+pad}
  }).sort((a,b)=>a.top-b.top)
  const rows=[]
  for(const s of spans){
    let row=rows.at(-1)
    if(!row||s.top>row.bottom+2)rows.push(row={top:s.top,bottom:s.bottom,items:[]})
    row.items.push(s.o);row.bottom=Math.max(row.bottom,s.bottom)
  }
  const start=rows.findIndex(r=>y<=(r.top+r.bottom)/2)
  if(start<0)return null
  const first=rows[start].top,last=rows.at(-1).bottom,above=rows[start-1]?.bottom??0
  const cut=Math.max(above,Math.min(first,y))
  const below=new Set(rows.slice(start).flatMap(r=>r.items))
  const min=Math.min(0,above+6-first)
  return {below,cut,plan(distance){
    const dy=Math.max(min,Math.min(distance,page.h))
    const next=dy>0?rows.findIndex((r,i)=>i>=start&&r.bottom+dy>page.h):-1
    if(next<0)return {dy}
    // Keep a complete row together on a continuation page, even if it straddles the break.
    const top=rows[next].top,room=page.h-(last-top)
    if(room<0)return {dy:0,oversize:true}
    const offset=Math.min(room,Math.max(Math.min(24,room/2),top+dy-page.h))-top
    return {dy,offset,breakAt:top,overflow:new Set(rows.slice(next).flatMap(r=>r.items))}
  }}
}

// Build new page objects only once on release. This also keeps Undo's snapshot immutable.
export function applyGap(page,gap,plan,transform){
  const current={...page,objs:[]}
  const extra={w:page.w,h:page.h,paper:page.bg?'dots':page.paper,objs:[]}
  if(page.rule)extra.rule=page.rule
  if(page.shrunk)extra.shrunk=page.shrunk
  if(Number.isInteger(page.slide))extra.slide=page.slide
  for(const o of page.objs){
    if(!gap.below.has(o)){current.objs.push(o);continue}
    const carry=plan.overflow?.has(o),copy={...o}
    transform(copy,o,0,carry?plan.offset:plan.dy)
    ;(carry?extra:current).objs.push(copy)
  }
  return extra.objs.length?[current,extra]:[current]
}
