import assert from 'node:assert/strict'
import {createCalculator} from '../../src/calc/engine.js'
import {keys} from '../../src/calc/keys.js'

// Keep template boundaries visible even when adjacent strings are split into tokens.
function row(r) {
  return r.map(o=>{
    if (typeof o==='string') return o
    const a=o.a && row(o.a)
    switch (o.t) {
      case 'cursor': return '|'
      case 'box': return '□'
      case 'sup': return '^{'+a+'}'
      case 'sub': return '_{'+a+'}'
      case 'small': return 'small{'+a+'}'
      case 'frac': return '['+a+'/'+row(o.b)+']'
      case 'sqrt': return '√{'+a+'}'
      case 'root': return '√['+row(o.n)+']{'+a+'}'
      case 'abs': return 'abs{'+a+'}'
      case 'log': return 'log['+row(o.b)+']{'+a+'}'
      case 'diff': return 'diff['+row(o.at)+']{'+a+'}'
      case 'int': case 'sum': case 'prod': return o.t+'['+row(o.lo)+','+row(o.hi)+']{'+a+'}'
      default: assert.fail(JSON.stringify(o))
    }
  }).join('')
}
let c,chapter
const tested=new Set(),ids=new Set(keys.map(k=>k.id))
function press(seq) {
  for (const key of seq.split(' ').filter(Boolean)) {
    for (const id of /^\d+$/.test(key)?key:[key]) {
      assert(ids.has(id),id)
      c.press(id)
    }
  }
}
function start(name,seq='',random) {
  chapter=name
  c=createCalculator({random})
  press(seq)
}
function view(n,seq,kind,marks={}) {
  const label=chapter+'_'+String(n).padStart(2,'0')
  tested.add(label)
  press(seq)
  const v=c.view()
  assert.equal(v.kind,kind,label+' '+seq+' '+JSON.stringify(v))
  for (const [k,val] of Object.entries(marks)) assert.equal(v.marks[k],val,label+' '+k)
  return v
}
function calc(n,seq,input,result=null,marks={}) {
  const v=view(n,seq,'calc',marks)
  assert.deepEqual([row(v.input),v.result && row(v.result),v.more],[input,result,!!marks.pause],chapter+' '+n+' '+seq)
}
function lines(n,seq,expected,marks={}) {
  const v=view(n,seq,'lines',marks)
  // A value at the right of its name is written behind it; what is being asked for is the dark line
  const said=[]
  for (const l of v.lines) l.same?said.push(said.pop()+row(l.row)):said.push((l.right?'»':'')+row(l.row).replace(/^(\S+) =/,'$1='))
  assert.deepEqual(said,expected,chapter+' '+n+' '+seq)
}
function list(n,seq,title,items,first=1) {
  const v=view(n,seq,'list')
  assert.equal(v.title,title)
  assert.equal(v.top,0)
  assert.deepEqual(v.items,items.map((s,i)=>['123456789AB'[first-1+i],s]))
}
function grid(n,seq,form,cells,at,line,head=[],side=[]) {
  const v=view(n,seq,'grid')
  assert.deepEqual([v.form && row(v.form),v.cells.map(r=>r.map(row)),v.at,row(v.line),v.head.map(row),v.side.map(row)],
    [form,cells,at,line,head,side],chapter+' '+n)
}
const linear='shift menu 1 3 ',rad='shift menu 2 2 ',line={math:false},radian={angle:'R'}
start('07_Inputting')
calc(1,'2 lp 5 add 4 rp sub 2 mul neg 3 eq','2(5+4)−2×−3','24')
calc(3,'6 div 2 lp 1 add 2 rp eq','6÷(2(1+2))','1')
calc(5,'4 shift exp div 2 shift exp eq','4π÷(2π)','2')

start('11_Toggling','shift menu down down 2 2')
calc(1,'frac 5 right 6 eq','[5/6]','[5/6]')
calc(2,'sd','[5/6]','0.8333333333')
calc(3,'sd','[5/6]','[5/6]')
calc(4,'shift exp div 6 eq','π÷6','[1/6]π')
calc(5,'sd','π÷6','0.5235987756')
calc(6,'shift menu 1 2 lp sqrt 2 right add 2 rp mul sqrt 3 eq','(√{2}+2)×√{3}','5.913591358')
calc(7,'sd','(√{2}+2)×√{3}','√{6}+2√{3}')
calc(8,linear+'1 div 5 eq','1÷5','0.2',line)
calc(9,'sd','1÷5','1⌟5',line)
calc(10,'1 sub 4 frac 5 eq','1−4⌟5','1⌟5',line)
calc(11,'sd','1−4⌟5','0.2',line)

