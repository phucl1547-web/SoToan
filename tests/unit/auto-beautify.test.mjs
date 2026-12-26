import assert from 'node:assert/strict'
import {tidy,clusters,portion,levels} from '../../src/autowriting.js'
import {answer,serve} from '../../src/tidyserve.js'
import {
  write,fraction,sup,sub,axis,arrow,rectangle,table,underline,
  root,lim,sumLimits,scribble
} from './handwriting.mjs'

const LEVELS=['light','natural','strong']

const check=(name,fn)=>{fn();console.log(`✓ ${name}`)}

function boxOf(pts){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of pts){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}
  return {l,t,r,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}
}

function applied(strokes,res){
  return strokes.map((s,i)=>res[i]??s.pts)
}

function roughness(pts){
  let sum=0
  for(let i=1;i<pts.length-1;i++){
    const mx=(pts[i-1][0]+pts[i+1][0])/2,my=(pts[i-1][1]+pts[i+1][1])/2
    sum+=Math.hypot(pts[i][0]-mx,pts[i][1]-my)
  }
  return sum
}

function spread(vals){return Math.max(...vals)-Math.min(...vals)}

function mad(vals){
  const s=vals.slice().sort((a,b)=>a-b)
  const med=s[Math.floor(s.length/2)]
  return vals.reduce((a,v)=>a+Math.abs(v-med),0)/vals.length
}

function assertValidOutput(strokes,res){
  assert.equal(res.length,strokes.length,'output length must match strokes')
  for(let i=0;i<strokes.length;i++){
    if(res[i]===null)continue
    const orig=strokes[i].pts,next=res[i]
    assert.equal(next.length,orig.length,`stroke ${i}: point count changed`)
    for(let j=0;j<orig.length;j++){
      assert.equal(next[j].length,3,`stroke ${i} pt ${j}: bad tuple`)
      assert.ok(Number.isFinite(next[j][0])&&Number.isFinite(next[j][1]),`stroke ${i} pt ${j}: non-finite`)
      assert.equal(next[j][2],orig[j][2],`stroke ${i} pt ${j}: pressure changed`)
    }
  }
}

// x' = ax+by+c and y' = dx+ey+f that fit best how a stroke went from one place to another
function movement(from,to){
  const n=from.length,mx=from.reduce((s,p)=>s+p[0],0)/n,my=from.reduce((s,p)=>s+p[1],0)/n
  let xx=1e-6,xy=0,yy=1e-6;for(const [x,y] of from){xx+=(x-mx)**2;xy+=(x-mx)*(y-my);yy+=(y-my)**2}
  const fit=k=>{let u=0,v=0;const m=to.reduce((s,p)=>s+p[k],0)/n;from.forEach(([x,y],i)=>{u+=(x-mx)*(to[i][k]-m);v+=(y-my)*(to[i][k]-m)});const d=xx*yy-xy*xy,a=(u*yy-v*xy)/d,b=(v*xx-u*xy)/d;return ([x,y])=>m+a*(x-mx)+b*(y-my)}
  const f=fit(0),g=fit(1);return p=>[f(p),g(p)]
}

function assertUntouched(strokes,label){
  for(const lvl of LEVELS){
    const copy=structuredClone(strokes)
    const res=tidy(strokes,lvl)
    assert.deepEqual(strokes,copy,`${label} (${lvl}): input mutated`)
    assert.equal(res.length,strokes.length,`${label} (${lvl}): bad length`)
    assert.ok(res.every(x=>x===null),`${label} (${lvl}): expected all null, got clusters=${JSON.stringify(clusters(strokes))}`)
  }
}

function shiftStrokes(strokes,dx,dy,dt=0){
  return strokes.map(s=>({
    ...s,
    pts:s.pts.map(([x,y,p])=>[x+dx,y+dy,p]),
    from:s.from+dt,to:s.to+dt
  }))
}

function scaleStrokes(strokes,k){
  return strokes.map(s=>({
    ...s,
    pts:s.pts.map(([x,y,p])=>[x*k,y*k,p]),
    size:s.size*k
  }))
}

