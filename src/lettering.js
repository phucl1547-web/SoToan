// How names are written on the covers of the shelf, books and boards alike. One typeface for all of them: it is on every
// Mac and Windows computer and has every Vietnamese letter, so that no letter is borrowed from another one
export const titleFont=size=>`600 ${size}px Georgia,"Times New Roman",serif`
// Break a text into at most so many lines. `cut` says that not all of it found room
export function lines(c,text,width,most){
  const out=[];let row=''
  for(let word of text.split(/\s+/)){
    while(c.measureText(word).width>width&&word.length>1){let n=word.length;while(n>1&&c.measureText(word.slice(0,n)).width>width)n--;if(row){out.push(row);row=''}out.push(word.slice(0,n));word=word.slice(n)}
    if(row&&c.measureText(row+' '+word).width>width){out.push(row);row=word}else row=row?row+' '+word:word
  }
  if(row)out.push(row)
  if(out.length>most){out.length=most;while(c.measureText(out[most-1]+'…').width>width)out[most-1]=out[most-1].slice(0,-1);out[most-1]+='…';out.cut=true}
  return out
}
// The largest of some sizes at which all of it finds room. Each is [size, distance of the lines, how many]
export function fitted(c,text,width,sizes){
  for(const [size,gap,most] of sizes){c.font=titleFont(size);const rows=lines(c,text,width,most);if(!rows.cut||size===sizes.at(-1)[0])return {rows,gap}}
}
