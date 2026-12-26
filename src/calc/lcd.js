// Renders calculator views onto a 192 x 63 dot-matrix canvas with textbook math layout
import { large, small, tiny } from './font.js'
import { addSigns, addVietnamese } from './accents.js'

addVietnamese(large, small)
addSigns(large, small)

const W = 192
const H = 63
const TOP_H = 7

// 3 x 5 micro glyphs for the status bar badges and labels
const MICRO = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'],
  N: ['#.#', '###', '###', '###', '#.#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  i: ['.#.', '...', '.#.', '.#.', '##.']
}

// 3 x 4 micro glyphs so the angle letter sits with 1-dot margin inside its 7 x 8 outline box
const MICRO_ANGLE = {
  D: ['##.', '#.#', '#.#', '##.'],
  R: ['##.', '#.#', '##.', '#.#'],
  G: ['.##', '#..', '#.#', '.##']
}

// 5 x 6 outline M for the top status bar
const MICRO_M = [
  '#...#',
  '##.##',
  '#.#.#',
  '#...#',
  '#...#',
  '#...#'
]

// 3 x 7 italic i for the complex status mark
const MICRO_CPLX = [
  '..#',
  '...',
  '.##',
  '.#.',
  '.#.',
  '#..',
  '##.'
]

// Framebuffer over 192 x 63 monochrome dots with optional clipping rect
function makeFb() {
  const buf = new Uint8Array(W * H)
  let clip = { x0: 0, y0: 0, x1: W, y1: H }

  const px = (x, y, v = 1) => {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < clip.x0 || ix >= clip.x1 || iy < clip.y0 || iy >= clip.y1) return
    buf[iy * W + ix] = v ? 1 : 0
  }

  const hline = (x, y, len, v = 1) => {
    for (let i = 0; i < len; i++) px(x + i, y, v)
  }

  const vline = (x, y, len, v = 1) => {
    for (let i = 0; i < len; i++) px(x, y + i, v)
  }

  const rect = (x, y, w, h, v = 1) => {
    for (let j = 0; j < h; j++) hline(x, y + j, w, v)
  }

  const box = (x, y, w, h, v = 1) => {
    if (w <= 0 || h <= 0) return
    hline(x, y, w, v)
    hline(x, y + h - 1, w, v)
    vline(x, y, h, v)
    vline(x + w - 1, y, h, v)
  }

  const dottedBox = (x, y, w, h, v = 1) => {
    for (let i = 0; i < w; i += 2) {
      px(x + i, y, v)
      px(x + i, y + h - 1, v)
    }
    for (let j = 0; j < h; j += 2) {
      px(x, y + j, v)
      px(x + w - 1, y + j, v)
    }
    px(x + w - 1, y + h - 1, v)
  }

  // Bresenham integer line for crisp diagonals (radicals, curves)
  const line = (x0, y0, x1, y1, v = 1) => {
    x0 = Math.round(x0)
    y0 = Math.round(y0)
    x1 = Math.round(x1)
    y1 = Math.round(y1)
    const dx = Math.abs(x1 - x0)
    const dy = Math.abs(y1 - y0)
    const sx = x0 < x1 ? 1 : -1
    const sy = y0 < y1 ? 1 : -1
    let err = dx - dy
    while (true) {
      px(x0, y0, v)
      if (x0 === x1 && y0 === y1) break
      const e2 = err * 2
      if (e2 > -dy) { err -= dy; x0 += sx }
      if (e2 < dx) { err += dx; y0 += sy }
    }
  }

  const withClip = (x0, y0, x1, y1, fn) => {
    const prev = clip
    clip = {
      x0: Math.max(prev.x0, x0),
      y0: Math.max(prev.y0, y0),
      x1: Math.min(prev.x1, x1),
      y1: Math.min(prev.y1, y1)
    }
    fn()
    clip = prev
  }

  const glyph = (font, ch, x, y, v = 1, italic = false) => {
    const rows = (italic && font.italic && font.italic[ch]) || font.glyphs[ch]
    if (!rows) {
      // Unknown character is drawn as an empty box
      const bw = font === small ? 5 : 8
      const bh = font === small ? 7 : 11
      const ox = font === small ? 0 : 1
      box(x + ox, y, bw, bh, v)
      return
    }
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r]
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '#') px(x + c, y + r, v)
      }
    }
  }

  const text = (font, str, x, y, v = 1, italic = false) => {
    const s = String(str)
    let cx = x
    for (let i = 0; i < s.length; i++) {
      if (!italic && i + 1 < s.length && font.glyphs[s.slice(i, i + 2)]) {
        glyph(font, s.slice(i, i + 2), cx, y, v, false)
        i++
      } else {
        glyph(font, s[i], cx, y, v, italic)
      }
      cx += font.width
    }
  }

  return { buf, px, hline, vline, rect, box, dottedBox, line, withClip, glyph, text }
}

function drawBitmap(fb, rows, x, y, v = 1) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r]
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '#') fb.px(x + c, y + r, v)
    }
  }
}

// Draw a 7-row dark box badge with light micro text inside (for S and A)
function drawBadge(fb, x, label) {
  const w = label.length * 4 + 3
  fb.rect(x, 0, w, 7, 1)
  // Soften 4 outer pixels slightly for a neat pill look
  fb.px(x, 0, 0)
  fb.px(x + w - 1, 0, 0)
  fb.px(x, 6, 0)
  fb.px(x + w - 1, 6, 0)
  for (let i = 0; i < label.length; i++) {
    const g = MICRO[label[i]]
    if (g) drawBitmap(fb, g, x + 2 + i * 4, 1, 0)
  }
}

// Draw dark micro letters on light background
function drawMicroText(fb, x, y, label, step = 4) {
  for (let i = 0; i < label.length; i++) {
    const g = MICRO[label[i]]
    if (g) drawBitmap(fb, g, x + i * step, y, 1)
  }
}

function hasAnyMark(marks) {
  if (!marks) return false
  return Boolean(
    marks.S || marks.A || marks.M || marks.STO || marks.math ||
    marks.angle === 'D' || marks.angle === 'R' || marks.angle === 'G' ||
    marks.num === 'FIX' || marks.num === 'SCI' ||
    marks.eng || marks.cplx || marks.pause || marks.down || marks.up
  )
}

// Top status bar marks positioned to match the hardware screen
function drawMarks(fb, marks) {
  if (!marks) return
  if (marks.S) drawBadge(fb, 1, 'S')
  if (marks.A) drawBadge(fb, 10, 'A')
  if (marks.M) drawBitmap(fb, MICRO_M, 20, 1, 1)
  if (marks.STO) drawMicroText(fb, 27, 1, 'STO', 4)
  if (marks.math) {
    // √□/ natural-display indicator at x = 40..54
    fb.px(40, 4, 1)
    fb.px(41, 5, 1)
    fb.px(42, 6, 1)
    fb.line(42, 6, 45, 0, 1)
    fb.hline(45, 0, 7, 1)
    fb.box(46, 2, 5, 5, 1)
    fb.line(54, 1, 51, 6, 1)
  }
  if (marks.angle === 'D' || marks.angle === 'R' || marks.angle === 'G') {
    // Thin outline box at x = 57..63 with dark angle letter on light background
    fb.box(57, 0, 7, 8, 1)
    drawBitmap(fb, MICRO_ANGLE[marks.angle], 59, 2, 1)
  }
  if (marks.num === 'FIX' || marks.num === 'SCI') {
    drawMicroText(fb, 82, 1, marks.num, 5)
  }
  if (marks.eng) drawMicroText(fb, 110, 1, 'E', 4)
  if (marks.cplx) drawBitmap(fb, MICRO_CPLX, 118, 0, 1)
  if (marks.pause) {
    fb.rect(132, 1, 2, 5, 1)
    fb.rect(136, 1, 2, 5, 1)
  }
  if (marks.down) {
    // Small 7 x 4 down triangle at x = 149..155
    for (let r = 0; r < 4; r++) {
      fb.hline(149 + r, 2 + r, 7 - r * 2, 1)
    }
  }
  if (marks.up) {
    // Small 7 x 4 up triangle at x = 155..161 (interlocks cleanly with ▼ at 149)
    for (let r = 0; r < 4; r++) {
      fb.hline(158 - r, 2 + r, r * 2 + 1, 1)
    }
  }
}