function toBoxes(strokes){
  return strokes.map(s=>{
    const b=boxOf(s.pts)
    return {l:b.l,t:b.t,r:b.r,b:b.b,n:s.pts.length,from:s.from,to:s.to}
  })
}

// 1. Words visibly change: measured against the same words from a hand that does not tremble. A letter that stood off the
// line or was too large has to come back most of the way, more so at the strong level.
check('words come clearly closer to an even hand at natural and strong, and shake less at all levels',()=>{
  const phrases=['Điện thế','cường độ dòng điện','Ta có','nghiệm','phương trình','được','tiếng Việt','dẫn giữa mặt']
  const off={none:[0,0],light:[0,0],natural:[0,0],strong:[0,0]};let words=0,changed=0
  for(const seed of [1,2,3,4,5,6])for(const phrase of phrases){
    const o={h:40,slant:.12,seed},strokes=write(phrase,{...o,wobble:1,jitter:1}),even=write(phrase,{...o,wobble:0,jitter:0})
    assert.equal(strokes.length,even.length)
    const cls=clusters(strokes).filter(c=>c.kind==='word')
    assert.ok(cls.length>=phrase.split(' ').length,`expected words in "${phrase}"`)
    const seen={none:strokes.map(s=>s.pts)}
    for(const lvl of LEVELS){
      const copy=structuredClone(strokes),res=tidy(strokes,lvl)
      assert.deepEqual(strokes,copy,'input must not be mutated');assertValidOutput(strokes,res)
      assert.ok(res.some(x=>x!==null),`"${phrase}" seed=${seed} (${lvl}) did not change`)
      const after=seen[lvl]=applied(strokes,res),rough=l=>l.reduce((a,pts)=>a+roughness(pts),0)
      assert.ok(rough(after)<.75*rough(seen.none),`"${phrase}" seed=${seed} (${lvl}): still shaking, ${rough(seen.none).toFixed(0)} -> ${rough(after).toFixed(0)}`)
    }
    for(const c of cls){
      const ids=c.strokes.filter(i=>boxOf(even[i].pts).h>=22);if(ids.length<2)continue
      words++
      const was=[]
      for(const [lvl,pts] of Object.entries(seen)){
        // Feet against where an even hand has them, heights as a share of what they would be
        const foot=mad(ids.map(i=>boxOf(pts[i]).b-boxOf(even[i].pts).b)),size=mad(ids.map(i=>boxOf(pts[i]).h/boxOf(even[i].pts).h))
        off[lvl][0]+=foot;off[lvl][1]+=size;was.push(foot/40+size)
      }
      if(was[3]<was[0])changed++
    }
  }
  const part=(lvl,k)=>off[lvl][k]/off.none[k]
  console.log(`  ${words} words; left of the unevenness, line/height: natural ${part('natural',0).toFixed(2)}/${part('natural',1).toFixed(2)}, strong ${part('strong',0).toFixed(2)}/${part('strong',1).toFixed(2)}`)
  assert.ok(words>=60&&changed>=words*.9,`better in ${changed} of ${words} words`)
  for(const [k,natural,strong] of [[0,.55,.42],[1,.85,.8]]){
    assert.ok(part('natural',k)<natural,`natural leaves ${part('natural',k)}`)
    assert.ok(part('strong',k)<strong,`strong leaves ${part('strong',k)}`)
    assert.ok(part('strong',k)<part('natural',k),'strong goes further than natural')
  }
})

