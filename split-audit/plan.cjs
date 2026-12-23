// All nine ordered pairs, with the frame on either side, and the reading view. One JSON list a line
const kinds=['pdf','notebook','board'],given=process.argv[2]
// `drift`: is the ink where the pointer is, alone, beside another book and beside an attached PDF. `hard`: what may go wrong
// with the live ink of the Mac app while a stroke is being written in one of two halves
const both=f=>['notebook','board'].flatMap(l=>['notebook','board'].flatMap(r=>['right','left'].map(s=>[f,l,r,s])))
// `short`: every kind on both sides and the frame on both, for npm test
const named={short:[['pair','pdf','notebook','right'],['pair','notebook','board','left'],['pair','board','pdf','right'],['read','pdf','notebook'],['drift','notebook','board','left'],['drift','pdf','notebook']],drift:[['drift','board'],['drift','notebook'],['drift','pdf','notebook'],['drift','pdf','board'],...both('drift'),['drift','pdf','notebook','right'],['drift','board','pdf','left']],hard:both('hard'),force:[['force','notebook','board','right'],['force','notebook','board','left']]}
const all=given?named[given]||JSON.parse(given):[...kinds.flatMap(l=>kinds.flatMap(r=>['right','left'].map(s=>['pair',l,r,s]))),['read','pdf','notebook'],['read','pdf','board']]
const size=all[0][0]==='pair'?5:2;if(require.main===module)for(let i=0;i<all.length;i+=size)console.log(JSON.stringify(all.slice(i,i+size)))
module.exports=all;module.exports.named=named