start('16_Multi-Statements')
const multi='3 add 3 alpha int 3 mul 3 eq'
calc(1,multi,'3+3','6',{pause:true})
calc(2,'eq','3×3','9',{pause:false})
lines(3,linear+multi,['3+3:','3×3','»6'],{...line,pause:true})
lines(4,'eq',['3+3:','3×3','»6','»9'],{...line,pause:false})
start('17_ENG_Notation')
calc(1,'1234 eq','1234','1234')
calc(2,'eng','1234','1.234small{×10}^{3}')
calc(3,'eng','1234','1234small{×10}^{0}')
calc(4,'123 eq','123','123')
calc(5,'shift eng','123','0.123small{×10}^{3}')
calc(6,'shift eng','123','0.000123small{×10}^{6}')
start('18_ENG_Symbols','shift menu 4 1')
const eng={eng:true}
calc(1,'500','500|',null,eng)
list(2,'optn 3',null,[...'mμnpfkMGTPE'])
calc(3,'6 eq','500k','500k',eng)
calc(4,'999 optn 3 6 add','999k+|',null,eng)
calc(5,'25 optn 3 6 eq','999k+25k','1.024M',eng)
calc(6,'eng','999k+25k','1024k',eng)
calc(7,'eng','999k+25k','1024000',eng)
calc(8,'shift eng','999k+25k','1024k',eng)
start('19_Prime_Factor')
calc(1,'1014 eq','1014','1014')
calc(2,'shift dms','1014','2×3×13^{2}')
calc(3,'4104676 eq','4104676','4104676')
calc(4,'shift dms','4104676','2^{2}×(1026169)')
start('20_Remainder')
calc(1,'5 alpha frac 2 eq','5÷R2','2,R=1')
lines(2,linear+'5 alpha frac 2 eq',['5÷R2','»2','R=1'],line)

start('22_Memory')
calc(1,'3 mul 4 eq','3×4','12')
calc(2,'div 30 eq','Ans÷30','[2/5]')
calc(3,'123 add 456 eq','123+456','579')
calc(4,'789 sub ans eq','789−Ans','210')
calc(5,'1 eq','1','1')
calc(6,'1 eq','1','1')
calc(7,'ans add alpha ans eq','Ans+PreAns','2')
calc(8,'eq','Ans+PreAns','3')
calc(9,'eq','Ans+PreAns','5')
calc(10,'3 add 5 sto neg','3+5→A','8')
calc(11,'4 mul 6 sto x','4×6→x','24')
// Only A and x have been assigned in this sequence.
assert.deepEqual(view(12,'shift sto','recall').items.map(row),['A=8','B=0','C=0','D=0','E=0','F=0','M=0','x=24','y=0','z=0'])
calc(13,'neg eq','A','8')
calc(14,'1 add 2 sto dms alpha neg mul alpha dms eq','A×B','24')
calc(15,'9 mul 6 add 3 sto dms','9×6+3→B','57')
calc(16,'5 mul 8 sto inv','5×8→C','40')
calc(17,'alpha dms div alpha inv shift eq','B÷C','1.425')
calc(18,'0 sto neg','0→A','0')
calc(19,'23 add 9 mplus','23+9M+','32',{M:true})
calc(20,'53 sub 6 mplus','53−6M+','47',{M:true})
calc(21,'45 mul 2 shift mplus','45×2M−','90',{M:true})
calc(22,'99 div 3 mplus','99÷3M+','33',{M:true})
calc(23,'shift sto mplus eq','M','22',{M:true})
calc(24,'0 sto mplus','0→M','0',{M:false})

const first={up:false,down:true},last={up:true,down:false},middle={up:true,down:true}
start('41_CALC')
calc(1,'3 alpha neg add alpha dms','3A+B|')
lines(2,'calc',['3A+B','A=0'],first)
lines(3,'5 eq',['3A+B','B=0'],last)
lines(4,'10 eq',['3A+B','B=10'],last)
calc(5,'eq','3A+B','25')
lines(6,'calc',['3A+B','A=5'],first)
lines(7,'10 eq',['3A+B','B=10'],last)
lines(8,'20 eq',['3A+B','B=20'],last)
calc(9,'eq','3A+B','50')
const polar='A+Bi▸r∠θ',cx={cplx:true}
calc(10,'ac menu 2 alpha neg add alpha dms eng optn down 1',polar+'|',null,cx)
calc(11,'calc sqrt 3 rp eq 1 eq eq',polar,'2∠30',cx)
calc(12,'calc 1 eq sqrt 3 rp eq eq',polar,'2∠60',cx)
start('41_CALC')
const fn='y=x+2A'
calc(13,'alpha rp alpha calc x add 2 alpha neg',fn+'|')
lines(14,'calc',[fn,'x=0'],first)
lines(15,'1 eq',[fn,'A=0'],last)
calc(16,'1 eq eq',fn,'3')
lines(17,'eq',[fn,'x=1'],first)
lines(18,'ans eq',[fn,'A=1'],last)
calc(19,'2 eq eq',fn,'7')
calc(20,'calc ans eq 3 eq eq',fn,'13')
calc(21,'eq ans eq 4 eq eq',fn,'21')