// Compute actual ink height of a string so non-descender rows stay compact inside stacked fractions
function stringHeight(font, str, italic = false) {
  const base = font === small ? 7 : 11
  let maxRow = base - 1
  for (let i = 0; i < str.length; i++) {
    let ch = str[i]
    if (!italic && i + 1 < str.length && font.glyphs[str.slice(i, i + 2)]) {
      ch = str.slice(i, i + 2)
      i++
    }
    const rows = (italic && font.italic && font.italic[ch]) || font.glyphs[ch]
    if (!rows) continue
    for (let r = rows.length - 1; r > maxRow; r--) {
      if (rows[r].includes('#')) { maxRow = r; break }
    }
  }
  return maxRow + 1
}

function stringCount(font, str) {
  let n = 0
  for (let i = 0; i < str.length; i++) {
    if (i + 1 < str.length && font.glyphs[str.slice(i, i + 2)]) i++
    n++
  }
  return n
}

// Tall growing parenthesis for templates (log, diff, sum, prod)
function drawParen(fb, x, y, h, right, v = 1) {
  if (h <= 8) {
    const cx = right ? x + 1 : x + 2
    const s = right ? 1 : -1
    fb.px(cx, y, v)
    fb.vline(cx + s, y + 1, Math.max(1, h - 2), v)
    fb.px(cx, y + h - 1, v)
    return
  }
  const s = right ? 1 : -1
  const cx = right ? x : x + 3
  fb.px(cx, y, v)
  fb.px(cx + s, y + 1, v)
  fb.px(cx + s, y + 2, v)
  fb.vline(cx + s * 2, y + 3, Math.max(1, h - 6), v)
  fb.px(cx + s, y + h - 3, v)
  fb.px(cx + s, y + h - 2, v)
  fb.px(cx, y + h - 1, v)
}

// Combine child boxes side by side on a shared math axis
function hbox(boxes) {
  let w = 0
  let above = 0
  let below = 0
  for (const b of boxes) {
    w += b.w
    if (b.axis > above) above = b.axis
    const bl = b.h - b.axis
    if (bl > below) below = bl
  }
  const h = Math.max(1, above + below)
  let cursor = null
  let cx = 0
  for (const b of boxes) {
    const dy = above - b.axis
    if (b.cursor && !cursor) {
      cursor = { x: cx + b.cursor.x, y: dy + b.cursor.y, h: b.cursor.h }
    }
    cx += b.w
  }
  return {
    w,
    h,
    axis: above,
    cursor,
    draw(fb, x, y, v = 1) {
      let dx = x
      for (const b of boxes) {
        b.draw(fb, dx, y + (above - b.axis), v)
        dx += b.w
      }
    }
  }
}

function emptyBox(ctx) {
  const isSmall = ctx.small
  const h = isSmall ? 7 : 11
  const axis = isSmall ? 3 : 5
  return { w: 0, h, axis, cursor: null, draw() {} }
}

function layoutTinyString(str) {
  let w = 0
  const parts = []
  for (let i = 0; i < str.length; i++) {
    const g = tiny.glyphs[str[i]]
    if (!g) return null
    parts.push({ g, x: w })
    w += g[0].length + 1
  }
  return {
    w,
    h: tiny.height,
    axis: 2,
    cursor: null,
    isTiny: true,
    draw(fb, x, y, v = 1) {
      for (const p of parts) drawBitmap(fb, p.g, x + p.x, y, v)
    }
  }
}

function layoutTinyRow(row, ctx) {
  if (!Array.isArray(row) || row.length === 0) return emptyBox({ ...ctx, small: true })
  if (row.every(it => typeof it === 'string')) {
    const box = layoutTinyString(row.join(''))
    if (box) return box
  }
  return layoutRow(row, { small: true, inFrac: ctx.inFrac, blink: ctx.blink, noItalic: ctx.noItalic })
}

function layoutRow(row, ctx) {
  if (!Array.isArray(row) || row.length === 0) return emptyBox(ctx)
  const items = []
  for (let i = 0; i < row.length; i++) {
    const it = row[i]
    const prev = i > 0 ? row[i - 1] : null
    const next = i + 1 < row.length ? row[i + 1] : null
    // Single-character variable letters (x, y, z, e, i) are bold italic unless followed by sub
    const isVar = !ctx.noItalic && typeof it === 'string' && it.length === 1 &&
      'xyzei'.includes(it) && !(next && typeof next === 'object' && next.t === 'sub')
    const afterSmall = Boolean(prev && typeof prev === 'object' && prev.t === 'small')
    items.push(layoutItem(it, ctx, { italic: isVar, afterSmall }))
  }
  return hbox(items)
}

