// Contact sheet: node sheet.cjs <buddy.js> <out.png> [--frames 0,10,20 | --every 20] [--scale 3] [--cols 4] [--bg light|dark]
// Every cell carries its frame number. The solid block at the bottom is the surface the buddy stands on.
const fs = require('node:fs')
const { load, png, rgb } = require('./lib.cjs')
const [file, out, ...rest] = process.argv.slice(2)
if (!file || !out) { console.error('Usage: node sheet.cjs <buddy.js> <out.png> [--frames 0,10,20 | --every 20] [--scale 3] [--cols 4] [--bg light|dark]'); process.exit(2) }
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1] }
const b = load(file), k = +opt('scale', 3), cols = +opt('cols', 4), light = opt('bg', 'light') === 'light'
const every = +opt('every', Math.ceil(b.TL / 12))
const frames = opt('frames') ? opt('frames').split(',').map(Number) : Array.from({ length: Math.ceil(b.TL / every) }, (_, i) => i * every)
const page = light ? [247, 246, 243] : [24, 24, 24], card = light ? [255, 255, 255] : [46, 46, 46], ink = light ? [120, 120, 120] : [170, 170, 170]
const DIGIT = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']
const cw = b.W * k + 4, ch = b.H * k + 4, w = cw * Math.min(cols, frames.length), h = ch * Math.ceil(frames.length / cols), px = new Uint8Array(w * h * 4)
const set = (x, y, c) => px.set([...c, 255], (y * w + x) * 4)
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, ink)
const colours = Object.fromEntries(Object.entries(b.PAL).filter(([, v]) => v).map(([c, v]) => [c, rgb(v)]))
frames.forEach((f, n) => {
  const d = b.render(f), ox = n % cols * cw + 2, oy = Math.floor(n / cols) * ch + 2
  for (let y = 0; y < b.H * k; y++) for (let x = 0; x < b.W * k; x++) {
    const gy = y / k | 0
    set(ox + x, oy + y, colours[d[gy * b.W + (x / k | 0)]] || (gy >= b.GY ? card : page))
  }
  ;[...String(f)].forEach((c, i) => [...DIGIT[+c]].forEach((on, j) => {
    if (on === '1') for (let a = 0; a < 4; a++) set(ox + 4 + i * 8 + j % 3 * 2 + a % 2, oy + 4 + (j / 3 | 0) * 2 + (a >> 1), ink)
  }))
})
fs.writeFileSync(out, png(w, h, px)); console.log(`${out}  ${w}x${h}  frames ${frames.join(',')}`)
