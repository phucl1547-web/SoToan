# Working on Sổ Toán

How the code is laid out, how to find a bug, and how to add something. How to use the app is in [README.md](README.md).

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The app at http://127.0.0.1:8765, reloaded after every change, with readable source in the debugger |
| `npm run dev -- --app` | The same as the Mac app, started again after every change |
| `npm run lint` | Finds names that do not exist, unused imports and shared variables changed the wrong way, in about a second |
| `npm test` | Lint and every test. It stops after five minutes; a busy or small computer may need the next line as well |
| `npm test -- split tabs` | Only these test files |
| `npm test -- tools:laser` | Only the cases of `tools` with "laser" in their name |
| `npm test -- --failed` | Only what failed the last time or was not reached |
| `npm run test:unit` | Only the tests without a browser, in a few seconds |
| `npm run build` | The finished app for this computer |

`npm run dev` keeps its notebooks apart from your real ones. The browser tests need Playwright (`npm install --no-save playwright`) and Microsoft Edge. They try `app/`, so run `npm run build:web` after a change and before testing.

## Where things are

```
src/main.js      the entry, nothing else
src/app/         the app: modules that share the open book, the tool, the selection…
src/*.js         parts that know nothing of the app: drawing, geometry, files, sound
chromium/        the Mac app around the page (Electron)
tests/unit/      parts of src by themselves
tests/browser/   the finished page in Edge
tests/split/     the script that works in both halves of a split window
tests/lib/       what the tests share
src/labs/        the laboratory: list, frame, measurements, what goes into the page
labs/            what the simulations are made from: list, locked sources, words, tests, our own ones
tools/           lint, the dev build, helpers for the console
```

### The modules of the app

| To change… | Look in `src/app/` |
| --- | --- |
| What a button does | `commands.js`: every command by the `data-c` of its button |
| Shared variables, colours, names of tools | `state.js` |
| Saving, undo | `history.js` |
| Handwriting that is tidied by itself after a rest | `auto-beautify.js` waits, asks and puts it on the page; `../tidyserve.js` is the thread, `../autowriting.js` decides what is a word, `../straighten.js` moves its letters |
| How the page being edited is drawn | `canvas.js` |
| The infinite board, the small map | `camera.js` |
| Pages of a notebook, the list at the side | `leaves.js` |
| The stroke that is being written, on small tiles over the page | `wet.js` |
| The board while it moves: its picture is pushed along and put together when it rests | `slide.js` |
| How names are written on covers, books and boards alike | `../lettering.js` |
| Deleted books: kept a month, then swept | `library.js`, `sweepGone` in `../files.js` |
| Pen, mouse and touch on the paper | `pointer.js`, then `writing.js` (ink), `erasing.js`, `selecting.js`, `spacing-gesture.js` |
| Holding H, the wheel of sizes, gliding | `hand.js` |
| Switching tools | `tool.js` |
| Tabs, the split window | `books.js`, `pair.js` |
| PDFs | `reading.js`, `opening.js`, and `src/reader.js` |
| PDFs are parsed and drawn in a thread of their own | `src/pdfserve.js` (the thread), `src/pdfremote.js` (what the app calls) |
| Bars, menus and dialogs | `controls.js`, `simple.js`, `panels.js` |
| Settings, shelf, bookmarks, export | `settings.js`, `library.js`, `marks.js`, `exporting.js` |
| Figures and constructions, dialogs that insert | `constructing.js`, `inserts.js` |
| Keys, and how the app begins | `start.js` |
| The laboratory beside the page | `lab.js`, which joins `src/labs/` to the app |

## Languages

Texts are written in Vietnamese where they are used. `src/en.txt` says what each is in English, and the build makes
`app/main.en.js` from the same code with the texts exchanged (`tools/language.cjs`). After adding a text, `npm run lint`
names it until it has its English. `config.js` starts the file for the chosen language. `npm run dev` is always Vietnamese.

## Shared variables

What several modules need is in `state.js`. Reading is plain, changing goes through `put`:

```js
import {zoom,put} from './state.js'
if(zoom>2)put.zoom=2
```

A module cannot assign to what it imported, and this has a use: searching for `put.zoom` finds every place that changes it. A variable that only one module changes stays in that module.

Two rules keep the start of the app in order:

- `state.js` imports nothing from `src/app/`, because it has to be ready first.
- A module only declares things when it is loaded. What listens to events goes into its `listen()`, which `start.js` calls.

## Finding a bug

1. Run `npm run dev` and do what goes wrong.
2. In the console, `sotoan` shows what is inside:

   ```js
   sotoan.now()                 // every shared variable
   sotoan.watch('mode','zoom')  // tells when one changes, with the place in the code
   sotoan.watch()               // stop that
   sotoan.selected              // the selected object
   sotoan.run('newBoard')       // any command
   ```

3. If a test failed, `test-results/` has a picture of its pages and what they wrote to the console. `npm test -- --show tools:laser` runs one case slowly in a window.

## Adding something

A new button takes three steps:

1. Its command in `commands.js`.
2. A button with that `data-c`, for example `btn('myThing','star','Tên nút')`, in the bar or menu it belongs to. A new icon also goes into the list in `state.js`.
3. A test. Add a case to the file in `tests/browser/` that is about the same thing:

   ```js
   const {test,assert}=require('../lib/app.cjs')
   test('what it should do',async({p,run,drag,wait,books})=>{
     await run('pen');await drag([300,300],[420,360])
     await run('myThing');await wait(200)
     assert.equal(await p.locator('#toast').isVisible(),true)
   })
   ```

   Every case begins with a fresh app and fails on any error on the page. `tests/lib/app.cjs` lists what it is given.

Before a commit: `npm run lint`, `npm run build:web`, `npm test`. After a change in `chromium/`, also `npm run build` and `npm run test:chromium`. Change `HUONG-DAN.txt` when people will notice the difference.

## The laboratory

Simulations are not in the repository. `npm run labs` fetches PhET's public source at the commits in `labs/sources.lock.json` and packs everything into `app/labs`; without that the app works, only without experiments. Its browser tests are skipped then.

| To change… | Look in |
| --- | --- |
| The window beside the page, search, favourites, the table | `src/labs/panel.js`, and `#lab` in `src/style.css` |
| The picture that goes into a page and what it remembers | `src/labs/cards.js` |
| Opening a simulation, talking to it | `src/labs/host.js`, `frame.html`, `adapter.js`. What may be said is in `protocol.js` |
| What a simulation reports (names and units) | `labs/fields.json` |
| A word in Vietnamese that differs from PhET's | `labs/vi.json` |
| A fault in PhET's own code | `labs/patches.mjs`, with the reason |
| A picture that may not be passed on | `tools/phet/pictures.mjs`, which draws `labs/pictures` |
| A simulation of our own | `labs/own/`, with its test in `labs/own/cases/` |

A simulation runs in a sandboxed frame that cannot reach the notebooks, the network or the system. Everything it says goes through `protocol.js`, so a new message has to be added there first.

```sh
npm run labs -- ohms-law                                      # only this one again
node tools/phet/cases.cjs app/labs out.json 1/1 ohms-law      # its test
node tools/phet/own-cases.cjs app/labs resonance              # the test of one of our own
```

What is done and what is missing, for every line of the plan, is in `labs/progress.json`.

## A pause that someone reports

`src/app/pauses.js` keeps the last 60 frames over 100 ms and pens that waited as long. They copy it in Cài đặt → Chung → Nhật ký khựng. `script` is our own code, with the place in the built `main.js`; a long `took` with little `script` and `layout` means the page waited for the graphics process or for the rest of the computer.