function layoutItem(item, ctx, flags = {}) {
  const isSmall = ctx.small
  const font = isSmall ? small : large
  const baseH = isSmall ? 7 : 11
  const baseAxis = isSmall ? 3 : 5
  const smallCtx = { small: true, inFrac: ctx.inFrac, blink: ctx.blink, noItalic: ctx.noItalic }

  if (typeof item === 'string') {
    if (!item.length) return emptyBox(ctx)
    const italic = Boolean(flags.italic)
    const count = italic ? item.length : stringCount(font, item)
    const w = count * font.width
    const h = stringHeight(font, item, italic)
    return {
      w,
      h,
      axis: baseAxis,
      cursor: null,
      draw(fb, x, y, v = 1) {
        fb.text(font, item, x, y, v, italic)
      }
    }
  }

  if (!item || typeof item !== 'object') {
    return layoutItem('?', ctx)
  }

  switch (item.t) {
    case 'cursor': {
      const ch = baseH
      return {
        w: 2,
        h: ch,
        axis: baseAxis,
        cursor: { x: 0, y: 0, h: ch },
        draw(fb, x, y, v = 1) {
          if (ctx.blink !== false) fb.rect(x, y, 2, ch, v)
        }
      }
    }

    case 'box': {
      const bw = isSmall ? 5 : 8
      const bh = isSmall ? 7 : 11
      const ox = isSmall ? 0 : 1
      return {
        w: font.width,
        h: bh,
        axis: baseAxis,
        cursor: null,
        draw(fb, x, y, v = 1) {
          fb.dottedBox(x + ox, y, bw, bh, v)
        }
      }
    }

    case 'small': {
      const a = layoutTinyRow(item.a, ctx)
      // Tiny ×10 sits flush on the baseline (row 10 in large, row 6 in small)
      const axis = a.isTiny
        ? (isSmall ? 1 : -1)
        : (isSmall ? a.axis : Math.max(0, a.h - 6))
      return {
        w: a.w,
        h: a.h,
        axis,
        cursor: a.cursor,
        draw(fb, x, y, v = 1) { a.draw(fb, x, y, v) }
      }
    }

    case 'sup': {
      const a = layoutRow(item.a, smallCtx)
      // Raise exponent; sit closer above tiny ×10 and keep compact in small cells
      const axis = isSmall
        ? (flags.afterSmall ? Math.max(4, a.h - 1) : Math.max(4, a.h - 2))
        : (flags.afterSmall ? a.h : a.h + 2)
      return {
        w: a.w,
        h: a.h,
        axis,
        cursor: a.cursor,
        draw(fb, x, y, v = 1) { a.draw(fb, x, y, v) }
      }
    }

    case 'sub': {
      const a = layoutRow(item.a, smallCtx)
      const axis = isSmall ? 0 : -1
      return {
        w: a.w,
        h: a.h,
        axis,
        cursor: a.cursor,
        draw(fb, x, y, v = 1) { a.draw(fb, x, y, v) }
      }
    }

    case 'frac': {
      // Nested fractions drop to the small font
      const childCtx = { small: isSmall || ctx.inFrac, inFrac: true, blink: ctx.blink, noItalic: ctx.noItalic }
      const a = layoutRow(item.a, childCtx)
      const b = layoutRow(item.b, childCtx)
      const innerW = Math.max(a.w, b.w, childCtx.small ? 6 : 10)
      const barW = innerW + 2
      const w = barW + 2
      const barY = a.h + 1
      const bY = barY + 2
      const h = bY + b.h
      const ax = Math.floor((w - a.w) / 2)
      const bx = Math.floor((w - b.w) / 2)
      let cursor = null
      if (a.cursor) cursor = { x: ax + a.cursor.x, y: a.cursor.y, h: a.cursor.h }
      else if (b.cursor) cursor = { x: bx + b.cursor.x, y: bY + b.cursor.y, h: b.cursor.h }
      return {
        w,
        h,
        axis: barY,
        cursor,
        draw(fb, x, y, v = 1) {
          a.draw(fb, x + ax, y, v)
          fb.hline(x + 1, y + barY, barW, v)
          b.draw(fb, x + bx, y + bY, v)
        }
      }
    }

    case 'mixed': {
      const whole = layoutRow(item.w, ctx)
      const gap = { w: 1, h: baseH, axis: baseAxis, cursor: null, draw() {} }
      const frac = layoutItem({ t: 'frac', a: item.a, b: item.b }, ctx)
      return hbox([whole, gap, frac])
    }

    case 'sqrt': {
      const a = layoutRow(item.a, ctx)
      const contentW = Math.max(a.w, isSmall ? 5 : 8)
      const topPad = 2
      const h = a.h + topPad
      const radW = Math.max(6, Math.min(9, Math.round(h * 0.35) + 3))
      const w = radW + contentW + 2
      const axis = a.axis + topPad
      const cursor = a.cursor
        ? { x: radW + a.cursor.x, y: topPad + a.cursor.y, h: a.cursor.h }
        : null
      return {
        w,
        h,
        axis,
        cursor,
        draw(fb, x, y, v = 1) {
          const midY = Math.max(3, Math.floor(h * 0.56))
          const valleyX = x + radW - 4
          // Hook, downstroke, rising diagonal, and top bar spanning content
          fb.px(x, y + midY + 1, v)
          fb.line(x + 1, y + midY, valleyX, y + h - 1, v)
          fb.line(valleyX, y + h - 1, x + radW - 1, y, v)
          fb.hline(x + radW - 1, y, contentW + 2, v)
          fb.px(x + radW + contentW, y + 1, v)
          a.draw(fb, x + radW, y + topPad, v)
        }
      }
    }

    case 'root': {
      const n = layoutRow(item.n, smallCtx)
      const r = layoutItem({ t: 'sqrt', a: item.a }, ctx)
      const overlap = 2
      const nX = 0
      const rX = Math.max(0, n.w - overlap)
      const hookY = Math.max(3, Math.floor(r.h * 0.52))
      const nRelY = hookY - n.h - 1
      const shiftY = nRelY < 0 ? -nRelY : 0
      const nY = nRelY + shiftY
      const rY = shiftY
      const w = rX + r.w
      const h = Math.max(rY + r.h, nY + n.h)
      let cursor = null
      if (n.cursor) cursor = { x: nX + n.cursor.x, y: nY + n.cursor.y, h: n.cursor.h }
      else if (r.cursor) cursor = { x: rX + r.cursor.x, y: rY + r.cursor.y, h: r.cursor.h }
      return {
        w,
        h,
        axis: rY + r.axis,
        cursor,
        draw(fb, x, y, v = 1) {
          n.draw(fb, x + nX, y + nY, v)
          r.draw(fb, x + rX, y + rY, v)
        }
      }
    }

    case 'abs': {
      const a = layoutRow(item.a, ctx)
      const w = a.w + 6
      const h = a.h
      const cursor = a.cursor
        ? { x: 3 + a.cursor.x, y: a.cursor.y, h: a.cursor.h }
        : null
      return {
        w,
        h,
        axis: a.axis,
        cursor,
        draw(fb, x, y, v = 1) {
          fb.vline(x + 1, y, h, v)
          a.draw(fb, x + 3, y, v)
          fb.vline(x + w - 2, y, h, v)
        }
      }
    }

    case 'log': {
      const lbl = layoutItem('log', ctx)
      const base = layoutItem({ t: 'sub', a: item.b }, ctx)
      const arg = layoutRow(item.a, ctx)
      const pH = Math.max(arg.h, baseH)
      const lp = {
        w: 5,
        h: pH,
        axis: arg.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, false, v) }
      }
      const rp = {
        w: 5,
        h: pH,
        axis: arg.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, true, v) }
      }
      return hbox([lbl, base, lp, arg, rp])
    }

    case 'int': {
      const hi = layoutRow(item.hi, smallCtx)
      const lo = layoutRow(item.lo, smallCtx)
      const body = layoutRow(item.a, ctx)
      const dx = layoutRow(['d', 'x'], ctx)
      const intW = 7
      const limW = Math.max(hi.w, lo.w)
      const minSymH = Math.max(21, body.h + 4)
      // Place hi above axis and lo below axis beside the integral stem
      const above = Math.max(Math.floor(minSymH / 2), hi.h + 1, body.axis)
      const below = Math.max(Math.ceil(minSymH / 2), lo.h + 2, body.h - body.axis)
      const h = above + below
      const symTop = Math.max(0, above - Math.floor(minSymH / 2))
      const symH = Math.min(h - symTop, minSymH)
      const hiY = Math.max(0, above - hi.h - 1)
      const loY = Math.min(h - lo.h, above + 2)
      const bodyX = intW + limW + 2
      const bodyY = above - body.axis
      const dxX = bodyX + body.w + 2
      const dxY = above - dx.axis
      const w = dxX + dx.w
      let cursor = null
      if (hi.cursor) cursor = { x: intW + hi.cursor.x, y: hiY + hi.cursor.y, h: hi.cursor.h }
      else if (lo.cursor) cursor = { x: intW + lo.cursor.x, y: loY + lo.cursor.y, h: lo.cursor.h }
      else if (body.cursor) cursor = { x: bodyX + body.cursor.x, y: bodyY + body.cursor.y, h: body.cursor.h }
      return {
        w,
        h,
        axis: above,
        cursor,
        draw(fb, x, y, v = 1) {
          const ty = y + symTop
          const by = ty + symH - 1
          // Tall curled integral sign
          fb.hline(x + 4, ty, 3, v)
          fb.px(x + 6, ty + 1, v)
          fb.px(x + 3, ty + 1, v)
          fb.vline(x + 3, ty + 2, Math.max(1, symH - 4), v)
          fb.vline(x + 4, ty + 1, Math.max(1, symH - 3), v)
          fb.px(x + 2, by - 1, v)
          fb.hline(x, by, 3, v)
          fb.px(x, by - 1, v)
          hi.draw(fb, x + intW, y + hiY, v)
          lo.draw(fb, x + intW, y + loY, v)
          body.draw(fb, x + bodyX, y + bodyY, v)
          dx.draw(fb, x + dxX, y + dxY, v)
        }
      }
    }

    case 'diff': {
      const ddx = layoutItem({ t: 'frac', a: ['d'], b: ['d', 'x'] }, smallCtx)
      const body = layoutRow(item.a, ctx)
      const at = layoutRow(['x', '=', ...(item.at || [])], smallCtx)
      const pH = Math.max(body.h, baseH)
      const lp = {
        w: 5,
        h: pH,
        axis: body.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, false, v) }
      }
      const rp = {
        w: 5,
        h: pH,
        axis: body.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, true, v) }
      }
      const barH = Math.max(pH + 2, ddx.h, at.h + 2)
      const barAxis = Math.floor(barH / 2)
      const bar = {
        w: 3,
        h: barH,
        axis: barAxis,
        cursor: null,
        draw(fb, x, y, v = 1) { fb.vline(x + 1, y, barH, v) }
      }
      // Align x=at bottom with bottom of the vertical evaluation bar
      const subAt = {
        w: at.w,
        h: at.h,
        axis: at.h - (barH - barAxis),
        cursor: at.cursor,
        draw(fb, x, y, v = 1) { at.draw(fb, x, y, v) }
      }
      return hbox([ddx, lp, body, rp, bar, subAt])
    }

    case 'sum':
    case 'prod': {
      const hi = layoutRow(item.hi, smallCtx)
      const lo = layoutRow(['x', '=', ...(item.lo || [])], smallCtx)
      const body = layoutRow(item.a, ctx)
      const symW = 11
      const symH = 11
      const colW = Math.max(symW, hi.w, lo.w)
      const symY = hi.h + 1
      const loY = symY + symH + 1
      const colH = loY + lo.h
      const colAxis = symY + Math.floor(symH / 2)
      const hiX = Math.floor((colW - hi.w) / 2)
      const loX = Math.floor((colW - lo.w) / 2)
      const symX = Math.floor((colW - symW) / 2)
      let symCursor = null
      if (hi.cursor) symCursor = { x: hiX + hi.cursor.x, y: hi.cursor.y, h: hi.cursor.h }
      else if (lo.cursor) symCursor = { x: loX + lo.cursor.x, y: loY + lo.cursor.y, h: lo.cursor.h }
      const isSum = item.t === 'sum'
      const opBox = {
        w: colW + 2,
        h: colH,
        axis: colAxis,
        cursor: symCursor,
        draw(fb, x, y, v = 1) {
          hi.draw(fb, x + hiX, y, v)
          const sx = x + symX
          const sy = y + symY
          if (isSum) {
            fb.hline(sx, sy, symW, v)
            fb.vline(sx + symW - 1, sy, 2, v)
            fb.line(sx + 1, sy + 1, sx + 5, sy + 5, v)
            fb.line(sx + 2, sy + 1, sx + 6, sy + 5, v)
            fb.line(sx + 5, sy + 5, sx + 1, sy + symH - 2, v)
            fb.line(sx + 6, sy + 5, sx + 2, sy + symH - 2, v)
            fb.hline(sx, sy + symH - 1, symW, v)
            fb.vline(sx + symW - 1, sy + symH - 2, 2, v)
          } else {
            fb.hline(sx, sy, symW, v)
            fb.rect(sx + 2, sy + 1, 2, symH - 1, v)
            fb.rect(sx + symW - 4, sy + 1, 2, symH - 1, v)
            fb.hline(sx + 1, sy + symH - 1, 4, v)
            fb.hline(sx + symW - 5, sy + symH - 1, 4, v)
          }
          lo.draw(fb, x + loX, y + loY, v)
        }
      }
      const pH = Math.max(body.h, baseH)
      const lp = {
        w: 5,
        h: pH,
        axis: body.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, false, v) }
      }
      const rp = {
        w: 5,
        h: pH,
        axis: body.axis,
        cursor: null,
        draw(fb, x, y, v = 1) { drawParen(fb, x, y, pH, true, v) }
      }
      return hbox([opBox, lp, body, rp])
    }

    case 'dots': {
      const a = layoutRow(item.a, ctx)
      const pad = 3
      const cw = font.width
      const cursor = a.cursor
        ? { x: a.cursor.x, y: pad + a.cursor.y, h: a.cursor.h }
        : null
      return {
        w: a.w,
        h: a.h + pad,
        axis: a.axis + pad,
        cursor,
        draw(fb, x, y, v = 1) {
          // Recurring decimals: dot above first and last digit (one dot if single digit)
          const firstX = x + Math.floor(cw / 2) - 1
          fb.rect(firstX, y, 2, 2, v)
          if (a.w > cw) {
            const lastX = x + a.w - Math.ceil(cw / 2) - 1
            fb.rect(lastX, y, 2, 2, v)
          }
          a.draw(fb, x, y + pad, v)
        }
      }
    }

    case 'bar': {
      const a = layoutRow(item.a, ctx)
      const pad = 2
      const cursor = a.cursor
        ? { x: a.cursor.x, y: pad + a.cursor.y, h: a.cursor.h }
        : null
      return {
        w: a.w,
        h: a.h + pad,
        axis: a.axis + pad,
        cursor,
        draw(fb, x, y, v = 1) {
          fb.hline(x + 1, y, Math.max(1, a.w - 2), v)
          a.draw(fb, x, y + pad, v)
        }
      }
    }

    case 'hat': {
      const a = layoutRow(item.a, ctx)
      const pad = 3
      const cursor = a.cursor
        ? { x: a.cursor.x, y: pad + a.cursor.y, h: a.cursor.h }
        : null
      return {
        w: a.w,
        h: a.h + pad,
        axis: a.axis + pad,
        cursor,
        draw(fb, x, y, v = 1) {
          const mid = x + Math.floor((a.w - 1) / 2)
          fb.px(mid, y, v)
          fb.px(mid - 1, y + 1, v)
          fb.px(mid + 1, y + 1, v)
          fb.px(mid - 2, y + 2, v)
          fb.px(mid + 2, y + 2, v)
          a.draw(fb, x, y + pad, v)
        }
      }
    }

    default: {
      const bw = isSmall ? 5 : 8
      const bh = isSmall ? 7 : 11
      const ox = isSmall ? 0 : 1
      return {
        w: font.width,
        h: bh,
        axis: baseAxis,
        cursor: null,
        draw(fb, x, y, v = 1) { fb.box(x + ox, y, bw, bh, v) }
      }
    }
  }
}

