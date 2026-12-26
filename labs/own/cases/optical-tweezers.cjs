// Plan: the bead against the centre of the trap, with the force
module.exports={
  models(spec,t,kit,at){
    const {drag,stiff}=kit.trap;t.near('drag of a 200 nm bead in water 6πηa',drag({a:200}),6*Math.PI*1e-3*200e-9*1e12/1e9*1e3,1e-9);const a=at(0,{P:400,shake:false,flow:0});a.m.x=100;const F=a.m.F(a.v)[0];t.near('force back at 100 nm',F,-.048*100*Math.exp(-.08),1e-9);const tau=drag(a.v)/stiff(a.v);a.v.slow=.1;a.run(tau/.1);t.near('comes back to 1/e in γ/k',a.m.x,100/Math.E,.06)
    const b=at(0,{P:400,flow:200,shake:false});b.run(4);const s=drag(b.v)*200/stiff(b.v);t.near('in a flow it rests where the forces balance',-b.m.F(b.v)[0],drag(b.v)*200,.001);t.ok('a little beyond γv/k',b.m.x>s&&b.m.x<s*1.1,[b.m.x,s].join());const c=at(0,{P:400});c.m.x=0;c.v.slow=1;let q=0,n=0;for(let i=0;i<9000;i++){c.run(1/60);q+=c.m.x**2;n++}t.near('shaking: mean of x² = kT/k',q/n,4.11/.048,.08)
    const e=at(0,{P:60,flow:600,a:300});e.run(6);t.ok('too weak a beam loses the bead',e.m.free)
  },
  looks:[{screen:0,inputs:{'v.flow':400,'v.P':300},run:2},{screen:0,inputs:{'v.P':600,'m.x.0':'260','m.y.0':'120','v.slow':.1},run:.12}]
}