// 2. Every mark stays with its letter, also when written late, also ế ộ ẫ ữ ặ.
check('Vietnamese marks stay with their letters, including late marks and ế ộ ẫ ữ ặ',()=>{
  const words=['thế','độ','dẫn','giữa','mặt','Điện','tiếng','nghiệm','cường','được','phương','trình']
  for(const late of [false,true]){
    for(const seed of [1,4,7]){
      for(const w of words){
        const strokes=write(w,{h:40,wobble:.9,jitter:.8,slant:.10,seed,late})
        for(const lvl of LEVELS){
          const res=tidy(strokes,lvl)
          assertValidOutput(strokes,res)
          assert.ok(res.some(x=>x!==null),`"${w}" late=${late} seed=${seed} (${lvl}) should be tidied`)
          const after=applied(strokes,res)
          // Every mark stroke (h < 20) stays close to its nearest body stroke and on the same side.
          const bodies=strokes.map((s,i)=>({i,b0:boxOf(s.pts),b1:boxOf(after[i])})).filter(o=>o.b0.h>=22).map(o=>({...o,how:movement(strokes[o.i].pts,after[o.i])}))
          const marks=strokes.map((s,i)=>({i,b0:boxOf(s.pts),b1:boxOf(after[i])})).filter(o=>o.b0.h<22)
          for(const m of marks){
            // Find original owner body.
            let owner=bodies[0],best=Infinity
            for(const b of bodies){
              const dx=Math.max(0,b.b0.l-m.b0.cx,m.b0.cx-b.b0.r)
              const d=dx*3+Math.hypot(m.b0.cx-b.b0.cx,m.b0.cy-b.b0.cy)*.2
              if(d<best){best=d;owner=b}
            }
            // Moved, sized and leaned just as its letter was, which for a horn may also be the one before
            const near=bodies.map(b=>[Math.max(0,b.b0.l-m.b0.cx,m.b0.cx-b.b0.r),b]).sort((x,y)=>x[0]-y[0]).slice(0,2)
            const off=Math.min(...near.map(([,b])=>Math.max(...strokes[m.i].pts.map((p,k)=>{const q=b.how(p);return Math.hypot(q[0]-after[m.i][k][0],q[1]-after[m.i][k][1])}))))
            assert.ok(off<3,`"${w}" late=${late} (${lvl}): mark ${m.i} came ${off.toFixed(2)} off its letter`)
            if(m.b0.b<=owner.b0.t)assert.ok(m.b1.cy<owner.b1.t+4,'above mark dropped into body')
            if(m.b0.t>=owner.b0.b)assert.ok(m.b1.t>owner.b1.b-2,'below mark rose into body')
          }
        }
      }
    }
  }
  // Stacked single letters alone stay untouched so marks stay exact.
  for(const ch of ['ế','ộ','ẫ','ữ','ặ']){
    assertUntouched(write(ch,{h:40,wobble:.5,jitter:.5,seed:2}),`single stacked ${ch}`)
  }
})

// 3. Every "Leave alone" category untouched at all 3 levels, across seeds, sizes and slants.
check('superscripts, subscripts, formulas and limits stay untouched',()=>{
  for(const seed of [1,2,3]){
    for(const [h,slant] of [[20,0],[40,.14],[110,-.10]]){
      assertUntouched(sup('x','2',{h,slant,wobble:.5,jitter:.5,seed}),`x² h=${h}`)
      assertUntouched(sub('a','1',{h,slant,wobble:.5,jitter:.5,seed}),`a₁ h=${h}`)
      assertUntouched(sup('10','−3',{h,slant,wobble:.5,jitter:.5,seed}),`10⁻³ h=${h}`)
      const x2=sup('x','2',{x:60,y:200,h,slant,wobble:.3,jitter:.4,seed})
      const x2r=Math.max(...x2.flatMap(s=>s.pts.map(p=>p[0])))
      const poly=[...x2,...write('+2x+1=0',{x:x2r+.18*h,y:200,h,slant,wobble:.3,jitter:.4,seed:seed+5})]
      assertUntouched(poly,`x²+2x+1=0 h=${h}`)
      assertUntouched(lim('x=0',{h,slant,wobble:.4,jitter:.4,seed}),`lim h=${h}`)
      assertUntouched(sumLimits('i=1','n',{h,jitter:.4,seed}),`∑ limits h=${h}`)
    }
  }
})

