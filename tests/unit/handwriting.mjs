// Synthetic Vietnamese pen-stroke generator for unit testing autowriting.js.
// Coordinates use y DOWN; y is the baseline and h is the lowercase x-height.

function makeRng(seed=1){
  let s=(seed>>>0)||1
  return ()=>{
    s=(s+0x6d2b79f5)>>>0
    let t=Math.imul(s^(s>>>15),1|s)
    t=(t+Math.imul(t^(t>>>7),61|t))^t
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

const STEP=.032 // ~3.2% of h per sample

function sampleLine(x0,y0,x1,y1,step=STEP){
  const len=Math.hypot(x1-x0,y1-y0)
  const n=Math.max(2,Math.ceil(len/step))
  const out=[]
  for(let i=0;i<=n;i++){
    const t=i/n
    out.push([x0+(x1-x0)*t,y0+(y1-y0)*t])
  }
  return out
}

function sampleQuad(x0,y0,cx,cy,x1,y1,step=STEP){
  const approx=Math.hypot(cx-x0,cy-y0)+Math.hypot(x1-cx,y1-cy)
  const n=Math.max(4,Math.ceil(approx/step))
  const out=[]
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t
    out.push([u*u*x0+2*u*t*cx+t*t*x1,u*u*y0+2*u*t*cy+t*t*y1])
  }
  return out
}

function sampleCubic(x0,y0,c1x,c1y,c2x,c2y,x1,y1,step=STEP){
  const approx=Math.hypot(c1x-x0,c1y-y0)+Math.hypot(c2x-c1x,c2y-c1y)+Math.hypot(x1-c2x,y1-c2y)
  const n=Math.max(5,Math.ceil(approx/step))
  const out=[]
  for(let i=0;i<=n;i++){
    const t=i/n,u=1-t
    const x=u*u*u*x0+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*x1
    const y=u*u*u*y0+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*y1
    out.push([x,y])
  }
  return out
}

function sampleArc(cx,cy,rx,ry,a0,a1,step=STEP){
  const approx=Math.abs(a1-a0)*Math.max(rx,ry)
  const n=Math.max(6,Math.ceil(approx/step))
  const out=[]
  for(let i=0;i<=n;i++){
    const a=a0+(a1-a0)*i/n
    out.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a)])
  }
  return out
}

function chain(...parts){
  const out=[]
  for(const p of parts){
    for(let i=0;i<p.length;i++){
      if(out.length&&i===0&&Math.hypot(p[0][0]-out.at(-1)[0],p[0][1]-out.at(-1)[1])<1e-6)continue
      out.push(p[i])
    }
  }
  return out
}

function dotStroke(cx,cy){
  return sampleArc(cx,cy,.032,.032,0,Math.PI*2,.045)
}

// Glyph definitions in normalized units: u in [0, w], v = 0 at baseline, v = -1 at x-height top.
// Each glyph returns {w, body: [poly, ...], marks: [poly, ...], top: -1 | -1.52}.
const PI=Math.PI

