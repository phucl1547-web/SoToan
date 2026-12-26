// The cases of group A10: ratios, statistics and probability
// Lets the simulation run by itself for a while, in steps of its own size
const go=(t,seconds,by=1/60)=>t.run((m,s,[n,dt])=>{s.activeProperty.value=true;for(let i=0;i<n;i++)s.stepSimulation(dt);s.activeProperty.value=false},[Math.round(seconds/by),by])
module.exports={
  'unit-rates':async t=>{
    // The price is set to 3 $ for 4, so that one costs 0.75 $
    await t.screen(1);await t.run(m=>{const R=m.categoryProperty.value.shoppingSceneProperty.value.rate;R.numeratorProperty.value=3;R.denominatorProperty.value=4});const buy=n=>t.run((m,s,n)=>{const S=m.categoryProperty.value.shoppingSceneProperty.value,B=S.bags.slice(0,n),q=S.scale.quantityProperty.value;for(const b of B)if(!S.scale.containsBag(b)){S.shelf.containsBag(b)&&S.shelf.bagRow.remove(b);S.scale.bagRow.put(b,S.bags.indexOf(b))}return [S.scale.quantityProperty.value,S.scale.costProperty.value,S.rate.unitRateProperty.value,q]},n)
    const a=await buy(1),r1=await t.read(),b=await buy(2),r2=await t.read();t.ok(a[0]>0&&a[2]===.75&&b[0]===2*a[0]&&t.near(a[1]/a[0],a[2])&&t.near(b[1]/b[0],b[2])&&a[2]===b[2]&&r2['Số tiền']===b[1],`${a[0]} quả ${a[1]} $, ${b[0]} quả ${b[1]} $: đều ${a[2]} $ một quả`)
  },
  'proportion-playground':async t=>{
    const mix=(a,b)=>t.run((m,s,[a,b])=>{const P=m.paintScene;m.sceneProperty.value=P;const put=(S,[x,y])=>{S.leftColorCountProperty.value=x;S.rightColorCountProperty.value=y;const c=P.paintChoiceProperty.value.getBlendedColor(y/(x+y));return [c.r,c.g,c.b]};return [put(P.leftSplotch,a),put(P.rightSplotch,b)]},[a,b])
    const same=await mix([2,3],[4,6]),r=await t.read(),not=await mix([2,3],[4,5]);const gap=([p,q])=>Math.max(...p.map((x,i)=>Math.abs(x-q[i])))
    t.ok(gap(same)<1e-9&&gap(not)>1&&r['Vũng phải: sơn thứ hai']===6,`pha 2 : 3 và 4 : 6 ra cùng một màu (${same[0].map(Math.round)}); đổi thành 4 : 5 thì ra màu khác (${not[1].map(Math.round)})`)
  },
  'ratio-and-proportion':async t=>{
    const hold=(a,c)=>t.run((m,s,[a,c])=>{const P=m.ratio.tupleProperty;P.value=new P.value.constructor(a,c);return [m.ratioFitnessProperty.value,m.inProportionProperty.value,m.targetRatioProperty.value]},[a,c])
    const k=(await hold(.2,.4))[2],a=await hold(.4*k,.4),b=await hold(.8*k,.8),r=await t.read(),c=await hold(.8*k,.4);t.ok(k===.5&&a[1]&&b[1]&&!c[1]&&t.near(a[0],1)&&t.near(b[0],1)&&c[0]<b[0]&&r['Đúng tỉ lệ']==='có',`tỉ số 1 : 2: hai tay ở 0,2 và 0,4 khớp, nâng cả hai lên 0,4 và 0,8 vẫn khớp; chỉ nâng một tay thì độ khớp còn ${c[0].toFixed(2)}`)
  },
  'mean-share-and-balance':async t=>{
    await t.screen(2);const r=await t.run(m=>{m.numberOfPlatesProperty.value=3;const P=m.plates.filter(p=>p.isActiveProperty.value);[2,3,4].forEach((n,i)=>P[i].tableSnackNumberProperty.value=n);const before=P.map(p=>p.tableSnackNumberProperty.value),mode=m.appleDistributionModeProperty;mode.value=pick(mode,/^share/i);const each=P.map(p=>p.snacksOnNotepadPlate.length),sum=()=>m.totalSnacksProperty.value;const out={before,each,total:sum()};P[2].tableSnackNumberProperty.value=1;out.six=P.map(p=>p.snacksOnNotepadPlate.length);out.total2=sum();return out})
    const add=x=>x.reduce((p,q)=>p+q,0);t.ok(r.before.join()==='2,3,4'&&r.each.join()==='3,3,3'&&add(r.each)===r.total&&r.total===9&&r.six.join()==='2,2,2'&&r.total2===6,`2 + 3 + 4 = ${r.total} quả táo chia đều được ${r.each.join(' + ')} = ${add(r.each)}; bớt 3 quả còn ${r.total2} thì mỗi người ${r.six[0]}`)
  },
  'center-and-variability':async t=>{
    await t.screen(1);const put=v=>t.run((m,s,v)=>{const S=m.selectedSceneModelProperty.value;m.isMeanVisibleProperty.value=true;m.isMedianVisibleProperty.value=true;S.setDataPoints(v);return [S.meanValueProperty.value,S.medianValueProperty.value]},v)
    const a=await put([3,4,5,6,7]),b=await put([3,4,5,6,15]),r=await t.read();t.ok(a[0]===5&&a[1]===5&&t.near(b[0],33/5)&&b[1]===5&&r['Trung vị']===5&&r['Trung bình']===6.6,`3, 4, 5, 6, 7: trung bình ${a[0]}, trung vị ${a[1]}; dời 7 ra 15: trung bình ${r['Trung bình']}, trung vị vẫn ${r['Trung vị']}`)
  },
  'least-squares-regression':async t=>{
    const r=await t.run((m,s)=>{const D=[...m.dataSets].find(d=>d.dataXY.length>8);m.selectedDataSetProperty.value=D;s.activeProperty.value=true;for(let i=0;i<30;i++)s.stepSimulation(1/30);s.activeProperty.value=false;const G=m.graph,P=[...G.dataPointsOnGraph].map(p=>p.positionProperty.value),n=P.length,X=P.reduce((q,p)=>q+p.x,0)/n,Y=P.reduce((q,p)=>q+p.y,0)/n,k=P.reduce((q,p)=>q+(p.x-X)*(p.y-Y),0)/P.reduce((q,p)=>q+(p.x-X)**2,0),b=Y-k*X,rss=(k,b)=>P.reduce((q,p)=>q+(p.y-k*p.x-b)**2,0)
      const mine=[[0,.5],[.3,.2],[.6,.1]].map(([a,c])=>{G.angleProperty.value=a;G.interceptProperty.value=c;return [G.getMyLineSumOfSquaredResiduals(),rss(G.slope(a),c)]});const f=G.getLinearFit();return {n,k,b,f:[f.slope,f.intercept],best:G.getBestFitLineSumOfSquaredResiduals(),bestOwn:rss(k,b),mine,r:G.getPearsonCoefficientCorrelation(),own:P.reduce((q,p)=>q+(p.x-X)*(p.y-Y),0)/Math.sqrt(P.reduce((q,p)=>q+(p.x-X)**2,0)*P.reduce((q,p)=>q+(p.y-Y)**2,0))}})
    t.ok(r.n>8&&t.near(r.k,r.f[0],1e-6)&&t.near(r.b,r.f[1],1e-6)&&t.near(r.best,r.bestOwn,1e-6)&&t.near(r.r,r.own,1e-6)&&r.mine.every(([a,b])=>t.near(a,b,1e-6)&&a>r.best),`${r.n} điểm: tổng bình phương phần dư của đường hồi quy ${r.best.toFixed(3)}, của ba đường tự kẻ ${r.mine.map(x=>x[0].toFixed(3)).join('; ')} — đều lớn hơn; r = ${r.r.toFixed(2)}`)
  },
  'curve-fitting':async t=>{
    // The first point comes out of the bucket by hand; its like are then added by the model
    await t.run((m,s)=>{let best;const go=n=>{if(!n.visible)return;const b=n.globalBounds;if(!best&&n.inputListeners?.length&&!n.tagName&&b.width<25&&b.centerX<innerWidth*.5)best=b;for(const c of n.children||[])go(c)};go(s.selectedScreenProperty.value.view);const a=[best.centerX,best.centerY],b=[innerWidth*.45,innerHeight*.45],f=(type,[x,y],down)=>{(document.elementFromPoint(x,y)||s.display.domElement).dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons:down,clientX:x,clientY:y,bubbles:true,cancelable:true}));s.stepSimulation(1/60)};s.activeProperty.value=true;f('pointermove',a,0);f('pointerdown',a,1);for(let i=1;i<=8;i++)f('pointermove',[a[0]+(b[0]-a[0])*i/8,a[1]+(b[1]-a[1])*i/8],1);f('pointerup',b,0);s.activeProperty.value=false})
    const r=await t.run(m=>{const like=[...m.points][0];if(!like)return null;const C=like.constructor,from=like.positionProperty.value,X=[-6,-4,-2,0,2,4,6];m.points.clear();for(const x of X)m.points.add(new C({position:at(from,x,x*x/4-3)}));m.fitProperty.value=pick(m.fitProperty,/best/i);const out={};for(const n of [1,2]){m.orderProperty.value=n;out[n]=[m.curve.chiSquaredProperty.value,m.curve.rSquaredProperty.value,m.curve.getYValueAt(0),m.curve.getYValueAt(6)]}const Y=X.map(x=>x*x/4-3),Ym=Y.reduce((p,q)=>p+q)/7;out.own=Y.reduce((p,y)=>p+(y-Ym)**2,0)/.64/5;return out});if(!r)throw Error('không lấy được điểm từ khay')
    t.ok(t.near(r[1][0],r.own,.001)&&r[2][0]<1e-6&&t.near(r[2][1],1)&&r[1][1]<.01&&t.near(r[2][2],-3)&&t.near(r[2][3],6),`bảy điểm trên y = x²/4 − 3: khớp bậc 1 có χ² ${r[1][0].toFixed(2)}, r² ${r[1][1].toFixed(2)}; khớp bậc 2 có χ² ${r[2][0].toFixed(2)}, r² ${r[2][1].toFixed(2)}`)
  },
  'plinko-probability':async t=>{
    await t.screen(1);await t.run((m,s)=>{m.hopperModeProperty.value='none';m.numberOfRowsProperty.value=8;m.probabilityProperty.value=.5;m.isPlayingProperty.value=true});await go(t,25);await t.run(m=>{m.isPlayingProperty.value=false})
    const r=await t.run(m=>{const H=m.histogram,n=H.landedBallsNumber,want=m.getBinomialDistribution(),far=want.map((p,i)=>[p*n,H.getBinCount(i)]);return {n,avg:H.average,sd:H.standardDeviation,chi:far.reduce((q,[e,o])=>q+(o-e)**2/e,0),mid:far[4],edge:far[0]}}),v=await t.read()
    // 8 degrees of freedom: a chi-square above 26 happens once in a thousand runs
    t.ok(r.n>=1000&&r.chi<26.1&&Math.abs(r.avg-4)<4*Math.sqrt(2/r.n)&&Math.abs(r.sd-Math.SQRT2)<.12&&v['Số bi đã rơi']===r.n,`${r.n} bi qua 8 hàng: trung bình ${r.avg.toFixed(3)} (lí thuyết 4), độ lệch chuẩn ${r.sd.toFixed(3)} (1,414), χ² ${r.chi.toFixed(1)} dưới ngưỡng 26; ô giữa ${r.mid[1]} bi, dự kiến ${Math.round(r.mid[0])}`)
  },
  'projectile-sampling-distributions':async t=>{
    const go=(n,k)=>t.run((m,s,[n,k])=>{m.sampleSizeProperty.value=n;const F=m.fieldProperty.value;F.phaseProperty.value='showingCompleteSampleWithMean';for(let i=1;i<=k;i++){F.selectedSampleNumberProperty.value=i;F.finishCurrentSample()}const N=F.numberOfCompletedSamplesProperty.value,all=[],means=[];for(let i=1;i<=N;i++){const x=F.getProjectilesInSample(i).map(p=>p.x);all.push(...x);means.push(x.reduce((p,q)=>p+q,0)/x.length)}const sd=v=>{const a=v.reduce((p,q)=>p+q,0)/v.length;return Math.sqrt(v.reduce((p,q)=>p+(q-a)**2,0)/(v.length-1))};F.selectedSampleNumberProperty.value=N;return {N,count:all.length,one:sd(all),mean:sd(means),last:means[N-1],shown:F.sampleMeanProperty.value}},[n,k])
    const a=await go(2,80),b=await go(15,80),v=await t.read();t.ok(a.count===2*a.N&&b.count===15*b.N&&a.N>=60&&t.near(b.last,b.shown,1e-6)&&v['Cỡ mẫu']===15&&b.mean<b.one/2.5&&b.mean>b.one/6&&a.mean>b.mean*1.5,`${a.N} mẫu cỡ 2: trung bình mẫu tản ${a.mean.toFixed(1)} m; ${b.N} mẫu cỡ 15: ${b.mean.toFixed(1)} m, trong khi từng quả tản ${b.one.toFixed(1)} m (chia căn 15 được ${(b.one/Math.sqrt(15)).toFixed(1)})`)
  }
}