check('fractions, bars, roots, operators, brackets and integrals stay untouched',()=>{
  for(const seed of [1,2]){
    for(const [h,slant] of [[24,0],[40,.12],[90,-.10]]){
      assertUntouched(fraction('x+1','2',{h,slant,jitter:.4,seed}),`fraction h=${h}`)
      assertUntouched(fraction('a','b',{h,slant,jitter:.4,seed}),`fraction a/b h=${h}`)
      // Long bar
      const longBar=[{pts:Array.from({length:30},(_,i)=>[60+i*h*.15,200,.5]),from:1000,to:1150,size:h*.06}]
      assertUntouched(longBar,`long bar h=${h}`)
      assertUntouched(root('x+1',{h,slant,jitter:.4,seed}),`root(x+1) h=${h}`)
      assertUntouched(root('2',{h,slant,jitter:.4,seed}),`root(2) h=${h}`)
      for(const op of ['=','+','−','<','≤','a = b','a + b','a − b','a < b','a ≤ b']){
        assertUntouched(write(op,{h,slant,jitter:.3,seed}),`op "${op}" h=${h}`)
      }
      assertUntouched(write('(x+1)',{h,slant,jitter:.3,seed}),`(x+1) h=${h}`)
      assertUntouched(write('(Điện thế)',{h,slant,jitter:.3,seed}),`(Điện thế) h=${h}`)
      assertUntouched(write('∫',{h,slant,jitter:.3,seed}),`integral h=${h}`)
      assertUntouched(write('12 + 34',{h,slant,jitter:.3,seed}),`12 + 34 h=${h}`)
      assertUntouched(write('2x + 1 = 0',{h,slant,jitter:.3,seed}),`2x + 1 = 0 h=${h}`)
    }
  }
})

check('arrows, axes, ticks, tables, underlines, boxes, checks, crosses, drawings and scribbles stay untouched',()=>{
  for(const seed of [1,2]){
    for(const h of [25,40,100]){
      assertUntouched(arrow({h,jitter:.3,seed}),`arrow h=${h}`)
      assertUntouched(axis({h,ticks:4,vertical:true,jitter:.3,seed}),`axes h=${h}`)
      assertUntouched(axis({h,ticks:3,vertical:false,jitter:.3,seed}),`single axis h=${h}`)
      assertUntouched(table(2,3,{h,cells:[['x','0','1'],['y','2','4']],jitter:.3,seed}),`table h=${h}`)
      assertUntouched(underline('Điện thế',{h,jitter:.3,seed}),`underline h=${h}`)
      assertUntouched(rectangle({h,around:'Điện thế',singleStroke:false,jitter:.3,seed}),`4-stroke box h=${h}`)
      assertUntouched(rectangle({h,around:'Ta có',singleStroke:true,jitter:.3,seed}),`1-stroke box h=${h}`)
      assertUntouched(rectangle({h,singleStroke:false,jitter:.3,seed}),`rectangle h=${h}`)
      assertUntouched(write('✓',{h,jitter:.3,seed}),`tick mark h=${h}`)
      assertUntouched(write('×',{h,jitter:.3,seed}),`cross h=${h}`)
      assertUntouched(scribble({h,strokes:1,turns:14,seed}),`scribble h=${h}`)
      assertUntouched(scribble({h,strokes:6,turns:8,seed}),`shading h=${h}`)
    }
  }
})

check('standalone numbers only smooth (light), keeping place and size',()=>{
  for(const num of ['12','2026']){
    const strokes=write(num,{h:40,wobble:.8,jitter:1,seed:2})
    for(const lvl of LEVELS){
      const res=tidy(strokes,lvl)
      assertValidOutput(strokes,res)
      const after=applied(strokes,res)
      for(let i=0;i<strokes.length;i++){
        const b0=boxOf(strokes[i].pts),b1=boxOf(after[i])
        // Endpoints never translate/scale under light smoothing.
        assert.deepEqual(after[i][0],strokes[i].pts[0],`${num} (${lvl}): start point moved`)
        assert.deepEqual(after[i].at(-1),strokes[i].pts.at(-1),`${num} (${lvl}): end point moved`)
        assert.ok(Math.abs(b1.b-b0.b)<2.5&&Math.abs(b1.h-b0.h)<3,`${num} (${lvl}): size/place changed`)
      }
    }
  }
})