function baseGlyph(ch){
  switch(ch){
    // Lowercase letters
    case 'a': return {w:.72,top:-1,body:[
      chain(
        sampleArc(.34,-.50,.32,.48,-.35,-PI*1.92),
        sampleLine(.66,-.92,.66,-.04),
        sampleQuad(.66,-.04,.67,.01,.72,-.02)
      )
    ],marks:[]}
    case 'b': return {w:.70,top:-1,body:[
      chain(
        sampleLine(.06,-1.52,.06,0),
        sampleArc(.36,-.50,.30,.48,PI,PI*3)
      )
    ],marks:[]}
    case 'c': return {w:.62,top:-1,body:[
      sampleArc(.35,-.50,.31,.48,-.45,-PI*1.58)
    ],marks:[]}
    case 'd': return {w:.72,top:-1,body:[
      chain(
        sampleArc(.34,-.50,.32,.48,-.35,-PI*1.92),
        sampleLine(.66,-1.52,.66,-.02),
        sampleQuad(.66,-.02,.67,.01,.72,-.02)
      )
    ],marks:[]}
    case 'e': return {w:.66,top:-1,body:[
      chain(
        sampleLine(.06,-.52,.64,-.54),
        sampleArc(.35,-.50,.30,.48,-.08,-PI*1.65)
      )
    ],marks:[]}
    case 'f': return {w:.46,top:-1,body:[
      chain(
        sampleArc(.36,-1.32,.18,.20,-.2,-PI),
        sampleLine(.18,-1.32,.18,0)
      )
    ],marks:[sampleLine(.02,-.94,.42,-.94)]}
    case 'g': return {w:.70,top:-1,body:[
      chain(
        sampleArc(.34,-.50,.31,.48,-.30,-PI*1.95),
        sampleLine(.65,-.96,.65,.22),
        sampleArc(.36,.22,.29,.26,0,PI*.92)
      )
    ],marks:[]}
    case 'h': return {w:.68,top:-1,body:[
      chain(
        sampleLine(.06,-1.52,.06,0),
        sampleLine(.06,-.48,.08,-.72),
        sampleCubic(.08,-.72,.20,-1.05,.62,-1.02,.64,-.62),
        sampleLine(.64,-.62,.64,0)
      )
    ],marks:[]}
    case 'i': return {w:.18,top:-1,body:[
      chain(sampleLine(.09,-.96,.09,-.05),sampleQuad(.09,-.05,.10,.01,.16,-.03))
    ],marks:[dotStroke(.09,-1.24)]}
    case 'j': return {w:.26,top:-1,body:[
      chain(sampleLine(.20,-.96,.20,.24),sampleArc(.06,.24,.14,.22,0,PI*.9))
    ],marks:[dotStroke(.20,-1.24)]}
    case 'k': return {w:.62,top:-1,body:[
      sampleLine(.06,-1.52,.06,0),
      chain(sampleLine(.58,-.96,.08,-.46),sampleLine(.08,-.46,.60,0))
    ],marks:[]}
    case 'l': return {w:.20,top:-1,body:[
      chain(sampleLine(.09,-1.52,.09,-.06),sampleQuad(.09,-.06,.11,.01,.18,-.03))
    ],marks:[]}
    case 'm': return {w:1.06,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,0),
        sampleCubic(.06,-.72,.16,-1.04,.52,-1.02,.54,-.66),
        sampleLine(.54,-.66,.54,0),
        sampleCubic(.54,-.72,.64,-1.04,1.00,-1.02,1.02,-.66),
        sampleLine(1.02,-.66,1.02,0)
      )
    ],marks:[]}
    case 'n': return {w:.68,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,0),
        sampleCubic(.06,-.70,.18,-1.04,.60,-1.02,.62,-.64),
        sampleLine(.62,-.64,.62,0)
      )
    ],marks:[]}
    case 'o': return {w:.68,top:-1,body:[
      sampleArc(.34,-.50,.31,.48,-PI/2,-PI*2.5)
    ],marks:[]}
    case 'p': return {w:.70,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,.46),
        sampleLine(.06,.46,.06,-.52),
        sampleArc(.36,-.50,.30,.48,PI,PI*3)
      )
    ],marks:[]}
    case 'q': return {w:.70,top:-1,body:[
      chain(
        sampleArc(.34,-.50,.31,.48,-.3,-PI*1.92),
        sampleLine(.65,-.96,.65,.46)
      )
    ],marks:[]}
    case 'r': return {w:.46,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,0),
        sampleLine(.06,-.56,.09,-.76),
        sampleQuad(.09,-.76,.22,-1.02,.44,-.92)
      )
    ],marks:[]}
    case 's': return {w:.58,top:-1,body:[
      sampleCubic(.52,-.84,.08,-1.12,-.02,-.58,.30,-.48),
    ].map(first=>chain(first,sampleCubic(.30,-.48,.66,-.36,.54,.08,.04,-.12)))
    ,marks:[]}
    case 't': return {w:.44,top:-1,body:[
      chain(
        sampleLine(.20,-1.38,.20,-.12),
        sampleQuad(.20,-.12,.22,.02,.40,-.06)
      )
    ],marks:[sampleLine(.02,-.96,.42,-.96)]}
    case 'u': return {w:.68,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,-.32),
        sampleCubic(.06,-.32,.08,.05,.52,.04,.62,-.36),
        sampleLine(.62,-.98,.62,0)
      )
    ],marks:[]}
    case 'v': return {w:.62,top:-1,body:[
      chain(sampleLine(.04,-.98,.31,0),sampleLine(.31,0,.58,-.98))
    ],marks:[]}
    case 'w': return {w:.96,top:-1,body:[
      chain(
        sampleLine(.04,-.98,.24,0),
        sampleLine(.24,0,.48,-.68),
        sampleLine(.48,-.68,.72,0),
        sampleLine(.72,0,.92,-.98)
      )
    ],marks:[]}
    case 'x': return {w:.60,top:-1,body:[
      sampleLine(.04,-.96,.56,0),
      sampleLine(.56,-.96,.04,0)
    ],marks:[]}
    case 'y': return {w:.66,top:-1,body:[
      chain(
        sampleLine(.06,-.98,.06,-.32),
        sampleCubic(.06,-.32,.08,.05,.52,.04,.60,-.36),
        sampleLine(.60,-.98,.60,.22),
        sampleArc(.32,.22,.28,.24,0,PI*.9)
      )
    ],marks:[]}
    case 'z': return {w:.58,top:-1,body:[
      chain(
        sampleLine(.04,-.96,.54,-.96),
        sampleLine(.54,-.96,.04,0),
        sampleLine(.04,0,.54,0)
      )
    ],marks:[]}

    // Uppercase letters (height ~1.54)
    case 'A': return {w:.86,top:-1.54,body:[
      chain(sampleLine(.04,0,.43,-1.54),sampleLine(.43,-1.54,.82,0))
    ],marks:[sampleLine(.20,-.56,.66,-.56)]}
    case 'B': return {w:.78,top:-1.54,body:[
      sampleLine(.08,-1.54,.08,0),
      chain(
        sampleCubic(.08,-1.54,.78,-1.54,.76,-.80,.08,-.80),
        sampleCubic(.08,-.80,.86,-.80,.84,0,.08,0)
      )
    ],marks:[]}
    case 'C': return {w:.76,top:-1.54,body:[
      sampleArc(.46,-.77,.40,.75,-.55,-PI*1.48)
    ],marks:[]}
    case 'D': return {w:.82,top:-1.54,body:[
      chain(
        sampleLine(.10,-1.54,.10,0),
        sampleCubic(.10,0,.92,.02,.92,-1.56,.10,-1.54)
      )
    ],marks:[]}
    case 'E': return {w:.70,top:-1.54,body:[
      chain(sampleLine(.64,-1.54,.08,-1.54),sampleLine(.08,-1.54,.08,0),sampleLine(.08,0,.66,0))
    ],marks:[sampleLine(.08,-.78,.54,-.78)]}
    case 'F': return {w:.66,top:-1.54,body:[
      chain(sampleLine(.62,-1.54,.08,-1.54),sampleLine(.08,-1.54,.08,0))
    ],marks:[sampleLine(.08,-.78,.50,-.78)]}
    case 'G': return {w:.82,top:-1.54,body:[
      chain(
        sampleArc(.46,-.77,.40,.75,-.45,-PI*1.92),
        sampleLine(.78,-.66,.48,-.66)
      )
    ],marks:[]}
    case 'H': return {w:.80,top:-1.54,body:[
      sampleLine(.08,-1.54,.08,0),
      sampleLine(.72,-1.54,.72,0)
    ],marks:[sampleLine(.08,-.78,.72,-.78)]}
    case 'I': return {w:.24,top:-1.54,body:[
      sampleLine(.12,-1.54,.12,0)
    ],marks:[]}
    case 'J': return {w:.60,top:-1.54,body:[
      chain(sampleLine(.48,-1.54,.48,-.32),sampleArc(.26,-.32,.22,.32,0,PI*.92))
    ],marks:[]}
    case 'K': return {w:.76,top:-1.54,body:[
      sampleLine(.08,-1.54,.08,0),
      chain(sampleLine(.70,-1.54,.10,-.76),sampleLine(.10,-.76,.72,0))
    ],marks:[]}
    case 'L': return {w:.66,top:-1.54,body:[
      chain(sampleLine(.08,-1.54,.08,0),sampleLine(.08,0,.62,0))
    ],marks:[]}
    case 'M': return {w:1.06,top:-1.54,body:[
      chain(
        sampleLine(.08,0,.08,-1.54),
        sampleLine(.08,-1.54,.53,-.64),
        sampleLine(.53,-.64,.98,-1.54),
        sampleLine(.98,-1.54,.98,0)
      )
    ],marks:[]}
    case 'N': return {w:.80,top:-1.54,body:[
      chain(
        sampleLine(.08,0,.08,-1.54),
        sampleLine(.08,-1.54,.72,0),
        sampleLine(.72,0,.72,-1.54)
      )
    ],marks:[]}
    case 'O': return {w:.84,top:-1.54,body:[
      sampleArc(.42,-.77,.38,.75,-PI/2,-PI*2.5)
    ],marks:[]}
    case 'P': return {w:.74,top:-1.54,body:[
      chain(
        sampleLine(.08,0,.08,-1.54),
        sampleCubic(.08,-1.54,.82,-1.54,.80,-.74,.08,-.74)
      )
    ],marks:[]}
    case 'Q': return {w:.86,top:-1.54,body:[
      sampleArc(.42,-.77,.38,.75,-PI/2,-PI*2.5),
      sampleLine(.54,-.28,.82,.08)
    ],marks:[]}
    case 'R': return {w:.78,top:-1.54,body:[
      chain(
        sampleLine(.08,0,.08,-1.54),
        sampleCubic(.08,-1.54,.80,-1.54,.78,-.74,.08,-.74),
        sampleLine(.28,-.74,.74,0)
      )
    ],marks:[]}
    case 'S': return {w:.74,top:-1.54,body:[
      chain(
        sampleCubic(.66,-1.34,.06,-1.70,-.04,-.90,.38,-.76),
        sampleCubic(.38,-.76,.84,-.60,.72,.12,.06,-.18)
      )
    ],marks:[]}
    case 'T': return {w:.78,top:-1.54,body:[
      sampleLine(.39,-1.54,.39,0)
    ],marks:[sampleLine(.04,-1.52,.74,-1.52)]}
    case 'U': return {w:.82,top:-1.54,body:[
      chain(
        sampleLine(.08,-1.54,.08,-.42),
        sampleArc(.41,-.42,.33,.42,PI,0),
        sampleLine(.74,-.42,.74,-1.54)
      )
    ],marks:[]}
    case 'V': return {w:.82,top:-1.54,body:[
      chain(sampleLine(.06,-1.54,.41,0),sampleLine(.41,0,.76,-1.54))
    ],marks:[]}
    case 'W': return {w:1.14,top:-1.54,body:[
      chain(
        sampleLine(.06,-1.54,.28,0),
        sampleLine(.28,0,.57,-.96),
        sampleLine(.57,-.96,.86,0),
        sampleLine(.86,0,1.08,-1.54)
      )
    ],marks:[]}
    case 'X': return {w:.78,top:-1.54,body:[
      sampleLine(.06,-1.54,.72,0),
      sampleLine(.72,-1.54,.06,0)
    ],marks:[]}
    case 'Y': return {w:.78,top:-1.54,body:[
      chain(sampleLine(.06,-1.54,.39,-.74),sampleLine(.39,-.74,.72,-1.54)),
      sampleLine(.39,-.74,.39,0)
    ],marks:[]}
    case 'Z': return {w:.72,top:-1.54,body:[
      chain(sampleLine(.06,-1.54,.66,-1.54),sampleLine(.66,-1.54,.06,0),sampleLine(.06,0,.66,0))
    ],marks:[]}

    // Digits (uniform tall narrow height 1.44, w ~ 0.62)
    case '0': return {w:.64,top:-1.44,body:[
      sampleArc(.32,-.72,.28,.70,-PI/2,-PI*2.5)
    ],marks:[]}
    case '1': return {w:.24,top:-1.44,body:[
      sampleLine(.12,-1.44,.12,0)
    ],marks:[]}
    case '2': return {w:.64,top:-1.44,body:[
      chain(
        sampleCubic(.06,-1.18,.12,-1.54,.64,-1.50,.58,-1.06),
        sampleQuad(.58,-1.06,.48,-.62,.04,0),
        sampleLine(.04,0,.62,0)
      )
    ],marks:[]}
    case '3': return {w:.62,top:-1.44,body:[
      chain(
        sampleCubic(.08,-1.28,.64,-1.58,.64,-.84,.16,-.74),
        sampleCubic(.16,-.74,.72,-.68,.66,.12,.06,-.12)
      )
    ],marks:[]}
    case '4': return {w:.66,top:-1.44,body:[
      chain(sampleLine(.46,-1.44,.04,-.48),sampleLine(.04,-.48,.64,-.48)),
      sampleLine(.46,-1.44,.46,0)
    ],marks:[]}
    case '5': return {w:.62,top:-1.44,body:[
      chain(
        sampleLine(.56,-1.44,.10,-1.44),
        sampleLine(.10,-1.44,.08,-.82),
        sampleCubic(.08,-.82,.72,-.96,.68,.12,.04,-.12)
      )
    ],marks:[]}
    case '6': return {w:.62,top:-1.44,body:[
      chain(
        sampleCubic(.54,-1.36,.08,-1.48,-.02,-.56,.08,-.16),
        sampleArc(.33,-.36,.26,.34,PI*.85,-PI*1.25)
      )
    ],marks:[]}
    case '7': return {w:.60,top:-1.44,body:[
      chain(sampleLine(.04,-1.44,.58,-1.44),sampleLine(.58,-1.44,.18,0))
    ],marks:[]}
    case '8': return {w:.62,top:-1.44,body:[
      chain(
        sampleCubic(.31,-.74,-.06,-1.04,.06,-1.44,.31,-1.44),
        sampleCubic(.31,-1.44,.58,-1.44,.66,-1.04,.31,-.74),
        sampleCubic(.31,-.74,-.10,-.46,-.04,0,.31,0),
        sampleCubic(.31,0,.66,0,.70,-.46,.31,-.74)
      )
    ],marks:[]}
    case '9': return {w:.62,top:-1.44,body:[
      chain(
        sampleArc(.30,-1.08,.26,.34,-.1,-PI*2.1),
        sampleLine(.56,-1.12,.56,-.16),
        sampleQuad(.56,-.16,.44,.06,.12,-.04)
      )
    ],marks:[]}

    // Operators and math symbols
    case '+': return {w:.76,top:-.92,body:[
      sampleLine(.38,-.90,.38,-.12),
      sampleLine(.02,-.51,.74,-.51)
    ],marks:[]}
    case '-':
    case '−': return {w:.70,top:-.55,body:[
      sampleLine(.04,-.50,.66,-.50)
    ],marks:[]}
    case '=': return {w:.74,top:-.72,body:[
      sampleLine(.04,-.68,.70,-.68),
      sampleLine(.04,-.34,.70,-.34)
    ],marks:[]}
    case '<': return {w:.62,top:-.94,body:[
      chain(sampleLine(.58,-.92,.04,-.50),sampleLine(.04,-.50,.58,-.08))
    ],marks:[]}
    case '>': return {w:.62,top:-.94,body:[
      chain(sampleLine(.04,-.92,.58,-.50),sampleLine(.58,-.50,.04,-.08))
    ],marks:[]}
    case '≤': return {w:.64,top:-.98,body:[
      chain(sampleLine(.60,-.98,.04,-.58),sampleLine(.04,-.58,.60,-.18)),
      sampleLine(.06,-.02,.60,-.02)
    ],marks:[]}
    case '≥': return {w:.64,top:-.98,body:[
      chain(sampleLine(.04,-.98,.60,-.58),sampleLine(.60,-.58,.04,-.18)),
      sampleLine(.04,-.02,.58,-.02)
    ],marks:[]}
    case '(': return {w:.36,top:-1.36,body:[
      sampleQuad(.34,-1.36,-.30,-.58,.34,.20)
    ],marks:[]}
    case ')': return {w:.36,top:-1.36,body:[
      sampleQuad(.02,-1.36,.66,-.58,.02,.20)
    ],marks:[]}
    case '[': return {w:.36,top:-1.36,body:[
      chain(sampleLine(.34,-1.36,.04,-1.36),sampleLine(.04,-1.36,.04,.20),sampleLine(.04,.20,.34,.20))
    ],marks:[]}
    case ']': return {w:.36,top:-1.36,body:[
      chain(sampleLine(.02,-1.36,.32,-1.36),sampleLine(.32,-1.36,.32,.20),sampleLine(.32,.20,.02,.20))
    ],marks:[]}
    case '√': return {w:1.30,top:-1.36,body:[
      chain(
        sampleLine(.04,-.52,.24,0),
        sampleLine(.24,0,.56,-1.34),
        sampleLine(.56,-1.34,1.28,-1.34)
      )
    ],marks:[]}
    case '∫': return {w:.52,top:-1.65,body:[
      chain(
        sampleCubic(.50,-1.56,.34,-1.76,.26,-1.40,.26,-.65),
        sampleCubic(.26,-.65,.26,.10,.18,.48,.02,.28)
      )
    ],marks:[]}
    case '∑': return {w:.86,top:-1.44,body:[
      chain(
        sampleLine(.82,-1.44,.04,-1.44),
        sampleLine(.04,-1.44,.52,-.72),
        sampleLine(.52,-.72,.04,0),
        sampleLine(.04,0,.82,0)
      )
    ],marks:[]}
    case '×': return {w:.62,top:-.92,body:[
      sampleLine(.06,-.86,.56,-.16),
      sampleLine(.56,-.86,.06,-.16)
    ],marks:[]}
    case '✓': return {w:.90,top:-1.25,body:[
      chain(sampleLine(.04,-.42,.30,0),sampleLine(.30,0,.88,-1.25))
    ],marks:[]}
    case '.': return {w:.16,top:-.1,body:[dotStroke(.08,-.04)],marks:[]}
    case ',': return {w:.18,top:-.1,body:[sampleQuad(.10,-.08,.12,.06,.02,.18)],marks:[]}
    default: return {w:.60,top:-1,body:[sampleArc(.30,-.50,.26,.46,0,PI*2)],marks:[]}
  }
}

