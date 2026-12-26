// Sổ Toán Ghi chép: the same app without the laboratory, on the same notebooks and settings
const {test,assert}=require('../lib/app.cjs')
for(const simple of [false,true])test('without the laboratory nothing leads to it, and its place in the full app is kept: '+(simple?'simple':'full')+' view',{width:1280,height:800,prepare:()=>{if(!localStorage.getItem('full'))globalThis.sotoanNotes=true}},async({p,run,wait})=>{
  const kept=()=>p.evaluate(()=>({bar:JSON.parse(localStorage.getItem('so-toan:app:v1')),float:JSON.parse(localStorage.getItem('so-toan:simple:v1'))})),led=()=>p.locator('[data-c=lab],[data-full=lab],[data-pick=lab]').count()
  await p.evaluate(()=>{localStorage.setItem('so-toan:app:v1',JSON.stringify({bar:['pen','calc','lab'],lab:true,calc:true}));localStorage.setItem('so-toan:simple:v1',JSON.stringify({tools:['pan','pen','calc','lab'],marks:true,upright:true}))});await p.reload();await wait(700)
  if(simple){await run('plain');await wait(900)}
  assert.equal(await led(),0);await run('more');await wait(200);assert(await p.locator('#pop').isVisible());assert.equal(await led(),0,'menu');await p.keyboard.press('Escape');await run('lab');await wait(400);assert(await p.locator('#lab').isHidden())
  await run('calc');await wait(700);assert(await p.locator('#calc').isVisible(),'the calculator stays');await run('calc')
  // Another button is chosen here; the laboratory is still where it was in the full app
  await run('setup');await run('cat-bar');await wait(200);assert.equal(await led(),0,'settings');await p.click('[data-full=graph]');await p.click('[data-pick=text]');await run('setupClose')
  const k=await kept();assert(k.bar.bar.includes('lab')&&k.bar.bar.includes('graph')&&k.bar.lab===true,JSON.stringify(k.bar));assert(k.float.tools.includes('lab')&&k.float.tools.includes('text'),JSON.stringify(k.float))
  await p.evaluate(()=>localStorage.setItem('full','1'));await p.reload();await wait(800);assert(await led()>0,'there again in the full app');await p.evaluate(()=>localStorage.removeItem('full'))
})
