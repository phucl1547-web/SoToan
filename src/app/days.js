// The days on which there was a stretch of work with the clock: how many minutes, and how many stretches were kept to
// their end. Only that is stored, on this computer. A day is coloured in once one stretch was finished.
import {app} from './state.js'
const key='so-toan:days:v1',most=400
export const dayOf=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
const before=(day,n)=>{const [y,m,d]=day.split('-').map(Number);return dayOf(new Date(y,m-1,d-n,12))}
export function read(){
  const all={}
  try{for(const [k,v] of Object.entries(JSON.parse(localStorage.getItem(key))||{}))if(/^\d{4}-\d\d-\d\d$/.test(k)&&v?.m>=0&&v.n>=0)all[k]={m:+v.m,n:+v.n}}catch{}
  return all
}
export function add(minutes,done){
  const all=read(),day=dayOf(),was=all[day]||{m:0,n:0};if(!done&&minutes<1)return
  all[day]={m:was.m+Math.round(minutes),n:was.n+(done?1:0)}
  try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(Object.entries(all).sort().slice(-most))))}catch{}
}
export const forget=()=>{try{localStorage.removeItem(key)}catch{}}
// Days in a row up to today. Today may still come, and a single missed day in between does not break it
export function streak(all,today=dayOf()){
  let n=0,missed=all[today]?.n?0:-1
  for(let i=0;i<most;i++){if(all[before(today,i)]?.n){n++;missed=0}else if(++missed>1)break}
  return n
}
// Half a year as a grid for the shelf, a column for every week from Monday to Sunday
export function calendar(){
  const all=read(),today=dayOf();if(!app.days||!Object.keys(all).length)return ''
  const weeks=26,late=(new Date().getDay()+6)%7,n=streak(all,today),now=all[today]?.m||0,cells=[];let week=0
  for(let i=0;i<=late;i++)week+=all[before(today,i)]?.m||0
  for(let i=weeks*7-7+late;i>=0;i--){
    const day=before(today,i),v=all[day],[y,m,d]=day.split('-')
    cells.push(`<i class="${v?.n?'d'+Math.min(3,v.n):v?'some':''}${i?'':' now'}" title="${+d}/${+m}/${y}${v?` · ${v.m} phút`:''}"></i>`)
  }
  return `<div class="days"><div><b>${n} ngày liền</b><small>Hôm nay ${now} phút</small><small>Tuần này ${week} phút</small></div><div class="weeks" role="img" aria-label="Lịch những ngày đã học">${cells.join('')}</div></div>`
}