// Build Vietnamese diacritic stroke(s) for a decomposed character.
function buildGlyph(ch){
  let barType=''
  let norm=ch
  if(ch==='đ'){norm='d';barType='d'}
  else if(ch==='Đ'){norm='D';barType='D'}
  const parts=norm.normalize('NFD')
  const base=parts[0]
  const g=baseGlyph(base)
  const body=g.body.map(p=>p.slice())
  const marks=g.marks.map(p=>p.slice())
  const w=g.w,top=g.top,cx=w/2

  let hasCap=false
  const tones=[]
  for(let i=1;i<parts.length;i++){
    const cp=parts.charCodeAt(i)
    if(cp===0x0302){ // circumflex ^
      hasCap=true
      marks.push(chain(
        sampleLine(cx-.20,top-.12,cx,top-.33),
        sampleLine(cx,top-.33,cx+.20,top-.12)
      ))
    }else if(cp===0x0306){ // breve ˘
      hasCap=true
      marks.push(sampleArc(cx,top-.28,.19,.16,.15,PI-.15))
    }else if(cp===0x031B){ // horn (ơ, ư)
      marks.push(sampleCubic(w-.05,top+.12,w+.12,top+.08,w+.14,top-.12,w-.02,top-.14))
    }else if(cp===0x0323){ // dot below (nặng)
      marks.push(dotStroke(cx,.18))
    }else if(cp===0x0301||cp===0x0300||cp===0x0309||cp===0x0303){
      tones.push(cp)
    }
  }
  if(barType==='d')marks.push(sampleLine(.42,-1.30,.86,-1.30))
  else if(barType==='D')marks.push(sampleLine(-.06,-.78,.40,-.78))

  const ty=hasCap?top-.42:top-.15
  for(const cp of tones){
    if(cp===0x0301){ // sắc
      const ox=hasCap?.08:0
      marks.push(sampleLine(cx-.06+ox,ty,cx+.14+ox,ty-.25))
    }else if(cp===0x0300){ // huyền
      const ox=hasCap?-.08:0
      marks.push(sampleLine(cx-.14+ox,ty-.25,cx+.06+ox,ty))
    }else if(cp===0x0309){ // hỏi
      marks.push(chain(
        sampleArc(cx,ty-.19,.11,.10,PI*.85,-PI*.35),
        sampleQuad(cx+.06,ty-.10,cx-.02,ty-.04,cx+.02,ty)
      ))
    }else if(cp===0x0303){ // ngã
      marks.push(chain(
        sampleQuad(cx-.20,ty-.06,cx-.10,ty-.22,cx,ty-.10),
        sampleQuad(cx,ty-.10,cx+.10,ty+.02,cx+.20,ty-.14)
      ))
    }
  }
  return {w,body,marks}
}

