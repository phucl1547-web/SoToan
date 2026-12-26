// Plan: pattern of electron diffraction and graph against the angle
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{}),r=a.read();t.near('54 V: λ = 0,167 nm',r['Bước sóng êlectron'],.167,.003);t.near('D·sin θ = λ: 50,9°',r['Góc cực đại bậc 1'],50.9,.002);let best=0,I=0;for(let x=25;x<80;x+=.1){const q=a.m.I(a.v,x);if(q>I){I=q;best=x}}t.near('the graph really has its side peak there',best,50.9,.02)
    const b=at(0,{V:100,D:.3,R:.01});for(const n of [1,2]){const th=Math.asin(n*.122643/.3)*180/Math.PI;t.ok(`order ${n} is a peak`,b.m.I(b.v,th)>.8&&b.m.I(b.v,th)>b.m.I(b.v,th+4),b.m.I(b.v,th))}t.near('straight back is the strongest',b.m.I(b.v,0),1,1e-9);t.ok('left and right alike',Math.abs(b.m.I(b.v,33)-b.m.I(b.v,-33))<1e-9)
    t.near('electron speed at 54 V: 4,36·10⁶ m/s',r['Tốc độ êlectron'],4.36,.003)
  },
  looks:[{screen:0,inputs:{'m.note.0':'[100,0.215,0.05,0]'},run:1}]
}
