// The cases of group A8: arithmetic and fractions
const shown=t=>t.run((m,s)=>{const out=[],go=n=>{if(!n.visible)return;if(typeof n.string==='string')out.push(n.string.replace(/<[^>]*>|[\u202a-\u202e]/g,'').trim());for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);return out.filter(Boolean)})
const intro=async(t,n,d,look)=>{await t.run((m,s,[n,d])=>{m.denominatorProperty.value=d;m.containerCountProperty.value=Math.max(1,Math.ceil(n/d));m.numeratorProperty.value=n},[n,d]);const got=[];for(const r of look){got.push(await t.run((m,s,r)=>{m.representationProperty.value=m.representations.find(x=>x.name===r);m.completeAllPieces();let on=0,all=0;m.containers.forEach(c=>c.cells.forEach(x=>{all++;if(x.isFilledProperty.value)on++}));return [r,on,all/m.containers.length]},r));await t.step(.5)}return got}
module.exports={
  'number-play':async t=>{
    await t.run(m=>{m.objectsCountingArea.createAllObjects(4,false);m.onesCountingArea.createAllObjects(4,false)});await t.step(1);const kinds=await t.run(m=>{const out=[],P=m.countingObjectTypeProperty;for(const v of P.validValues.slice(0,3)){P.value=v;out.push(v.name+':'+m.objectsCountingArea.sumProperty.value)}return out});await t.step(.3);const a=await t.read(),w=await shown(t)
    t.ok(a['Số đang đếm']===4&&w.includes('4')&&kinds.every(k=>k.endsWith(':4')),`4 đồ vật ứng với chữ số ${a['Số đang đếm']}, đổi hình (${kinds.join(', ')}) số lượng vẫn giữ`)
  },
  'number-compare':async t=>{
    const put=(l,r)=>t.run((m,s,[l,r])=>{m.leftCountingArea.createAllObjects(l,false);m.rightCountingArea.createAllObjects(r,false);m.comparisonSignsAndTextVisibleProperty.value=true},[l,r]);const sign=async()=>{await t.step(.5);return (await shown(t)).filter(x=>/^[<>=]$/.test(x))}
    await put(5,5);const a=await sign(),x=await t.read();await put(6,5);const b=await sign(),y=await t.read();t.ok(a[0]==='='&&b[0]==='>'&&x['Bên trái']===5&&y['Bên trái']===6,`${x['Bên trái']} ${a[0]} ${x['Bên phải']}; thêm một: ${y['Bên trái']} ${b[0]} ${y['Bên phải']}`)
  },
  'number-pairs':async t=>{
    await t.run(m=>{m.selectedSceneProperty.value=m.scenes.find(s=>s.total===7);m.selectedSceneProperty.value.leftAddendProperty.value=3});await t.step(.5);const a=await t.read();await t.run(m=>m.swapAddends());await t.step(.5);const b=await t.read()
    t.ok(a['Phần trái']===3&&a['Phần phải']===4&&b['Phần trái']===4&&b['Phần phải']===3&&b.Tổng===7,`7 = ${a['Phần trái']} + ${a['Phần phải']}; đổi chỗ ${b['Phần trái']} + ${b['Phần phải']}, tổng vẫn ${b.Tổng}`)
  },
  'make-a-ten':async t=>{
    // 8 + 5 with the five pulled apart into 2 and 3, as the pieces lie on the table
    await t.run(m=>{m.removeAllCountingObjects();m.addMultipleNumbers([8,5])});await t.step(.3);const a=await t.run(m=>[...m.countingObjects].map(c=>c.numberValueProperty.value))
    const b=await t.run((m,s)=>{const five=[...m.countingObjects].find(c=>c.numberValueProperty.value===5),eight=[...m.countingObjects].find(c=>c.numberValueProperty.value===8);const two=new five.constructor(2,five.positionProperty.value.plusXY(0,200));five.changeNumber(3);m.addCountingObject(two);const mid=[...m.countingObjects].map(c=>c.numberValueProperty.value),sum1=m.sumProperty.value;two.positionProperty.value=eight.positionProperty.value.plusXY(5,5);m.collapseNumberModels(s.selectedScreenProperty.value.view.visibleBoundsProperty.value,two,eight);return {mid,sum1}});await t.step(.5)
    const c=await t.run(m=>[...m.countingObjects].map(c=>c.numberValueProperty.value).sort((a,b)=>b-a)),r=await t.read();t.ok(b.mid.sort().join()==='2,3,8'&&b.sum1===13&&c.join()==='10,3'&&r.Tổng===13,`${a.join(' + ')} → ${b.mid.join(' + ')} → ${c.join(' + ')}, tổng ${r.Tổng}`)
  },
  arithmetic:async t=>{
    // The first screen gives two factors and asks for the product; the third gives a factor and the product
    const mul=async x=>{await t.run((m,s,x)=>{if(m.stateProperty.value==='SELECTING_LEVEL'){m.setLevel(1);m.problemModel.multiplicandProperty.value=3;m.problemModel.multiplierProperty.value=4}else m.retryProblem();m.inputProperty.value=String(x);m.problemModel.productProperty.value=x;m.submitAnswer()},x);return t.run(m=>[m.stateProperty.value,m.faceModel.isSmileProperty.value])}
    const wrong=await mul(11),right=await mul(12);t.ok(!wrong[1]&&right[1],`3 × 4 = 11 bị báo sai, 3 × 4 = 12 đúng`)
    await t.screen(2);const names=await t.run(m=>{m.setLevel(1);m.problemModel.multiplicandProperty.value=3;m.problemModel.multiplierProperty.value=undefined;m.problemModel.productProperty.value=12;m.activeInputProperty.value='multiplier';m.inputProperty.value='4';m.problemModel.multiplierProperty.value=4;m.submitAnswer();return m.faceModel.isSmileProperty.value});t.ok(names,'12 : 3 = 4 đúng')
  },
  'number-line-integers':async t=>{
    await t.screen(1);await t.run(m=>[-4,0,5].forEach((v,i)=>{const c=m.pointControllers[i]??m.pointControllers.get(i);c.isDraggingProperty.value=true;c.proposePosition(m.numberLine.valueToModelPosition(v));c.isDraggingProperty.value=false}));await t.step(.5);const a=await t.read(),x=await t.run(m=>[...m.numberLine.residentPoints].map(p=>[p.valueProperty.value,m.numberLine.valueToModelPosition(p.valueProperty.value).x]).sort((a,b)=>a[1]-b[1]))
    t.ok(x.map(p=>p[0]).join()==='-4,0,5',`từ trái sang phải: ${x.map(p=>p[0]).join(' < ')}`);t.ok([a['Điểm 1'],a['Điểm 2'],a['Điểm 3']].sort((p,q)=>p-q).join()==='-4,0,5','số đọc khớp ba điểm')
  },
  'number-line-distance':async t=>{
    await t.screen(1);const go=async(p,q)=>{await t.run((m,s,[p,q])=>{for(const [c,v] of [[m.pointControllerOne,p],[m.pointControllerTwo,q]]){c.isDraggingProperty.value=true;c.proposePosition(m.numberLine.valueToModelPosition(v));c.isDraggingProperty.value=false}},[p,q]);await t.step(.4);return t.read()}
    const a=await go(-3,2);await go(-3,8);await go(2,8);const b=await go(2,-3),abs=await t.run(m=>[m.distanceRepresentationProperty.value.name]);t.ok(Math.abs(a['Hiệu hai vị trí'])===5&&Math.abs(b['Hiệu hai vị trí'])===5,`từ ${a['Vị trí 1']} tới ${a['Vị trí 2']}: ${Math.abs(a['Hiệu hai vị trí'])}; từ ${b['Vị trí 1']} tới ${b['Vị trí 2']}: ${Math.abs(b['Hiệu hai vị trí'])}`)
  },
  'number-line-operations':async t=>{
    await t.screen(3);const go=async kind=>{await t.run((m,s,kind)=>{const L=m.primaryNumberLine,o=L.operations[0];L.startingValueProperty.value=-2;o.operationTypeProperty.value=pick(o.operationTypeProperty,new RegExp(kind,'i'))||o.operationTypeProperty.value.constructor.enumeration.getValue(kind);o.amountProperty.value=5;o.isActiveProperty.value=true},kind);await t.step(.4);return t.read()}
    const a=await go('ADDITION'),b=await go('SUBTRACTION');t.ok(a['Kết quả']===3&&b['Kết quả']===-7,`−2 + 5 = ${a['Kết quả']}, sang phải; −2 − 5 = ${b['Kết quả']}, sang trái`)
  },
  'fractions-intro':async t=>{
    const r=await intro(t,3,4,['CIRCLE','VERTICAL_BAR','BEAKER']),a=await t.read();t.ok(r.every(x=>x[1]===3&&x[2]===4)&&a['Tử số']===3&&a['Mẫu số']===4,`3/4: ${r.map(x=>`${{CIRCLE:'hình tròn',VERTICAL_BAR:'thanh dọc',BEAKER:'cốc'}[x[0]]} tô ${x[1]}/${x[2]} phần`).join('; ')}`)
  },
  'fractions-mixed-numbers':async t=>{
    const r=await intro(t,3,2,['CIRCLE','HORIZONTAL_BAR']),boxes=await t.run(m=>m.containers.map(c=>c.filledCellCountProperty.value));await t.run(m=>{m.showMixedNumbersProperty&&(m.showMixedNumbersProperty.value=true)});t.ok(r.every(x=>x[1]===3&&x[2]===2)&&boxes.join()==='2,1',`3/2 tô ${boxes.join(' và ')} nửa: một hình đầy và một nửa, cả hình tròn lẫn thanh ngang`)
  },
  'fractions-equality':async t=>{
    await t.run(m=>{m.denominatorProperty.value=2;m.numeratorProperty.value=1;m.multiplierProperty.value=2;m.completeAllPieces()});await t.step(.4);const x=await t.run(m=>[m.containers.map(c=>[c.filledCellCountProperty.value,c.cells.length]),m.multipliedContainers.map(c=>[c.filledCellCountProperty.value,c.cells.length])]),a=x[0][0],b=x[1][0];t.ok(a.join('/')==='1/2'&&b.join('/')==='2/4'&&a[0]/a[1]===b[0]/b[1],`cùng một hình: ${a.join('/')} = ${b.join('/')}`)
  },
  'build-a-fraction':async t=>{
    // Three quarters from pieces in the laboratory, then the first target of the first level
    await t.screen(2);await t.run(m=>{const g=m.shapeGroups.get(0);g.partitionDenominatorProperty.value=4;for(let i=0;i<3;i++){const st=[...m.shapeStacks].find(s=>s.shapePieces.length&&s.shapePieces.get(0).fraction.denominator===4&&s.shapePieces.get(0).representation===g.representation)||[...m.shapeStacks].find(s=>s.shapePieces.length&&s.shapePieces.get(0).fraction.denominator===4),old=st.shapePieces.get(0),p=new old.constructor(old.fraction,g.representation,old.color);m.dragShapePieceFromStack(p);m.placeActiveShapePiece(p,g.shapeContainers.get(0),g)}});await t.step(1.5);const a=await t.read();t.ok(a['Tử số']/a['Mẫu số']===.75,`ba mảnh 1/4 thành ${a['Tử số']}/${a['Mẫu số']}`)
    await t.screen(0);const r=await t.run((m,s)=>{const L=m.shapeLevels[0];m.levelProperty.value=L;const c=L.challengeProperty.value,g=c.shapeGroups.get(0),bag=[...c.shapeStacks].flatMap(k=>[...k.shapePieces].map(p=>[k,p.fraction])).sort((a,b)=>a[1].value-b[1].value),used=[];s.activeProperty.value=true
      // Which of the pieces at hand add up to the target
      const look=(left,from)=>{if(Math.abs(left)<1e-9)return [];for(let i=from;i<bag.length;i++)if(bag[i][1].value<=left+1e-9){const r=look(left-bag[i][1].value,i+1);if(r)return [bag[i],...r]}return null}
      const [goal,way]=c.targets.map(t=>[t,look(t.fraction.value,0)]).filter(x=>x[1]).sort((a,b)=>b[1].length-a[1].length)[0];for(const [k] of way){const p=k.shapePieces.pop();c.dragShapePieceFromStack(p);used.push(p.fraction.toString());c.placeActiveShapePiece(p,g.shapeContainers.get(0),g);for(let j=0;j<60;j++)s.stepSimulation(1/60)}const same=g.totalFraction.reduced().equals(goal.fraction.reduced()),before=L.scoreProperty.value;if(same)c.collectShapeGroup(g,goal);for(let j=0;j<60;j++)s.stepSimulation(1/60);s.activeProperty.value=false;return {used,goal:goal.fraction.toString(),same,score:c.scoreProperty.value}});t.ok(r.same&&r.score===1,`đích ${r.goal}: ghép ${r.used.join(' + ')}, được ${r.score} điểm`)
  },
  'fraction-matcher':async t=>{
    const r=await t.run((m,s)=>{const L=m.levels[2];L.select?.();m.levelProperty.value=L;const c=L.challengeProperty.value;m.challengeProperty;const P=c.pieces,val=p=>p.fraction.value;let good,bad;for(const a of P)for(const b of P)if(a!==b){if(Math.abs(val(a)-val(b))<1e-9)good??=[a,b];else bad??=[a,b]}
      const move=(p,k)=>{p.spotProperty.value?.detachPiece(p);p.moveToSpot(k)},put=(p,i)=>move(p,c.scaleSpots[i]),clear=()=>bad.forEach((p,i)=>move(p,home[i])),home=bad.map(p=>p.spotProperty.value);const out={};bad.forEach(put);c.compare();out.bad=[c.stateProperty.value.name||String(c.stateProperty.value),bad.map(p=>p.fraction.toString())];c.tryAgain();clear();good.forEach(put);c.compare();out.good=[c.stateProperty.value.name||String(c.stateProperty.value),good.map(p=>p.fraction.toString()+(p.filledPartitions?' (hình)':' (số)'))];return out})
    t.ok(r.bad[0]==='TRY_AGAIN'&&r.good[0]==='MATCHED',`${r.bad[1].join(' và ')} bị báo chưa khớp; ${r.good[1].join(' và ')} khớp`)
  }
}
