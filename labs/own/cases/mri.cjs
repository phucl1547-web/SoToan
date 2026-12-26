// Plan: the parts and the signal of a simplified scanner, nothing about illness
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{B:1.5,f:63.9,what:0}),r=a.read();t.near('hydrogen at 1,5 T: 63,87 MHz',r['Tần số cộng hưởng'],63.87,.001);const mean=o=>{const q=at(0,{B:1.5,...o});q.run(6);let s=0;for(let i=0;i<200;i++){q.run(.2);s+=q.m.many()}return [s/200/60,q.m]};const calm=.5*(1-Math.tanh(1.5*.55));t.near('without waves: rest',mean({on:false})[0],calm,0,.02);const [on,m]=mean({f:64,power:2}),[off]=mean({f:80,power:2});const W=2*1.6*(1/(1+(.13/1.6)**2)),want=(W+calm/1.6)/(2*W+1/1.6);t.near('at resonance: balance of lifting and falling',on,want,0,.03);t.ok('off resonance nearly nothing',off<calm+.06,off);t.ok('nuclei answer',m.out>0)
    const s=at(1,{B:3,G:20,thing:2,fast:12});s.run(10);t.ok('the scan ends',s.m.at===576);let e=0,n=0;for(let i=0;i<24;i++)for(let j=0;j<24;j++){e+=Math.abs((s.m.seen[i].charCodeAt(j)-97)/25-kit.water(2,i,j));n++}t.ok('strong magnet and gradient: picture close to the thing',e/n<.07,e/n);const w=at(1,{B:.2,G:1,thing:2,fast:12});w.run(10);let d=0;for(let i=0;i<24;i++)for(let j=0;j<24;j++)d+=Math.abs((w.m.seen[i].charCodeAt(j)-97)/25-kit.water(2,i,j));t.ok('weak ones: much worse',d>2*e,[e/n,d/n].join())
    t.near('gradient 20 mT/m over 0,4 m: 340 kHz less one column',s.read()['Chênh lệch tần số giữa hai mép'],42577*.02*.4*23/24*1000/1000,.001)
  },
  looks:[{screen:0,inputs:{'v.f':64,'v.power':2},run:3},{screen:1,inputs:{'v.fast':8},run:2}]
}