start('42_SOLVE')
const parabola='y=Ax^{2}+B',quadratic='y=x^{2}−x+1'
calc(1,'alpha rp alpha calc alpha neg x sq add alpha dms',parabola+'|')
lines(2,'shift calc',[parabola,'y=0'],first)
lines(3,'0 eq',[parabola,'A=0'],middle)
lines(4,'1 eq',[parabola,'x=0'],middle)
lines(5,'1 eq',[parabola,'B=0'],last)
lines(6,'neg 2 eq',[parabola,'B=−2'],last)
lines(7,'up',[parabola,'x=1'],middle)
lines(8,'eq',[parabola,'x=1.414213562','L−R=0'])
start('42_SOLVE')
calc(9,'alpha rp alpha calc x sq sub x add 1',quadratic+'|')
lines(10,'shift calc',[quadratic,'y=0'],first)
lines(11,'3 eq',[quadratic,'x=0'],last)
lines(12,'1 eq',[quadratic,'x=1'],last)
lines(13,'eq',[quadratic,'x=2','L−R=0'])
lines(14,'eq up 7 eq eq',[quadratic,'x=3','L−R=0'])
lines(15,'eq up 13 eq eq',[quadratic,'x=4','L−R=0'])

start('49_Table','menu 8')
lines(2,'x sq add 1 frac 2',['f(x)=x^{2}+[1/2|]'])
lines(3,'eq',['g(x)=|'])
lines(5,'x sq sub 1 frac 2 eq',['Table Range',' Start:1',' End  :5',' Step :1'])
lines(6,'neg 1 eq 1 eq 0 dot 5 eq',['Table Range',' Start:−1',' End  :1',' Step :0.5'])
grid(7,'eq',null,[['−1','1.5','0.5'],['−0.5','0.75','−0.25'],['0','0.5','−0.5'],['0.5','0.75','−0.25'],['1','1.5','0.5']],
  [0,0],'−1',['x','f(x)','g(x)'],['1','2','3','4','5'])

start('14_Percent')
calc(1,'2 shift ans shift eq','2%','0.02')
calc(2,'150 mul 20 shift ans eq','150×20%','30')
calc(3,'660 div 880 shift ans eq','660÷880%','75')
calc(4,'2500 add 2500 mul 15 shift ans eq','2500+2500×15%','2875')
calc(5,'3500 sub 3500 mul 25 shift ans eq','3500−3500×25%','2625')
calc(6,'168 add 98 add 734 eq','168+98+734','1000')
calc(7,'sub ans mul 20 shift ans eq','Ans−Ans×20%','800')
calc(8,'lp 500 add 300 rp div 500 shift ans eq','(500+300)÷500%','160')
calc(9,'lp 46 sub 40 rp div 40 shift ans eq','(46−40)÷40%','15')
calc(10,'right right right right del 8 eq','(48−40)÷40%','20')
start('15_Sexagesimal')
calc(1,'2 dms 0 dms 30 dms eq','2°0°30°','2°0′30″')
calc(2,'2 dms 20 dms 30 dms add 0 dms 39 dms 30 dms eq','2°20°30°+0°39°30°','3°0′0″')
calc(3,'2 dot 255 shift eq','2.255','2.255')
calc(4,'dms','2.255','2°15′18″')
calc(5,'dms','2.255','2.255')