// Draw a laid-out row horizontally scrolled to keep its cursor in view, with ◁ / ▸ arrows
function drawScrolledRow(fb, box, x0, y0, maxW, maxH, { alignRight = false, v = 1, forceRightArrow = false, shift = 0 } = {}) {
  const arrowW = 7
  let scrollX = 0
  let leftArrow = false
  let rightArrow = false

  if (box.w > maxW) {
    // Non-cursor results start at their left end and show ▸ on the right; cursor rows keep cursor in view
    // `shift` is how far the arrows have moved it
    const focus = box.cursor ? box.cursor.x : 0
    const innerW = maxW - arrowW * 2
    if (focus <= maxW - arrowW - 4) {
      scrollX = 0
    } else if (focus >= box.w - (maxW - arrowW - 4)) {
      scrollX = Math.max(0, box.w - (maxW - arrowW))
    } else {
      scrollX = Math.max(0, Math.min(box.w - innerW, focus - Math.floor(innerW * 0.7)))
    }
    if (shift && !box.cursor) scrollX = Math.min(shift, box.w - (maxW - arrowW))
    leftArrow = scrollX > 0
    const visW = maxW - (leftArrow ? arrowW : 0)
    rightArrow = scrollX + visW < box.w
    if (leftArrow && rightArrow && !(shift && !box.cursor)) {
      const midW = maxW - arrowW * 2
      scrollX = Math.max(0, Math.min(box.w - midW, focus - Math.floor(midW * 0.7)))
    }
  } else if (forceRightArrow) {
    rightArrow = true
  }

  let scrollY = 0
  if (box.h > maxH) {
    const cy = box.cursor ? box.cursor.y + box.cursor.h / 2 : box.h / 2
    scrollY = Math.max(0, Math.min(box.h - maxH, Math.round(cy - maxH / 2)))
  }

  const clipX0 = x0 + (leftArrow ? arrowW : 0)
  const clipX1 = x0 + maxW - (rightArrow ? arrowW : 0)
  const availW = clipX1 - clipX0
  const drawX = box.w <= availW && alignRight
    ? clipX1 - box.w
    : clipX0 - scrollX

  fb.withClip(clipX0, y0, clipX1, y0 + maxH, () => {
    box.draw(fb, drawX, y0 - scrollY, v)
  })

  const axisOff = box.axis - scrollY - 3
  const arrowY = y0 + Math.max(0, Math.min(Math.max(0, maxH - 7), axisOff))
  if (leftArrow) fb.glyph(small, '◁', x0, arrowY, v)
  if (rightArrow) fb.glyph(small, box.cursor ? '▷' : '▸', x0 + maxW - 5, arrowY, v)
}

// Render 'calc' view: typed input top-left, result bottom-right
function renderCalc(fb, view, blink) {
  const ctx = { small: false, inFrac: false, blink }
  const inp = layoutRow(view.input || [], ctx)
  const res = view.result ? layoutRow(view.result, ctx) : null
  const botY = H

  if (res) {
    const resH = Math.min(res.h, botY - (TOP_H + 1))
    const resY = Math.max(TOP_H + 1, botY - resH)
    const topY = inp.h + 1 <= resY - 10 ? 10 : inp.h + 1 <= resY - 9 ? 9 : TOP_H + 1
    const inpMaxH = Math.max(11, resY - topY - 1)
    drawScrolledRow(fb, inp, 2, topY, W - 4, inpMaxH)
    drawScrolledRow(fb, res, 2, resY, W - 4, resH, { alignRight: true, forceRightArrow: Boolean(view.more), shift: view.scroll })
  } else {
    const topY = inp.h <= botY - 10 ? 10 : inp.h <= botY - 9 ? 9 : TOP_H + 1
    drawScrolledRow(fb, inp, 2, topY, W - 4, botY - topY)
  }
}

