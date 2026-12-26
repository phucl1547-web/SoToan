// Plan: compare the hot-air balloon with a floating body; keep the case of another gas temperature apart
module.exports={
  models(spec,t,kit,at){
    const rho=T=>101000*.029/8.314/(T+273.15),a=at(0,{hot:100}),r=a.read();t.near('air at 15 °C: about 1,22 kg/m³',r['Khối lượng riêng khí ngoài'],rho(15));t.near('close to the table value',r['Khối lượng riêng khí ngoài'],1.225,.01)
    t.near('lift less weight = (ρo − ρi)Vg − load',r['Hợp lực'],((rho(15)-rho(100))*2000-380)*9.8,1e-6);t.ok('at 100 °C it rises',a.run(20).y>5);const c=at(0,{hot:40});c.run(5);t.ok('at 40 °C it stays down',c.m.y===0)
    const b=at(1,{fill:'light'}).read(),d=at(1,{fill:'heavy'}).read();t.near('a stiff ball: the lift does not depend on what is in it',b['Lực đẩy Archimedes'],d['Lực đẩy Archimedes'],1e-9);t.ok('with helium it rises, with air it does not',b['Hợp lực']>0&&d['Hợp lực']<0)
    const e=at(2,{out:15}).read(),f=at(2,{out:120}).read();t.near('a soft helium balloon: volume grows as T',f['Thể tích']/e['Thể tích'],393.15/288.15,1e-9);t.near('and its lift is the same',f['Lực đẩy Archimedes'],e['Lực đẩy Archimedes'],1e-9);t.near('lift = nMg',e['Lực đẩy Archimedes'],60*.029*9.8,1e-9);t.near('24 l to the mole at 20 °C',at(2,{out:20,p:101}).read()['Thể tích']/60,.0241,.005)
  },
  async pages(d,t){
    await d.ask('screen',{to:0});await d.ask('reset');await d.press('Ghi lại trường hợp này');await d.ask('restore',{screen:0,inputs:{...(await d.ask('snapshot')).inputs,'v.hot':110}});await d.press('Ghi lại trường hợp này');const s=(await d.ask('snapshot')).inputs,l=JSON.parse(Object.keys(s).filter(k=>k.startsWith('m.lines.')).map(k=>s[k]).join(''));t.ok('two cases are kept one under the other',l.length===2&&l[0].includes('60 °C')&&l[1].includes('110 °C'),l.join(' | '))
  },
  looks:[{screen:0,inputs:{'v.hot':110,'m.lines.0':'["Khí trong 60 °C, ngoài 15 °C: đẩy 23.900 N, nặng 24.400 N, chìm"]'},run:4},{screen:1,run:2},{screen:2,run:1.5}]
}
