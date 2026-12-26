// Plan: the two ways of connecting a diode, with the bands
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{V:2,way:1,R:100}),b=at(0,{V:2,way:-1,R:100}),I=a.m.I(a.v),u=a.m.u(a.v);t.near('battery = diode + resistor',u+I*100,2,1e-6);t.ok('forward: about 0,6 V on the diode',u>.55&&u<.7,u);t.near('13 to 14 mA pass',I*1000,13.9,.02);t.near('reverse: only 1 pA',b.m.I(b.v),-1e-12,.01);t.near('reverse: the step grows by the whole 2 V',.8-b.m.u(b.v),2.8,1e-3)
    const at10=q=>{const c=at(0,{V:q,R:20});return [c.m.u(c.v),c.m.I(c.v)]},[u1,i1]=at10(.4),[u2,i2]=at10(.46);t.near('60 mV for each factor of ten',(u2-u1)/Math.log10(i2/i1),.0595,.01)
    const c=at(1,{dope:1,level:15,V:1}),n=c.m.many(c.v);t.near('n·p = ni²',n.n*n.p/1e20,1,1e-9);t.near('10¹⁵ /cm³ of phosphorus: 0,216 S/cm',c.m.sigma(c.v),.216,.01);t.near('the other way the same size of current',c.m.I({...c.v,V:-1}),-c.m.I(c.v),1e-12)
  },
  looks:[{screen:0,inputs:{'v.V':2.5},run:3},{screen:0,inputs:{'v.V':2,'v.way':-1},run:2},{screen:1,inputs:{'v.dope':2},run:2}]
}