// Original dot-matrix icons for the 12 main menu modes (drawn inside 36 x 18 area)
function drawModeIcon(fb, name, x, y, v) {
  switch (name) {
    case 'calculate': {
      // × ÷ over + −
      fb.line(x + 7, y + 2, x + 13, y + 8, v)
      fb.line(x + 8, y + 2, x + 14, y + 8, v)
      fb.line(x + 13, y + 2, x + 7, y + 8, v)
      fb.line(x + 14, y + 2, x + 8, y + 8, v)
      fb.rect(x + 21, y + 2, 2, 2, v)
      fb.rect(x + 18, y + 5, 8, 2, v)
      fb.rect(x + 21, y + 8, 2, 2, v)
      fb.rect(x + 10, y + 11, 2, 7, v)
      fb.rect(x + 7, y + 14, 8, 2, v)
      fb.rect(x + 18, y + 14, 8, 2, v)
      break
    }
    case 'complex': {
      // Split frame: italic i on left, angle sign on right
      fb.box(x + 4, y + 2, 27, 15, v)
      fb.rect(x + 17, y + 3, 13, 13, v)
      fb.rect(x + 10, y + 4, 2, 2, v)
      fb.rect(x + 10, y + 7, 2, 6, v)
      fb.hline(x + 8, y + 7, 4, v)
      fb.hline(x + 8, y + 13, 6, v)
      // White angle inside dark right half
      const inv = v ? 0 : 1
      fb.line(x + 26, y + 6, x + 20, y + 12, inv)
      fb.hline(x + 20, y + 12, 8, inv)
      break
    }
    case 'basen': {
      // 2  8 / 10 16
      fb.text(small, '2', x + 7, y + 2, v)
      fb.text(small, '8', x + 20, y + 2, v)
      fb.text(small, '10', x + 4, y + 10, v)
      fb.text(small, '16', x + 18, y + 10, v)
      break
    }
    case 'matrix': {
      // [ four cells ]
      fb.rect(x + 4, y + 2, 2, 15, v)
      fb.hline(x + 4, y + 2, 5, v)
      fb.hline(x + 4, y + 16, 5, v)
      fb.rect(x + 29, y + 2, 2, 15, v)
      fb.hline(x + 26, y + 2, 5, v)
      fb.hline(x + 26, y + 16, 5, v)
      fb.box(x + 10, y + 3, 6, 6, v)
      fb.box(x + 19, y + 3, 6, 6, v)
      fb.box(x + 10, y + 10, 6, 6, v)
      fb.box(x + 19, y + 10, 6, 6, v)
      break
    }
    case 'vector': {
      // Three vectors fanning from bottom-left origin
      fb.rect(x + 8, y + 3, 2, 13, v)
      fb.line(x + 9, y + 2, x + 6, y + 5, v)
      fb.line(x + 9, y + 2, x + 12, y + 5, v)
      fb.rect(x + 8, y + 14, 18, 2, v)
      fb.line(x + 26, y + 15, x + 23, y + 12, v)
      fb.line(x + 26, y + 15, x + 23, y + 17, v)
      fb.line(x + 9, y + 14, x + 22, y + 3, v)
      fb.line(x + 10, y + 14, x + 23, y + 3, v)
      fb.hline(x + 19, y + 3, 5, v)
      fb.vline(x + 23, y + 3, 5, v)
      break
    }
    case 'statistics': {
      // Histogram bars on L axes
      fb.vline(x + 5, y + 2, 15, v)
      fb.hline(x + 5, y + 16, 25, v)
      fb.rect(x + 8, y + 10, 4, 6, v)
      fb.rect(x + 13, y + 4, 4, 12, v)
      fb.rect(x + 18, y + 7, 4, 9, v)
      fb.rect(x + 23, y + 12, 4, 4, v)
      break
    }
    case 'distribution': {
      // Normal bell curve over baseline with mean axis
      fb.hline(x + 4, y + 15, 27, v)
      fb.vline(x + 17, y + 2, 13, v)
      const pts = [
        [5, 14], [8, 13], [11, 10], [13, 6], [15, 3],
        [17, 2], [19, 3], [21, 6], [23, 10], [26, 13], [29, 14]
      ]
      for (let i = 0; i < pts.length - 1; i++) {
        fb.line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], v)
        fb.line(x + pts[i][0], y + pts[i][1] + 1, x + pts[i + 1][0], y + pts[i + 1][1] + 1, v)
      }
      break
    }
    case 'table': {
      // Two-column table frame with header and rows
      fb.box(x + 5, y + 2, 24, 15, v)
      fb.rect(x + 5, y + 2, 24, 4, v)
      fb.vline(x + 17, y + 6, 11, v)
      fb.hline(x + 8, y + 9, 6, v)
      fb.hline(x + 20, y + 9, 6, v)
      fb.hline(x + 8, y + 13, 6, v)
      fb.hline(x + 20, y + 13, 6, v)
      break
    }
    case 'equation': {
      // xy=0 compact equation graphic
      fb.text(small, 'x,y', x + 5, y + 2, v)
      fb.text(small, '=0', x + 15, y + 10, v)
      break
    }
    case 'inequality': {
      // x > 0 with shaded number line
      fb.text(small, 'x>0', x + 6, y + 2, v)
      fb.hline(x + 5, y + 14, 24, v)
      fb.box(x + 13, y + 12, 4, 4, v)
      fb.rect(x + 17, y + 13, 12, 3, v)
      break
    }
    case 'verify': {
      // '=' and check mark inside a frame
      fb.box(x + 5, y + 2, 24, 15, v)
      fb.hline(x + 8, y + 8, 6, v)
      fb.hline(x + 8, y + 11, 6, v)
      fb.line(x + 17, y + 10, x + 20, y + 13, v)
      fb.line(x + 20, y + 13, x + 26, y + 5, v)
      fb.line(x + 20, y + 14, x + 26, y + 6, v)
      break
    }
    case 'ratio': {
      // A:B / X:D
      fb.text(small, 'A:B', x + 7, y + 2, v)
      fb.text(small, 'X:D', x + 7, y + 10, v)
      break
    }
    default: {
      fb.box(x + 8, y + 3, 18, 12, v)
    }
  }
}

// Render 'icons' main menu: 4 x 2 tiles, chosen inverted, key badge in corner, 'k:Name' below
function renderIcons(fb, view) {
  const items = Array.isArray(view.items) ? view.items : []
  if (!items.length) return
  const at = Math.max(0, Math.min(items.length - 1, view.at || 0))
  const page = Math.floor(at / 8)
  const start = page * 8
  const tileW = 45
  const tileH = 19

  for (let i = 0; i < 8; i++) {
    const idx = start + i
    if (idx >= items.length) break
    const item = items[idx]
    const col = i % 4
    const row = Math.floor(i / 4)
    const tx = 2 + col * 48
    const ty = 9 + row * 20
    const chosen = idx === at

    if (chosen) {
      // Inverted rounded tile with white icon and white key badge
      fb.rect(tx, ty, tileW, tileH, 1)
      fb.px(tx, ty, 0)
      fb.px(tx + tileW - 1, ty, 0)
      fb.px(tx, ty + tileH - 1, 0)
      fb.px(tx + tileW - 1, ty + tileH - 1, 0)
      drawModeIcon(fb, item.icon, tx + 1, ty, 0)
      fb.rect(tx + tileW - 8, ty + tileH - 9, 8, 9, 0)
      fb.px(tx + tileW - 8, ty + tileH - 9, 1)
      fb.glyph(small, String(item.key || ''), tx + tileW - 6, ty + tileH - 8, 1)
    } else {
      // Light tile with subtle bottom-right drop border and dark key badge
      fb.hline(tx, ty + tileH - 1, tileW, 1)
      fb.vline(tx + tileW - 1, ty, tileH, 1)
      drawModeIcon(fb, item.icon, tx + 1, ty, 1)
      fb.rect(tx + tileW - 8, ty + tileH - 9, 8, 9, 1)
      fb.px(tx + tileW - 8, ty + tileH - 9, 0)
      fb.glyph(small, String(item.key || ''), tx + tileW - 6, ty + tileH - 8, 0)
    }
  }

  const active = items[at]
  if (active) {
    const label = `${active.key}:${active.name}`
    fb.withClip(0, 50, W, H, () => {
      fb.text(large, label, 2, 50, 1)
    })
  }
}

