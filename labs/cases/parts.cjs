// H1280–H1283 have no public source of their own. Each opens one screen of Quantum Bound States (H1279), whose source is
// public under GPL-3.0; what the plan asks of each is tried on that screen alone.
module.exports={
  'particle-in-a-box':async t=>{
    const E=await t.run(m=>{const p=m.potentials.find(p=>/InfiniteSquare/.test(p.constructor.name)||p.wellDepthProperty===undefined&&p.wellWidthProperty)||m.potentials[0];m.potentialProperty.value=p;return [.5,1,2].map(w=>{p.wellWidthProperty.value=w;return m.boundStateResultProperty.value.energies.slice(0,3)})}),gap=E.map(e=>e[1]-e[0])
    // E = h²n²/8mL², so the lowest two are 3·0,376/L² eV apart, L in nm
    t.ok([.5,1,2].every((L,i)=>t.near(gap[i],3*.37603/L**2,.01)),`hộp rộng 0,5; 1; 2 nm: hai mức thấp nhất cách nhau ${gap.map(g=>g.toFixed(3)).join('; ')} eV, giảm theo 1/L²`)
  },
  'double-wells-and-covalent-bonds':async t=>{
    const r=await t.run(m=>{const p=m.potentialProperty.value,s=p.separationProperty,R=s.range,out={wells:m.numberOfWellsProperty.value,d:[],split:[]};for(const k of [0,.5,1]){s.value=R.min+(R.max-R.min)*k;const e=m.boundStateResultProperty.value.energies;out.d.push(s.value);out.split.push(e[1]-e[0])}return out})
    t.ok(r.wells===2&&r.split[0]>r.split[1]&&r.split[1]>=r.split[2]&&r.split[2]>=0,`hai giếng cách nhau ${r.d.map(d=>d.toFixed(2)).join('; ')} nm: hai mức thấp nhất tách nhau ${r.split.map(x=>x.toPrecision(3)).join('; ')} eV, càng xa càng nhỏ`)
  },
  'band-structure':async t=>{
    const r=await t.run(m=>[1,2,5,10].map(n=>{m.numberOfWellsProperty.value=n;const e=m.boundStateResultProperty.value.energies.slice(0,n);return {n:m.numberOfWellsProperty.value,levels:e.length,width:e[e.length-1]-e[0]}}))
    t.ok(r.every((x,i)=>x.levels===x.n&&(!i||x.width>r[i-1].width)),`${r.map(x=>x.n).join('; ')} giếng: vùng thấp nhất có ${r.map(x=>x.levels).join('; ')} mức, rộng ${r.map(x=>x.width.toPrecision(3)).join('; ')} eV`)
  },
  'bound-state-superposition':async t=>{
    // |ψ|² of one level stands still; of two together it swings
    const swing=async pure=>{await t.run((m,s,pure)=>{const S=m.superpositionStateTypeProperty;S.value=S.validValues?.find(v=>/preset/i.test(v.name||v))||S.value;const P=m.presetSuperpositionStateProperty,all=P.validValues;P.value=all.find(p=>p.isSuperpositionState()!==pure)||P.value;m.time.isPlayingProperty.value=true;if(pure&&P.value.isSuperpositionState())P.value.setOneCoefficient(P.value.getLowestNonZeroCoefficientIndex())},pure)
      const seen=[];for(let i=0;i<8;i++){seen.push(await t.run(m=>[-.4,-.2,0,.2,.4].map(x=>m.getProbabilityDensityAt(x))));await t.step(.25)}return Math.max(...[0,1,2,3,4].map(k=>Math.max(...seen.map(s=>s[k]))-Math.min(...seen.map(s=>s[k]))))/Math.max(...seen.flat())}
    const one=await swing(true),two=await swing(false);t.ok(one<1e-6&&two>.05,`mật độ xác suất của một mức đổi ${(one*100).toFixed(4)}% theo thời gian, của tổ hợp hai mức đổi ${(two*100).toFixed(0)}%`)
  }
}
