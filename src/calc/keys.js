// The keys of the calculator and where they lie. One unit is a tenth of a millimetre; the front is 770 wide and 1655 high, and x, y
// are the middle of a key. `shift` is printed in yellow over it, `alpha` in red, `base` in blue; `cplx` is what complex numbers need.
export const front={w:770,h:1655,screen:{x:76,y:241,w:621,h:267}}
const col=[96,209,328,440,559,674],big=[107,243,381,523,660]
const dark=(id,c,y,label,more)=>({id,x:col[c],y,w:96,h:58,kind:'dark',label,...more})
const white=(id,c,y,label,more)=>({id,x:big[c],y,w:117,h:80,kind:'white',label,...more})
export const keys=[
  {id:'shift',x:96,y:659,w:70,h:70,kind:'round',label:'SHIFT'},
  {id:'alpha',x:203,y:659,w:70,h:70,kind:'round',label:'ALPHA'},
  // One oval of 262 by 185 around 388, 706, cut into four
  {id:'up',x:388,y:640,kind:'pad',label:'▲'},{id:'left',x:303,y:706,kind:'pad',label:'◀'},{id:'right',x:473,y:706,kind:'pad',label:'▶'},{id:'down',x:388,y:772,kind:'pad',label:'▼'},
  {id:'menu',x:577,y:659,w:70,h:70,kind:'round',label:'MENU',shift:'SETUP'},
  {id:'on',x:680,y:659,w:70,h:70,kind:'round',label:'ON'},
  dark('optn',0,794,'OPTN'),dark('calc',1,794,'CALC',{shift:'SOLVE',alpha:'='}),dark('int',4,794,'∫',{shift:'d/dx',alpha:':'}),dark('x',5,794,'x',{shift:'Σ',alpha:'Π'}),
  dark('frac',0,889,'▯/▯',{shift:'▯▯/▯',alpha:'÷R'}),dark('sqrt',1,889,'√▯',{shift:'³√▯',alpha:'(▯̇)'}),dark('sq',2,889,'x²',{shift:'x³',base:'DEC'}),dark('pow',3,889,'x^▯',{shift:'▯√▯',base:'HEX'}),dark('logb',4,889,'log▯▯',{shift:'10^▯',base:'BIN'}),dark('ln',5,889,'ln',{shift:'e^▯',base:'OCT'}),
  dark('neg',0,985,'(−)',{shift:'log',alpha:'A'}),dark('dms',1,985,'° ′ ″',{shift:'FACT',alpha:'B'}),dark('inv',2,985,'x⁻¹',{shift:'x!',alpha:'C'}),dark('sin',3,985,'sin',{shift:'sin⁻¹',alpha:'D'}),dark('cos',4,985,'cos',{shift:'cos⁻¹',alpha:'E'}),dark('tan',5,985,'tan',{shift:'tan⁻¹',alpha:'F'}),
  dark('sto',0,1081,'STO',{shift:'RECALL'}),dark('eng',1,1081,'ENG',{shift:'←',cplx:['i','∠']}),dark('lp',2,1081,'(',{shift:'Abs',alpha:'x'}),dark('rp',3,1081,')',{shift:',',alpha:'y'}),dark('sd',4,1081,'S⇔D',{shift:'a b/c⇔d/c',alpha:'z'}),dark('mplus',5,1081,'M+',{shift:'M−',alpha:'M'}),
  white('7',0,1191,'7',{shift:'CONST'}),white('8',1,1191,'8',{shift:'CONV'}),white('9',2,1191,'9',{shift:'RESET'}),{...white('del',3,1191,'DEL',{shift:'INS',alpha:'UNDO'}),kind:'blue'},{...white('ac',4,1191,'AC',{shift:'OFF'}),kind:'blue'},
  white('4',0,1301,'4'),white('5',1,1301,'5'),white('6',2,1301,'6'),white('mul',3,1301,'×',{shift:'nPr',alpha:'GCD'}),white('div',4,1301,'÷',{shift:'nCr',alpha:'LCM'}),
  white('1',0,1410,'1'),white('2',1,1410,'2'),white('3',2,1410,'3'),white('add',3,1410,'+',{shift:'Pol',alpha:'Int'}),white('sub',4,1410,'−',{shift:'Rec',alpha:'Intg'}),
  white('0',0,1519,'0',{shift:'Rnd'}),white('dot',1,1519,'.',{shift:'Ran#',alpha:'RanInt'}),white('exp',2,1519,'×10ˣ',{shift:'π',alpha:'e'}),white('ans',3,1519,'Ans',{shift:'%',alpha:'PreAns'}),white('eq',4,1519,'=',{shift:'≈'})
]