// Render 'list' menu with numbered lines and optional scrollbar
function renderList(fb, view) {
  const items = Array.isArray(view.items) ? view.items : []
  const hasTitle = Boolean(view.title)
  const maxLines = hasTitle ? 3 : 4
  const step = 13
  let y = 9

  if (hasTitle) {
    fb.withClip(0, y, W - 5, y + 13, () => {
      fb.text(large, view.title, 2, y, 1)
    })
    y += step
  }

  const top = Math.max(0, view.top || 0)
  const visible = items.length > maxLines ? items.slice(top, top + maxLines) : items

  for (let i = 0; i < visible.length && i < maxLines; i++) {
    const pair = visible[i]
    const key = Array.isArray(pair) ? String(pair[0] ?? '') : ''
    const label = Array.isArray(pair) ? String(pair[1] ?? '') : String(pair ?? '')
    const text = key ? `${key}:${label}` : label
    fb.withClip(0, y, W - 5, y + 13, () => {
      fb.text(large, text, 2, y, 1)
    })
    y += step
  }

  // Right-edge scrollbar when list has more rows than fit on screen
  const totalRows = items.length
  if (totalRows > maxLines) {
    const trackY = 9
    const trackH = H - trackY - 1
    fb.box(W - 4, trackY, 3, trackH, 1)
    const thumbH = Math.max(4, Math.round((maxLines / totalRows) * (trackH - 2)))
    const maxTop = Math.max(1, totalRows - maxLines)
    const thumbY = trackY + 1 + Math.round((Math.min(top, maxTop) / maxTop) * (trackH - 2 - thumbH))
    fb.rect(W - 3, thumbY, 1, thumbH, 1)
  }
}

// Curly brace spanning 2 to 4 rows of a system of equations
function drawBrace(fb, x, y, h) {
  if (h < 9) return
  const yBot = y + h - 1
  const mid = Math.floor((y + yBot) / 2)
  fb.hline(x + 4, y, 2, 1)
  fb.hline(x + 3, y + 1, 2, 1)
  fb.rect(x + 2, y + 2, 2, Math.max(1, mid - y - 3), 1)
  fb.hline(x + 1, mid - 1, 2, 1)
  fb.hline(x, mid, 2, 1)
  fb.hline(x + 1, mid + 1, 2, 1)
  fb.rect(x + 2, mid + 2, 2, Math.max(1, yBot - mid - 3), 1)
  fb.hline(x + 3, yBot - 1, 2, 1)
  fb.hline(x + 4, yBot, 2, 1)
}

// Split an equation coefficient cell into optional '=', sign, numeric part, and variable suffix
function parseEqCell(cell) {
  if (!Array.isArray(cell) || !cell.length) {
    return { eq: false, sign: '', numItems: [], varItems: [] }
  }
  let eq = false
  let sign = ''
  let numStr = ''
  const numItems = []
  const varItems = []
  let inVar = false

  for (let i = 0; i < cell.length; i++) {
    const it = cell[i]
    if (inVar) {
      varItems.push(it)
      continue
    }
    if (typeof it === 'string') {
      let pos = 0
      if (!eq && !sign && !numStr && !numItems.length && it[pos] === '=') {
        eq = true
        pos++
      }
      if (!sign && !numStr && !numItems.length && (it[pos] === '+' || it[pos] === '−' || it[pos] === '-')) {
        sign = it[pos]
        pos++
      }
      const start = pos
      while (pos < it.length && /[0-9.,]/.test(it[pos])) pos++
      if (pos > start) numStr += it.slice(start, pos)
      if (pos < it.length) {
        if (numStr) { numItems.push(numStr); numStr = '' }
        varItems.push(it.slice(pos))
        inVar = true
      }
    } else {
      if (numStr) { numItems.push(numStr); numStr = '' }
      if (it && (it.t === 'frac' || it.t === 'sqrt' || it.t === 'small')) {
        numItems.push(it)
      } else {
        varItems.push(it)
        inVar = true
      }
    }
  }
  if (numStr) numItems.push(numStr)
  return { eq, sign, numItems, varItems }
}

// Render equation / inequality coefficients (grid without head and side): no rules, separated signs
function renderEqGrid(fb, view, blink) {
  const eqCtx = { small: true, inFrac: true, blink: false, noItalic: true }
  const largeCtx = { small: false, inFrac: false, blink }
  const cells = Array.isArray(view.cells) ? view.cells : []
  const at = Array.isArray(view.at) ? view.at : [0, 0]
  const atR = at[0] || 0
  const atC = at[1] || 0

  let curY = 9
  if (view.form) {
    const formBox = layoutRow(view.form, eqCtx)
    fb.withClip(2, curY, W - 2, curY + Math.min(12, formBox.h), () => {
      formBox.draw(fb, 2, curY, 1)
    })
    curY += Math.max(10, formBox.h + 2)
  }

  // Bottom large line at bottom right with no horizontal rule above it
  const lineBox = layoutRow(view.line || [], largeCtx)
  const maxLineH = cells.length >= 4 ? 13 : (cells.length >= 3 ? 17 : 25)
  const lineH = Math.min(lineBox.h, maxLineH)
  const lineY = H - Math.max(11, lineH) - (lineH <= 11 ? 1 : 0)
  drawScrolledRow(fb, lineBox, 2, lineY, W - 4, H - lineY, { alignRight: true })

  const isPoly = cells.length === 1
  const fieldW = 44
  const varW = 14
  const colPitch = fieldW + varW
  const xStart = isPoly ? 10 : 12

  const drawEqCell = (parsed, colX, baseY, selected, prevVarEnd) => {
    const barY = baseY - 1
    const barH = 9
    if (parsed.eq) {
      const eqX = prevVarEnd !== null ? Math.min(colX - 6, prevVarEnd) : colX - 6
      fb.glyph(small, '=', eqX, baseY, 1)
    }
    if (selected) fb.rect(colX, barY, fieldW, barH, 1)
    const v = selected ? 0 : 1
    if (parsed.sign) {
      fb.glyph(small, parsed.sign, colX + 1, baseY, v)
    }
    const numBox = layoutRow(parsed.numItems, eqCtx)
    const numMinX = colX + (parsed.sign ? 7 : 1)
    const numMaxX = colX + fieldW - 1
    const numAvail = Math.max(1, numMaxX - numMinX)
    const numX = numBox.w <= numAvail ? numMaxX - numBox.w : numMinX
    const numY = baseY + (3 - numBox.axis)
    fb.withClip(numMinX, barY, colX + fieldW, barY + barH, () => {
      numBox.draw(fb, numX, numY, v)
    })
    let varEnd = colX + fieldW + 1
    if (parsed.varItems.length) {
      const varBox = layoutRow(parsed.varItems, eqCtx)
      const varX = colX + fieldW + 1
      const varY = baseY + (3 - varBox.axis)
      fb.withClip(varX, 8, Math.min(W, varX + varW + 4), lineY, () => {
        varBox.draw(fb, varX, varY, 1)
      })
      varEnd = varX + varBox.w
    }
    return varEnd
  }

  if (isPoly) {
    const rowData = Array.isArray(cells[0]) ? cells[0] : []
    const parsed = rowData.map(parseEqCell)
    const numWrap = Math.ceil(parsed.length / 3)
    const startWrap = Math.floor(atC / 3) >= 2 ? Math.floor(atC / 3) - 1 : 0
    let ry = curY + (view.form ? 0 : 2)
    for (let wr = startWrap; wr < numWrap && wr < startWrap + 2; wr++) {
      let maxAbove = 3
      for (let c = 0; c < 3; c++) {
        const ci = wr * 3 + c
        if (ci >= parsed.length) break
        const vb = layoutRow(parsed[ci].varItems, eqCtx)
        if (vb.axis > maxAbove) maxAbove = vb.axis
      }
      const baseY = ry + (maxAbove - 3)
      if (baseY + 7 > lineY) break
      let prevVarEnd = null
      for (let c = 0; c < 3; c++) {
        const ci = wr * 3 + c
        if (ci >= parsed.length) break
        const colX = xStart + c * colPitch
        prevVarEnd = drawEqCell(parsed[ci], colX, baseY, atR === 0 && atC === ci, prevVarEnd)
      }
      ry = baseY + 11
    }
    return
  }

  // System of equations (2 to 4 rows): horizontal scroll when >3 columns, curly brace when col 0 visible
  const numCols = cells[0] ? cells[0].length : 0
  const maxVisCols = Math.min(numCols, 3)
  const firstCol = atC >= 3 ? atC - 2 : 0
  const rowStep = cells.length >= 4 ? 10 : 11
  const startY = view.form ? curY : (cells.length >= 4 ? 10 : 12)
  let firstRow = Math.max(0, Math.min(view.top || 0, Math.max(0, cells.length - 1)))
  if (atR < firstRow) firstRow = atR
  const maxVisRows = Math.max(1, Math.min(4, Math.floor((lineY - startY + 2) / rowStep)))
  if (atR >= firstRow + maxVisRows) firstRow = atR - maxVisRows + 1

  let drawn = 0
  for (let ri = firstRow; ri < cells.length && drawn < maxVisRows; ri++) {
    const rowData = Array.isArray(cells[ri]) ? cells[ri] : []
    const baseY = startY + drawn * rowStep
    let prevVarEnd = null
    for (let c = 0; c < maxVisCols; c++) {
      const ci = firstCol + c
      if (ci >= rowData.length) break
      const colX = xStart + c * colPitch
      prevVarEnd = drawEqCell(parseEqCell(rowData[ci]), colX, baseY, ri === atR && ci === atC, prevVarEnd)
    }
    drawn++
  }

  if (cells.length >= 2 && cells.length <= 4 && firstCol === 0 && drawn >= 2) {
    const braceTop = startY - 1
    const braceH = (drawn - 1) * rowStep + 9
    drawBrace(fb, 3, braceTop, braceH)
  }
}

