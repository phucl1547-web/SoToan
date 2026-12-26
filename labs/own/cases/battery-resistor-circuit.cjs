// Plan: current and energy in the resistor at two voltages
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{V:4,R:5}),b=at(0,{V:8,R:5});t.near('I = U/R',a.read()['Cường độ dòng điện'],.8,1e-9);t.near('twice the voltage, twice the current',b.read()['Cường độ dòng điện'],1.6,1e-9);t.near('and four times the heat',b.read()['Công suất tỏa nhiệt']/a.read()['Công suất tỏa nhiệt'],4,1e-9)
    b.run(10);t.near('heat = U²t/R',b.m.q,64/5*10,1e-6);b.run(400);t.near('in the end it gives off all it makes',b.m.T,20+12.8/.32,1e-3)
  },
  async pages(d,t){await d.setup(0,{'v.V':3,'v.R':4});await d.press('Ghi làm mức 1');const s=(await d.ask('snapshot')).inputs;s['v.V']=6;await d.ask('restore',{screen:0,inputs:s});await d.press('Ghi làm mức 2');await d.rest(200);const said=await d.f.evaluate(()=>[...document.querySelectorAll('p')].map(p=>p.textContent).join(' '));t.ok('two levels are compared in words',/dòng gấp 2, nhiệt mỗi giây gấp 4/.test(said),said.slice(0,200))},
  looks:[{screen:0,inputs:{'v.V':10,'m.a.0':'[5,4,1.25,6.25]'},run:3}]
}
