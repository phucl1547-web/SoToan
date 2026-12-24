// Only in `npm run dev`. In the console:
//   sotoan.state.zoom             what a shared variable is now
//   sotoan.now()                  all of them at a glance
//   sotoan.watch('mode','zoom')   say each time a module changes one, and from where; sotoan.watch() stops it
//   sotoan.run('newBoard')        any command, by its data-c
//   sotoan.selected               what is selected, or the object drawn last
import * as state from '../src/app/state.js'
import {command} from '../src/app/commands.js'
const {put}=state,plain=new Map()
window.sotoan={
  state,put,run:command,
  now:()=>Object.fromEntries(Object.keys(put).sort().map(k=>[k,put[k]])),
  get selected(){return state.selected||state.book?.pages[state.idx].objs.at(-1)},
  watch(...names){
    for(const [k,d] of plain)Object.defineProperty(put,k,d);plain.clear()
    for(const k of names){
      const d=Object.getOwnPropertyDescriptor(put,k);if(!d){console.warn('No shared variable called '+k);continue}
      plain.set(k,d);Object.defineProperty(put,k,{...d,set(v){const was=d.get();d.set(v);if(was!==v){console.groupCollapsed(k,was,'→',v);console.trace();console.groupEnd()}}})
    }
  }
}
