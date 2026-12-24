// The sound of a pen rubbing over paper. The paper is a strip of rough noise and the tip runs along it: a faster
// stroke runs through the same roughness in less time, so it sounds higher, just as with a real pen. Pressing makes
// it louder. All of it is made here, so there are no recordings to load.
let ctx=null,src,crumbs,grit,out,body,edge,air,rest
// Where each tip rings when it barely moves, how much that rises with speed, how sharply, and how loud it is
const tips={
  pencil:{at:720,rise:640,ring:.75,bright:3600,loud:1},
  pen:{at:1050,rise:760,ring:.55,bright:3300,loud:.42},
  fountain:{at:1350,rise:900,ring:1.25,bright:4300,loud:.55},
  marker:{at:420,rise:430,ring:1.1,bright:2100,loud:.8},
  line:{at:900,rise:620,ring:.6,bright:3000,loud:.4},
  // Chalk smears over the board with a dry hiss, in which crumbs break off
  chalk:{at:1900,rise:520,ring:.42,bright:5600,loud:.72,grit:1},
  // The felt of a board eraser: a broad soft brushing, with a little of the dust in it
  felt:{at:430,rise:330,ring:.32,bright:1900,loud:1.15,grit:.16}
}
function strips(rate){
  const n=rate*3,over=4000,buffer=new AudioBuffer({length:n,sampleRate:rate}),d=buffer.getChannelData(0)
  // Fine roughness on top of slower unevenness, as the tip catches on fibres and lets go
  let a=0,b=0,e=0,swell=1,want=1,left=0
  for(let i=0;i<n;i++){
    const w=Math.random()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;e=.57*e+w*1.0526913
    if(!left--){left=140+Math.random()*620|0;want=.5+Math.random()*.85}
    swell+=(want-swell)*.01;d[i]=(a+b+e+w*.1848)*.16*swell
  }
  for(let i=0;i<over;i++){const k=i/over;d[i]=d[i]*Math.sqrt(k)+d[n-over+i]*Math.sqrt(1-k)}
  // The crumbs: many tiny cracks at random, each gone after a millisecond or two
  const chips=new AudioBuffer({length:n,sampleRate:rate}),k=chips.getChannelData(0)
  for(let i=0;i<n;i+=1+-Math.log(1-Math.random())*rate/420|0){const h=(Math.random()**3*.9+.1)*(Math.random()<.5?-1:1),l=rate*(.0004+Math.random()*.0011);for(let j=0;j<l*5&&i+j<n;j++)k[i+j]+=h*Math.exp(-j/l)*(Math.random()*1.4-.4)}
  return {buffer,chips,end:(n-over)/rate}
}
function start(){
  ctx=new AudioContext({latencyHint:'interactive'})
  const {buffer,chips,end}=strips(ctx.sampleRate)
  src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.loopEnd=end
  crumbs=ctx.createBufferSource();crumbs.buffer=chips;crumbs.loop=true
  const filter=(type,f,q)=>{const v=ctx.createBiquadFilter();v.type=type;v.frequency.value=f;v.Q.value=q;return v}
  const low=filter('highpass',420,.5),dull=ctx.createGain();body=filter('bandpass',900,.7);air=filter('lowpass',3400,.4);edge=filter('peaking',1800,1);edge.gain.value=4
  out=ctx.createGain();out.gain.value=0;dull.gain.value=.22
  src.connect(low);low.connect(body).connect(edge).connect(air);low.connect(dull).connect(air);air.connect(out).connect(ctx.destination);src.start()
  grit=ctx.createGain();grit.gain.value=0;const dry=filter('bandpass',2700,.6);crumbs.connect(dry).connect(grit).connect(air);crumbs.start()
}
// Opening the loudspeaker takes a moment, in which the start of a stroke would be silent, so it stays open through
// the short pauses between words
let asleep=false
const sleep=()=>{asleep=true;ctx.suspend().catch(()=>{})}
function wake(){if(!ctx)start();clearTimeout(rest);if(asleep||ctx.state==='suspended'){asleep=false;ctx.resume()}return ctx.currentTime}
const sleepSoon=()=>{clearTimeout(rest);rest=setTimeout(sleep,8000)}
// Making the paper takes some 20 ms: do it ahead, in a quiet moment, instead of during the first stroke
export function ready(){if(!ctx)try{start();sleep()}catch(e){ctx=null;console.warn(e)}}
// speed in pixels a millisecond, force and volume from 0 to 1
export const loudness=(speed,force,volume,tip='pencil')=>volume**1.5*1.35*tips[tip].loud*(.05+.95*force**1.3)*(1-Math.exp(-speed/.7))
// The pitch climbs quickly at first and then levels off, so that a hasty stroke whispers and never whistles
export const pitch=(speed,tip='pencil')=>tips[tip].at+tips[tip].rise*3.2*(1-Math.exp(-speed/2.2))
export function rub(speed,force,volume,tip='pencil'){
  if(!volume)return
  try{
    const t=wake(),g=out.gain,f=pitch(speed,tip),{ring,bright}=tips[tip]
    grit.gain.setTargetAtTime((tips[tip].grit||0)*(1.5-.6*Math.exp(-speed)),t,.03);crumbs.playbackRate.setTargetAtTime(.6+.7*(1-Math.exp(-speed/2)),t,.05)
    g.cancelScheduledValues(t);g.setTargetAtTime(loudness(speed,force,volume,tip),t,.018)
    // With no further samples the pen has stopped
    g.setTargetAtTime(0,t+.08,.05)
    src.playbackRate.setTargetAtTime(.55+.95*(1-Math.exp(-speed/2)),t,.035)
    body.frequency.setTargetAtTime(f,t,.03);body.Q.setTargetAtTime(ring,t,.05);edge.frequency.setTargetAtTime(f*1.7,t,.03);air.frequency.setTargetAtTime(bright+force*500,t,.05)
  }catch(e){console.warn(e)}
}
// Chalk set down on a board: a hard click, and the board that answers it shortly with a hollow knock
export function knock(force,volume){
  if(!volume)return
  try{
    const t=wake(),loud=volume**1.5*.5*(.3+.7*Math.min(1,force*1.2)),to=ctx.createGain(),vary=.94+Math.random()*.12;to.gain.value=loud;to.connect(ctx.destination)
    for(const [f,a,long] of [[340,.5,.03],[910,.32,.016],[2350,.26,.007]]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f*vary*1.12,t);o.frequency.exponentialRampToValueAtTime(f*vary,t+.008)
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.0007);g.gain.setTargetAtTime(0,t+.0007,long/2.4);o.connect(g).connect(to);o.start(t);o.stop(t+.14)
    }
    const hit=ctx.createBufferSource(),g=ctx.createGain(),band=ctx.createBiquadFilter();hit.buffer=src.buffer;band.type='bandpass';band.frequency.value=3100*vary;band.Q.value=.8
    g.gain.setValueAtTime(3.2,t);g.gain.setTargetAtTime(0,t+.001,.0028);hit.connect(band).connect(g).connect(to);hit.start(t,Math.random()*2,.05);sleepSoon()
  }catch(e){console.warn(e)}
}
// A felt eraser put on the board: soft and low, a breath more than a knock
export function pat(volume){
  if(!volume)return
  try{
    const t=wake(),vary=.93+Math.random()*.14,to=ctx.createGain();to.gain.value=volume**1.5*.75;to.connect(ctx.destination)
    for(const [f,a,long] of [[128,.55,.05],[236,.24,.028]]){
      const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f*vary*1.25,t);o.frequency.exponentialRampToValueAtTime(f*vary,t+.03)
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.004);g.gain.setTargetAtTime(0,t+.005,long/2);o.connect(g).connect(to);o.start(t);o.stop(t+.3)
    }
    const puff=ctx.createBufferSource(),g=ctx.createGain(),soft=ctx.createBiquadFilter();puff.buffer=src.buffer;soft.type='lowpass';soft.frequency.value=1150*vary;soft.Q.value=.3
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.5,t+.005);g.gain.setTargetAtTime(0,t+.007,.024);puff.connect(soft).connect(g).connect(to);puff.start(t,Math.random()*2,.22);sleepSoon()
  }catch(e){console.warn(e)}
}
export function hush(){
  if(!ctx)return
  const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.035);sleepSoon()
}
// A small wooden tick, for the colour wheel: higher for each step round, and a rounder one when a colour is taken
export function tick(volume,step=0,done=false){
  if(!volume)return
  try{
    const t=wake(),o=ctx.createOscillator(),g=ctx.createGain(),f=(done?520:880)*2**(step/12)
    o.type='sine';o.frequency.setValueAtTime(f*(done?.7:1.25),t);o.frequency.exponentialRampToValueAtTime(f,t+.02)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume*(done?.2:.085),t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+(done?.19:.05))
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.22);sleepSoon()
  }catch(e){console.warn(e)}
}
