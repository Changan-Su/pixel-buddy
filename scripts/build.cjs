// Writes the deliverables: node build.cjs <buddy.js> <out dir> [--title "Name"] [--lang zh]
// index.html (single file, preview page), buddy.gif (transparent), still.png, engine.js and buddy.js (for your own page)
const fs = require('node:fs'), path = require('node:path')
const { load, gif, png } = require('./lib.cjs')
const { rgba } = require('../assets/engine.js')
const [file, dir, ...rest] = process.argv.slice(2)
if (!file || !dir) { console.error('Usage: node build.cjs <buddy.js> <out dir> [--title "Name"] [--lang zh]'); process.exit(2) }
const opt = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1] }
const b = load(file), read = f => fs.readFileSync(f, 'utf8'), assets = path.join(__dirname, '../assets')
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
fs.mkdirSync(dir, { recursive: true })
const animated = gif(b), still = png(b.W, b.H, rgba(b, b.STILL))
const fill = {
  TITLE: esc(opt('title', 'Pixel Buddy')), LANG: esc(opt('lang', 'zh')),
  ENGINE: read(path.join(assets, 'engine.js')).replace(/<\/script/gi, '<\\/script'),
  BUDDY: read(file).replace(/<\/script/gi, '<\\/script')
}
const html = read(path.join(assets, 'page.html')).replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k])
for (const [name, data] of [['index.html', html], ['buddy.gif', animated], ['still.png', still], ['engine.js', read(path.join(assets, 'engine.js'))], ['buddy.js', read(file)]]) {
  fs.writeFileSync(path.join(dir, name), data); console.log(`${path.join(dir, name)}  ${(Buffer.byteLength(data) / 1024).toFixed(0)} KB`)
}