start('43_Complex','menu 2')
calc(1,'','|',null,cx)
calc(2,'2 add 3 eng','2+3i|',null,cx)
calc(3,'ac 5 shift eng 30','5∠30|',null,cx)
const product='2 mul lp sqrt 3 right add eng rp eq'
calc(4,'ac '+product,'2×(√{3}+i)','2√{3}+2i',cx)
calc(5,'lp 1 add eng rp pow 4 right add lp 1 sub eng rp sq eq','(1+i)^{4}+(1−i)^{2}','−4−2i',cx)
calc(6,'sqrt 2 right shift eng 45 eq','√{2}∠45','1+i',cx)
calc(7,'2 shift eng 45 eq','2∠45','√{2}+√{2}i',cx)
calc(8,'shift menu down 2 2 '+product,'2×(√{3}+i)','4∠30',cx)
calc(9,'1 add eng eq','1+i','√{2}∠45',cx)
const parts='sqrt 2 right add sqrt 2 right eng '
calc(10,parts+'eq','√{2}+√{2}i','2∠45',cx)
calc(11,'shift menu down 2 1 optn 2 2 add 3 eng rp eq','Conjg(2+3i)','2−3i',cx)
calc(12,'shift lp 1 add eng eq','abs{1+i}','√{2}',cx)
calc(13,'optn 1 1 add eng rp eq','Arg(1+i)','45',cx)
calc(14,'optn 3 2 add 3 eng rp eq','ReP(2+3i)','2',cx)
calc(15,'optn 4 2 add 3 eng rp eq','ImP(2+3i)','3',cx)
calc(16,parts+'optn down 1 eq','√{2}+√{2}i▸r∠θ','2∠45',cx)
calc(17,'2 shift eng 45 optn down 2 eq','2∠45▸a+bi','√{2}+√{2}i',cx)

start('50_Equation')
const types=['Simul Equation','Polynomial'],degree=['Polynomial','Degree?','','Select 2~4']
const quad='ax^{2}+bx+c',cube='ax^{3}+bx^{2}+cx+d',quart='ax^{4}+bx^{3}+cx^{2}+dx+e'
const empty2=['0x^{2}','+0x','+0'],empty3=['0x^{3}','+0x^{2}','+0x','+0']
list(1,'menu 9',null,types)
lines(2,'1',['Simul Equation','Number of','Unknowns?','Select 2~4'])
lines(3,'menu 9 2',degree)
grid(4,'2',quad,[empty2],[0,0],'0')
grid(5,'2 eq 1 eq neg 3 eq',quad,[['2x^{2}','+1x','−3']],[0,2],'−3')
lines(6,'eq',[quad+'=0','x_{1}=','»1'],{...cx,...first})
list(7,'optn',null,types)

function system(n,seq,entries,solutions) {
  const size=solutions.length,vars='xyzt'
  const zero=Array(size).fill(['0x','+0y','+0z','+0t'].slice(0,size).concat('=0'))
  grid(n,seq+size,null,zero,[0,0],'0')
  const numbers=entries.flat().map(v=>(v<0?'neg ':'')+Math.abs(v)+' eq')
  const cells=entries.map(r=>r.map((v,i)=>(i===size?'=':i && v>=0?'+':'')+String(v).replace('-','−')+(i===size?'':vars[i])))
  grid(n+1,numbers.join(' '),null,cells,[size-1,size],String(entries.at(-1).at(-1)).replace('-','−'))
  solutions.forEach((v,i)=>lines(n+2+i,i?'down':'eq',[vars[i]+'=','»'+v],i===0?first:i===size-1?last:middle))
}
system(8,'1 ',[[1,2,3],[2,3,4]],['−1','2'])
system(12,'optn 1 ',[[1,-1,1,2],[1,1,-1,0],[-1,1,1,4]],['1','2','3'])
system(17,'optn 1 ',[[1,-1,1,1,3],[-1,1,-1,1,5],[4,2,1,1,-3],[-4,2,-1,1,-5]],['2','−4','−7','4'])

