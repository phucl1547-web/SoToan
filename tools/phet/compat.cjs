// Loaded before PhET's build tools: an old library in them still calls a function that Node 23 and later no longer have
const util=require('node:util')
util.isError??=e=>e instanceof Error
