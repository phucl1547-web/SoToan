// Plan: the moment the switch closes against the spreading of the signal
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{L:20});a.m.on=true;let n=0;while(!a.m.reaches(10,a.v)&&n++<1e5)a.m.step(1/60,a.v);t.near('the lamp hears of it after 10 m / 2·10⁸ m/s = 50 ns',a.m.sent*1e9,50,.03);const c=at(0,{L:20});c.m.on=true;c.m.sent=25e-9;t.ok('after 25 ns it is at 5 m and no farther, both ways round',c.m.reaches(4.9,c.v)&&c.m.reaches(15.1,c.v)&&!c.m.reaches(5.1,c.v)&&!c.m.reaches(14.9,c.v))
    t.near('drift = I/(n·e·S)',a.m.drift(a.v),.6/(8.5e28*1.6e-19*1e-6),1e-9);t.ok('an electron needs hours',a.read()['Êlectron tới đèn sau']>10);const b=at(0,{});b.run(2);t.ok('with the switch open the lamp stays dark',b.m.lit===0&&b.read()['Đèn']==='tắt')
  },
  async pages(d,t){await d.setup(0,{});await d.f.getByLabel('Đóng công tắc').click();await d.rest(700);const r=Object.fromEntries((await d.ask('read')).map(x=>[x.name,x.value]));t.ok('touching the switch closes it, the lamp is still dark',r['Đèn']==='tắt'&&r['Công tắc đã đóng']>5,JSON.stringify(r).slice(0,160));await d.rest(1500);t.ok('then it lights',(await d.ask('read')).find(x=>x.name==='Đèn').value==='sáng')},
  looks:[{screen:0,inputs:{'m.on.0':'true'},run:.6}]
}
