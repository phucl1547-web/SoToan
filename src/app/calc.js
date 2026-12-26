// The calculator, see ../calc/panel.js. It lies over the whole window, and what it writes goes to the half that is being used
import * as F from '../files.js'
import {calculator} from '../calc/panel.js'
import {pane} from '../split.js'
import {btn,escape,ico,update} from './state.js'
import {toast} from './panels.js'
import {job} from './opening.js'
import {into} from './lab.js'
export const reckoner=pane?{show(){}}:calculator({btn,ico,update,toast,escape,job,put:into,load:()=>F.feature('calculator')})
