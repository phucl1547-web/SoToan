// Draws the pictures in labs/pictures, which stand in for six of PhET's whose use is not free: three are cut from a
// photograph of an actor without permission, one is a screenshot of another site, two are PhET's own on request only.
//   node tools/phet/pictures.mjs
// pack.mjs puts <repo>/<name>.svg in the place of <repo>/images/<name>.png or .svg. The size has to stay the same.
import fs from 'node:fs'
import {join} from 'node:path'
import {root,work} from './common.mjs'
const put=(repo,name,w,h,box,body)=>{const dir=join(root,'labs/pictures',repo);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(join(dir,name+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${body}</svg>\n`)}

// ---- A pupil in a jumper, in the measure of the simulation, whose charges move inside the outline of the body
const line='stroke="#20303a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"',wool='#2b8a7e',shade='#1f6f66',cloth='#35506e',skin='#f0c39c',shoe='#8a4b32'
put('john-travoltage','body',238,513,'260 60 202.3 436.05',`
<path d="M309 312C300 352 292 402 284 452L322 460C332 414 352 372 382 334z" fill="${cloth}" ${line}/>
<path d="M282 448C274 462 268 476 268 488L346 491C349 480 338 473 326 470L323 457z" fill="${shoe}" ${line}/><path d="M268 485L346 488" stroke="#fff" stroke-width="2.4"/>
<path d="M386 108C352 110 322 138 300 182C278 226 268 276 270 322C312 336 372 336 410 324C400 296 398 268 402 240C408 208 410 176 402 142C400 128 396 116 386 108z" fill="${wool}" ${line}/>
<path d="M271 308C314 321 368 321 405 310" fill="none" stroke="${shade}" stroke-width="4"/><path d="M303 236C300 262 306 286 318 300" fill="none" stroke="${shade}" stroke-width="3"/>
<path d="M362 146C352 164 356 184 366 200C376 218 392 238 410 247C424 254 440 244 440 231C440 220 434 212 426 204C414 192 404 172 398 152C390 134 370 132 362 146z" fill="${wool}" ${line}/>
<path d="M384 110C390 126 398 136 406 142L422 126L396 100z" fill="${skin}" ${line}/>
<path d="M382 108C388 124 396 138 405 146C410 142 414 138 416 133C404 128 396 118 392 104z" fill="${shade}" ${line}/>
<path d="M392 92C390 74 402 65 418 65C434 65 443 76 443 90C443 95 445 99 449 104C451 107 449 109 445 109C445 114 444 118 443 121C440 128 432 131 422 130C406 128 394 112 392 92z" fill="${skin}" ${line}/>
<path d="M396 112C386 100 383 84 391 74C400 62 424 58 438 68C444 72 446 78 444 83C434 84 424 83 416 79C416 87 412 93 407 94C408 101 404 109 396 112z" fill="#4a3526" ${line}/>
<ellipse cx="409" cy="101" rx="5" ry="7" fill="${skin}" ${line}/><circle cx="434" cy="96" r="2.6" fill="#20303a"/><path d="M429 88q5-3 10 0" fill="none" ${line}/><path d="M431 116q6 3 11 0" fill="none" ${line}/>`)
put('john-travoltage','leg',130,157,'0 0 130 157',`<path d="M6 30C2 12 18 2 32 5C46 9 50 22 52 36L78 98L46 116z" fill="${cloth}" ${line}/><path d="M43 113L76 97C84 104 92 104 104 97C116 91 127 90 128 99C128 106 98 128 78 152C74 156 68 153 65 148z" fill="${shoe}" ${line}/><path d="M126 103C106 118 90 134 75 153" fill="none" stroke="#fff" stroke-width="2.4"/>`)
put('john-travoltage','arm',112,68,'0 0 112 68',`<path d="M76 20C82 14 90 10 97 11L109 9C112 10 111 14 109 15L98 18C100 20 100 23 98 25C99 28 98 31 95 32C94 36 90 38 84 37L76 38z" fill="${skin}" ${line}/><path d="M97 18L88 20M98 25L89 26M95 32L88 32" fill="none" stroke="#20303a" stroke-width="1.3"/><path d="M4 32C18 22 46 22 70 17L78 40C56 50 30 62 8 61C0 56 -1 40 4 32z" fill="${wool}" ${line}/><path d="M66 18L74 42" stroke="${shade}" stroke-width="4"/>`)

// ---- A house
const wall='stroke="#26333b" stroke-width="5" stroke-linejoin="round"',pane=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#bfe3f2" ${wall}/><path d="M${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}" ${wall}/>`
put('number-line-distance','house',525,556,'0 0 525 556',`<rect x="372" y="40" width="54" height="120" fill="#a9674a" ${wall}/><rect x="52" y="226" width="421" height="300" fill="#f6e3b8" ${wall}/><path d="M262 26L508 236H17z" fill="#c8553d" ${wall}/><circle cx="262" cy="160" r="33" fill="#bfe3f2" ${wall}/>${pane(92,286,96,104)}${pane(337,286,96,104)}<path d="M212 526V352a50 50 0 0 1 100 0V526z" fill="#2f7f86" ${wall}/><circle cx="292" cy="444" r="8" fill="#f6d365" ${wall}/><rect x="180" y="520" width="164" height="30" rx="5" fill="#c9ced1" ${wall}/>`)

// ---- The side of the Earth with the Americas, seen from above the equator: rough coasts by longitude and latitude
const land=[[[-168,66],[-156,71],[-130,70],[-115,69],[-95,70],[-82,68],[-94,59],[-88,56],[-80,52],[-78,60],[-70,61],[-62,57],[-56,52],[-66,50],[-60,46],[-70,43],[-76,36],[-81,31],[-80,26],[-83,30],[-90,29],[-97,27],[-97,21],[-91,18],[-87,21],[-88,16],[-83,14],[-82,9],[-77,8],[-85,11],[-94,16],[-105,20],[-112,30],[-110,24],[-117,33],[-124,40],[-125,49],[-135,58],[-150,60],[-160,56],[-162,62]],
  [[-77,8],[-72,12],[-62,10],[-51,4],[-44,-2],[-35,-6],[-39,-15],[-42,-23],[-49,-28],[-57,-37],[-65,-42],[-68,-50],[-66,-55],[-74,-52],[-74,-42],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-79,1]],
  [[-54,82],[-28,83],[-20,75],[-34,67],[-44,60],[-52,66],[-58,75],[-72,78]],[[-85,22],[-78,23],[-74,20],[-78,20]],[[-84,73],[-72,73],[-62,66],[-70,63],[-76,68]],[[-118,73],[-104,73],[-106,69],[-116,70]]]
const at=([lon,lat])=>{const a=(lon+88)*Math.PI/180,b=lat*Math.PI/180;return [300+300*Math.cos(b)*Math.sin(a),300-300*Math.sin(b)].map(v=>v.toFixed(1)).join(' ')}
const edge=n=>{const p=[];for(let i=0;i<=24;i++)p.push([-178+i*7.5,n+(i%3-1)*1.6*Math.sign(n)]);return 'M'+p.map(at).join('L')+'L'+(n>0?'300 0':'300 600')+'z'}
put('faradays-electromagnetic-lab','earthWesternHemisphere',600,600,'0 0 600 600',`<defs><clipPath id="r"><circle cx="300" cy="300" r="300"/></clipPath><radialGradient id="g" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#3f8fd0"/><stop offset="1" stop-color="#1b4f8f"/></radialGradient></defs><g clip-path="url(#r)"><rect width="600" height="600" fill="url(#g)"/><path d="${land.map(l=>'M'+l.map(at).join('L')+'z').join('')}" fill="#4f9a52" stroke="#3d7f43" stroke-width="3" stroke-linejoin="round"/><path d="${edge(80)}${edge(-72)}" fill="#eef4f7"/></g>`)

// ---- Every known nuclide by protons and neutrons, coloured by its likeliest decay, from the numbers in PhET's own source
const data=fs.readFileSync(join(work,'shred/js/AtomData.ts'),'utf8'),after=name=>{const i=data.indexOf('= ',data.indexOf('export const '+name))+2,end=data.indexOf(data[i]==='['?'\n];':'\n};',i)+2;return new Function('return '+data.slice(i,end))()}
const decays=after('DECAYS_INFO_TABLE'),half=after('HalfLifeConstants'),stable=after('stableElementTable'),kinds={stable:'#1b1464',minus:'#94f5f5',plus:'#85caff',alpha:'#28d756',proton:'#f7025d',neutron:'#ff1fff',fission:'#7a1fd6',unknown:'#fff'},at_={}
const kind=(z,n)=>{
  if(stable[z]?.includes(n))return 'stable'
  const d=Object.entries(decays[z]?.[n]||{}).sort((a,b)=>(b[1]??-1)-(a[1]??-1))[0]?.[0];if(!d)return 'unknown'
  return /^2?B-/.test(d)?'minus':/^(2?EC|2?B\+)/.test(d)?'plus':/^A/.test(d)?'alpha':/^\d?P/.test(d)?'proton':/^\d?N/.test(d)?'neutron':/^SF/.test(d)?'fission':'unknown'
}
const top=Math.max(...Object.keys(half).map(Number)),far=Math.max(...Object.values(half).flatMap(o=>Object.keys(o).map(Number)))
for(let z=0;z<=top;z++)for(const n of new Set([...Object.keys(half[z]||{}),...stable[z]||[]].map(Number)))(at_[kind(z,n)]??=[]).push(`M${n} ${top-z}h.9v.9h-.9z`)
const arrow='stroke="#111" stroke-width=".9" fill="none"',name=(x,y,t)=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="8.5" fill="#111">${t}</text>`
const wide=far+26,tall=wide*1367/1948,low=top+5,up=low+7-tall
put('build-a-nucleus','fullNuclideChart',1948,1367,`-14 ${up.toFixed(2)} ${wide} ${tall.toFixed(2)}`,`<rect x="-14" y="${up.toFixed(2)}" width="${wide}" height="${tall.toFixed(2)}" fill="#fff"/>${Object.entries(at_).map(([k,d])=>`<path fill="${kinds[k]}" stroke="#6b7a86" stroke-width=".12" d="${d.join('')}"/>`).join('')}<path d="M-4 ${low-3}V-6M-7 1L-4 -8L-1 1M0 ${low}H${far+7}M${far} ${low-3}L${far+9} ${low}L${far} ${low+3}" ${arrow}/>${name(-13,5,'Z')}${name(far-4,low-6,'N')}`)
console.log('Z to',top,'N to',far)
console.log(Object.entries(at_).map(([k,d])=>k+' '+d.length).join(', '))
