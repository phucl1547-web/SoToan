// npm run lint: finds in src what otherwise shows only when that line runs: names that do not exist, imports nobody uses,
// names a module does not export, and shared variables changed without `put` (see src/app/state.js).
const {parse}=require('acorn'),fs=require('fs'),{join,resolve,dirname,relative}=require('path')
const known=new Set('phet Response DecompressionStream window document console Math JSON Object Array String Number Boolean Date Promise Map Set WeakMap WeakSet Symbol Error TypeError RangeError DOMException Infinity NaN undefined globalThis parseInt parseFloat isNaN isFinite structuredClone queueMicrotask setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback performance crypto navigator location localStorage sessionStorage indexedDB IDBKeyRange matchMedia getComputedStyle devicePixelRatio innerWidth innerHeight addEventListener removeEventListener dispatchEvent postMessage open close confirm alert fetch URL URLSearchParams Blob File FileReader Image ImageData ImageBitmap createImageBitmap OffscreenCanvas Path2D DOMMatrix DOMParser XMLSerializer Event CustomEvent WheelEvent PointerEvent MouseEvent KeyboardEvent ClipboardItem ResizeObserver IntersectionObserver MutationObserver PerformanceObserver AudioContext TextEncoder TextDecoder AbortController BroadcastChannel MessageChannel Worker Element Node HTMLElement HTMLCanvasElement CanvasRenderingContext2D CSS Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array ArrayBuffer DataView Intl BigInt Proxy Reflect encodeURIComponent decodeURIComponent escape unescape atob btoa parent top self frames history screen arguments MathJax AudioBuffer CSSTransition sotoanMac visualViewport'.split(' '))
const names=(p,o=[])=>{if(!p)return o;switch(p.type){case'Identifier':o.push(p.name);break;case'ObjectPattern':p.properties.forEach(q=>names(q.value||q.argument,o));break;case'ArrayPattern':p.elements.forEach(q=>names(q,o));break;case'AssignmentPattern':names(p.left,o);break;case'RestElement':names(p.argument,o)}return o}
const isFunction=n=>/Function/.test(n.type)
// What a block declares, and what `var` declares anywhere in a function
function declared(list){const s=new Set();for(let n of list){if(n.type?.startsWith('Export')&&n.declaration)n=n.declaration;if(n.type==='VariableDeclaration')n.declarations.forEach(d=>names(d.id).forEach(k=>s.add(k)));if(/^(Function|Class)Declaration$/.test(n.type)&&n.id)s.add(n.id.name)}return s}
function vars(n,s){if(!n||typeof n!=='object')return s;if(Array.isArray(n)){n.forEach(q=>vars(q,s));return s}if(n.type&&isFunction(n))return s;if(n.type==='VariableDeclaration'&&n.kind==='var')n.declarations.forEach(d=>names(d.id).forEach(k=>s.add(k)));for(const k in n)if(k!=='loc')vars(n[k],s);return s}
// Every use of a name that is not declared nearer by: use(name, line, isWrite)
function uses(ast,use){
  const has=(sc,k)=>sc.some(s=>s.has(k)),ref=(n,sc,w)=>has(sc,n.name)||use(n.name,n.loc.start.line,w)
  const target=(p,sc)=>{if(!p)return;switch(p.type){case'Identifier':return ref(p,sc,true);case'ObjectPattern':return p.properties.forEach(q=>{if(q.computed)walk(q.key,sc);target(q.value||q.argument,sc)});case'ArrayPattern':return p.elements.forEach(q=>target(q,sc));case'AssignmentPattern':target(p.left,sc);return walk(p.right,sc);case'RestElement':return target(p.argument,sc)}walk(p,sc)}
  const inits=(p,sc)=>{if(!p)return;switch(p.type){case'AssignmentPattern':inits(p.left,sc);return walk(p.right,sc);case'ObjectPattern':return p.properties.forEach(q=>{if(q.computed)walk(q.key,sc);inits(q.value||q.argument,sc)});case'ArrayPattern':return p.elements.forEach(q=>inits(q,sc));case'RestElement':return inits(p.argument,sc)}}
  function walk(n,sc){
    if(!n)return;if(Array.isArray(n))return n.forEach(q=>walk(q,sc))
    if(isFunction(n)){const s=new Set(n.params.flatMap(p=>names(p)));if(n.id)s.add(n.id.name);if(n.type!=='ArrowFunctionExpression')s.add('arguments');const q=[...sc,vars(n.body,s)];n.params.forEach(p=>inits(p,q));return walk(n.body,q)}
    switch(n.type){
    case'ImportDeclaration':return
    case'Identifier':return ref(n,sc,false)
    case'MemberExpression':walk(n.object,sc);return n.computed&&walk(n.property,sc)
    case'Property':case'PropertyDefinition':case'MethodDefinition':if(n.computed)walk(n.key,sc);return walk(n.value,sc)
    case'ClassDeclaration':case'ClassExpression':walk(n.superClass,sc);return walk(n.body.body,sc)
    case'ExportNamedDeclaration':return n.declaration?walk(n.declaration,sc):n.source?undefined:n.specifiers.forEach(x=>ref(x.local,sc,false))
    case'ExportAllDeclaration':case'BreakStatement':case'ContinueStatement':return
    case'LabeledStatement':return walk(n.body,sc)
    case'BlockStatement':return walk(n.body,[...sc,declared(n.body)])
    case'SwitchStatement':{walk(n.discriminant,sc);const q=[...sc,declared(n.cases.flatMap(c=>c.consequent))];return n.cases.forEach(c=>{walk(c.test,q);walk(c.consequent,q)})}
    case'ForStatement':case'ForInStatement':case'ForOfStatement':{const i=n.init||n.left,own=i?.type==='VariableDeclaration',q=own?[...sc,declared([i])]:sc;if(own)walk(i,q);else if(n.left)target(i,sc);else walk(i,sc);for(const k of ['right','test','update','body'])walk(n[k],q);return}
    case'CatchClause':return walk(n.body,[...sc,new Set(names(n.param))])
    case'VariableDeclaration':return n.declarations.forEach(d=>{inits(d.id,sc);walk(d.init,sc)})
    case'AssignmentExpression':target(n.left,sc);return walk(n.right,sc)
    case'UpdateExpression':return target(n.argument,sc)
    }
    for(const k in n)if(!['loc','type','start','end'].includes(k)&&n[k]&&typeof n[k]==='object')walk(n[k],sc)
  }
  walk(ast.body,[])
}
const read=f=>parse(fs.readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:'module',locations:true})
function exported(ast){const s=new Set();for(const n of ast.body){if(n.type==='ExportNamedDeclaration'){if(n.declaration)for(const k of declared([n]))s.add(k);n.specifiers.forEach(x=>s.add(x.exported.name))}if(n.type==='ExportDefaultDeclaration')s.add('default')}return s}
function check(files){
  const said=[],asts=new Map(),of=f=>asts.get(f)||asts.set(f,read(f)).get(f)
  for(const f of files){
    const ast=of(f),own=declared(ast.body),from=new Map(),seen=new Set(),say=(l,t)=>said.push(`${relative('.',f)}:${l}  ${t}`)
    for(const n of ast.body)if(n.type==='ImportDeclaration'){
      const file=n.source.value.startsWith('.')&&resolve(dirname(f),n.source.value),there=file&&(fs.existsSync(file)?exported(of(file)):say(n.loc.start.line,`no file ${n.source.value}`))
      for(const x of n.specifiers){
        if(from.has(x.local.name)||own.has(x.local.name))say(x.loc.start.line,`${x.local.name} is there twice`)
        from.set(x.local.name,x.loc.start.line);if(there&&x.type==='ImportSpecifier'&&!there.has(x.imported.name))say(x.loc.start.line,`${n.source.value} does not export ${x.imported.name}`)
      }
    }
    uses(ast,(k,l,write)=>{
      seen.add(k)
      if(from.has(k)){if(write)say(l,`${k} belongs to another module: write put.${k}=…`)}
      else if(!own.has(k)&&!known.has(k))say(l,`no such name: ${k}`)
    })
    for(const [k,l] of from)if(!seen.has(k))say(l,`${k} is imported and not used`)
  }
  return said
}
module.exports={check}
if(require.main===module){
  const all=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?all(join(d,e.name)):e.name.endsWith('.js')?[resolve(d,e.name)]:[]),files=process.argv.slice(2).length?process.argv.slice(2).map(f=>resolve(f)):all('src'),said=check(files)
  // Texts that src/en.txt does not have, and those it has for nothing
  if(!process.argv.slice(2).length){const {all:texts,words,vietnamese}=require('./language.cjs'),there=texts(),have=words();for(const [k,f] of there)if(vietnamese.test(k)&&!have.has(k))said.push(`${[...f][0]}  no English in src/en.txt: ${k.replaceAll('\n','⏎')}`);for(const k of have.keys())if(!there.has(k))said.push(`src/en.txt  not used any more: ${k}`)}
  if(said.length)console.log(said.join('\n'));console.log(`${files.length} files, ${said.length||'no'} problem${said.length===1?'':'s'}`);process.exitCode=said.length?1:0
}