check('size outliers and isolated strokes stay untouched',()=>{
  const words=write('Điện thế',{x:60,y:200,h:40,wobble:.6,jitter:.6,seed:1})
  const giant=write('A',{x:420,y:200,h:120,seed:1})
  const tiny=write('a',{x:560,y:200,h:10,seed:1})
  const all=[...words,...giant,...tiny]
  for(const lvl of LEVELS){
    const res=tidy(all,lvl)
    assertValidOutput(all,res)
    // Giant and tiny strokes stay null while Điện thế still tidies.
    for(let i=words.length;i<all.length;i++){
      assert.equal(res[i],null,`outlier stroke ${i} should be null`)
    }
    assert.ok(res.slice(0,words.length).some(x=>x!==null),'normal words next to outliers should still tidy')
  }
  assertUntouched(write('a',{h:40,jitter:1,seed:1}),'single letter')
  assertUntouched([{pts:[[100,100,.5]],from:1000,to:1050,size:2}],'single point dot')
})

// Below them it looks as if they were words: a word as an index, and a letter of a word that is only off the line
check('v with a word as its index stays, an untidy word does not pass for one with an index',()=>{
  for(const seed of [1,2,3,4]){
    const v=write('v',{x:80,y:200,h:40,wobble:.4,jitter:.5,seed}),r=Math.max(...v.flatMap(s=>s.pts.map(p=>p[0])))
    assertUntouched([...v,...write('đầu',{x:r+3,y:216,h:22,wobble:.3,jitter:.4,seed:seed+9})],`v đầu ${seed}`)
    const word=write('trình',{h:40,jitter:.5,seed});word.at(-1).pts.forEach(p=>{p[1]+=9})
    assert.ok(clusters(word).every(c=>c.kind==='word'),`trình with a low last letter ${seed}: ${JSON.stringify(clusters(word))}`)
  }
})

check('the 2 of sin²x stays where it is, the dot of the i makes no word with a tone of it',()=>{
  const right=l=>Math.max(...l.flatMap(s=>s.pts.map(p=>p[0])))
  for(const seed of [1,2,3,4,5]){
    const o={h:40,wobble:.4,jitter:.5,seed},f=write('sin',{...o,x:80,y:200}),e=write('2',{...o,x:right(f)+3,y:172,h:20}),x=write('x',{...o,x:right(e)+5,y:200}),all=[...f,...e,...x]
    for(const lvl of LEVELS){const res=tidy(all,lvl);for(let i=f.length;i<f.length+e.length;i++)assert.equal(res[i],null,`sin²x seed ${seed} ${lvl}: ${JSON.stringify(clusters(all))}`)}
  }
})

check('short words between words are tidied as well, k is not taken for <',()=>{
  let short=0,all=0
  for(const seed of [1,2,3,4,5,6]){
    const s=write('phương trình cho ta giá trị',{h:40,wobble:.6,jitter:.5,seed}),got=clusters(s).filter(c=>c.why==='too short to tell').length,out=tidy(s,'strong')
    all+=2;short+=2-got
    assert.ok(out.filter(Boolean).length>=s.length*.6,`only ${out.filter(Boolean).length} of ${s.length} strokes`)
  }
  assert.ok(short>=all*.8,`${short} of ${all} short words`)
})

// 4. Mixed line, two lines, odd order, doubled points, one-point stroke, empty, broken data.
check('mixed line "Ta có x² = 4" tidies clear words and leaves formula untouched',()=>{
  const w1=write('Ta có',{x:60,y:200,h:40,wobble:.9,jitter:.9,seed:2})
  const r1=Math.max(...w1.flatMap(s=>s.pts.map(p=>p[0])))
  const x2=sup('x','2',{x:r1+38,y:200,h:40,wobble:.4,jitter:.5,seed:2})
  const r2=Math.max(...x2.flatMap(s=>s.pts.map(p=>p[0])))
  const eq4=write('= 4',{x:r2+34,y:200,h:40,wobble:.4,jitter:.5,seed:2})
  const line=[...w1,...x2,...eq4]
  for(const lvl of LEVELS){
    const res=tidy(line,lvl)
    assertValidOutput(line,res)
    assert.ok(res.slice(0,w1.length).some(x=>x!==null),`Ta có should tidy (${lvl})`)
    for(let i=w1.length;i<line.length;i++){
      assert.equal(res[i],null,`formula stroke ${i} should stay null (${lvl})`)
    }
  }
})

