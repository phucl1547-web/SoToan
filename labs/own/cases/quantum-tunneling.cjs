// Plan: the part thrown back and the part let through, for one and the same packet
module.exports={
  models(spec,t,kit,at){
    const f=(E,U,w)=>{const k=Math.sqrt(Math.abs(U-E)/.0380998)*w;return 1/(1+U*U*(E<U?Math.sinh(k):Math.sin(k))**2/(4*E*Math.abs(U-E)))};for(const [E,U,w] of [[.7,.9,.4],[.3,1,.3],[1.4,.9,.8]])t.near(`T of a square barrier, E ${E} U ${U} w ${w}`,kit.through({kind:1,U,w},E),f(E,U,w),1e-6);const E=1.2,U=.5,a=Math.sqrt(E),b=Math.sqrt(E-U);t.near('T of a step = 4k₁k₂/(k₁+k₂)²',kit.through({kind:0,U},E),4*a*b/(a+b)**2,1e-6);t.near('nothing in the way: all goes through',kit.through({kind:1,U:0,w:1},.7),1,1e-6)
    // The packet against the same formula averaged over the waves in it
    for(const o of [{kind:1,E:.7,U:.9,w:.4,width:1.2},{kind:2,E:.8,U:.9,w:.2,gap:.8,width:2},{kind:0,E:1.2,U:.6,width:1.5}]){const q=at(0,o);q.run(12);const [l,c,r]=q.m.parts(q.v);t.near('nothing of it is lost',l+c+r,1,1e-3);const k0=Math.sqrt(o.E/.0380998);let s=0,n=0;for(let i=-300;i<=300;i++){const d=i/60/o.width,k=k0+d,p=Math.exp(-2*(d*o.width)**2);n+=p;if(k>0)s+=p*kit.through({w:1,gap:1,...o},k*k*.0380998)}t.near(`part let through, kind ${o.kind}`,r,s/n,0,.012)}
    const u=at(0,{U:0,E:1,width:1.2}),mean=()=>{let s=0;for(let i=0;i<640;i++)s+=(u.m.re[i]**2+u.m.im[i]**2)*(-14+i*28/639)*28/639;return s},x0=mean();u.run(1);t.near('free packet moves with v = ħk/m',(mean()-x0)/u.m.t,2*.0380998*Math.sqrt(1/.0380998)/.6582,.015) // the grid slows it by about 1 %
  },
  looks:[{screen:0,inputs:{'m.t.0':'14'}},{screen:0,inputs:{'v.kind':2,'v.see':'a','m.t.0':'11'}}]
}
