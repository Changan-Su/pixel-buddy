// A fat orange cat in a chef hat fries an egg on the top edge of an input box.
//   0-6    waits by the hot pan
//   6-34   squats, hops; the hat flies up, the egg kept under it drops into the paw, the hat lands again
//   34-50  taps the egg on the rim of the pan, twice, and lifts it
//   50-72  opens it: yolk and white fall into the pan; the shells are flicked away behind the box
//   72-88  the white spreads and its edge browns
//   88-192 rest: sunny-side-up egg sizzles; tail, steam, blinks, one shake of the pan (loops on its own)
//   192-226 flips the egg in the air and catches it, holds
//   226-250 tosses it into the open mouth
//   250-288 chews, is delighted, back to waiting
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('../assets/engine.js'))
  else root.Buddy = factory(root.PixelBuddy)
})(typeof self !== 'undefined' ? self : this, function ({ canvas, sprite, track, seg, ease, bell, lerp, mod }) {
  const W = 96, H = 64
  const GY = 60            // first row below the feet = the top edge of the input box; nothing is drawn below it
  const TL = 288, MS = 80  // 23 s
  const REST = [88, 192]   // 104 frames: every idle motion has a period that divides 104
  const STILL = 118
  const PAL = {
    '.': null, o: '#4a2d26',
    a: '#f6a245', A: '#dc7f2e', S: '#c4621f', // fur: base, shade, stripes
    c: '#ffeccf', C: '#eccfa6',               // belly, muzzle, paws
    p: '#f08d7d', e: '#2b1f1f', m: '#a63d3d', // blush and nose, eyes, open mouth
    W: '#ffffff', w: '#cfd8e2',               // hat, egg white
    r: '#e0524d', R: '#b83a3c',               // neckerchief
    y: '#ffc832', Y: '#ee9a1d', b: '#d9a05a', // yolk, browned edge
    q: '#f8dcc0', Q: '#dcb48c',               // egg shell
    k: '#3d444f', K: '#68727f', n: '#96613d', // pan, inside, handle
    t: '#5fb0a8', T: '#418a84',               // stove
    f: '#58b7f5', F: '#d8f3ff', v: '#a9b7c4'  // gas flame, steam
  }
  const Layer = canvas(W, H)

  // ---------- sprites: left halves, mirrored; the right rim gets the shade colour ----------
  const both = (rows, rim) => rows.map(r => {
    const s = [...r + [...r].reverse().join('')], end = s.length - [...s].reverse().findIndex(c => c !== '.')
    for (let i = end - rim; i < end; i++) if (s[i] === 'a') s[i] = 'A'
    return s.join('')
  })
  const HEAD = both(sprite(`
    ..aa.........
    .aaaa........
    .apaaa.......
    .appaaaaaaaaa
    .aaaaaaaaaaaS
    aaaaaaaaaSaaS
    aaaaaaaaaSaaS
    aaaaaaaaaaaaa
    SSSaaaaaaaaaa
    aaaaaaaaaaacc
    SSaaaaaaacccc
    aaaaaaaaccccc
    .aaaaaaaccccc
    ..aaaaaaacccc
    ....aaaaaaccc`), 2)
  const BODY = both(sprite(`
    ....aaaaaaaaaa
    ...aaaaaaaaaaa
    ..aaaaaaaacccc
    .aaaaaaaaccccc
    .SSSaaaacccccc
    aaaaaaaacccccc
    aaaaaaaccccccc
    SSSaaaaccccccc
    aaaaaaaccccccc
    aaaaaaaacccccc
    .aaaaaaacccccc
    ..aaaaaaaccccc`), 3)
  const HAT = sprite(`
    ...WWWW..WWWWW....
    .WWWWWWWWWWWWWWw..
    WWWWWWWWWWWWWWWWw.
    WWWWWWWWWWWWWWWWww
    WWWWWWWWWWWWWWWWww
    .WWwWWWwWWWwWWWww.
    ..WwWWWwWWWwWWww..
    ..WWWWWWWWWWWWww..
    ..wwwwwwwwwwwwww..
    ..WWWWWWWWWWWWww..`)
  const EGG = sprite(`
    ..qq..
    .qqqq.
    qqqqqQ
    qqqqqQ
    qqqqQQ
    .qQQQ.`)
  const SHELL = sprite(`
    q.qq.
    qqqqQ
    qqqQQ
    .QQQ.`)

  // ---------- parts ----------
  const CX = 31, PAN = 65 // middle of the cat, middle of the pan

  function ellipse(L, cx, cy, rx, ry, c) {
    for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) {
      if ((x / (rx + .3)) ** 2 + (y / (ry + .3)) ** 2 <= 1) L.dot(cx + x, cy + y, c)
    }
  }

  function tail(L, cx, base, sway) {
    const l = new Layer()
    for (let i = 0; i <= 24; i++) {
      const u = i / 24
      l.rect(cx - 13 - Math.sin(u * 2.3) * 9 + sway * u * u, base - 5 - u * 17, 4, 3, i > 20 ? 'c' : i % 8 > 4 ? 'S' : 'a')
    }
    L.add(l.outline('o'))
  }

  /** p: { x, lift, base, squash, eye, mouth, look, up, hat }. hat = rows above the head. */
  function cat(L, p) {
    const base = p.base, s = p.squash, cx = p.x, l = new Layer()
    for (const x of [-10, 3]) l.rect(cx + x, base - 3 - (p.lift === x ? 1 : 0), 8, 3, 'c')
    for (const x of [-8, -6, 5, 7]) l.dot(cx + x, base - 1, 'C')
    l.sprite(BODY, cx - 14, base - 14 + s)
    const top = base - 27 + s * 2
    l.sprite(HEAD, cx - 13, top)
    L.add(l.outline('o'))
    // neckerchief
    const n = new Layer()
    n.rect(cx - 8, top + 14, 17, 2, 'r'); n.rect(cx - 8, top + 15, 17, 1, 'R'); n.rect(cx - 1, top + 16, 5, 2, 'r'); n.rect(cx, top + 18, 3, 1, 'R')
    L.add(n)
    // face, turned towards the pan
    const x = cx + p.look, y = top + 6 - p.up
    for (const ex of [x - 6, x + 5]) {
      if (p.eye === 'happy') { L.dot(ex - 1, y + 2, 'e'); L.rect(ex, y + 1, 2, 1, 'e'); L.dot(ex + 2, y + 2, 'e') }
      else if (p.eye === 'blink') L.rect(ex - 1, y + 2, 3, 1, 'e')
      else { L.rect(ex, y, 2, 4, 'e'); L.dot(ex, y, 'W') }
    }
    L.rect(x - 9, y + 5, 3, 2, 'p'); L.rect(x + 7, y + 5, 3, 2, 'p')
    if (p.mouth === 'open') { L.rect(x - 2, y + 4, 5, 4, 'm'); L.rect(x - 1, y + 3, 3, 1, 'm'); L.rect(x - 1, y + 7, 3, 1, 'p') }
    else {
      L.rect(x, y + 3, 2, 1, 'p')
      if (p.mouth === 'chew') L.rect(x - 1, y + 5, 4, 2, 'm')
      else { L.dot(x - 2, y + 4, 'o'); L.dot(x + 3, y + 4, 'o'); L.rect(x, y + 4, 2, 1, 'o'); L.dot(x - 1, y + 5, 'o'); L.dot(x + 2, y + 5, 'o') }
    }
    return top
  }

  function arm(L, x0, y0, x1, y1) {
    const l = new Layer()
    l.line(x0, y0, x1, y1, 4, 'a'); l.rect(x1 - 2, y1 - 2, 4, 4, 'c')
    L.add(l.outline('o'))
  }

  function stove(L, f) {
    const l = new Layer()
    l.rect(PAN - 9, GY - 8, 19, 7, 't'); l.rect(PAN - 9, GY - 3, 19, 2, 'T')
    l.rect(PAN - 8, GY - 9, 17, 1, 'K')
    l.rect(PAN - 1, GY - 7, 3, 3, 'W'); l.dot(PAN, GY - 7, 'r')
    L.add(l.outline('o'), 0, 0, GY)
    for (let i = 0; i < 5; i++) { // flames, two shapes that swap every 4 frames
      const h = (i + (f >> 2)) % 2 ? 3 : 2
      L.rect(PAN - 7 + i * 3, GY - 9 - h, 2, h, 'f'); L.dot(PAN - 7 + i * 3, GY - 10, 'F')
    }
  }

  function pan(L, x, y) {
    const l = new Layer()
    l.rect(x - 19, y, 9, 2, 'n')
    ellipse(l, x, y + 2, 8, 2, 'k'); ellipse(l, x, y, 11, 3, 'k')
    L.add(l.outline('o')); ellipse(L, x, y, 10, 2, 'K')
  }

  /** The egg in the pan. size 0..1, brown 0..1 */
  function fried(L, x, y, size, brown) {
    if (size <= 0) return
    ellipse(L, x, y, 7 * size + 1, 2, brown > .5 ? 'b' : 'w')
    ellipse(L, x, y - 1, 7 * size, 2, 'W')
    L.rect(x - 2, y - 2, 5, 2, 'y'); L.rect(x - 1, y - 3, 3, 1, 'y'); L.rect(x - 1, y, 3, 1, 'Y'); L.dot(x + 2, y - 1, 'Y'); L.dot(x - 1, y - 2, 'W')
  }
  /** The egg in the air at angle a (0 = yolk on top). */
  function flying(L, x, y, a, size = 1) {
    const l = new Layer(), ux = Math.cos(a), uy = Math.sin(a)
    for (let i = -7 * size; i <= 7 * size; i += .5) if (Math.abs(i) < 4) l.disc(x + ux * i, y + uy * i, 1, 'W'); else l.rect(x + ux * i, y + uy * i, 2, 2, Math.abs(i) > 6 * size ? 'b' : 'W')
    l.disc(x + uy * 2, y - ux * 2, 2 * size, 'y')
    L.add(l.outline('o'))
  }

  function sparkle(L, x, y, u) {
    if (u <= 0 || u >= 1) return
    const r = Math.round(Math.sin(u * Math.PI) * 3)
    for (let i = 0; i <= r; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) L.dot(x + a, y + b, i ? 'y' : 'W')
  }

  // ---------- story ----------
  const PANY = GY - 16
  const panDrop = f => track([ // the pan and the paw on its handle share this
    [0, 0], [192, 0], [198, 2], [202, -4], [208, 0], [215, 0], [217, 2], [221, 0], [226, 0], [230, 2], [234, -4], [240, 0], [288, 0]
  ], f)[0]
  const panShift = f => f >= 148 && f < 164 ? Math.round(Math.sin((f - 148) / 8 * Math.PI * 2) * 1.4) : 0
  const HAND = [ // the paw that is free of the handle: frame, x, y from the middle of the cat at ground level
    [18, 17, -15], [26, 18, -21], [30, 18, -21], [32, 18, -19], [35, 18, -21], [39, 15, -26], [41, 15, -21], [44, 15, -26], [46, 15, -21],
    [50, 21, -24], [59, 21, -24], [62, 18, -24], [65, 22, -24], [68, 21, -23], [75, 17, -15], [288, 17, -15]
  ]
  const WALK = [[0, 0], [33, 0], [38, 7], [65, 7], [71, 0], [288, 0]] // a short step to the pan and back
  const HOP = f => bell(f, 12, 22) * 5
  const HATUP = [[0, 0], [14, 0], [21, 12], [24, 12], [31, 0], [33, 2], [35, 0], [288, 0]]

  function pose(f) {
    const p = { x: CX + Math.round(track(WALK, f)[0]), lift: (f >= 33 && f < 39) || (f >= 65 && f < 72) ? (f >> 1) % 2 ? -10 : 3 : null, base: GY - 1 - Math.round(HOP(f)), squash: 0, eye: 'open', mouth: '', look: 1, up: 0, hat: Math.round(track(HATUP, f)[0]) }
    if ((f >= 8 && f < 12) || f === 22 || f === 23 || f === 31 || f === 32) p.squash = 1
    if (f >= 14 && f < 28) { p.up = 1; p.look = 2 }
    if (f >= 34 && f < 74) p.look = 2
    if (f >= REST[0] && f < REST[1]) {
      const k = mod(f - REST[0], 52)
      if (k === 14 || k === 15 || k === 19 || k === 20) p.eye = 'blink'
      if (f >= 146 && f < 168) p.eye = 'happy'
    }
    if (f >= 202 && f < 216) { p.up = 1; p.look = 2 }
    if (f >= 217 && f < 226) p.eye = 'happy'
    if (f >= 230 && f < 246) { p.up = 1; p.mouth = 'open' }
    if (f >= 246 && f < 270) { p.eye = 'happy'; p.mouth = (f >> 1) % 3 ? 'chew' : ''; if (f % 6 < 2) p.squash = 1 }
    if (f >= 270 && f < 280) p.eye = 'happy'
    return p
  }

  /** Pure function of f. render(TL) equals render(0). */
  function render(f) {
    f = mod(f, TL)
    const L = new Layer(), p = pose(f), cx = p.x
    const wave = Math.sin((f - REST[0]) / 52 * Math.PI * 2) * 2.5 // fits both REST and, by the fade, TL
    const calm = f < REST[0] ? seg(f, 60, REST[0]) : 1 - seg(f, 240, 280)
    tail(L, cx, p.base, wave * calm)
    const px = PAN + panShift(f), py = PANY + Math.round(panDrop(f))
    stove(L, f)
    const top = cat(L, p)

    // egg under the hat, then through the air into the paw
    const hand = track(HAND, Math.max(18, f)), hx = cx + Math.round(hand[0]), hy = GY + Math.round(hand[1])
    if (f >= 14 && f < 29) {
      const u = seg(f, 17, 28), l = new Layer()
      l.sprite(EGG, Math.round(lerp(cx - 3, cx + 15, u)), Math.round(lerp(GY - 34, GY - 28, u) - Math.sin(u * Math.PI) * 7) - (f < 17 ? Math.round(HOP(f)) - 2 : 0))
      L.add(l.outline('o'))
    }
    const hat = new Layer(); hat.sprite(HAT, cx - 9, top - 7 - p.hat); L.add(hat.outline('o'))

    // pan and what is in it
    pan(L, px, py)
    if (f >= 56 && f < 201) fried(L, px, py, ease(seg(f, 55, 66)) * .8 + ease(seg(f, 66, 84)) * .2, seg(f, 74, 86))
    if (f >= 216 && f < 233) fried(L, px, py, 1, 1)
    if (f >= 51 && f < 56) {
      const u = seg(f, 50, 56), x = lerp(hx + 5, PAN, u), y = lerp(hy - 2, PANY - 3, u * u), l = new Layer()
      ellipse(l, x, y, 2 + u, 2, 'W'); l.rect(x - 1, y - 1, 3, 2, 'y'); L.add(l.outline('o'))
    }
    if (f >= 56 && f < 64) for (const s of [-1, 1]) L.dot(PAN + s * (6 + (f - 56)), PANY - 3 - Math.sin((f - 55) / 9 * Math.PI) * 4, 'v')
    // steam, two wisps, period 26
    if (f >= 70 && f < 200) for (const i of [0, 1]) {
      const u = mod(f - REST[0] + i * 13, 26) / 26, bottom = py - 6 - u * 12
      for (let j = 0; j < 6; j++) if (j > (u - .6) * 14 && j < u * 24) L.dot(px - 4 + i * 9 + Math.round(Math.sin(j * .9 + u * 5)), bottom - j, 'v')
    }

    // arms: the far paw rests on the belly, the near one holds the pan handle or the egg
    const b = p.base, hop = f >= 12 && f < 22
    arm(L, cx - 11, b - 12, hop ? cx - 16 : cx - 7, hop ? b - 16 : b - 7)
    if (f >= 29 && f < 50) { const l = new Layer(); const side = ease(seg(f, 33, 38)); l.sprite(EGG, hx - 3 + Math.round(side * 4), hy - 7 + Math.round(side * 3)); L.add(l.outline('o')) }
    if (f >= 50 && f < 63) for (const s of [0, 1]) { const l = new Layer(); l.sprite(SHELL, hx - 5 + s * 7, hy - 5, { flip: !!s }); L.add(l.outline('o')) }
    if (f >= 63 && f < 82) for (const s of [0, 1]) { // shells fall behind the box
      const u = (f - 63 - s) / 14, l = new Layer()
      if (u < 0) continue
      l.sprite(SHELL, lerp(CX + 27, 82 + s * 6, Math.min(1, u)), GY - 29 - Math.sin(Math.min(1, u) * Math.PI) * 8 + u * u * 30); L.add(l.outline('o'), 0, 0, GY)
    }
    if (f >= 18 && f < 75) arm(L, cx + 10, b - 11, hx, hy)
    else arm(L, cx + 10, b - 11, px - 17, py + 1)

    if (f >= 201 && f < 216) { const u = (f - 201) / 15; flying(L, PAN, PANY - 3 - Math.sin(u * Math.PI) * 28, u * Math.PI * 2) }
    if (f >= 233 && f < 246) { const u = (f - 233) / 13; flying(L, lerp(PAN, cx + 2, u), lerp(PANY - 4, top + 11, u) - Math.sin(u * Math.PI) * 24, -u * Math.PI * 1.5, 1 - u * .4) }
    for (const [x, y, a] of [[82, 30, 75], [46, 26, 78], [54, 28, 266], [6, 24, 270]]) sparkle(L, x, y, seg(f, a, a + 9))
    return L.d
  }
  return { W, H, GY, TL, MS, REST, STILL, PAL, render }
})