check('two lines at once tidy independently without merging',()=>{
  const l1=write('Điện thế',{x:60,y:200,h:40,wobble:.8,jitter:.8,seed:1})
  const l2=write('phương trình',{x:60,y:310,h:40,wobble:.8,jitter:.8,seed:2})
  const both=[...l1,...l2]
  const res=tidy(both,'natural')
  assertValidOutput(both,res)
  assert.ok(res.slice(0,l1.length).some(x=>x!==null),'line 1 should tidy')
  assert.ok(res.slice(l1.length).some(x=>x!==null),'line 2 should tidy')
  const after=applied(both,res)
  const b1=Math.max(...after.slice(0,l1.length).flatMap(pts=>pts.map(p=>p[1])))
  const t2=Math.min(...after.slice(l1.length).flatMap(pts=>pts.map(p=>p[1])))
  assert.ok(b1<t2,'two lines must stay separated vertically')
})

check('strokes in odd order still tidy words cleanly',()=>{
  const orig=write('Điện thế',{x:60,y:200,h:40,wobble:.8,jitter:.8,seed:3})
  const odd=orig.slice().reverse()
  const res=tidy(odd,'natural')
  assertValidOutput(odd,res)
  assert.ok(res.some(x=>x!==null),'reversed stroke order should still tidy')
})

check('doubled points, one-point stroke, empty list and broken data never throw',()=>{
  assert.deepEqual(tidy([]),[])
  assert.deepEqual(clusters([]),[])
  assert.deepEqual(tidy([{pts:[[50,50,.5]],from:100,to:140,size:2}]),[null])

  // Doubled points
  const w=write('nghiệm',{h:40,wobble:.7,jitter:.8,seed:1})
  const doubled=w.map(s=>({...s,pts:s.pts.flatMap(p=>[p,[...p]])}))
  const resD=tidy(doubled,'natural')
  assertValidOutput(doubled,resD)
  assert.ok(resD.some(x=>x!==null),'doubled points word should still tidy')

  // Broken data: NaN, Infinity, missing p, empty pts, null entry
  const broken=[
    {pts:[[NaN,100,.5],[20,100,.5]],from:1,to:2,size:2},
    {pts:[[10,20],[30,40]],from:3,to:4,size:2},
    {pts:[[10,Infinity,.5]],from:5,to:6,size:2},
    {pts:[],from:7,to:8,size:2},
    null,
    undefined
  ]
  const resB=tidy(broken,'natural')
  assert.deepEqual(resB,broken.map(()=>null))
  assert.equal(clusters(broken).length,broken.length)
})

// 5. Scale and translation invariance.
check('scale (30x and 1/30x) and translation do not change the answer',()=>{
  const base=write('phương trình',{x:60,y:200,h:40,wobble:.9,jitter:.8,slant:.1,seed:2})
  const rBase=tidy(base,'natural')
  assertValidOutput(base,rBase)
  assert.ok(rBase.some(x=>x!==null))

  // Translation
  const moved=shiftStrokes(base,1450,-620)
  const rMoved=tidy(moved,'natural')
  assertValidOutput(moved,rMoved)
  for(let i=0;i<base.length;i++){
    assert.equal(rMoved[i]===null,rBase[i]===null,`shift null mismatch at ${i}`)
    if(!rBase[i])continue
    for(let j=0;j<rBase[i].length;j++){
      assert.ok(Math.abs((rMoved[i][j][0]-1450)-rBase[i][j][0])<1e-6,'x shift invariance')
      assert.ok(Math.abs((rMoved[i][j][1]+620)-rBase[i][j][1])<1e-6,'y shift invariance')
    }
  }

  // Scaling by 30 and 1/30
  for(const k of [30,1/30]){
    const scaled=scaleStrokes(base,k)
    const rScaled=tidy(scaled,'natural')
    assertValidOutput(scaled,rScaled)
    for(let i=0;i<base.length;i++){
      assert.equal(rScaled[i]===null,rBase[i]===null,`scale ${k} null mismatch at ${i}`)
      if(!rBase[i])continue
      for(let j=0;j<rBase[i].length;j++){
        assert.ok(Math.abs(rScaled[i][j][0]/k-rBase[i][j][0])<1e-4,`scale ${k} x invariance`)
        assert.ok(Math.abs(rScaled[i][j][1]/k-rBase[i][j][1])<1e-4,`scale ${k} y invariance`)
      }
    }
  }
})