grid(23,'optn 2 2',quad,[empty2],[0,0],'0')
const coeff='1 eq 2 eq 3 eq'
grid(24,coeff,quad,[['1x^{2}','+2x','+3']],[0,2],'3')
lines(25,'eq',[quad+'=0','x_{1}=','»−1+√{2}i'],{...cx,...first})
lines(26,'down',[quad+'=0','x_{2}=','»−1−√{2}i'],middle)
lines(27,'down',['Min of y='+quad,'x=','»−1'],middle)
lines(28,'down',['Min of y='+quad,'y=','»2'],last)
grid(24,'shift menu down 4 2 optn 2 2 '+coeff,quad,[['1x^{2}','+2x','+3']],[0,2],'3')
lines(30,'eq',['»No Real Roots'],{cplx:false,down:false})
lines(31,'eq',['Min of y='+quad,'x=','»−1'],middle)
lines(32,'down',['Min of y='+quad,'y=','»2'],last)
grid(33,'shift menu down 4 1 optn 2 3',cube,[empty3],[0,0],'0')
grid(34,'1 eq 3 eq 0 eq neg 2 eq',cube,[['1x^{3}','+3x^{2}','+0x','−2']],[0,3],'−2')
lines(35,'eq',[cube+'=0','x_{1}=','»−1−√{3}'],first)
lines(36,'down',[cube+'=0','x_{2}=','»−1+√{3}'],middle)
lines(37,'down',[cube+'=0','x_{3}=','»−1'],middle)
lines(38,'down',['Local Max of','y='+cube,'x=','»−2'],middle)
lines(39,'down',['Local Max of','y='+cube,'y=','»2'],middle)
lines(40,'down',['Local Min of','y='+cube,'x=','»0'],middle)
lines(41,'down',['Local Min of','y='+cube,'y=','»−2'],last)
grid(42,'optn 2 4',quart,[['0x^{4}','+0x^{3}','+0x^{2}','+0x','+0']],[0,0],'0')
grid(43,'1 eq 1 eq neg 2 eq neg 1 eq 1 eq',quart,[['1x^{4}','+1x^{3}','−2x^{2}','−1x','+1']],[0,4],'1')
const header='ax^{4}+bx^{3}+···+e=0'
lines(44,'eq',[header,'x_{1}=','»1'],first)
lines(45,'down',[header,'x_{2}=','»0.6180339887'],middle)
lines(46,'down',[header,'x_{3}=','»−1'],middle)
lines(47,'down',[header,'x_{4}=','»−1.618033989'],last)

start('51_Inequality')
const forms=s=>['>','<','≥','≤'].map(k=>s+k+'0')
const two=forms('ax²+bx+c'),three=forms('ax³+bx²+cx+d'),data='1 eq 2 eq neg 3 eq'
lines(1,'menu neg',degree)
list(2,'2',null,two)
grid(3,'2',quad+'<0',[['0x^{2}','+0x','+0<0']],[0,0],'0')
grid(4,data,quad+'<0',[['1x^{2}','+2x','−3<0']],[0,2],'−3')
lines(5,'eq',['a<x<b','»−3<x<1'])
lines(6,linear+'menu neg 2 2 '+data+' eq',['a<x<b','a=−3','b=1'],line)
list(7,'shift menu 1 1 menu neg 2 2 optn',null,['Polynomial'])
lines(8,'1',degree)
list(9,'2',null,two)
grid(10,'3',quad+'≥0',[['0x^{2}','+0x','+0≥0']],[0,0],'0')
grid(11,data,quad+'≥0',[['1x^{2}','+2x','−3≥0']],[0,2],'−3')
lines(12,'eq',['x≤a,b≤x','»x≤−3,1≤x'])
lines(13,'optn 1',degree)
list(14,'3',null,three)
grid(15,'3',cube+'≥0',[['0x^{3}','+0x^{2}','+0x','+0≥0']],[0,0],'0')
grid(16,'2 eq neg 3 eq',cube+'≥0',[['2x^{3}','−3x^{2}','+0x','+0≥0']],[0,2],'0')
lines(17,'eq',['x=a,b≤x','»x=0,[3/2]≤x'])
lines(18,'optn 1',degree)
list(19,'3',null,three)
grid(20,'1',cube+'>0',[['0x^{3}','+0x^{2}','+0x','+0>0']],[0,0],'0')
grid(21,'3 eq 3 eq neg 1 eq',cube+'>0',[['3x^{3}','+3x^{2}','−1x','+0>0']],[0,3],'0')
const interval=['a<x<b,c<x','»[−3−√{21}/6]<x<0,[−3+√{21}/6]<x']
lines(22,'eq',interval)
lines(23,'right right right right',interval)
lines(24,'optn 1 2 3 1 eq eq',['»All Real Numbers'])
lines(25,'optn 1 2 2 1 eq eq',['»No Solution'])

start('52_Verify')
lines(1,'menu dms',['|','»Verify'])
const lhs='(x+1)(x+5)',rhs='x^{2}+x+5x+5'
calc(2,'lp x add 1 rp lp x add 5 rp optn 1 x sq add x add 5 x add 5',lhs+'='+rhs+'|')
calc(3,'eq',lhs+'='+rhs,'True')
calc(4,'eq',rhs+'=|')
calc(5,'x sq add 6 x add 5 eq',rhs+'=x^{2}+6x+5','True')
list(6,'optn',null,['=','≠','>','<','≥','≤'])
calc(7,'ac 4 sqrt 9 right optn 1 12 eq','4√{9}=12','True')
calc(8,'shift neg 2 rp optn 4 shift neg 3 rp optn 4 shift neg 4 rp eq','log(2)<log(3)<log(4)','True')
calc(9,'0 optn 4 8 frac 9 right sq sub 8 frac 9 eq','0<[8/9]^{2}−[8/9]','False')
calc(10,'5 sq optn 1 25 optn 1 sqrt 625 eq','5^{2}=25=√{625}','True')