// Convert a normalized polyline to a pen stroke with slant, wobble, jitter, pressure and timing.
function makeStroke(rawPts,{ox,oy,h,slant,scale,dSlant,jitter,rng,clock,speed,size}){
  const n=rawPts.length
  const totalSlant=slant+dSlant
  const pts=[]
  let len=0
  for(let i=0;i<n;i++){
    const [u,v]=rawPts[i]
    let x=ox+u*h*scale-totalSlant*(v*h*scale)
    let y=oy+v*h*scale
    if(jitter>0&&i>0&&i<n-1){
      // Alternating + random transverse shake so smoothing visibly improves roughness.
      const prev=rawPts[i-1],next=rawPts[i+1]
      const tx=next[0]-prev[0],ty=next[1]-prev[1],tl=Math.hypot(tx,ty)||1
      const nx=-ty/tl,ny=tx/tl
      const amp=((i%2?1:-1)*.65+(rng()*2-1)*.35)*.028*jitter*h
      x+=nx*amp;y+=ny*amp
    }
    const t=n>1?i/(n-1):.5
    const p=.35+.50*Math.pow(Math.sin(PI*t),.6)+(.04*(rng()*2-1))
    pts.push([x,y,Math.round(p*10000)/10000])
    if(i>0)len+=Math.hypot(x-pts[i-1][0],y-pts[i-1][1])
  }
  const dur=Math.round((80+Math.min(220,(len/(h||1))*55+rng()*40))/speed)
  const from=clock.t
  const to=from+Math.max(40,dur)
  clock.t=to+Math.round((60+rng()*140)/speed)
  return {pts,from,to,size:size??h*.06}
}

