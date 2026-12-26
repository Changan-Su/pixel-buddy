// Checks a buddy: node check.cjs <buddy.js>. Exit code 1 when something fails.
// It cannot tell whether the drawing looks right: look at sheet.cjs output for that.
const { load } = require('./lib.cjs')
if (!process.argv[2]) { console.error('Usage: node check.cjs <buddy.js>'); process.exit(2) }
const b = load(process.argv[2]), { W, H, TL, GY } = b
let bad = 0
const ok = (name, pass, note = '') => { if (!pass) bad++; console.log(`${pass ? 'pass' : 'FAIL'}  ${name}${note ? '  ' + note : ''}`) }
const note = text => console.log('look  ' + text)
const frames = Array.from({ length: TL }, (_, f) => b.render(f).slice())
const diff = (p, q) => p.reduce((n, c, i) => n + (c !== q[i]), 0)

ok('canvas size', frames.every(d => d.length === W * H), `${W}x${H}, ${TL} frames, ${(TL * (b.MS || 80) / 1000).toFixed(1)} s`)
const unknown = new Set(frames.flat().filter(c => !(c in b.PAL)))
ok('every colour is in PAL', !unknown.size, [...unknown].join(' '))
ok('valid hex colours', Object.entries(b.PAL).every(([k, v]) => k === '.' ? !v : /^#[0-9a-f]{6}$/i.test(v)))
const again = [TL - 1, 3, TL >> 1, 0, TL >> 2].filter(f => diff(b.render(f), frames[f]))
ok('same frame always draws the same picture', !again.length, again.length ? 'differs at ' + again : '')
ok('frame TL equals frame 0', !diff(b.render(TL), frames[0]))
const steps = frames.map((d, f) => diff(d, frames[(f + 1) % TL])), sorted = [...steps].sort((x, y) => x - y)
const usual = sorted[Math.floor(TL * .95)]
const limit = Math.max(12, Math.min(usual, 40)) // big actions elsewhere must not excuse a jump at a seam
ok('no jump where the loop closes', steps[TL - 1] <= limit, `${steps[TL - 1]} px change, limit ${limit}`)
ok('STILL frame is not empty', frames[b.STILL] && frames[b.STILL].filter(c => c !== '.').length > 50, 'frame ' + b.STILL)
if (b.REST) {
  const [a, z] = b.REST, n = diff(frames[a], frames[z % TL])
  ok('REST loops on its own', a >= 0 && z <= TL && a < z && n <= limit, `frames ${a}-${z}, ${n} px change at its seam, limit ${limit}`)
  if (n) note(`compare frames ${a} and ${z % TL}: anything that is only in one of them pops while the buddy is held in REST`)
}
const touch = (test, name) => { const at = frames.map((d, f) => d.some((c, i) => c !== '.' && test(i % W, i / W | 0)) ? f : -1).filter(f => f >= 0); if (at.length) note(`something touches the ${name} edge in ${at.length} frames, first ${at[0]}: cut off?`) }
touch(x => x === 0, 'left'); touch(x => x === W - 1, 'right'); touch((x, y) => y === 0, 'top')
let still = 0, longest = 0, from = 0
steps.forEach((n, f) => { if (n) still = 0; else if (++still > longest) { longest = still; from = f - still + 1 } })
if (longest > 25) note(`nothing moves for ${longest} frames from ${from}`)
const top = steps.map((n, f) => [n, f]).sort((x, y) => y[0] - x[0]).slice(0, 4)
note(`largest steps (px, frame -> next): ${top.map(([n, f]) => `${n} @${f}`).join(', ')}. Compare these pairs with sheet.cjs`)
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0)
