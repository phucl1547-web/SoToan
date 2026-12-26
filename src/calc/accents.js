// Letters the two fonts do not have: Vietnamese ones, made of a letter and its marks dot by dot (the calculator speaks
// Vietnamese when that is chosen in its SETUP), the Greek ones of the constants, and some signs.
const marks={'\u0302':'hat','\u0306':'breve','\u031b':'horn','\u0301':'acute','\u0300':'grave','\u0309':'hook','\u0303':'tilde','\u0323':'dot'}
// Where a mark lies when it is alone over a small letter: [column, row]. A tone beside a hat or breve stands higher and to the right
const shapes={
  hat:[[4,2],[5,2],[3,3],[6,3]],breve:[[3,2],[6,2],[4,3],[5,3]],
  acute:[[5,1],[6,1],[4,2],[5,2]],grave:[[3,1],[4,1],[4,2],[5,2]],hook:[[4,0],[5,0],[5,1],[4,2]],tilde:[[3,1],[4,1],[7,1],[2,2],[5,2],[6,2]],
  dot:[[4,12],[5,12]],horn:[[8,3],[9,3],[9,4],[8,5]]
}
const beside={acute:[[8,0],[7,1]],grave:[[6,0],[7,1]],hook:[[7,0],[8,0],[8,1],[7,2]],tilde:[[3,0],[4,0],[6,0],[7,0],[5,1],[2,1]]}
function letter(ch,glyphs){
  if(ch==='đ'||ch==='Đ'){const g=glyphs[ch==='đ'?'d':'D'].map(r=>[...r]),y=ch==='đ'?2:5;for(const x of ch==='đ'?[5,6,7,8,9]:[0,1,2,3,4])g[y][x]='#';return g}
  const [base,...on]=ch.normalize('NFD'),from=glyphs[base];if(!from||!on.length||on.some(m=>!marks[m]))return
  let g=from.map(r=>[...r]);const names=on.map(m=>marks[m]),capital=base===base.toUpperCase(),over=names.some(n=>n!=='dot'&&n!=='horn')
  // The dot of an i goes when something else stands there; a capital gives two rows of its height to its mark
  if(base==='i'&&over)for(const y of [0,1,2])g[y].fill('.')
  if(capital&&over)g=[g[11],g[11],g[11],...g.slice(0,3),...g.slice(5,11),g[11]].map(r=>[...r]).concat([[...g[12]]]).slice(0,13)
  const two=names.includes('hat')||names.includes('breve')
  for(const n of names)for(const [x,y] of two&&beside[n]||shapes[n])if(g[y])g[y][x]='#'
  return g
}
export function addVietnamese(large,small){
  const vowels='aăâeêioôơuưy',all=[...vowels,...vowels.toUpperCase()].flatMap(v=>['','\u0301','\u0300','\u0309','\u0303','\u0323'].map(t=>(v+t).normalize('NFC'))).concat('đ','Đ')
  for(const ch of all){
    if(!large.glyphs[ch]){const g=letter(ch,large.glyphs);if(g)large.glyphs[ch]=g.map(r=>r.join(''))}
    // The small print is for numbers and formulas: there the letter goes without its marks
    if(!small.glyphs[ch]){const b=ch==='đ'?'d':ch==='Đ'?'D':ch.normalize('NFD')[0];if(small.glyphs[b])small.glyphs[ch]=small.glyphs[b]}
  }
}

// [row it begins in, its rows]
const drawn={
  '#':[1,'..##..##..','..##..##..','.########.','..##..##..','..##..##..','..##..##..','.########.','..##..##..','..##..##..'],
  '~':[5,'..###..#..','.##.#.##..','.#..###...'],
  '⌟':[5,'......##..','......##..','......##..','......##..','......##..','.#######..'],
  '∫':[0,'.....###..','....##.##.','....##....','....##....','....##....','....##....','....##....','....##....','....##....','....##....','....##....','.##.##....','..###.....'],
  '&':[0,'..###.....','.##.##....','.##.##....','..###.....','..##......','.####..##.','.##.##.#..','.##..###..','.##...##..','.##..####.','..####..#.'],
  'α':[4,'..###..##.','.##.##.##.','.##..###..','.##..##...','.##..###..','.##.##.##.','..###..##.'],
  'γ':[4,'.##....##.','..##..##..','...####...','....##....','....##....','...####...','...#..#...','...####...'],
  'ε':[4,'..#####...','.##...##..','.##.......','..####....','.##.......','.##...##..','..#####...'],
  'λ':[0,'.###......','...##.....','...##.....','....##....','....##....','...####...','...#.##...','..##..##..','..##..##..','.##....##.','.##....##.'],
  'μ':[4,'.##...##..','.##...##..','.##...##..','.##...##..','.##..###..','.##..###..','.#####.##.','.##.......','.##.......'],
  'τ':[4,'.########.','.#..##....','....##....','....##....','....##....','....##.#..','.....##...'],
  'Φ':[0,'..######..','....##....','..######..','.##.##.##.','.##.##.##.','.##.##.##.','.##.##.##.','.##.##.##.','..######..','....##....','..######..']
}
export function addSigns(large,small){
  const L=large.glyphs,put=(g,x,y,to)=>g.forEach((r,j)=>[...r].forEach((c,i)=>{if(c==='#'&&to[y+j])to[y+j][x+i]='#'})),blank=()=>Array.from({length:13},()=>Array(10).fill('.')),done=g=>g.map(r=>r.join(''))
  for(const [ch,[y,...rows]] of Object.entries(drawn))if(!L[ch]){const g=blank();put(rows,0,y,g);L[ch]=done(g)}
  // Small figures below and above the line come from the small print
  for(const [ch,n,y] of [['₀','0',5],['₁','1',5],['₂','2',5],['⁴','4',0],['﹣','−',1]])if(!L[ch]){const g=blank();put(small.glyphs[n],2,y,g);L[ch]=done(g)}
  const over=(ch,base,dots)=>{if(!L[ch]){const g=L[base].map(r=>[...r]);for(const [x,y] of dots)g[y][x]='#';L[ch]=done(g)}},bar=[1,2,3,4,5,6,7,8].map(x=>[x,2]),hat=[[4,1],[5,1],[3,2],[6,2]]
  over('x\u0304','x',bar);over('ȳ','y',bar);over('x\u0302','x',hat);over('ŷ','y',hat);over('ℏ','h',[1,2,3,4,5,6].map(x=>[x,2]))
  small.glyphs['⌟']||=['......','......','....#.','....#.','....#.','.####.','......','......'];small.glyphs['~']||=['......','......','.#..#.','#.##..','......','......','......','......']
}