// Render table of values, matrices, and statistics (grid with head and/or side)
function renderTableGrid(fb, view, blink) {
  const smallCtx = { small: true, inFrac: true, blink: false }
  const formCtx = { small: true, inFrac: true, blink: false, noItalic: true }
  const largeCtx = { small: false, inFrac: false, blink }
  const head = Array.isArray(view.head) ? view.head : []
  const side = Array.isArray(view.side) ? view.side : []
  const cells = Array.isArray(view.cells) ? view.cells : []
  const at = Array.isArray(view.at) ? view.at : [0, 0]
  const atR = at[0] || 0
  const atC = at[1] || 0

  let curY = 9
  if (view.form) {
    const formBox = layoutRow(view.form, formCtx)
    fb.withClip(2, curY, W - 2, curY + Math.min(10, formBox.h), () => {
      formBox.draw(fb, 2, curY, 1)
    })
    curY += Math.max(9, formBox.h + 1)
  }

  // Row numbers always shown from 1 on at the left even when side is empty
  let sideW = 14
  for (let ri = 0; ri < side.length; ri++) {
    if (side[ri]) {
      const sw = layoutRow(side[ri], smallCtx).w + 4
      if (sw > sideW) sideW = Math.min(24, sw)
    }
  }
  if (cells.length >= 100 && sideW < 20) sideW = 20

  const colW = 38
  const numCols = Math.max(head.length, cells[0] ? cells[0].length : 0, 1)
  const maxVisCols = Math.min(numCols, Math.max(1, Math.floor((W - sideW - 1) / colW)))
  const firstCol = atC >= maxVisCols ? atC - maxVisCols + 1 : 0
  const tableRight = sideW + maxVisCols * colW

  // Bottom large line at bottom right; allow 4 full table rows when a tall fraction doesn't overlap horizontally
  const lineBox = layoutRow(view.line || [], largeCtx)
  const lineDrawH = Math.min(lineBox.h, H - 9)
  const lineY = H - Math.max(11, lineDrawH) - (lineDrawH <= 11 ? 1 : 0)
  const lineLeft = W - 2 - lineBox.w
  const tallOverlap = lineDrawH > 13 && lineLeft < tableRight + 4
  const gridBot = tallOverlap ? Math.max(curY + 16, lineY - 1) : 49
  drawScrolledRow(fb, lineBox, 2, lineY, W - 4, H - lineY, { alignRight: true })

  const tableTopY = curY
  const baseRowH = 8

  // Centered column headers without horizontal frame
  if (head.length > 0 && curY + baseRowH <= gridBot) {
    for (let c = 0; c < maxVisCols; c++) {
      const ci = firstCol + c
      const cx = sideW + c * colW
      if (head[ci]) {
        const hb = layoutRow(head[ci], smallCtx)
        const availW = colW - 3
        const hx = hb.w <= availW ? cx + 1 + Math.floor((colW - 1 - hb.w) / 2) : cx + 2
        fb.withClip(cx + 1, curY, cx + colW, curY + baseRowH, () => {
          hb.draw(fb, hx, curY, 1)
        })
      }
    }
    curY += baseRowH
  }

  const measureRow = ri => {
    const rowData = Array.isArray(cells[ri]) ? cells[ri] : []
    const sideRow = side[ri] ? side[ri] : [String(ri + 1)]
    const sideBox = layoutRow(sideRow, smallCtx)
    const cellBoxes = []
    let above = 3
    let below = 4
    if (sideBox.axis > above) above = sideBox.axis
    if (sideBox.h - sideBox.axis > below) below = sideBox.h - sideBox.axis
    for (let c = 0; c < maxVisCols; c++) {
      const ci = firstCol + c
      const cb = rowData[ci] ? layoutRow(rowData[ci], smallCtx) : null
      cellBoxes.push(cb)
      if (cb) {
        if (cb.axis > above) above = cb.axis
        if (cb.h - cb.axis > below) below = cb.h - cb.axis
      }
    }
    const contentH = above + below
    const maxAvail = Math.max(baseRowH, gridBot - curY)
    const rh = Math.min(Math.max(baseRowH, contentH + 1), maxAvail)
    return { sideBox, cellBoxes, above, contentH, rh }
  }

  const rowCache = new Map()
  const getRow = ri => {
    if (!rowCache.has(ri)) rowCache.set(ri, measureRow(ri))
    return rowCache.get(ri)
  }

  let firstRow = Math.max(0, Math.min(view.top || 0, Math.max(0, cells.length - 1)))
  if (atR < firstRow) firstRow = atR
  while (firstRow < atR) {
    let used = 0
    for (let ri = firstRow; ri <= atR && ri < cells.length; ri++) {
      used += getRow(ri).rh
    }
    if (used <= gridBot - curY) break
    firstRow++
  }

  let ry = curY
  for (let ri = firstRow; ri < cells.length; ri++) {
    const m = getRow(ri)
    if (ri > firstRow && ry + m.rh > gridBot) break
    const innerH = m.rh - 1
    const baseOff = Math.max(0, Math.floor((innerH - m.contentH) / 2))

    // Left row number right-aligned inside side column
    const sb = m.sideBox
    const sx = sb.w <= sideW - 2 ? sideW - 1 - sb.w : 1
    const sy = ry + baseOff + (m.above - sb.axis)
    fb.withClip(0, ry, sideW, ry + innerH, () => {
      sb.draw(fb, sx, sy, 1)
    })

    for (let c = 0; c < maxVisCols; c++) {
      const ci = firstCol + c
      const cx = sideW + c * colW
      const selected = ri === atR && ci === atC

      if (selected) {
        // Dark bar inside its column with 1-dot white gap from the vertical column rules
        fb.rect(cx + 2, ry, colW - 3, innerH, 1)
      }

      const cb = m.cellBoxes[c]
      if (cb) {
        const v = selected ? 0 : 1
        const innerL = cx + 2
        const innerR = cx + colW - 1
        const availW = innerR - innerL
        const tx = cb.w <= availW ? innerR - cb.w : innerL
        const ty = ry + baseOff + (m.above - cb.axis)
        fb.withClip(innerL, ry, innerR, ry + innerH, () => {
          cb.draw(fb, tx, ty, v)
        })
      }
    }
    ry += m.rh
  }

  // Thin vertical lines after the row number column and after each visible column
  const ruleH = Math.max(baseRowH, ry - tableTopY)
  fb.vline(sideW, tableTopY, ruleH, 1)
  for (let c = 0; c < maxVisCols; c++) {
    fb.vline(sideW + (c + 1) * colW, tableTopY, ruleH, 1)
  }
}

// Render 'grid' (equations/inequalities vs tables/matrices/statistics)
function renderGrid(fb, view, blink) {
  const head = Array.isArray(view.head) ? view.head : []
  const side = Array.isArray(view.side) ? view.side : []
  if (head.length === 0 && side.length === 0) {
    renderEqGrid(fb, view, blink)
  } else {
    renderTableGrid(fb, view, blink)
  }
}