// 6. portion: below limits, above limits cutting between words (including late marks), long scribble.
check('an index or an exponent between words keeps its place and size',()=>{
  const right=l=>Math.max(...l.flatMap(s=>s.pts.map(p=>p[0]))),h=40;let seed=0,words=0
  for(const make of [sup,sub])for(const [base,small] of [['x','2'],['a','1'],['n','2'],['10','3'],['x','1']])for(let k=0;k<8;k++){
    const o={h,wobble:.6,jitter:.6,seed:++seed},a=write('dòng điện',{...o,x:40,y:200}),f=make(base,small,{...o,x:right(a)+h*1.1,y:200}),b=write('nghiệm',{...o,x:right(f)+h*1.1,y:200}),all=[...a,...f,...b]
    for(const level of LEVELS){
      const out=tidy(all,level);if(out.some((p,i)=>p&&(i<a.length||i>=a.length+f.length)))words++
      f.forEach((s,i)=>{const p=out[a.length+i];if(!p)return;const u=boxOf(s.pts),v=boxOf(p);for(const e of 'ltrb')assert.ok(Math.abs(u[e]-v[e])<.08*h,`${base} and ${small} (${level}, ${seed}): ${e} ${u[e]} -> ${v[e]}`)})
    }
  }
  assert.ok(words>=seed*3*.9,`the words beside them are tidied: ${words}`)
})

check('ink that is there already counts, but stays',()=>{
  for(const seed of [1,2,3]){
    const o={h:40,wobble:.8,jitter:.8,seed},s=write('dòng điện',{...o,x:40,y:200}),n=write('dòng',{...o,x:40,y:200}).length,old=s.map((q,i)=>i<n?{...q,fixed:true}:q)
    for(const level of LEVELS){const out=tidy(old,level);assert.ok(out.slice(0,n).every(p=>!p),'the old word stays');assert.ok(out.slice(n).some(Boolean),'the new one is tidied')}
    // A late mark does not pull the letter it belongs to
    const late=write('có',o),mark=late.length-1;for(const q of late.slice(0,mark))q.fixed=true;const out=tidy(late,'strong');assert.ok(out.slice(0,mark).every(p=>!p));if(out[mark]){const u=boxOf(late[mark].pts),v=boxOf(out[mark]);assert.ok(Math.hypot(u.cx-v.cx,u.cy-v.cy)<2)}
    // The lower half of a fraction, written after the bar has been judged alone
    const f=fraction('a','b',{h:40,seed}).map((q,i,l)=>i<l.length-1?{...q,fixed:true}:q);assertUntouched(f,'fraction with its upper half there')
  }
})

