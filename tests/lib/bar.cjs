// Puts the band and the broom into the bar, which are in the menu until someone wants them there. A mouse that jumps about
// as in a test looks like a wave with the pen, so that is off
module.exports=c=>c.addInitScript(()=>{const k='so-toan:app:v1',v=JSON.parse(localStorage.getItem(k)||'{}');v.bar=[...new Set([...v.bar||[],'tape','clearPage'])];localStorage.setItem(k,JSON.stringify(v));const w='so-toan:pen:v1';localStorage.setItem(w,JSON.stringify({...JSON.parse(localStorage.getItem(w)||'{}'),waveBack:false}))})