start('53_Ratio')
const ratio1='A:B=X:D',ratio2='A:B=C:X'
list(1,'menu inv',null,[ratio1,ratio2])
grid(2,'1 3 eq 8 eq 12 eq',ratio1,[['3','8','12']],[0,2],'12',['A','B','D'])
lines(3,'eq',['X=','»[9/2]'])
grid(4,'optn 1 1 1 eq 2 eq 10 eq',ratio1,[['1','2','10']],[0,2],'10',['A','B','D'])
lines(5,'eq',['X=','»5'])
grid(6,'optn 1 2 1 eq 2 eq 10 eq',ratio2,[['1','2','10']],[0,2],'10',['A','B','C'])
lines(7,'eq',['X=','»20'])

start('26_Angle_Unit')
list(1,'optn 2',null,['°','r','g'])
calc(2,'ac lp shift exp div 2 rp optn 2 2 eq','(π÷2)^{r}','90')
calc(3,'50 optn 2 3 eq','50^{g}','45')
calc(4,'cos shift exp optn 2 2 rp eq','cos(π^{r})','−1')
calc(5,'cos 100 optn 2 3 rp eq','cos(100^{g})','0')
calc(6,'shift cos neg 1 rp eq','cos⁻¹(−1)','180')
calc(7,rad+'shift cos neg 1 rp eq','cos⁻¹(−1)','π',radian)

const math='shift menu 1 1 '
start('27_Exp_Log')
calc(1,'shift ln 5 right mul 2 eq','e^{5}×2','296.8263182')
calc(2,linear+'shift ln 5 rp mul 2 eq','e^(5)×2','296.8263182',line)
calc(3,math+'1 dot 2 mul shift logb 3 eq','1.2×10^{3}','1200')
calc(4,linear+'1 dot 2 mul shift logb 3 rp eq','1.2×10^(3)','1200',line)
calc(5,math+'logb 2 right 16 eq','log[2]{16}','4')
calc(6,linear+'shift neg 2 shift rp 16 rp eq','log(2,16)','4',line)
calc(7,math+'shift neg 16 rp eq','log(16)','1.204119983')
calc(8,'ln 90 rp eq','ln(90)','4.49980967')
calc(9,'ln alpha exp rp eq','ln(e)','1')

start('28_Powers')
calc(1,'lp 1 add 1 rp pow 2 add 2 eq','(1+1)^{2+2}','16')
calc(2,'lp 5 sq rp shift sq eq','(5^{2})^{3}','15625')
calc(3,'lp sqrt 2 right add 1 rp lp sqrt 2 right sub 1 rp eq','(√{2}+1)(√{2}−1)','1')
calc(4,linear+'lp sqrt 2 rp add 1 rp lp sqrt 2 rp sub 1 rp eq','(√(2)+1)(√(2)−1)','1',line)
calc(5,math+'shift pow 5 right 32 eq','√[5]{32}','2')
calc(6,linear+'5 shift pow 32 rp eq','5x√(32)','2',line)
calc(7,math+'lp neg 2 rp pow 2 frac 3 eq','(−2)^{[2/3]}','1.587401052')
calc(8,linear+'lp neg 2 rp pow 2 frac 3 rp eq','(−2)^(2⌟3)','1.587401052',line)
calc(9,math+'shift sqrt 5 right add shift sqrt neg 27 eq','√[3]{5}+√[3]{−27}','−1.290024053')
calc(10,linear+'shift sqrt 5 rp add shift sqrt neg 27 rp eq','³√(5)+³√(−27)','−1.290024053',line)
calc(11,math+'lp 3 inv sub 4 inv rp inv eq','(3^{−1}−4^{−1})^{−1}','12')

