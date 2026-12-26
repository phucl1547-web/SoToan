// Plan: meeting, parting and sliding boundaries told apart by the section through the Earth
module.exports={
  models(spec,t,kit,at){
    const run=v=>{const a=at(0,v);a.run(4);return a},a=run({left:'land',right:'old'}),r=a.read();t.near('5 cm a year is 50 km in a million years',r['Quãng đường hai mảng đã dời'],400,1e-6);t.ok('ocean under land: one plate dives',/chìm/.test(r['Kiểu ranh giới'])&&r['Độ sâu mép mảng chìm']>150,r['Độ sâu mép mảng chìm']);t.ok('with a trench and volcanoes over the melt',a.m.seen(a.v).join().includes('núi lửa ven lục địa'))
    t.ok('two oceans: an arc of islands',run({left:'young',right:'old'}).m.seen({left:'young',right:'old',move:'meet',speed:5}).join().includes('vòng cung đảo'));const c=run({left:'land',right:'land'}).read();t.ok('two continents: mountains, nothing dives',c['Độ cao núi do va chạm']>4&&c['Độ sâu mép mảng chìm']===0,c['Độ cao núi do va chạm'])
    const d=run({move:'part',left:'young',right:'young'}).read();t.near('parting: as much new crust as they moved',d['Vỏ mới sinh ra'],d['Quãng đường hai mảng đã dời'],1e-9);const s=run({move:'slide'}).read();t.ok('sliding: no crust made or lost',s['Vỏ mới sinh ra']===0&&s['Độ sâu mép mảng chìm']===0&&/Trượt/.test(s['Kiểu ranh giới']))
    const f=(v,k)=>at(1,v).read()[k],e='Mặt trên so với mực biển';t.near('floating: top = t(1 − ρ/ρm) − 5,87',f({thick:40,temp:600,silica:50},e),40*(1-2.9/3.3)-5.87,1e-6);t.ok('thicker stands higher',f({thick:60},e)>f({thick:30},e));t.ok('hotter is lighter',f({temp:1000},'Khối lượng riêng mảnh vỏ')<f({temp:200},'Khối lượng riêng mảnh vỏ'))
  },
  looks:[{screen:0,run:3.5},{screen:0,inputs:{'v.move':'part','v.left':'land','v.right':'land'},run:2.5},{screen:0,inputs:{'v.move':'slide','v.left':'land','v.right':'land'},run:1},{screen:0,inputs:{'v.left':'land','v.right':'land'},run:3.5},{screen:0,inputs:{'v.left':'old','v.right':'young'},run:3},{screen:1}]
}
