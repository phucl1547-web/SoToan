// Plan: force against how far the strand is drawn out
module.exports={
  models(spec,t,kit,at){
    const {worm,joints}=kit.strand;t.near('half way, 50 nm: 0,103 pN',worm(.5,50),4.11/50*1.25,1e-9);t.near('nearly straight: kT/4P(1−z)²',worm(.98,50)/(4.11/200/.0004),1,.02);t.near('small pulls: 3kT·z/2P',worm(.001,50)/(1.5*4.11*.001/50),1,.002);t.near('jointed chain, small pulls: 3kT·z/b',joints(.01,50)/(3*4.11*.01/100),1,.002);t.near('jointed chain, large pulls: kT/b(1−z)',joints(.98,50)/(4.11/100/.02),1,.001)
    const a=at(0,{how:'flow',flow:200});a.run(6);t.near('in a flow the strand balances the drag',a.m.F(a.v),6*Math.PI*1e-3*500e-9*200e-6*1e12,.01);const b=at(0,{});b.run(3);let far=0;for(let i=1;i<b.m.p.length;i++)far=Math.max(far,Math.abs(Math.hypot(b.m.p[i][0]-b.m.p[i-1][0],b.m.p[i][1]-b.m.p[i-1][1])*43-1));t.ok('links of the drawn strand keep their length',far<.12,far)
  },
  async pages(d,t){await d.setup(0,{});for(let i=0;i<4;i++){await d.press('Ghi điểm này lên đồ thị');await d.press('Kéo thêm 5 %')}const r=Object.fromEntries((await d.ask('read')).map(x=>[x.name,x.value]));t.ok('points are noted along the way',r['Số điểm đã ghi']===4&&Math.abs(r['Phần đã kéo thẳng']-65)<.1,JSON.stringify(r))},
  looks:[{screen:0,inputs:{'m.z.0':'0.55','m.notes.0':'[[720,0.05],[1200,0.103],[1680,0.24],[1920,0.56]]','v.other':true},run:1},{screen:0,inputs:{'v.how':'flow','v.flow':900},run:2.5}]
}
