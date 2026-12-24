// The eraser in the pencil case of the simple view: rubber for paper, a block with felt for a board
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{resolve}=require('path')
;(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
  const p=await b.newPage({viewport:{width:1300,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000)
  const wait=t=>p.waitForTimeout(t),run=k=>p.evaluate(k=>{const b=document.createElement('button');b.dataset.c=k;document.body.append(b);b.click();b.remove()},k),felt=async()=>(await p.locator('#float [data-c=erase] .thing').innerHTML()).includes('#c98d4f')
  await p.goto(pathToFileURL(resolve('app/index.html')).href);await wait(900);await run('plain');await run('cat-bar');await p.click('#setup [data-kind=case]');await run('setupClose');assert(!await felt(),'paper')
  await run('newBoard');await p.click('#ok');await wait(700);assert(await felt(),'board');await run('erase');await wait(400);if(process.argv[2])await p.screenshot({path:process.argv[2]});await p.reload();await wait(900);assert(await felt(),'after opening again')
  await p.locator('.tab').first().click();await wait(700);assert(!await felt(),'paper again');assert.deepEqual(errors,[]);console.log('Passed the eraser in the pencil case')
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
