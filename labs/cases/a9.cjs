// The cases of group A9: algebra, functions and geometry
// Looks through the simulation for something its code does not give by name
const seek=`(root,test,most=150000)=>{const seen=new Set([root]),q=[root];while(q.length&&seen.size<most){const o=q.shift();let v;for(const k of Object.keys(o)){try{v=o[k]}catch{continue}if(!v||typeof v!=='object'||seen.has(v)||v instanceof Element||v===window)continue;seen.add(v);try{if(test(v))return v}catch{}q.push(v)}}return null}`
// One stroke of the mouse on the drawing of the simulation, in the pixels of the page
const drag=(t,find)=>t.run((m,s,find)=>{const [a,b]=(0,eval)('('+find+')')(m,s),go=(type,[x,y],down)=>{(document.elementFromPoint(x,y)||s.display.domElement).dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons:down,clientX:x,clientY:y,bubbles:true,cancelable:true}));s.stepSimulation(1/60)};s.activeProperty.value=true;go('pointermove',a,0);go('pointerdown',a,1);for(let i=1;i<=8;i++)go('pointermove',[a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8],1);go('pointerup',b,0);for(let i=0;i<60;i++)s.stepSimulation(1/60);s.activeProperty.value=false},find.toString())
const areaOf=async(t,a,b)=>{await t.run((m,s,[a,b])=>{const A=m.currentAreaProperty.value;A.activeTotalProperties.horizontal.value=a;A.activeTotalProperties.vertical.value=b;m.areaBoxExpandedProperty.value=true},[a,b]);return t.read()}
const cells=t=>t.run(m=>m.currentAreaProperty.value.partitionedAreas.filter(p=>p.visibleProperty.value&&p.areaProperty.value).map(p=>p.areaProperty.value.coefficient))
const lean=t=>t.run((m,s)=>{s.activeProperty.value=true;for(let i=0;i<120;i++)s.stepSimulation(1/60);s.activeProperty.value=false;return m.sceneProperty.value.scale.angleProperty.value})
module.exports={
  'area-builder':async t=>{
    // One square taken from the bucket by hand; its like are then laid by the model
    await drag(t,(m,s)=>{let best;const go=n=>{if(!n.visible)return;const b=n.globalBounds;if(!best&&n.inputListeners?.length&&!n.tagName&&b.width>30&&b.width<60&&b.minY>innerHeight*.6&&Math.abs(b.centerX-innerWidth/2)<80)best=b;for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);return [[best.centerX,best.centerY],[innerWidth/2,innerHeight*.4]]})
    const n=await t.run(m=>m.movableShapes.length);if(!n)throw Error('không lấy được ô vuông từ khay')
    const lay=list=>t.run((m,s,list)=>{const b=m.singleShapePlacementBoard,like=m.movableShapes.get(0),C=like.constructor;window.like1??=[C,like.shape,like.color];b.releaseAllShapes('jumpHome');const u=m.unitSquareLength,p=b.bounds;for(const [c,r] of list){const q=new window.like1[0](window.like1[1],window.like1[2],like.positionProperty.value);m.addUserCreatedMovableShape(q);q.userControlledProperty.value=true;q.positionProperty.value=at(like.positionProperty.value,p.minX+c*u,p.minY+r*u);q.userControlledProperty.value=false}const v=b.areaAndPerimeterProperty.value;return [v.area,v.perimeter]},list)
    await lay([[2,2],[3,2],[2,3],[3,3]]);await t.step(2);const a=await t.read();await lay([[2,2],[3,2],[4,2],[5,2]]);await t.step(2);const b=await t.read();t.ok(a['Diện tích']===4&&b['Diện tích']===4&&a['Chu vi']===8&&b['Chu vi']===10,`2 × 2: diện tích ${a['Diện tích']}, chu vi ${a['Chu vi']}; 1 × 4: diện tích ${b['Diện tích']}, chu vi ${b['Chu vi']}`)
  },
  'area-model-introduction':async t=>{
    const a=await areaOf(t,3,4);await t.run(m=>{m.gridLinesVisibleProperty.value=true;m.tilesVisibleProperty.value=true;m.countingVisibleProperty.value=true});await t.step(.4);const n=await t.run((m,s)=>{const seen=[],go=n=>{if(!n.visible)return;if(typeof n.string==='string'&&/^\d+$/.test(n.string))seen.push(+n.string);for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);return Math.max(...Array.from({length:12},(_,i)=>i+1).filter(i=>seen.includes(i)))});t.ok(a['Diện tích']===12&&n===12,`3 × 4 đếm đủ ${n} ô, diện tích ${a['Diện tích']}`)
  },
  'area-model-multiplication':async t=>{
    const a=await areaOf(t,12,3);await t.run(m=>{m.currentAreaProperty.value.partitionSplitProperties.horizontal.value=10});const c=(await cells(t)).map(Number);t.ok(a['Diện tích']===36&&c.join()==='30,6',`12 × 3 = ${a['Diện tích']}; tách thành 10 × 3 = ${c[0]} và 2 × 3 = ${c[1]}, tổng ${c[0]+c[1]}`)
  },
  'area-model-decimals':async t=>{
    await t.run(m=>{m.currentAreaProperty.value=m.areas[1]});const a=await areaOf(t,1.6,1.3);await t.run(m=>{const A=m.currentAreaProperty.value;A.partitionSplitProperties.horizontal.value=1;A.partitionSplitProperties.vertical.value=1});const c=(await cells(t)).map(x=>+x.toFixed(6)),sum=c.reduce((x,y)=>x+y,0);t.ok(c.length===4&&t.near(sum,2.08,1e-6)&&t.near(a['Diện tích'],2.08,1e-6),`1,6 × 1,3 = ${a['Diện tích']}; bốn ô ${c.join(' + ')} = ${+sum.toFixed(4)}`)
  },
  'area-model-algebra':async t=>{
    // (x + 2)(x + 3) on the screen with one letter
    await t.run((m,s,find)=>{const T=o=>o&&typeof o.coefficient==='number'&&typeof o.power==='number';window.Term1=(0,eval)('('+find+')')(m,T)?.constructor},seek);await t.screen(2)
    const r=await t.run((m,s,find)=>{const C=window.Term1;if(!C)return null;const A=m.currentAreaProperty.value,h=A.partitions.horizontal,v=A.partitions.vertical;h[0].sizeProperty.value=new C(1,1);h[1].sizeProperty.value=new C(2,0);v[0].sizeProperty.value=new C(1,1);v[1].sizeProperty.value=new C(3,0);const p=m.currentAreaProperty.value.totalAreaProperty.value;return {total:[2,1,0].map(k=>p.terms.filter(q=>q.power===k).reduce((a,q)=>a+q.coefficient,0)),terms:p.terms.length,parts:A.partitionedAreas.filter(q=>q.areaProperty.value).map(q=>[q.areaProperty.value.coefficient,q.areaProperty.value.power])}},seek)
    if(!r)throw Error('không tìm được kiểu hạng tử');const show=([c,p])=>(c===1&&p?'':c)+(p===2?'x²':p===1?'x':'');const x2=r.parts.filter(p=>p[1]===2).reduce((a,p)=>a+p[0],0),x1=r.parts.filter(p=>p[1]===1).reduce((a,p)=>a+p[0],0),x0=r.parts.filter(p=>p[1]===0).reduce((a,p)=>a+p[0],0);t.ok(r.terms===3&&r.total.join()==='1,5,6'&&[x2,x1,x0].join()==='1,5,6',`(x + 2)(x + 3): bốn ô ${r.parts.map(show).join(', ')}, tổng x² + ${r.total[1]}x + ${r.total[2]}`)
  },
  'equality-explorer-basics':async t=>{
    const put=(l,r)=>t.run((m,s,[l,r])=>{const S=m.sceneProperty.value,add=(list,n)=>{for(let i=0;i<n;i++){const c=list[0];c.putTermOnPlate(c.createTerm())}};add(S.leftTermCreators,l);add(S.rightTermCreators,r)},[l,r])
    await put(1,1);const a=await lean(t);await put(1,0);const b=await lean(t);await put(0,1);const c=await lean(t),r=await t.read();t.ok(Math.abs(a)<1e-3&&Math.abs(b)>.02&&Math.abs(c)<1e-3&&r['Đĩa trái']===2&&r['Đĩa phải']===2,`mỗi đĩa một vật: thăng bằng; thêm một bên: nghiêng ${(b*57.3).toFixed(1)}°; thêm vật giống vậy bên kia: thăng bằng`)
  },
  'equality-explorer':async t=>{
    // x = 2 where x is 2, then the same thing done on both sides, and once on one side only
    await t.screen(3);await t.run(m=>{const S=m.sceneProperty.value,F=S.operands.find(o=>o.constantValue).constantValue.constructor,[X]=S.leftTermCreators,C=S.rightTermCreators[1];S.variables[0].valueProperty.value=2;X.putTermOnPlate(X.createTerm({coefficient:new F(1,1)}));C.putTermOnPlate(C.createTerm({constantValue:new F(2,1)}))})
    const see=()=>t.run(m=>{const S=m.sceneProperty.value,side=l=>l.map(c=>c.getTermsOnPlate().map(t=>t.coefficient?(t.coefficient.numerator===t.coefficient.denominator?'':t.coefficient.numerator/t.coefficient.denominator)+'x':t.constantValue.numerator/t.constantValue.denominator+'')).flat().filter(x=>x!=='0').join(' + ')||'0';return side(S.leftTermCreators)+' = '+side(S.rightTermCreators)})
    const both=(kind,n)=>t.run((m,s,[kind,n])=>{const S=m.sceneProperty.value;S.applyOperation({operator:S.operators[kind],operand:S.operands.find(o=>o.constantValue&&o.constantValue.numerator===n&&o.constantValue.denominator===1)})},[kind,n])
    const a=[await see(),await lean(t)];await both(0,3);const b=[await see(),await lean(t)];await both(2,2);const c=[await see(),await lean(t)];await t.run(m=>{const S=m.sceneProperty.value;S.leftTermCreators[1].applyOperation({operator:S.operators[0],operand:S.operands.find(o=>o.constantValue&&o.constantValue.numerator===3)})});const d=[await see(),await lean(t)]
    t.ok([a,b,c].every(x=>Math.abs(x[1])<1e-3)&&b[0]==='x + 3 = 5'&&c[0]==='2x + 6 = 10'&&Math.abs(d[1])>.02,`${a[0]}; cộng 3 hai vế: ${b[0]}; nhân 2 hai vế: ${c[0]}, vẫn thăng bằng; chỉ cộng vế trái: nghiêng`)
  },
  'equality-explorer-two-variables':async t=>{
    // 2x + y on the left, 5 on the right: true for (1; 3) and (2; 1), not for (2; 2)
    await t.run(m=>{const S=m.sceneProperty.value,[x,y]=S.leftTermCreators,c=S.rightTermCreators[2],put=(k,n)=>{for(let i=0;i<n;i++)k.putTermOnPlate(k.createTerm())};put(x,2);put(y,1);put(c,5)});const go=async(x,y)=>{await t.run((m,s,[x,y])=>{const v=m.sceneProperty.value.variables;v[0].valueProperty.value=x;v[1].valueProperty.value=y},[x,y]);return Math.abs(await lean(t))<1e-3}
    const a=await go(1,3),b=await go(2,1),c=await go(2,2);t.ok(a&&b&&!c,'2x + y = 5: thăng bằng với (1; 3) và (2; 1), lệch với (2; 2)')
  },
  'expression-exchange':async t=>{
    await t.screen(1);const r=await t.run((m,s,find)=>{const seek=(0,eval)('('+find+')');const kinds={};seek(s.selectedScreenProperty.value.view,o=>{const k=o.typeID??o.coinTermTypeID;if(k)kinds[k.name??String(k)]=k;return kinds.X&&kinds.Y},400000);const id=n=>kinds[n];if(!kinds.X||!kinds.Y)throw Error('các loại hạng tử: '+Object.keys(kinds));const F=m.coinTermFactory,p=at(m.retrievalBounds.center,0,0),mk=(n,q,c)=>{const t=F.createCoinTerm(id(n),{initialPosition:p.plusXY(q,0),initialCount:c});m.addCoinTerm(t);t.setPositionAndDestination(p.plusXY(q,0));return t};m.viewModeProperty.value=pick(m.viewModeProperty,/VAR/)||m.viewModeProperty.value
      const a=mk('X',-150,1),b=mk('X',0,1),c=mk('X',150,1),d=mk('Y',250,1);const out={};out.free=[2,5].map(v=>{m.xTermValueProperty.value=v;m.yTermValueProperty.value=3;return m.totalValueProperty.value});a.absorb(b,true);m.removeCoinTerm(b,false);a.absorb(c,true);m.removeCoinTerm(c,false);out.count=a.totalCountProperty.value;out.terms=m.coinTerms.length;out.joined=[2,5].map(v=>{m.xTermValueProperty.value=v;return m.totalValueProperty.value});return out},seek)
    t.ok(r.count===3&&r.terms===2&&r.free.join()===r.joined.join()&&r.joined.join()==='9,18',`x + x + x + y gộp thành ${r.count}x + y; với y = 3, x = 2: ${r.free[0]} và ${r.joined[0]}, x = 5: ${r.free[1]} và ${r.joined[1]}`)
  },
  'function-builder-basics':async t=>{
    const r=await t.run(m=>{const S=m.selectedSceneProperty.value,B=S.builder,name=f=>f.name,F={};for(const k of S.functionCreators){const f=k.createInstance({position:B.position});F[f.name]=f}
      const run=(f,c)=>{B.addFunctionInstance(f,0);const o=B.applyAllFunctions(c);B.removeFunctionInstance(f,0);return o},plain=c=>run(F.Identity,c),seen=new Set(),three=[...S.cards].map(c=>c._canvas).filter(c=>{const u=c.toDataURL();return !seen.has(u)&&seen.add(u)}).slice(0,3)
      const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,gap=(a,b)=>{const x=px(a),y=px(b);let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i+3]-y[i+3])+Math.abs(x[i]-y[i])*x[i+3]/255>60)n++;return n/(x.length/4)}
      const hand=c=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const g=o.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return o}
      return {n:three.length,mirror:three.map(c=>gap(run(F.Mirror,c),hand(plain(c)))),changed:three.map(c=>gap(run(F.Mirror,c),plain(c))),turn:three.map(c=>gap(run(F.Rotate90,run(F.Rotate90,run(F.Rotate90,run(F.Rotate90,c)))),plain(c)))}})
    t.ok(r.n===3&&r.mirror.every(x=>x<.02)&&r.changed.filter(x=>x>.02).length>=1&&r.turn.every(x=>x<.03),`máy Lật cho ra đúng ảnh gương của cả ba hình (lệch ${r.mirror.map(x=>(x*100).toFixed(1)+'%').join(', ')} điểm ảnh); quay 90° bốn lần về hình cũ`)
  },
  'function-builder':async t=>{
    await t.screen(1);const r=await t.run((m,s)=>{const S=m.selectedSceneProperty.value,B=S.builder,all=S.functionCreators.map(k=>k.createInstance({position:B.position})),x=S.cardContent[0]
      const R=n=>new x.constructor(n,1),val=y=>y.numerator/y.denominator,like=(a,b)=>all.find(f=>val(f.applyFunction(R(0)))===a&&val(f.applyFunction(R(1)))===b),plus=like(3,4),times=like(0,2)
      const go=(a,b,n)=>{B.addFunctionInstance(a,0);B.addFunctionInstance(b,1);const y=B.applyAllFunctions(R(n));B.removeFunctionInstance(a,0);B.removeFunctionInstance(b,1);return val(y)};return {ab:[1,2,4].map(n=>go(plus,times,n)),ba:[1,2,4].map(n=>go(times,plus,n))}})
    t.ok(r.ab.join()==='8,10,14'&&r.ba.join()==='5,7,11',`đầu vào 1, 2, 4: cộng 3 rồi nhân 2 ra ${r.ab.join(', ')}; nhân 2 rồi cộng 3 ra ${r.ba.join(', ')}`)
  },
  'graphing-slope-intercept':async t=>{
    const go=async b=>{await t.run((m,s,b)=>{const L=m.interactiveLineProperty.value;m.interactiveLineProperty.value=new L.constructor(0,b,2,b+3,L.color)},b);return t.read()};const a=await go(1),b=await go(-4),same=await t.run(m=>{const L=m.interactiveLineProperty.value,A=new L.constructor(0,1,2,4,L.color);return [0,5].map(x=>A.solveY(x)-L.solveY(x))});t.ok(a['Hệ số góc']===1.5&&b['Hệ số góc']===1.5&&a['Tung độ gốc']===1&&b['Tung độ gốc']===-4&&same[0]===5&&same[1]===5,`y = 1,5x + ${a['Tung độ gốc']} và y = 1,5x − ${-b['Tung độ gốc']}: cách nhau ${same[0]} ở mọi x, song song`)
  },
  'graphing-quadratics':async t=>{
    await t.screen(1);await t.run(m=>{m.aProperty.value=1;m.bProperty.value=0;m.cProperty.value=-4});const a=await t.read();t.ok(a['Đỉnh: x']===0&&a['Đỉnh: y']===-4&&[a['Nghiệm 1'],a['Nghiệm 2']].sort((p,q)=>p-q).join()==='-2,2',`y = x² − 4: đỉnh (${a['Đỉnh: x']}; ${a['Đỉnh: y']}), nghiệm ${a['Nghiệm 1']} và ${a['Nghiệm 2']}`)
  },
  'calculus-grapher':async t=>{
    const r=await t.run(m=>{m.primaryCurve.reset();m.primaryCurve.hill(4,5,3);m.primaryCurve.curveChangedEmitter.emit();const y=(c,x)=>c.getClosestPointAt(x).y;let top=-1e9,at=0;for(const p of m.primaryCurve.points)if(p.y>top){top=p.y;at=p.x}return {at,top,left:y(m.derivativeCurve,at-1),mid:y(m.derivativeCurve,at),right:y(m.derivativeCurve,at+1),slope:(y(m.primaryCurve,at-.99)-y(m.primaryCurve,at-1.01))/(m.primaryCurve.getClosestPointAt(at-.99).x-m.primaryCurve.getClosestPointAt(at-1.01).x||1)}});t.ok(t.near(r.at,5,.02)&&r.left>.1&&r.right<-.1&&Math.abs(r.mid)<.05,`cực đại tại x = ${r.at.toFixed(2)}: đạo hàm bên trái ${r.left.toFixed(2)}, tại đỉnh ${Math.abs(r.mid).toFixed(2)}, bên phải ${r.right.toFixed(2)}`)
  },
  'trig-tour':async t=>{
    const go=async d=>{await t.run((m,s,d)=>m.setFullAngleInRadians(d*Math.PI/180),d);return t.read()};const a=await go(30),b=await go(90),inf=await t.run(m=>m.singularityProperty.value);t.ok(a.sin===.5&&t.near(a.cos,.866,.001)&&b.sin===1&&b.cos===0&&inf,`30°: sin ${a.sin}, cos ${a.cos}; 90°: sin ${b.sin}, cos ${b.cos}, tan không xác định`)
  },
  quadrilateral:async t=>{
    const go=pts=>t.run((m,s,pts)=>{const q=m.quadrilateralShapeModel,M=new Map();q.vertices.forEach((v,i)=>M.set(v.vertexLabel,at(v.positionProperty.value,...pts[i])));q.setVertexPositions(M)},pts);await go([[-.5,.25],[.5,.25],[.5,-.25],[-.5,-.25]]);await t.step(.2);const a=await t.read();await go([[-.5,.25],[.5,.25],[.75,-.25],[-.25,-.25]]);await t.step(.2);const b=await t.read();await go([[-.25,.25],[.25,.25],[.5,-.25],[-.5,-.25]]);await t.step(.2);const c=await t.read();await go([[-.5,.5],[.5,.25],[.25,-.25],[-.5,-.25]]);await t.step(.2);const d=await t.read()
    t.ok(a.Hình==='hình chữ nhật'&&a['Góc A']===90&&b.Hình==='hình bình hành'&&c.Hình==='hình thang cân'&&d.Hình==='tứ giác lồi',`góc A ${a['Góc A']}°: ${a.Hình}; trượt cạnh đáy, góc A ${b['Góc A']}°: ${b.Hình}; ${c.Hình}; ${d.Hình}`)
  }
}