export const write=(text,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1,late=false}={})=>{
  const rng=makeRng(seed)
  const clock={t:1000}
  const out=[]
  let cx=x
  const words=String(text).split(' ')
  for(let wi=0;wi<words.length;wi++){
    const word=words[wi]
    const pendingMarks=[]
    for(const ch of word){
      const g=buildGlyph(ch)
      const dy=wobble?(rng()*2-1)*.10*wobble*h:0
      const sc=wobble?1+(rng()*2-1)*.13*wobble:1
      const dSlant=wobble?(rng()*2-1)*.05*wobble:0
      const dx=wobble?(rng()*2-1)*.06*wobble*h:0
      const ox=cx+dx,oy=y+dy
      const params={ox,oy,h,slant,scale:sc,dSlant,jitter,rng,clock,speed}
      for(const poly of g.body)out.push(makeStroke(poly,params))
      if(late){
        for(const poly of g.marks)pendingMarks.push({poly,params})
      }else{
        for(const poly of g.marks)out.push(makeStroke(poly,params))
      }
      cx+=g.w*h*sc+.18*h
    }
    if(late&&pendingMarks.length){
      // Emit marks after the whole word in reverse/mixed order like real handwriting.
      for(let i=pendingMarks.length-1;i>=0;i--){
        out.push(makeStroke(pendingMarks[i].poly,pendingMarks[i].params))
      }
    }
    if(wi<words.length-1){
      cx+=.78*h
      clock.t+=Math.round((120+rng()*140)/speed)
    }
  }
  return out
}