// Render 'lines': up to 4 visual rows; dark lines invert full width; right lines share height with previous when both fit
function renderLines(fb, view, blink) {
  const raw = Array.isArray(view.lines) ? view.lines.slice(0, 6) : []
  if (!raw.length) return

  const buildRows = inFrac => {
    const rows = []
    for (const l of raw) {
      const box = layoutRow(l && l.row ? l.row : [], { small: false, inFrac, blink, noItalic: Boolean(l && l.upright) })
      const right = Boolean(l && l.right)
      const dark = Boolean(l && l.dark)
      const prev = rows.length ? rows[rows.length - 1] : null
      // A value stands on the same row as its name when both fit
      if (l && l.same && right && !dark && prev && !prev.right && !prev.dark && !prev.rightBox && prev.box.w + 4 + box.w <= W - 4) {
        const above = Math.max(prev.box.axis, box.axis)
        const below = Math.max(prev.box.h - prev.box.axis, box.h - box.axis)
        prev.rightBox = box
        prev.above = above
        prev.h = above + below
      } else {
        rows.push({ box, right, dark, rightBox: null, above: box.axis, h: box.h })
      }
    }
    return rows.slice(0, 4)
  }

  let rows = buildRows(false)
  // A found value may stand beside the end of the line over it: then it can keep its full size
  const last = rows[rows.length - 1]
  const over = rows[rows.length - 2]
  const beside = last.right && over && !over.right && over.box.w + last.box.w <= W - 12
  let sumH = rows.reduce((s, r) => s + r.h, 0) - (beside ? Math.min(over.h, last.h) : 0)
  // If tall fractions push 4 lines past the screen height, compact fractions to small numerator/denominator
  if (sumH > H - 9) {
    const compact = buildRows(true)
    const compactH = compact.reduce((s, r) => s + r.h, 0)
    if (compactH < sumH) {
      rows = compact
      sumH = compactH
    }
  }

  const startY = sumH <= H - 10 ? 10 : sumH <= H - 9 ? 9 : TOP_H + 1
  const availH = H - startY
  const gap = rows.length > 1
    ? Math.max(0, Math.min(2, Math.floor((availH - sumH) / (rows.length - 1))))
    : 0
  let y = startY
  let prevBot = TOP_H

  for (const item of rows) {
    // What is asked for or found stands at the very bottom
    if (item === rows[rows.length - 1] && (item.right || item.dark)) y = beside ? H - item.h : Math.max(y, H - item.h - (item.dark ? 1 : 0))
    const maxH = Math.max(1, H - y)
    const h = Math.min(item.h, maxH)
    if (item.rightBox) {
      const lBox = item.box
      const rBox = item.rightBox
      const ly = y + (item.above - lBox.axis)
      const ry = y + (item.above - rBox.axis)
      fb.withClip(2, y, W - 2, y + h, () => {
        lBox.draw(fb, 2, ly, 1)
        rBox.draw(fb, W - 2 - rBox.w, ry, 1)
      })
      prevBot = y + h - 1
    } else if (item.dark) {
      // Keep at least 1 light row between the previous line and an inverted bar
      const barY = Math.max(TOP_H + 1, prevBot + 2, y - 1)
      const barH = Math.min(H - barY, item === rows[rows.length - 1] ? Math.max(h, y + h + 1 - barY) : y + h - barY)
      fb.rect(0, barY, W, barH, 1)
      drawScrolledRow(fb, item.box, 2, y, W - 4, h, { alignRight: item.right, v: 0 })
      prevBot = barY + barH - 1
    } else {
      drawScrolledRow(fb, item.box, 2, y, W - 4, h, { alignRight: item.right, v: 1, shift: view.answer && item === rows[rows.length - 1] ? view.scroll : 0 })
      prevBot = y + h - 1
    }
    y += h + gap
    if (y >= H) break
  }
}

// Render 'recall': up to 10 small rows in two columns of five (left at 2, right at 96), left-to-right then down
function renderRecall(fb, view) {
  const items = Array.isArray(view.items) ? view.items.slice(0, 10) : []
  if (!items.length) return
  const ctx = { small: true, inFrac: true, blink: false }
  const marksLit = hasAnyMark(view.marks)
  const startY = marksLit ? 9 : 3
  const step = marksLit ? 11 : 12

  for (let i = 0; i < items.length; i++) {
    const r = Math.floor(i / 2)
    const c = i % 2
    const x = c === 0 ? 2 : 96
    const maxW = c === 0 ? 92 : W - 96 - 1
    const ry = startY + r * step
    const box = layoutRow(items[i], ctx)
    // Align normal text baseline across rows while keeping exponents inside the row slot
    const yDraw = Math.max(ry, ry + 5 - box.axis)
    fb.withClip(x, ry, x + maxW, Math.min(H, ry + step), () => {
      box.draw(fb, x, yDraw, 1)
    })
  }
}

let offCanvas = null

function getOffCanvas(canvas, w, h) {
  if (!offCanvas) {
    const doc = (canvas && canvas.ownerDocument) || (typeof document !== 'undefined' ? document : null)
    if (doc && typeof doc.createElement === 'function') {
      offCanvas = doc.createElement('canvas')
    } else if (typeof OffscreenCanvas !== 'undefined') {
      offCanvas = new OffscreenCanvas(w, h)
    }
  }
  if (offCanvas && (offCanvas.width !== w || offCanvas.height !== h)) {
    offCanvas.width = w
    offCanvas.height = h
  }
  return offCanvas
}

// Paint any calculator view onto a <canvas>, scaled to fill its full width crisply
export function paint(canvas, view, opts) {
  if (!canvas || typeof canvas.getContext !== 'function') return
  const blink = !opts || opts.blink !== false
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return

  const dpr = Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
  const cw = canvas.clientWidth
  const ch = canvas.clientHeight
  const pw = Math.max(1, cw > 0 ? Math.round(cw * dpr) : (canvas.width || W * 3))
  const ph = Math.max(1, ch > 0 ? Math.round(ch * dpr) : (canvas.height || H * 3))

  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw
    canvas.height = ph
  }

  // Grey-green LCD glass background
  ctx2d.fillStyle = '#9ca996'
  ctx2d.fillRect(0, 0, pw, ph)

  const scale = Math.min(pw / W, ph / H)
  const intScale = Math.round(scale)
  const whole = intScale >= 1 && Math.abs(scale - intScale) < 1e-6
  const destW = whole ? W * intScale : Math.min(pw, Math.round(W * scale))
  const destH = whole ? H * intScale : Math.min(ph, Math.round(H * scale))
  const ox = Math.floor((pw - destW) / 2)
  const oy = Math.floor((ph - destH) / 2)

  // Draw on a 192k x 63k hidden canvas and copy onto the visible canvas at full width
  const k = Math.max(2, Math.ceil(destW / W))
  const gap = whole && k >= 4 ? 1 : 0
  const dot = k - gap
  const ow = W * k
  const oh = H * k

  const hidden = getOffCanvas(canvas, ow, oh)
  if (!hidden) return
  const hctx = hidden.getContext('2d')
  if (!hctx) return

  hctx.fillStyle = '#9ca996'
  hctx.fillRect(0, 0, ow, oh)

  // Subtle unlit dot matrix texture only when whole-pixel hair gaps are visible
  if (gap > 0) {
    hctx.fillStyle = '#93a18d'
    for (let y = 0; y < H; y++) {
      const dy = y * k
      for (let x = 0; x < W; x++) {
        hctx.fillRect(x * k, dy, dot, dot)
      }
    }
  }

  if (view && view.on !== false && view.kind !== 'off') {
    const fb = makeFb()
    drawMarks(fb, view.marks)

    switch (view.kind) {
      case 'calc':
        renderCalc(fb, view, blink)
        break
      case 'icons':
        renderIcons(fb, view)
        break
      case 'list':
        renderList(fb, view)
        break
      case 'grid':
        renderGrid(fb, view, blink)
        break
      case 'lines':
        renderLines(fb, view, blink)
        break
      case 'recall':
        renderRecall(fb, view)
        break
      default:
        break
    }

    // Draw lit dots in high-contrast dark LCD ink
    hctx.fillStyle = '#172019'
    const buf = fb.buf
    for (let y = 0; y < H; y++) {
      const rowOff = y * W
      const dy = y * k
      for (let x = 0; x < W; x++) {
        if (buf[rowOff + x]) {
          hctx.fillRect(x * k, dy, dot, dot)
        }
      }
    }
  }

  ctx2d.imageSmoothingEnabled = !whole
  if (!whole) ctx2d.imageSmoothingQuality = 'high'
  ctx2d.drawImage(hidden, 0, 0, ow, oh, ox, oy, destW, destH)
}
