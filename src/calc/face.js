// Interactive calculator front panel in a self-contained open Shadow DOM
import { front, keys } from './keys.js'
import { paint } from './lcd.js'

const MIN_DOWN_MS = 90
const BLINK_MS = 530


// Inline SVG drawings for mathematical key faces (currentColor inherits key print color)
const svg = (vb, body, cls = 'ico') =>
  `<svg class="${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`

const KEY_ART = {
  int: svg('0 0 44 26', `
    <path d="M16 3.5c-2.6 0-3.7 1.5-4.2 4.4l-2 11c-.5 2.5-1.6 3.6-3.6 3.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="18" y="2.5" width="7" height="7" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <rect x="12.5" y="16.5" width="7" height="7" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <rect x="24.5" y="9.5" width="12.5" height="7.5" rx="0.8" fill="currentColor"/>
  `),
  x: svg('0 0 32 24', `
    <path d="M9.5 5.5c2.2 0 3.4 1.3 4.9 4.5l1.3 2.6 3-4.5c1.3-1.9 2.6-2.6 4.1-2.6 1.1 0 1.7.6 1.7 1.4s-.6 1.4-1.4 1.4c-.6 0-1.1-.3-1.5-.3-.6 0-1.4.8-2.3 2.2l-2.5 3.6 1.7 3.8c.8 1.8 1.5 2.3 2.3 2.3.8 0 1.5-.5 2.1-1.5l1 .7c-1.1 1.8-2.4 2.8-4 2.8-1.8 0-2.9-1.2-4-3.7l-1.2-2.7-3.2 4.6c-1.2 1.6-2.3 2.3-3.5 2.3-1.1 0-1.8-.6-1.8-1.5 0-.8.6-1.4 1.4-1.4.6 0 1.1.3 1.6.3.6 0 1.4-.8 2.4-2.2l2.6-3.7-1.6-3.5c-.8-1.7-1.5-2.2-2.4-2.2-.5 0-1.1.2-1.7.5l-.4-1.1c.9-.5 1.7-.8 2.6-.8z" fill="currentColor"/>
  `),
  frac: svg('0 0 32 26', `
    <rect x="10" y="2" width="12" height="8" rx="0.8" fill="currentColor"/>
    <line x1="5" y1="13" x2="27" y2="13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="10" y="16" width="12" height="8" rx="0.8" fill="none" stroke="currentColor" stroke-width="2.1"/>
  `),
  sqrt: svg('0 0 40 26', `
    <path d="M5 15.5l3.2-1.3 4 8 5.4-17h17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="20.5" y="10" width="11.5" height="11" rx="0.8" fill="currentColor"/>
  `),
  sq: svg('0 0 36 26', `
    <path d="M8 9c1.7 0 2.7 1.1 3.8 3.5l1 2 2.4-3.5c1-1.5 2-2 3.2-2 .8 0 1.4.4 1.4 1.1s-.5 1.1-1.1 1.1c-.5 0-.9-.2-1.2-.2-.5 0-1.1.6-1.8 1.7l-2 2.9 1.4 3c.6 1.4 1.2 1.8 1.8 1.8.6 0 1.2-.4 1.7-1.2l.8.5c-.9 1.4-1.9 2.2-3.1 2.2-1.4 0-2.3-1-3.1-2.9l-1-2.1-2.5 3.6c-1 1.3-1.8 1.8-2.8 1.8-.9 0-1.4-.5-1.4-1.2 0-.6.5-1.1 1.1-1.1.5 0 .9.2 1.3.2.5 0 1.1-.6 1.8-1.7l2-3-1.3-2.8c-.6-1.3-1.2-1.7-1.8-1.7-.4 0-.9.2-1.4.4l-.3-.8c.7-.4 1.4-.6 2.1-.6z" fill="currentColor"/>
    <path d="M22.5 6.4c.4-1.6 1.7-2.7 3.6-2.7 2 0 3.3 1.1 3.3 2.8 0 1.4-.8 2.4-2.7 3.8l-2 1.5h5v1.8h-7.6v-1.3l3.2-2.5c1.5-1.1 2.2-2 2.2-3 0-.9-.7-1.5-1.6-1.5-1 0-1.6.5-1.9 1.6z" fill="currentColor"/>
  `),
  pow: svg('0 0 36 26', `
    <path d="M7.5 9c1.7 0 2.7 1.1 3.8 3.5l1 2 2.4-3.5c1-1.5 2-2 3.2-2 .8 0 1.4.4 1.4 1.1s-.5 1.1-1.1 1.1c-.5 0-.9-.2-1.2-.2-.5 0-1.1.6-1.8 1.7l-2 2.9 1.4 3c.6 1.4 1.2 1.8 1.8 1.8.6 0 1.2-.4 1.7-1.2l.8.5c-.9 1.4-1.9 2.2-3.1 2.2-1.4 0-2.3-1-3.1-2.9l-1-2.1-2.5 3.6c-1 1.3-1.8 1.8-2.8 1.8-.9 0-1.4-.5-1.4-1.2 0-.6.5-1.1 1.1-1.1.5 0 .9.2 1.3.2.5 0 1.1-.6 1.8-1.7l2-3-1.3-2.8c-.6-1.3-1.2-1.7-1.8-1.7-.4 0-.9.2-1.4.4l-.3-.8c.7-.4 1.4-.6 2.1-.6z" fill="currentColor"/>
    <rect x="21.5" y="3.5" width="9.5" height="9.5" rx="0.8" fill="currentColor"/>
  `),
  logb: svg('0 0 54 26', `
    <text x="2" y="19.5" fill="currentColor" font-size="16.5" font-weight="700" font-family="system-ui,sans-serif">log</text>
    <rect x="27.5" y="14.5" width="7.8" height="7.8" rx="0.7" fill="currentColor"/>
    <rect x="38" y="5.5" width="11" height="14" rx="0.9" fill="none" stroke="currentColor" stroke-width="2.1"/>
  `),
  inv: svg('0 0 38 26', `
    <path d="M6 9c1.7 0 2.7 1.1 3.8 3.5l1 2 2.4-3.5c1-1.5 2-2 3.2-2 .8 0 1.4.4 1.4 1.1s-.5 1.1-1.1 1.1c-.5 0-.9-.2-1.2-.2-.5 0-1.1.6-1.8 1.7l-2 2.9 1.4 3c.6 1.4 1.2 1.8 1.8 1.8.6 0 1.2-.4 1.7-1.2l.8.5c-.9 1.4-1.9 2.2-3.1 2.2-1.4 0-2.3-1-3.1-2.9l-1-2.1-2.5 3.6c-1 1.3-1.8 1.8-2.8 1.8-.9 0-1.4-.5-1.4-1.2 0-.6.5-1.1 1.1-1.1.5 0 .9.2 1.3.2.5 0 1.1-.6 1.8-1.7l2-3-1.3-2.8c-.6-1.3-1.2-1.7-1.8-1.7-.4 0-.9.2-1.4.4l-.3-.8c.7-.4 1.4-.6 2.1-.6z" fill="currentColor"/>
    <line x1="19.5" y1="8.5" x2="25.8" y2="8.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M27.8 6l2.4-2h1.6v9h-2V6.4l-1.5 1.1z" fill="currentColor"/>
  `),
  // Small ring plus one and two solid ticks
  dms: svg('0 0 44 26', `
    <circle cx="9.5" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <path d="M19.8 8.2h3.6l-1.6 9.6h-2.5z" fill="currentColor"/>
    <path d="M28.4 8.2h3.6l-1.6 9.6h-2.5zM34.6 8.2h3.6l-1.6 9.6h-2.5z" fill="currentColor"/>
  `),
  // Double arrow with two parallel horizontal lines between S and D
  sd: svg('0 0 54 26', `
    <text x="2.5" y="19.5" fill="currentColor" font-size="18.5" font-weight="700" font-family="system-ui,sans-serif">S</text>
    <path d="M23.5 7.4L17.2 13l6.3 5.6M30.5 7.4L36.8 13l-6.3 5.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="20.2" y1="10.6" x2="33.8" y2="10.6" stroke="currentColor" stroke-width="1.9"/>
    <line x1="20.2" y1="15.4" x2="33.8" y2="15.4" stroke="currentColor" stroke-width="1.9"/>
    <text x="39" y="19.5" fill="currentColor" font-size="18.5" font-weight="700" font-family="system-ui,sans-serif">D</text>
  `),
  mul: svg('0 0 32 32', `
    <path d="M7.5 7.5l17 17M24.5 7.5l-17 17" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  `, 'ico-big'),
  div: svg('0 0 32 32', `
    <line x1="5.5" y1="16" x2="26.5" y2="16" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="16" cy="8.2" r="2.6" fill="currentColor"/>
    <circle cx="16" cy="23.8" r="2.6" fill="currentColor"/>
  `, 'ico-big'),
  add: svg('0 0 32 32', `
    <path d="M16 6v20M6 16h20" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  `, 'ico-big'),
  sub: svg('0 0 32 32', `
    <line x1="6" y1="16" x2="26" y2="16" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  `, 'ico-big'),
  eq: svg('0 0 32 32', `
    <line x1="6" y1="11.5" x2="26" y2="11.5" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
    <line x1="6" y1="20.5" x2="26" y2="20.5" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  `, 'ico-big'),
  dot: svg('0 0 32 32', `
    <circle cx="16" cy="16" r="3.8" fill="currentColor"/>
  `, 'ico-big'),
  exp: svg('0 0 58 32', `
    <path d="M4.5 13.5l8 8M12.5 13.5l-8 8" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <text x="15" y="25" fill="currentColor" font-size="21" font-weight="700" font-family="system-ui,sans-serif">10</text>
    <path d="M43 6.2c1.1 0 1.8.7 2.5 2.2l.7 1.3 1.5-2.2c.7-1 1.3-1.3 2.1-1.3.6 0 .9.3.9.8s-.3.8-.8.8c-.3 0-.6-.1-.8-.1-.3 0-.7.3-1.2 1.1l-1.3 1.9.9 2c.4.9.8 1.2 1.2 1.2.4 0 .8-.3 1.1-.8l.5.3c-.6 1-1.2 1.5-2.1 1.5-.9 0-1.5-.7-2.1-1.9l-.6-1.4-1.7 2.4c-.7.9-1.2 1.2-1.9 1.2-.6 0-.9-.3-.9-.8s.3-.8.8-.8c.3 0 .6.1.9.1.3 0 .7-.3 1.2-1.1l1.3-2-.9-1.8c-.4-.9-.8-1.1-1.2-1.1-.3 0-.6.1-.9.3l-.2-.6c.4-.3.9-.4 1.4-.4z" fill="currentColor"/>
  `, 'ico-wide')
}