function advanceClock(strokes,base=1000){
  return strokes.length?strokes.at(-1).to+120:base
}

function shiftTime(strokes,dt){
  return strokes.map(s=>({...s,from:s.from+dt,to:s.to+dt}))
}

function spanX(strokes){
  let l=Infinity,r=-Infinity
  for(const s of strokes)for(const [px] of s.pts){if(px<l)l=px;if(px>r)r=px}
  return {l,r,w:r-l}
}

export function fraction(num,den,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+101)
  const nh=h*.82
  const nStrokes=write(num,{x:x+.15*h,y:y-.45*h,h:nh,slant,wobble,jitter,seed,speed})
  const dStrokes=write(den,{x:x+.15*h,y:y+1.36*h,h:nh,slant,wobble,jitter,seed:seed+17,speed})
  const nb=spanX(nStrokes),db=spanX(dStrokes)
  const bl=Math.min(nb.l,db.l)-.20*h,br=Math.max(nb.r,db.r)+.20*h
  const barY=y-.18*h
  const clock={t:advanceClock(nStrokes)}
  const bar=makeStroke(sampleLine(0,0,(br-bl)/h,0),{
    ox:bl,oy:barY,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed
  })
  const dt=clock.t-dStrokes[0].from
  return [...nStrokes,bar,...shiftTime(dStrokes,dt)]
}