start('29_Integration',rad)
calc(1,'int sin x rp right 0 right shift exp eq','int[0,π]{sin(x)}','2',radian)
calc(2,'int lp sin x rp add cos x rp rp sq right 0 right shift exp eq','int[0,π]{(sin(x)+cos(x))^{2}}','π',radian)
start('29_Integration')
calc(3,'int ln x rp right 1 right alpha exp eq','int[1,e]{ln(x)}','1')
calc(4,linear+'int ln x rp shift rp 1 shift rp alpha exp rp eq','∫(ln(x),1,e)','1',line)
calc(5,'int 1 frac x sq shift rp 1 shift rp 5 shift rp 1 exp neg 7 rp eq','∫(1⌟x²,1,5,1small{×10}−7)','0.8',line)
start('30_Differential',rad)
calc(1,'shift int sin x rp right shift exp frac 2 eq','diff[[π/2]]{sin(x)}','0',radian)
calc(2,linear+'shift int sin x rp shift rp shift exp frac 2 rp eq','d/dx(sin(x),π⌟2)','0',{...radian,...line})
calc(3,'shift menu 2 1 shift int 3 x sq sub 5 x add 2 shift rp 2 shift rp 1 exp neg 12 rp eq',
  'd/dx(3x²−5x+2,2,1small{×10}−12)','7',line)

start('31_SUM')
calc(1,'shift x x add 1 right 1 right 5 eq','sum[1,5]{x+1}','20')
calc(2,linear+'shift x x add 1 shift rp 1 shift rp 5 rp eq','Σ(x+1,1,5)','20',line)
calc(3,math+'5 sto neg alpha exp sub shift x 1 frac x shift inv right right 0 right alpha neg eq',
  'e−sum[0,A]{[1/x!]}','1.615161792small{×10}^{−3}')
calc(4,'left left del 10 eq','e−sum[0,10]{[1/x!]}','2.731267small{×10}^{−8}')
calc(5,'left left del 5 eq','e−sum[0,15]{[1/x!]}','0')
start('32_Prod')
calc(1,'alpha x x add 1 right 1 right 5 eq','prod[1,5]{x+1}','720')
calc(2,linear+'alpha x x add 1 shift rp 1 shift rp 5 rp eq','Π(x+1,1,5)','720',line)
start('33_Pol_Rec')
calc(1,'shift add sqrt 2 right shift rp sqrt 2 right rp eq','Pol(√{2},√{2})','r=2,θ=45')
lines(2,linear+'shift add sqrt 2 rp shift rp sqrt 2 rp rp eq',['Pol(√(2),√(2))','r=2','θ=45'],line)
calc(3,math+rad+'shift add sqrt 3 right shift rp 1 rp eq','Pol(√{3},1)','r=2,θ=0.5235987756',radian)
lines(4,linear+'shift add sqrt 3 rp shift rp 1 rp eq',['Pol(√(3),1)','r=2','θ=0.5235987756'],{...line,...radian})
start('33_Pol_Rec')
calc(5,'shift sub sqrt 2 right shift rp 45 rp eq','Rec(√{2},45)','x=1,y=1')
lines(6,linear+'shift sub sqrt 2 rp shift rp 45 rp eq',['Rec(√(2),45)','x=1','y=1'],line)
calc(7,math+rad+'shift sub 2 shift rp shift exp frac 6 right rp eq','Rec(2,[π/6])','x=1.732050808,y=1',radian)
lines(8,linear+'shift sub 2 shift rp shift exp frac 6 rp eq',['Rec(2,π⌟6)','x=1.732050808','y=1'],{...line,...radian})
start('34_Factorial')
calc(1,'lp 5 add 3 rp shift inv eq','(5+3)!','40320')
start('35_Abs')
calc(1,'shift lp 2 sub 7 eq','abs{2−7}','5')
calc(2,linear+'shift lp 2 sub 7 rp eq','Abs(2−7)','5',line)
const draws=[.6345,.0925,.1755,.2,.9,.1]
start('36_Random','',()=>draws.shift())
calc(1,'1000 shift dot eq','1000Ran#','634')
calc(2,'eq','1000Ran#','92')
calc(3,'eq','1000Ran#','175')
calc(4,'alpha dot 1 shift rp 6 rp eq','RanInt#(1,6)','2')
calc(5,'eq','RanInt#(1,6)','6')
calc(6,'eq','RanInt#(1,6)','1')
start('37_nPr_nCr')
calc(1,'10 shift mul 4 eq','10P4','5040')
calc(2,'10 shift div 4 eq','10C4','210')
start('38_Rnd','shift menu 1 2 shift menu 3 1 3')
const fix={num:'FIX'}
calc(1,'200 div 7 mul 14 eq','200÷7×14','400.000',fix)
calc(2,'200 div 7 eq','200÷7','28.571',fix)
calc(3,'mul 14 eq','Ans×14','400.000',fix)
calc(4,'200 div 7 eq','200÷7','28.571',fix)
calc(5,'shift 0 eq','Rnd(Ans','28.571',fix)
calc(6,'mul 14 eq','Ans×14','399.994',fix)
start('39_GCD_LCM')
calc(1,'alpha mul 28 shift rp 35 rp eq','GCD(28,35)','7')
calc(2,'alpha div 9 shift rp 15 rp eq','LCM(9,15)','45')
// Reconstruct the other eight memories shown in the example recall grid.
start('22_Memory')
press('sqrt 2 sto dms shift exp sto inv 3 div 7 shift eq sto sin 1 frac 3 sto cos sqrt 7 sto tan')
press('7 dot 215 exp 10 sto mplus 2 dms 15 dms 18 dms sto rp neg 3 sto sd')
assert.deepEqual(view(12,'3 add 5 sto neg 4 mul 6 sto lp shift sto','recall').items.map(row),
  ['A=8','B=√(2)','C=3.14159265','D=0.42857142','E=1⌟3','F=√(7)','M=7.215small{×10}^{10}','x=24','y=2°15′18″','z=−3'])