check('the thread answers for copies, in the order they came, and says so if it cannot',()=>{
  const s=write('dòng điện',{h:40,wobble:.8,jitter:.8,seed:2}),pack=(q,more={})=>({pts:Float64Array.from(q.pts.flat()),size:q.size,from:q.from,to:q.to,...more}),direct=tidy(s,'natural')
  const a=answer({level:'natural',strokes:s.map(q=>pack(q)),more:false});assert.equal(a.take,s.length);assert.equal(a.moved.length,s.length)
  a.moved.forEach((m,i)=>{assert.equal(!m,!direct[i]);if(m){assert.ok(m instanceof Float64Array);assert.equal(m.length,s[i].pts.length*2);m.forEach((v,j)=>assert.equal(v,direct[i][j>>1][j%2]))}})
  // Those beside it are not answered for
  const w=answer({level:'natural',strokes:[...write('Ta',{h:40,x:-200}).map(q=>pack(q,{fixed:true})),...s.map(q=>pack(q))],more:false});assert.equal(w.moved.length,s.length)
  // With more to come, the last word waits for the rest of it
  const m=answer({level:'natural',strokes:s.map(q=>pack(q)),more:true});assert.ok(m.take<s.length&&m.take>0);assert.ok(m.moved.length<=m.take)
  const said=[],self={postMessage:(...q)=>said.push(q)};serve(self);self.onmessage({data:{id:7,level:'natural',strokes:s.map(q=>pack(q)),more:false}});assert.equal(said[0][0].id,7);assert.ok(said[0][1].every(b=>b instanceof ArrayBuffer))
  self.onmessage({data:{id:8,strokes:null}});assert.equal(said[1][0].id,8);assert.ok(said[1][0].error)
})

check('portion handles below limits, word borders with late marks, and long scribbles',()=>{
  assert.deepEqual(portion([]),{take:0,skip:false})

  const w1=write('Điện',{x:60,y:200,h:40,late:true,seed:1})
  const w2=write('thế',{x:220,y:200,h:40,late:true,seed:2})
  const w3=write('cường',{x:360,y:200,h:40,late:true,seed:3})
  const all=[...w1,...w2,...w3]
  const boxes=toBoxes(all)

  // Below limits -> takes all
  assert.deepEqual(portion(boxes,{strokes:128,points:8000}),{take:boxes.length,skip:false})

  // Above stroke limit falling inside w2 -> cuts cleanly at end of w1
  const cutStroke=portion(boxes,{strokes:w1.length+2,points:8000})
  assert.deepEqual(cutStroke,{take:w1.length,skip:false})

  // Above point limit falling inside w3 -> cuts cleanly at end of w1+w2
  const pts12=boxes.slice(0,w1.length+w2.length).reduce((a,b)=>a+b.n,0)
  const cutPts=portion(boxes,{strokes:128,points:pts12+boxes[w1.length+w2.length].n+5})
  assert.deepEqual(cutPts,{take:w1.length+w2.length,skip:false})

  // One long scribble exceeding point limit -> skip:true and take>0
  const huge=[{l:0,t:0,r:200,b:100,n:9500,from:1000,to:2000}]
  const pHuge=portion(huge,{strokes:128,points:8000})
  assert.equal(pHuge.skip,true)
  assert.ok(pHuge.take>0)

  // Many overlapping scribble strokes exceeding stroke limit -> skip:true and take>0
  const dense=toBoxes(scribble({strokes:150,turns:6,h:40,seed:1}))
  const pDense=portion(dense,{strokes:128,points:50000})
  assert.equal(pDense.skip,true)
  assert.ok(pDense.take>0&&pDense.take<=128)
})

// 7. Performance benchmark: 128 strokes (~8000 points) in < 25 ms.
check('128 strokes (~8000 points) runs in under 25 ms',()=>{
  const batch=[]
  const vocab=['Điện thế','cường độ','dòng điện','phương trình','nghiệm được','Ta có']
  let row=0
  while(batch.length<128){
    const s=write(vocab[row%vocab.length],{x:60,y:160+row*110,h:40,wobble:.8,jitter:.8,seed:row+1})
    for(const st of s){
      if(batch.length<128)batch.push(st)
    }
    row++
  }
  // Warm up JIT once, then time.
  tidy(batch,'natural')
  let ms=Infinity,res
  // The best of five: a busy computer says nothing about the program
  for(let i=0;i<5;i++){
    const t0=performance.now()
    res=tidy(batch,'natural')
    ms=Math.min(ms,performance.now()-t0)
  }
  assertValidOutput(batch,res)
  assert.ok(ms<25,`too slow for 128 strokes: ${ms.toFixed(2)} ms`)
})