export function sup(base,exp,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const bStrokes=write(base,{x,y,h,slant,wobble,jitter,seed,speed})
  const bb=spanX(bStrokes)
  const eStrokes=write(exp,{x:bb.r+.08*h,y:y-.68*h,h:h*.55,slant,wobble,jitter,seed:seed+29,speed})
  const dt=advanceClock(bStrokes)-eStrokes[0].from
  return [...bStrokes,...shiftTime(eStrokes,dt)]
}

export function sub(base,idx,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const bStrokes=write(base,{x,y,h,slant,wobble,jitter,seed,speed})
  const bb=spanX(bStrokes)
  const iStrokes=write(idx,{x:bb.r+.08*h,y:y+.32*h,h:h*.55,slant,wobble,jitter,seed:seed+37,speed})
  const dt=advanceClock(bStrokes)-iStrokes[0].from
  return [...bStrokes,...shiftTime(iStrokes,dt)]
}

export function axis({x=60,y=200,h=40,length=6,ticks=4,vertical=false,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+211)
  const clock={t:1000}
  const base={ox:x,oy:y,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed}
  const out=[]
  out.push(makeStroke(sampleLine(0,0,length,0),base))
  out.push(makeStroke(chain(
    sampleLine(length-.35,-.20,length,0),
    sampleLine(length,0,length-.35,.20)
  ),base))
  for(let i=1;i<=ticks;i++){
    const tx=(length*.8*i)/(ticks+1)
    out.push(makeStroke(sampleLine(tx,-.16,tx,.16),base))
  }
  if(vertical){
    out.push(makeStroke(sampleLine(length*.15,length*.25,length*.15,-length*.65),base))
    out.push(makeStroke(chain(
      sampleLine(length*.15-.20,-length*.65+.35,length*.15,-length*.65),
      sampleLine(length*.15,-length*.65,length*.15+.20,-length*.65+.35)
    ),base))
  }
  return out
}

export function arrow({x=60,y=200,h=40,length=2.4,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+223)
  const clock={t:1000}
  const base={ox:x,oy:y,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed}
  return [
    makeStroke(sampleLine(0,-.5,length,-.5),base),
    makeStroke(chain(
      sampleLine(length-.35,-.72,length,-.5),
      sampleLine(length,-.5,length-.35,-.28)
    ),base)
  ]
}

export function rectangle({x=60,y=200,h=40,w=4,height=2.2,singleStroke=false,around='',jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+307)
  const clock={t:1000}
  const out=[]
  let rl=x,rt=y-height*h,rw=w,rh=height
  if(around){
    const inner=write(around,{x:x+.4*h,y:y-.4*h,h,jitter,seed,speed})
    out.push(...inner)
    clock.t=advanceClock(inner)
    const b=spanX(inner)
    rl=b.l-.4*h;rw=(b.r-b.l)/h+.8
    rt=y-2.1*h;rh=2.5
  }
  const base={ox:rl,oy:rt,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed}
  if(singleStroke){
    out.push(makeStroke(chain(
      sampleLine(0,0,rw,0),sampleLine(rw,0,rw,rh),
      sampleLine(rw,rh,0,rh),sampleLine(0,rh,0,0)
    ),base))
  }else{
    out.push(
      makeStroke(sampleLine(0,0,rw,0),base),
      makeStroke(sampleLine(rw,0,rw,rh),base),
      makeStroke(sampleLine(rw,rh,0,rh),base),
      makeStroke(sampleLine(0,rh,0,0),base)
    )
  }
  return out
}