assert.equal(tested.size,292)
console.log(tested.size,'guide screens passed')

// Additional cases from the written feedback and the edges of the display limits.
start('Decimal')
calc(1,'0 dot 1 add 0 dot 2 eq','0.1+0.2','[3/10]')
calc(2,'sd','0.1+0.2','0.3')
calc(3,'0 dot 125 eq','0.125','[1/8]')
calc(4,'0 dot 333 eq','0.333','[333/1000]')
calc(5,'0 dot 125 shift eq','0.125','0.125')
calc(6,'0 dot 0000001 eq','0.0000001','[1/10000000]')
calc(7,'0 dot 00000001 eq','0.00000001','1small{×10}^{−8}')
calc(8,'0 dot 123457 eq','0.123457','0.123457')
calc(9,'0 dot 1234 eq','0.1234','[617/5000]')
calc(10,'0 dot 12345 eq','0.12345','[2469/20000]')
calc(11,'neg 0 dot 12345 eq','−0.12345','−0.12345')
start('Exponent')
calc(1,'3 exp','3small{×10}|')
calc(2,'8 mul 2 eq','3small{×10}8×2','600000000')
calc(3,'3 exp neg 8 mul 2 eq','3small{×10}−8×2','6small{×10}^{−8}')
assert.equal(c.answer().expr,'3\\times 10^{-8}\\times 2')
calc(4,'3 exp sub 2 add 1 shift eq','3small{×10}−2+1','1.03')
calc(5,'lp 2 exp add 3 rp div 4 eq','(2small{×10}+3)÷4','500')
calc(6,'2 exp 3 frac 4 eq','[2small{×10}3/4]','500')
calc(7,'2 mul 108 eq','2×108','216')
assert.equal(c.answer().expr,'2\\times 108')
for (const seq of ['3 exp eq','3 exp neg eq','3 exp x eq','3 exp 1 dot 2 eq','3 exp 2 exp 2 eq']) {
  press('ac '+seq)
  assert.equal(row(c.view().lines[0].row),'Syntax ERROR',seq)
}
start('Display')
calc(1,'1009 eq shift dms','1009','(1009)')
calc(2,'997 eq shift dms','997','997')
calc(3,'neg 1 add sqrt 2 eq','−1+√{2}','−1+√{2}')
calc(4,'neg 1 sub sqrt 3 eq','−1−√{3}','−1−√{3}')
calc(5,'2 shift exp div 3 eq','2π÷3','[2/3]π')
calc(6,'8 div 2 lp 1 add 1 rp mul 3 eq','8÷(2(1+1))×3','6')
calc(7,'eq','8÷(2(1+1))×3','6')
calc(8,'left','8÷(2(1+1))×3|')
calc(9,'ac sqrt 18 div 2 lp 1 add 8 rp eq','√{18÷(2(1+8))}','1')
calc(10,'12 div 2 shift exp add 5 shift eq','12÷(2π)+5','6.909859317')
console.log('Written feedback and boundary checks passed')

// An answer wider than the screen is moved by the arrows, as far as its end; AC and then the arrows go into the calculation
start('Wide')
press('menu alpha neg 3 1 3 eq 3 eq neg 1 eq 0 eq eq')
assert.equal(c.view().scroll,undefined)
for (let i=0;i<30;i++) press('right')
const end=c.view().scroll
assert(end>=30 && end<100)
for (let i=0;i<end/30;i++) press('left')
assert.equal(c.view().scroll,undefined)
press('menu 1 ac 1 add 1 eq left')
assert.equal(c.view().result,null)