// Inline SVG drawings for secondary shift / alpha / cplx legends above keys
const SUB_ART = {
  'd/dx': svg('0 0 34 18', `
    <text x="5" y="7.5" fill="currentColor" font-size="8.2" font-style="italic" font-weight="700" font-family="serif">d</text>
    <line x1="2" y1="9.5" x2="14" y2="9.5" stroke="currentColor" stroke-width="1.3"/>
    <text x="2.2" y="16.5" fill="currentColor" font-size="7.8" font-style="italic" font-weight="700" font-family="serif">dx</text>
    <rect x="17" y="4.5" width="9" height="9" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  'Σ': svg('0 0 26 18', `
    <path d="M12 2.5H3l5.5 6.5L3 15.5h9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="15" y="5" width="7.5" height="8" rx="0.7" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  'Π': svg('0 0 26 18', `
    <path d="M2.5 3h10M4.5 3v12.5M10.5 3v12.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    <rect x="15" y="5" width="7.5" height="8" rx="0.7" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  '▯▯/▯': svg('0 0 24 18', `
    <rect x="2" y="5" width="6.5" height="8" rx="0.6" fill="currentColor"/>
    <rect x="12" y="1.5" width="7.5" height="5.5" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/>
    <line x1="10.5" y1="9" x2="21" y2="9" stroke="currentColor" stroke-width="1.4"/>
    <rect x="12" y="11" width="7.5" height="5.5" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.3"/>
  `, 'sub-ico'),
  '³√▯': svg('0 0 28 18', `
    <text x="1" y="9" fill="currentColor" font-size="8.5" font-weight="700" font-family="system-ui,sans-serif">3</text>
    <path d="M6.5 11l2-.8 2.4 5 3.6-11.2h11.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="15.5" y="7.2" width="7.5" height="7.5" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  '(▯̇)': svg('0 0 22 18', `
    <text x="1" y="14" fill="currentColor" font-size="13" font-weight="700" font-family="system-ui,sans-serif">(</text>
    <circle cx="11" cy="3.2" r="1.5" fill="currentColor"/>
    <rect x="7" y="6.2" width="8" height="8" rx="0.6" fill="currentColor"/>
    <text x="16" y="14" fill="currentColor" font-size="13" font-weight="700" font-family="system-ui,sans-serif">)</text>
  `, 'sub-ico'),
  'x³': svg('0 0 22 18', `
    <text x="2" y="15.5" fill="currentColor" font-size="14" font-style="italic" font-weight="700" font-family="serif">x</text>
    <text x="11.5" y="9.5" fill="currentColor" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">3</text>
  `, 'sub-ico'),
  '▯√▯': svg('0 0 28 18', `
    <rect x="1.5" y="2.5" width="5.5" height="5.5" rx="0.6" fill="currentColor"/>
    <path d="M6.5 11l2-.8 2.4 5 3.6-11.2h11.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="15.5" y="7.2" width="7.5" height="7.5" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  '10^▯': svg('0 0 28 18', `
    <text x="1" y="15.5" fill="currentColor" font-size="12" font-weight="700" font-family="system-ui,sans-serif">10</text>
    <rect x="16.5" y="2.5" width="7" height="7" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  'e^▯': svg('0 0 22 18', `
    <text x="2" y="15.5" fill="currentColor" font-size="14" font-style="italic" font-weight="700" font-family="serif">e</text>
    <rect x="11.5" y="2.5" width="7" height="7" rx="0.6" fill="none" stroke="currentColor" stroke-width="1.4"/>
  `, 'sub-ico'),
  '←': svg('0 0 18 14', `
    <path d="M15 7H4M8 3L3.5 7 8 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `, 'sub-ico-sm'),
  '∠': svg('0 0 16 14', `
    <path d="M13 3L3.5 11.5H14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `, 'sub-ico-sm'),
  'i': svg('0 0 12 14', `
    <text x="3" y="12.5" fill="currentColor" font-size="13" font-style="italic" font-weight="700" font-family="serif">i</text>
  `, 'sub-ico-sm'),
  'π': svg('0 0 18 14', `
    <path d="M3 4.2h12M6.5 4.2l-.8 7.6M11.5 4.2v6.6c0 1 .6 1.2 1.5 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `, 'sub-ico-sm'),
  '≈': svg('0 0 20 14', `
    <path d="M3 5.2c2-2 4-2 6 0s4 2 6 0M3 9.8c2-2 4-2 6 0s4 2 6 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  `, 'sub-ico-sm'),
  'a b/c⇔d/c': svg('0 0 42 18', `
    <text x="1" y="12.5" fill="currentColor" font-size="8.2" font-style="italic" font-weight="700" font-family="serif">a</text>
    <text x="7.5" y="7.5" fill="currentColor" font-size="7" font-style="italic" font-weight="700" font-family="serif">b</text>
    <line x1="6.5" y1="9.2" x2="13" y2="9.2" stroke="currentColor" stroke-width="1.1"/>
    <text x="7.5" y="15.5" fill="currentColor" font-size="7" font-style="italic" font-weight="700" font-family="serif">c</text>
    <path d="M18.2 6.6L15 9.2l3.2 2.6M22 6.6l3.2 2.6-3.2 2.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="16.5" y1="8.1" x2="23.7" y2="8.1" stroke="currentColor" stroke-width="1"/>
    <line x1="16.5" y1="10.3" x2="23.7" y2="10.3" stroke="currentColor" stroke-width="1"/>
    <text x="28" y="7.5" fill="currentColor" font-size="7" font-style="italic" font-weight="700" font-family="serif">d</text>
    <line x1="27" y1="9.2" x2="33.5" y2="9.2" stroke="currentColor" stroke-width="1.1"/>
    <text x="28" y="15.5" fill="currentColor" font-size="7" font-style="italic" font-weight="700" font-family="serif">c</text>
  `, 'sub-ico-wide')
}

const HEX_DIGITS = new Set(['A', 'B', 'C', 'D', 'E', 'F'])

function wrapHexCorners(inner, extraCls = '') {
  return `<span class="hex-mark${extraCls ? ' ' + extraCls : ''}"><span class="hex-l lbl-base" aria-hidden="true"></span>${inner}<span class="hex-r lbl-base" aria-hidden="true"></span></span>`
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function renderSubToken(text) {
  if (SUB_ART[text]) return SUB_ART[text]
  // Format sin⁻¹, cos⁻¹, tan⁻¹ with clean superscripts
  if (text.endsWith('⁻¹')) {
    return `${escapeHtml(text.slice(0, -2))}<sup>−1</sup>`
  }
  return escapeHtml(text)
}

// Check recursively whether a view currently contains a cursor item
function hasCursorInRow(row) {
  if (!Array.isArray(row)) return false
  for (const it of row) {
    if (!it || typeof it !== 'object') continue
    if (it.t === 'cursor') return true
    for (const k of ['a', 'b', 'n', 'w', 'lo', 'hi', 'at']) {
      if (it[k] && hasCursorInRow(it[k])) return true
    }
  }
  return false
}

function viewHasCursor(view) {
  if (!view || view.on === false || view.kind === 'off') return false
  if (view.kind === 'calc') return hasCursorInRow(view.input)
  if (view.kind === 'grid') return hasCursorInRow(view.line)
  if (view.kind === 'lines' && Array.isArray(view.lines)) {
    return view.lines.some(l => l && hasCursorInRow(l.row))
  }
  return false
}

// Self-contained Shadow DOM styles sized purely from container width via --u
const STYLES = `
:host {
  display: block;
  width: 340px;
  max-width: 100%;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  touch-action: manipulation;
  box-sizing: border-box;
}
*, *::before, *::after {
  box-sizing: border-box;
}
.wrap {
  width: 100%;
  container-type: inline-size;
}
.calc {
  --u: calc(100cqw / ${front.w});
  position: relative;
  width: 100%;
  aspect-ratio: ${front.w} / ${front.h};
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  filter: drop-shadow(0 calc(16 * var(--u)) calc(24 * var(--u)) rgba(0, 0, 0, 0.34));
}
.shell {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

/* Glossy black screen bezel and recessed grey-green LCD */
.bezel {
  position: absolute;
  left: calc(42 * var(--u));
  top: calc(194 * var(--u));
  width: calc(686 * var(--u));
  height: calc(358 * var(--u));
  border-radius: calc(34 * var(--u));
  background: linear-gradient(176deg, #35383c 0%, #141618 14%, #090a0b 60%, #17191c 100%);
  box-shadow:
    inset 0 calc(3 * var(--u)) calc(4 * var(--u)) rgba(255, 255, 255, 0.22),
    inset 0 calc(-3 * var(--u)) calc(5 * var(--u)) rgba(0, 0, 0, 0.8),
    0 calc(4 * var(--u)) calc(10 * var(--u)) rgba(0, 0, 0, 0.6);
  pointer-events: none;
}
.lcd-well {
  position: absolute;
  left: calc(${front.screen.x} * var(--u));
  top: calc(${front.screen.y} * var(--u));
  width: calc(${front.screen.w} * var(--u));
  height: calc(${front.screen.h} * var(--u));
  padding: 0 1.5%;
  border-radius: calc(12 * var(--u));
  background: #9ca996;
  overflow: hidden;
  box-shadow:
    inset 0 calc(8 * var(--u)) calc(14 * var(--u)) rgba(0, 0, 0, 0.62),
    inset calc(5 * var(--u)) 0 calc(10 * var(--u)) rgba(0, 0, 0, 0.32),
    inset calc(-5 * var(--u)) 0 calc(10 * var(--u)) rgba(0, 0, 0, 0.32),
    0 calc(2 * var(--u)) calc(2 * var(--u)) rgba(255, 255, 255, 0.14);
}
.lcd-well canvas {
  display: block;
  width: 100%;
  height: 100%;
}
/* Subtle recessed glass glare overlay */
.lcd-well::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(168deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 36%, rgba(0, 0, 0, 0.08) 100%);
  box-shadow: inset 0 calc(7 * var(--u)) calc(12 * var(--u)) rgba(0, 0, 0, 0.38);
}

/* Shared button reset */
button.key {
  position: absolute;
  padding: 0;
  margin: 0;
  border: none;
  outline: none;
  cursor: pointer;
  touch-action: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: inherit;
  -webkit-tap-highlight-color: transparent;
  transition: transform 60ms ease-out, filter 60ms ease-out, box-shadow 60ms ease-out;
}
button.key:focus-visible {
  outline: calc(4 * var(--u)) solid #6ab4ff;
  outline-offset: calc(2 * var(--u));
}

/* Round metallic keys: SHIFT, ALPHA, MENU, ON */
button.key-round {
  border-radius: 50%;
  background:
    conic-gradient(from 35deg, #f3f5f6 0deg, #989c9f 55deg, #e7eaec 130deg, #74787c 215deg, #dde1e4 300deg, #f3f5f6 360deg);
  box-shadow:
    inset 0 calc(3 * var(--u)) calc(4 * var(--u)) rgba(255, 255, 255, 0.8),
    inset 0 calc(-4 * var(--u)) calc(6 * var(--u)) rgba(0, 0, 0, 0.45),
    0 0 0 calc(6 * var(--u)) #121315,
    0 calc(6 * var(--u)) calc(9 * var(--u)) rgba(0, 0, 0, 0.65);
}
button.key-round[data-down='1'] {
  transform: translateY(calc(4 * var(--u))) scale(0.94);
  filter: brightness(0.84);
  box-shadow:
    inset 0 calc(4 * var(--u)) calc(7 * var(--u)) rgba(0, 0, 0, 0.55),
    0 0 0 calc(6 * var(--u)) #121315,
    0 calc(2 * var(--u)) calc(3 * var(--u)) rgba(0, 0, 0, 0.6);
}

/* Wide rounded-rhombus 4-way metal arrow pad with broad dark gaps and central dark hexagon */
.pad-well {
  position: absolute;
  left: calc(257 * var(--u));
  top: calc(613.5 * var(--u));
  width: calc(262 * var(--u));
  height: calc(185 * var(--u));
}
.pad-bg,
.pad-piece {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}
button.key-pad {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: transparent;
}
button.key-pad:focus-visible {
  outline: none;
  filter: drop-shadow(0 0 calc(4 * var(--u)) #6ab4ff);
}
button.key-pad-up {
  clip-path: polygon(18% 0%, 82% 0%, 82% 16%, 65% 34%, 35% 34%, 18% 16%);
}
button.key-pad-down {
  clip-path: polygon(35% 66%, 65% 66%, 82% 84%, 82% 100%, 18% 100%, 18% 84%);
}
button.key-pad-left {
  clip-path: polygon(0% 18%, 18% 18%, 34% 35%, 34% 65%, 18% 82%, 0% 82%);
}
button.key-pad-right {
  clip-path: polygon(100% 18%, 100% 82%, 82% 82%, 66% 65%, 66% 35%, 82% 18%);
}
button.key-pad[data-down='1'] {
  filter: brightness(0.76);
  transform: translateY(calc(3 * var(--u))) scale(0.97);
}

/* Dark function keys */
button.key-dark {
  border-radius: calc(9 * var(--u));
  background: linear-gradient(180deg, #43464b 0%, #2a2c30 22%, #1d1f22 82%, #151719 100%);
  color: #f4f6f8;
  font-size: calc(40 * var(--u));
  font-weight: 700;
  letter-spacing: calc(-0.5 * var(--u));
  box-shadow:
    inset 0 calc(2.5 * var(--u)) calc(2 * var(--u)) rgba(255, 255, 255, 0.24),
    inset 0 calc(-4 * var(--u)) calc(5 * var(--u)) rgba(0, 0, 0, 0.6),
    0 calc(5 * var(--u)) calc(6 * var(--u)) rgba(0, 0, 0, 0.72),
    0 0 0 calc(2.5 * var(--u)) #0c0d0e;
}
button.key-dark.key-dark-wide .key-face {
  transform: scaleX(0.8);
}
button.key-dark[data-down='1'] {
  transform: translateY(calc(4.5 * var(--u))) scale(0.96);
  background: linear-gradient(180deg, #25272b 0%, #191b1e 100%);
  box-shadow:
    inset 0 calc(3 * var(--u)) calc(6 * var(--u)) rgba(0, 0, 0, 0.7),
    0 calc(1 * var(--u)) calc(2 * var(--u)) rgba(0, 0, 0, 0.7),
    0 0 0 calc(2.5 * var(--u)) #0c0d0e;
}

/* Large white number & operator keys */
button.key-white {
  border-radius: calc(10 * var(--u));
  background: linear-gradient(180deg, #fcfdfc 0%, #f1f3f1 42%, #dfe2df 88%, #cfd3cf 100%);
  color: #121416;
  font-size: calc(68 * var(--u));
  font-weight: 700;
  box-shadow:
    inset 0 calc(3 * var(--u)) calc(3 * var(--u)) rgba(255, 255, 255, 0.95),
    inset 0 calc(-5 * var(--u)) calc(6 * var(--u)) rgba(0, 0, 0, 0.16),
    0 calc(6 * var(--u)) calc(7 * var(--u)) rgba(0, 0, 0, 0.74),
    0 0 0 calc(2.5 * var(--u)) #0b0c0d;
}
button.key-white.key-word {
  font-size: calc(50 * var(--u));
  letter-spacing: calc(-1 * var(--u));
}
button.key-white[data-down='1'] {
  transform: translateY(calc(5 * var(--u))) scale(0.96);
  background: linear-gradient(180deg, #dfe2df 0%, #cfd3cf 100%);
  box-shadow:
    inset 0 calc(4 * var(--u)) calc(7 * var(--u)) rgba(0, 0, 0, 0.25),
    0 calc(1.5 * var(--u)) calc(2 * var(--u)) rgba(0, 0, 0, 0.7),
    0 0 0 calc(2.5 * var(--u)) #0b0c0d;
}

/* Cobalt blue DEL & AC keys */
button.key-blue {
  border-radius: calc(10 * var(--u));
  background: linear-gradient(180deg, #3c7be8 0%, #2660ce 35%, #1c4eb5 86%, #163f98 100%);
  color: #ffffff;
  font-size: calc(54 * var(--u));
  font-weight: 700;
  letter-spacing: calc(-1 * var(--u));
  box-shadow:
    inset 0 calc(3 * var(--u)) calc(3 * var(--u)) rgba(175, 210, 255, 0.52),
    inset 0 calc(-5 * var(--u)) calc(6 * var(--u)) rgba(0, 0, 0, 0.34),
    0 calc(6 * var(--u)) calc(7 * var(--u)) rgba(0, 0, 0, 0.74),
    0 0 0 calc(2.5 * var(--u)) #0b0c0d;
}
button.key-blue[data-down='1'] {
  transform: translateY(calc(5 * var(--u))) scale(0.96);
  background: linear-gradient(180deg, #1e4fb2 0%, #173f94 100%);
  box-shadow:
    inset 0 calc(4 * var(--u)) calc(7 * var(--u)) rgba(0, 0, 0, 0.45),
    0 calc(1.5 * var(--u)) calc(2 * var(--u)) rgba(0, 0, 0, 0.7),
    0 0 0 calc(2.5 * var(--u)) #0b0c0d;
}

/* Larger outward rounded corner on the eight outer-corner keys */
button.key[data-key='optn'] { border-top-left-radius: calc(26 * var(--u)); }
button.key[data-key='x'] { border-top-right-radius: calc(26 * var(--u)); }
button.key[data-key='sto'] { border-bottom-left-radius: calc(26 * var(--u)); }
button.key[data-key='mplus'] { border-bottom-right-radius: calc(26 * var(--u)); }
button.key[data-key='7'] { border-top-left-radius: calc(32 * var(--u)); }
button.key[data-key='ac'] { border-top-right-radius: calc(32 * var(--u)); }
button.key[data-key='0'] { border-bottom-left-radius: calc(32 * var(--u)); }
button.key[data-key='eq'] { border-bottom-right-radius: calc(32 * var(--u)); }

/* Inline SVG sizing inside keys */
.key-face {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  pointer-events: none;
}
.ico {
  width: calc(80 * var(--u));
  height: calc(46 * var(--u));
  display: block;
}
.ico-big {
  width: calc(68 * var(--u));
  height: calc(68 * var(--u));
  display: block;
}
.ico-wide {
  width: calc(106 * var(--u));
  height: calc(62 * var(--u));
  display: block;
}

/* Printed labels above keys */
.above {
  position: absolute;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: calc(5 * var(--u));
  pointer-events: none;
  line-height: 1;
  white-space: nowrap;
}
.above.multi {
  justify-content: space-between;
}
.above-round {
  font-size: calc(23 * var(--u));
  font-weight: 700;
  letter-spacing: calc(0.3 * var(--u));
}
.above-dark {
  font-size: calc(22 * var(--u));
  font-weight: 700;
}
.above-big {
  font-size: calc(21.5 * var(--u));
  font-weight: 700;
}
.above-tight {
  font-size: calc(19.5 * var(--u));
  letter-spacing: calc(-0.5 * var(--u));
  gap: calc(4 * var(--u));
}
.above-med {
  font-size: calc(20 * var(--u));
  letter-spacing: calc(-0.3 * var(--u));
}
.lbl {
  display: inline-flex;
  align-items: center;
  transition: opacity 120ms ease, filter 120ms ease, color 120ms ease;
}
.lbl sup {
  font-size: 0.72em;
  line-height: 0;
  vertical-align: super;
}
.lbl-main { color: #e4e7ea; }
.lbl-shift { color: #e6c35a; }
.lbl-alpha { color: #e35d73; }
.lbl-base { color: #52aaf5; }
.lbl-cplx { color: #b185ff; }
.sub-ico {
  height: calc(29 * var(--u));
  width: auto;
  display: block;
}
.sub-ico-sm {
  height: calc(22 * var(--u));
  width: auto;
  display: block;
}
.sub-ico-wide {
  height: calc(29 * var(--u));
  width: auto;
  display: block;
}

/* Thin blue base-16 corner marks around A..F and ∠ */
.hex-mark {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 0 calc(4.5 * var(--u));
}
.hex-l,
.hex-r {
  position: absolute;
  top: calc(-1.5 * var(--u));
  width: calc(4 * var(--u));
  height: calc(7 * var(--u));
  border-top: max(1px, calc(1.7 * var(--u))) solid #52aaf5;
  pointer-events: none;
  transition: opacity 120ms ease;
}
.hex-l {
  left: 0;
  border-left: max(1px, calc(1.7 * var(--u))) solid #52aaf5;
}
.hex-r {
  right: 0;
  border-right: max(1px, calc(1.7 * var(--u))) solid #52aaf5;
}
.hex-angle .hex-l,
.hex-angle .hex-r {
  top: calc(1 * var(--u));
}

/* Hide secondary print when labels: false is passed */
.no-labels .above-secondary {
  display: none;
}

/* SHIFT active: yellow print lights up, only other coloured print dims to 45% */
.is-shift .lbl-shift {
  color: #ffe87a;
  opacity: 1;
  filter: drop-shadow(0 0 calc(4 * var(--u)) rgba(255, 230, 100, 0.85));
}
.is-shift .lbl-alpha,
.is-shift .lbl-base,
.is-shift .lbl-cplx {
  opacity: 0.45;
}

/* ALPHA active: red print lights up, only other coloured print dims to 45% */
.is-alpha .lbl-alpha {
  color: #ff708a;
  opacity: 1;
  filter: drop-shadow(0 0 calc(4 * var(--u)) rgba(255, 95, 130, 0.85));
}
.is-alpha .lbl-shift,
.is-alpha .lbl-base,
.is-alpha .lbl-cplx {
  opacity: 0.45;
}

/* Reduced motion: stop key motion and transitions while keeping clear visual state */
@media (prefers-reduced-motion: reduce) {
  button.key,
  .lbl,
  .hex-l,
  .hex-r {
    transition: none !important;
  }
  button.key[data-down='1'] {
    transform: none !important;
    outline: calc(4 * var(--u)) solid rgba(255, 224, 102, 0.9);
    outline-offset: calc(-2 * var(--u));
  }
  button.key-pad[data-down='1'] {
    outline: none;
  }
}
`

// Background SVG: white sculpted lower rim, black rounded body, fine woven carbon texture, plain top line
function buildShellSvg() {
  return `<svg class="shell" viewBox="0 0 770 1655" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="rimGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#dfe3df"/>
        <stop offset="10%" stop-color="#f7f8f6"/>
        <stop offset="50%" stop-color="#eceeed"/>
        <stop offset="90%" stop-color="#f5f7f5"/>
        <stop offset="100%" stop-color="#cfd4d0"/>
      </linearGradient>
      <linearGradient id="rimBot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f4f6f4"/>
        <stop offset="100%" stop-color="#c9ceca"/>
      </linearGradient>
      <linearGradient id="bodyBase" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#222427"/>
        <stop offset="35%" stop-color="#151719"/>
        <stop offset="100%" stop-color="#0f1012"/>
      </linearGradient>
      <linearGradient id="bodyGloss" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgba(255,255,255,0.12)"/>
        <stop offset="5%" stop-color="rgba(255,255,255,0.02)"/>
        <stop offset="95%" stop-color="rgba(255,255,255,0.02)"/>
        <stop offset="100%" stop-color="rgba(255,255,255,0.1)"/>
      </linearGradient>
      <pattern id="weave" width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill="none"/>
        <path d="M0 11L11 0L22 11L11 22Z" fill="rgba(255,255,255,0.036)"/>
        <path d="M1 11L11 1L16 6L6 16Z" fill="rgba(255,255,255,0.055)"/>
        <path d="M11 21L21 11L16 6L6 16Z" fill="rgba(0,0,0,0.22)"/>
        <line x1="0" y1="11" x2="11" y2="0" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
        <line x1="11" y1="22" x2="22" y2="11" stroke="rgba(0,0,0,0.3)" stroke-width="1"/>
      </pattern>
    </defs>
    <!-- White lower shell rim visible along the lower sides and bottom -->
    <path d="M12 850 C4 875 0 920 0 970 L0 1530 C0 1608 42 1655 128 1655 L642 1655 C728 1655 770 1608 770 1530 L770 970 C770 920 766 875 758 850 Z" fill="url(#rimGrad)"/>
    <path d="M16 1545 C24 1612 68 1648 136 1648 L634 1648 C702 1648 746 1612 754 1545 L754 1575 C746 1625 702 1655 638 1655 L132 1655 C68 1655 24 1625 16 1575 Z" fill="url(#rimBot)" opacity="0.7"/>
    <!-- Black body with rounded shoulders tapering slightly inside the white rim below -->
    <path id="facePath" d="M88 4 L682 4 C736 4 766 36 766 92 L766 836 C766 880 752 908 752 956 L752 1534 C752 1592 712 1624 652 1624 L118 1624 C58 1624 18 1592 18 1534 L18 956 C18 908 4 880 4 836 L4 92 C4 36 34 4 88 4 Z" fill="url(#bodyBase)"/>
    <path d="M88 4 L682 4 C736 4 766 36 766 92 L766 836 C766 880 752 908 752 956 L752 1534 C752 1592 712 1624 652 1624 L118 1624 C58 1624 18 1592 18 1534 L18 956 C18 908 4 880 4 836 L4 92 C4 36 34 4 88 4 Z" fill="url(#weave)"/>
    <path d="M88 4 L682 4 C736 4 766 36 766 92 L766 836 C766 880 752 908 752 956 L752 1534 C752 1592 712 1624 652 1624 L118 1624 C58 1624 18 1592 18 1534 L18 956 C18 908 4 880 4 836 L4 92 C4 36 34 4 88 4 Z" fill="url(#bodyGloss)" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
    <!-- Plain thin accent line in the top area (no names or logos) -->
    <line x1="76" y1="116" x2="694" y2="116" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-linecap="round"/>
  </svg>`
}

// Recessed rounded-rhombus arrow pad surround and central dark hexagon
function buildPadBaseSvg() {
  return `<svg class="pad-bg" viewBox="0 0 262 185" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="padBezel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#35383c"/>
        <stop offset="18%" stop-color="#141518"/>
        <stop offset="85%" stop-color="#0a0b0d"/>
        <stop offset="100%" stop-color="#222428"/>
      </linearGradient>
      <linearGradient id="padHub" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#303338"/>
        <stop offset="35%" stop-color="#17191c"/>
        <stop offset="100%" stop-color="#0b0c0e"/>
      </linearGradient>
    </defs>
    <path d="M131 3 C158 3, 182 14, 212 36 C242 58, 259 72, 259 92.5 C259 113, 242 127, 212 149 C182 171, 158 182, 131 182 C104 182, 80 171, 50 149 C20 127, 3 113, 3 92.5 C3 72, 20 58, 50 36 C80 14, 104 3, 131 3 Z" fill="url(#padBezel)" stroke="rgba(255,255,255,0.16)" stroke-width="1.6"/>
    <path d="M131 9 C155 9, 178 19, 206 40 C234 61, 251 74, 251 92.5 C251 111, 234 124, 206 145 C178 166, 155 176, 131 176 C107 176, 84 166, 56 145 C28 124, 11 111, 11 92.5 C11 74, 28 61, 56 40 C84 19, 107 9, 131 9 Z" fill="#0b0c0e"/>
    <path d="M109 66 L153 66 Q160 66 164 72 L172 86 Q175 92.5 172 99 L164 113 Q160 119 153 119 L109 119 Q102 119 98 113 L90 99 Q87 92.5 90 86 L98 72 Q102 66 109 66 Z" fill="url(#padHub)" stroke="rgba(255,255,255,0.12)" stroke-width="1.4"/>
  </svg>`
}

// Individual chrome metal arrow-pad piece with sculpted dark inner notch and 45% beginner arrow
const PAD_PIECES = {
  up: {
    path: 'M131 14 C152 14, 171 21, 187 33 Q192 37 187 42 L165 57 Q160 60 153 59 Q131 56 109 59 Q102 60 97 57 L75 42 Q70 37 75 33 C91 21, 110 14, 131 14 Z',
    notch: 'M125 58.8 L127.5 51.5 Q131 50.5 134.5 51.5 L137 58.8 Z',
    arrow: '131,23 138,34 124,34',
    grad: ['0', '0', '1', '1']
  },
  down: {
    path: 'M131 171 C152 171, 171 164, 187 152 Q192 148 187 143 L165 128 Q160 125 153 126 Q131 129 109 126 Q102 125 97 128 L75 143 Q70 148 75 152 C91 164, 110 171, 131 171 Z',
    notch: 'M125 126.2 L127.5 133.5 Q131 134.5 134.5 133.5 L137 126.2 Z',
    arrow: '124,151 138,151 131,162',
    grad: ['0', '1', '1', '0']
  },
  left: {
    path: 'M15 92.5 C15 76, 27 61, 52 48 Q58 45 63 49 L83 66 Q87 70 84 76 Q78 92.5 84 109 Q87 115 83 119 L63 136 Q58 140 52 137 C27 124, 15 109, 15 92.5 Z',
    notch: 'M82.5 86.5 L75 89 Q74 92.5 75 96 L82.5 98.5 Z',
    arrow: '31,92.5 42,85.5 42,99.5',
    grad: ['0', '0', '1', '1']
  },
  right: {
    path: 'M247 92.5 C247 76, 235 61, 210 48 Q204 45 199 49 L179 66 Q175 70 178 76 Q184 92.5 178 109 Q175 115 179 119 L199 136 Q204 140 210 137 C235 124, 247 109, 247 92.5 Z',
    notch: 'M179.5 86.5 L187 89 Q188 92.5 187 96 L179.5 98.5 Z',
    arrow: '231,92.5 220,85.5 220,99.5',
    grad: ['1', '0', '0', '1']
  }
}

function buildPadPieceSvg(dir) {
  const p = PAD_PIECES[dir]
  const gid = `padMetal-${dir}`
  return `<svg class="pad-piece" viewBox="0 0 262 185" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${gid}" x1="${p.grad[0]}" y1="${p.grad[1]}" x2="${p.grad[2]}" y2="${p.grad[3]}">
        <stop offset="0%" stop-color="#f7f9fa"/>
        <stop offset="28%" stop-color="#d2d6da"/>
        <stop offset="54%" stop-color="#eef1f3"/>
        <stop offset="82%" stop-color="#9ca1a6"/>
        <stop offset="100%" stop-color="#cfd3d7"/>
      </linearGradient>
    </defs>
    <path d="${p.path}" fill="url(#${gid})" stroke="rgba(255,255,255,0.68)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="${p.notch}" fill="#17191c"/>
    <polygon points="${p.arrow}" fill="#1b1d20" opacity="0.45"/>
  </svg>`
}

// Create the above-key printed legend element for a key definition
function buildAboveLabel(k) {
  const parts = []
  let isSecondaryOnly = true

  if (k.kind === 'round') {
    isSecondaryOnly = false
    if (k.id === 'shift') {
      parts.push(`<span class="lbl lbl-shift">SHIFT</span>`)
    } else if (k.id === 'alpha') {
      parts.push(`<span class="lbl lbl-alpha">ALPHA</span>`)
    } else if (k.id === 'menu') {
      parts.push(`<span class="lbl lbl-main">MENU</span>`)
      parts.push(`<span class="lbl lbl-shift">SETUP</span>`)
    } else if (k.id === 'on') {
      parts.push(`<span class="lbl lbl-main">ON</span>`)
    }
  } else {
    if (k.id === 'eng') {
      // Order matches physical print: blue-cornered violet ∠, yellow ←, violet i
      parts.push(wrapHexCorners(`<span class="lbl lbl-cplx">${renderSubToken('∠')}</span>`, 'hex-angle'))
      parts.push(`<span class="lbl lbl-shift">${renderSubToken('←')}</span>`)
      parts.push(`<span class="lbl lbl-cplx">${renderSubToken('i')}</span>`)
    } else {
      if (k.shift) parts.push(`<span class="lbl lbl-shift">${renderSubToken(k.shift)}</span>`)
      if (k.alpha) {
        const alphaHtml = `<span class="lbl lbl-alpha">${renderSubToken(k.alpha)}</span>`
        parts.push(HEX_DIGITS.has(k.alpha) ? wrapHexCorners(alphaHtml) : alphaHtml)
      }
      if (k.base) parts.push(`<span class="lbl lbl-base">${renderSubToken(k.base)}</span>`)
      if (Array.isArray(k.cplx)) {
        for (const c of k.cplx) parts.push(`<span class="lbl lbl-cplx">${renderSubToken(c)}</span>`)
      }
    }
  }

  if (!parts.length) return null

  const div = document.createElement('div')
  const kindCls = k.kind === 'round'
    ? 'above-round'
    : (k.kind === 'dark' ? 'above-dark' : 'above-big')
  const fitCls = k.id === 'dot' ? ' above-tight' : (k.id === 'ans' ? ' above-med' : '')
  div.className = `above ${kindCls}${fitCls}${parts.length > 1 ? ' multi' : ''}${isSecondaryOnly ? ' above-secondary' : ''}`
  const w = k.kind === 'round'
    ? (k.id === 'menu' ? 136 : 84)
    : (k.kind === 'dark' ? k.w + 6 : k.w + 5)
  const topY = k.kind === 'round'
    ? k.y - k.h / 2 - 38
    : (k.kind === 'dark' ? k.y - k.h / 2 - 34 : k.y - k.h / 2 - 26)
  const h = k.kind === 'dark' ? 30 : 23
  div.style.left = `calc(${k.x - w / 2} * var(--u))`
  div.style.top = `calc(${topY} * var(--u))`
  div.style.width = `calc(${w} * var(--u))`
  div.style.height = `calc(${h} * var(--u))`
  div.innerHTML = parts.join('')
  return div
}

export function face({ press, labels = true, names = {} } = {}) {
  const el = document.createElement('div')
  const shadow = el.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = STYLES
  shadow.appendChild(style)

  const wrap = document.createElement('div')
  wrap.className = 'wrap'

  const calc = document.createElement('div')
  calc.className = labels ? 'calc' : 'calc no-labels'
  calc.innerHTML = buildShellSvg()

  // Glossy bezel + recessed LCD canvas
  const bezel = document.createElement('div')
  bezel.className = 'bezel'
  calc.appendChild(bezel)

  const lcdWell = document.createElement('div')
  lcdWell.className = 'lcd-well'
  const canvas = document.createElement('canvas')
  canvas.width = 576
  canvas.height = 189
  lcdWell.appendChild(canvas)
  calc.appendChild(lcdWell)

  // Wide rounded-rhombus 4-way arrow pad container
  const padWell = document.createElement('div')
  padWell.className = 'pad-well'
  padWell.innerHTML = buildPadBaseSvg()
  calc.appendChild(padWell)

  // Build real <button>s from keys.js
  const buttons = new Map()
  const keyState = new Map()

  for (const k of keys) {
    const above = buildAboveLabel(k)
    if (above) calc.appendChild(above)

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.dataset.key = k.id
    btn.setAttribute('aria-label', names[k.id] || k.label)

    if (k.kind === 'pad') {
      btn.className = `key key-pad key-pad-${k.id}`
      btn.innerHTML = buildPadPieceSvg(k.id)
      padWell.appendChild(btn)
    } else {
      const wordCls = k.kind === 'white' && k.label.length > 1 && !KEY_ART[k.id] ? ' key-word' : ''
      const darkWideCls = k.kind === 'dark' && k.label.length >= 4 && !KEY_ART[k.id] ? ' key-dark-wide' : ''
      btn.className = `key key-${k.kind}${wordCls}${darkWideCls}`
      btn.style.left = `calc(${k.x - k.w / 2} * var(--u))`
      btn.style.top = `calc(${k.y - k.h / 2} * var(--u))`
      btn.style.width = `calc(${k.w} * var(--u))`
      btn.style.height = `calc(${k.h} * var(--u))`
      if (k.kind !== 'round') {
        const span = document.createElement('span')
        span.className = 'key-face'
        span.innerHTML = KEY_ART[k.id] || escapeHtml(k.label)
        btn.appendChild(span)
      }
      calc.appendChild(btn)
    }

    buttons.set(k.id, btn)
    keyState.set(k.id, { held: false, until: 0, timer: null })
  }

  wrap.appendChild(calc)
  shadow.appendChild(wrap)

  // Hold pressed visual state for at least MIN_DOWN_MS so a class can see it
  function setDown(id, minMs) {
    const btn = buttons.get(id)
    const st = keyState.get(id)
    if (!btn || !st) return
    const now = performance.now()
    st.until = Math.max(st.until, now + Math.max(MIN_DOWN_MS, minMs))
    btn.dataset.down = '1'
    if (st.timer) {
      clearTimeout(st.timer)
      st.timer = null
    }
    if (!st.held) scheduleRelease(id)
  }

  function scheduleRelease(id) {
    const btn = buttons.get(id)
    const st = keyState.get(id)
    if (!btn || !st) return
    if (st.timer) clearTimeout(st.timer)
    const wait = Math.max(0, st.until - performance.now())
    st.timer = setTimeout(() => {
      st.timer = null
      if (!st.held && performance.now() >= st.until - 2) {
        delete btn.dataset.down
      }
    }, wait)
  }

  function triggerPress(id) {
    setDown(id, MIN_DOWN_MS)
    if (typeof press === 'function') press(id)
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const btn = e.target.closest && e.target.closest('button[data-key]')
    if (!btn) return
    e.preventDefault()
    const id = btn.dataset.key
    const st = keyState.get(id)
    if (st) st.held = true
    try { btn.setPointerCapture(e.pointerId) } catch {}
    triggerPress(id)
  }

  function onPointerUp(e) {
    const btn = e.target.closest && e.target.closest('button[data-key]')
    if (!btn) return
    const id = btn.dataset.key
    const st = keyState.get(id)
    if (!st) return
    st.held = false
    scheduleRelease(id)
  }

  function onKeyDown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const btn = e.target.closest && e.target.closest('button[data-key]')
    if (!btn) return
    e.preventDefault()
    triggerPress(btn.dataset.key)
  }

  function onContextMenu(e) {
    e.preventDefault()
  }

  calc.addEventListener('pointerdown', onPointerDown)
  calc.addEventListener('pointerup', onPointerUp)
  calc.addEventListener('pointercancel', onPointerUp)
  calc.addEventListener('keydown', onKeyDown)
  calc.addEventListener('contextmenu', onContextMenu)
  el.addEventListener('contextmenu', onContextMenu)

  // View state, cursor blink, reduced-motion handling, and crisp resize repaints
  let currentView = { on: false, kind: 'off', marks: {} }
  let blinkOn = true
  let blinkTimer = null

  const motionQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
  let reducedMotion = Boolean(motionQuery && motionQuery.matches)

  function stopBlink() {
    if (blinkTimer) {
      clearInterval(blinkTimer)
      blinkTimer = null
    }
  }

  function syncBlink() {
    stopBlink()
    blinkOn = true
    if (!reducedMotion && viewHasCursor(currentView)) {
      blinkTimer = setInterval(() => {
        blinkOn = !blinkOn
        paint(canvas, currentView, { blink: blinkOn })
      }, BLINK_MS)
    }
  }

  function onMotionChange(e) {
    reducedMotion = e.matches
    syncBlink()
    paint(canvas, currentView, { blink: blinkOn })
  }

  if (motionQuery) {
    motionQuery.addEventListener('change', onMotionChange)
  }

  let resizeObs = null
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => {
      paint(canvas, currentView, { blink: blinkOn })
    })
    resizeObs.observe(canvas)
  }

  function show(view) {
    currentView = view || { on: false, kind: 'off', marks: {} }
    const marks = currentView.marks || {}
    const on = currentView.on !== false && currentView.kind !== 'off'
    calc.classList.toggle('is-shift', Boolean(on && marks.S))
    calc.classList.toggle('is-alpha', Boolean(on && marks.A))
    syncBlink()
    paint(canvas, currentView, { blink: blinkOn })
  }

  // Visually press a key without calling press(id)
  function flash(id, ms = 160) {
    const st = keyState.get(id)
    if (!st) return
    st.held = false
    setDown(id, Math.max(MIN_DOWN_MS, ms || 160))
  }

  function destroy() {
    stopBlink()
    for (const st of keyState.values()) {
      if (st.timer) clearTimeout(st.timer)
    }
    keyState.clear()
    if (resizeObs) resizeObs.disconnect()
    if (motionQuery) motionQuery.removeEventListener('change', onMotionChange)
    calc.removeEventListener('pointerdown', onPointerDown)
    calc.removeEventListener('pointerup', onPointerUp)
    calc.removeEventListener('pointercancel', onPointerUp)
    calc.removeEventListener('keydown', onKeyDown)
    calc.removeEventListener('contextmenu', onContextMenu)
    el.removeEventListener('contextmenu', onContextMenu)
    shadow.innerHTML = ''
  }

  // Paint initial off state
  paint(canvas, currentView, { blink: true })

  return { el, show, flash, destroy }
}