export function table(rows=2,cols=3,{x=60,y=200,h=40,cellW=2.4,cellH=1.5,cells=null,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+401)
  const clock={t:1000}
  const W=cols*cellW,H=rows*cellH
  const base={ox:x,oy:y,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed}
  const out=[]
  for(let r=0;r<=rows;r++)out.push(makeStroke(sampleLine(0,r*cellH,W,r*cellH),base))
  for(let c=0;c<=cols;c++)out.push(makeStroke(sampleLine(c*cellW,0,c*cellW,H),base))
  if(cells){
    for(let r=0;r<cells.length;r++){
      for(let c=0;c<cells[r].length;c++){
        if(!cells[r][c])continue
        const tx=x+(c+.2)*cellW*h,ty=y+(r+.78)*cellH*h
        const ws=write(cells[r][c],{x:tx,y:ty,h:h*.75,jitter,seed:seed+r*13+c,speed})
        const dt=clock.t-ws[0].from
        out.push(...shiftTime(ws,dt))
        clock.t=out.at(-1).to+100
      }
    }
  }
  return out
}

export function underline(text,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+503)
  const ws=write(text,{x,y,h,slant,wobble,jitter,seed,speed})
  const b=spanX(ws)
  const clock={t:advanceClock(ws)}
  const bar=makeStroke(sampleLine(0,0,(b.w+.3*h)/h,0),{
    ox:b.l-.15*h,oy:y+.25*h,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed
  })
  return [...ws,bar]
}

export function root(radicand,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const rng=makeRng(seed+601)
  const inner=write(radicand,{x:x+.72*h,y,h,slant,wobble,jitter,seed,speed})
  const b=spanX(inner)
  const over=(b.r-x)/h+.22
  const clock={t:1000}
  const rad=makeStroke(chain(
    sampleLine(0,-.52,.22,0),
    sampleLine(.22,0,.55,-1.40),
    sampleLine(.55,-1.40,over,-1.40)
  ),{ox:x,oy:y,h,slant:0,scale:1,dSlant:0,jitter,rng,clock,speed})
  const dt=clock.t-inner[0].from
  return [rad,...shiftTime(inner,dt)]
}

export function lim(under,{x=60,y=200,h=40,slant=0,wobble=0,jitter=0,seed=1,speed=1}={}){
  const top=write('lim',{x,y,h,slant,wobble,jitter,seed,speed})
  const subS=write(under,{x:x-.1*h,y:y+.82*h,h:h*.58,slant,wobble,jitter,seed:seed+19,speed})
  const dt=advanceClock(top)-subS[0].from
  return [...top,...shiftTime(subS,dt)]
}

export function sumLimits(below,above,{x=60,y=200,h=40,jitter=0,seed=1,speed=1}={}){
  const s=write('∑',{x,y,h,jitter,seed,speed})
  const lo=write(below,{x:x-.2*h,y:y+.78*h,h:h*.50,jitter,seed:seed+7,speed})
  const hi=write(above,{x:x+.15*h,y:y-1.70*h,h:h*.50,jitter,seed:seed+13,speed})
  const d1=advanceClock(s)-lo[0].from
  const lo2=shiftTime(lo,d1)
  const d2=advanceClock(lo2)-hi[0].from
  return [...s,...lo2,...shiftTime(hi,d2)]
}

export function scribble({x=60,y=200,h=40,strokes=1,turns=14,seed=1,speed=1}={}){
  const rng=makeRng(seed+701)
  const clock={t:1000}
  const out=[]
  for(let k=0;k<strokes;k++){
    const pts=[]
    for(let i=0;i<=turns;i++){
      const px=x+(i/turns)*2.2*h+(rng()*2-1)*.15*h
      const py=y+(i%2?-1:0)*1.1*h+(rng()*2-1)*.15*h
      if(i===0){pts.push([px,py]);continue}
      const prev=pts.at(-1)
      const seg=sampleLine(prev[0],prev[1],px,py,h*.04)
      for(let j=1;j<seg.length;j++)pts.push(seg[j])
    }
    const from=clock.t,to=from+Math.round(240/speed)
    clock.t=to+80
    out.push({pts:pts.map(([px,py],i)=>[px,py,.5+.2*Math.sin(i)]),from,to,size:h*.06})
  }
  return out
}
