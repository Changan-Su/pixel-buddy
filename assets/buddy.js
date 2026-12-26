// Example buddy: a child in a frog raincoat waters a seed until it blooms.
// Copy this file and replace the character, the prop and the story. Keep the exported fields.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./engine.js'))
  else root.Buddy = factory(root.PixelBuddy)
})(typeof self !== 'undefined' ? self : this, function ({ canvas, sprite, track, seg, ease, bell, lerp, mod }) {
  // ---------- canvas ----------
  const W = 96, H = 64
  const GY = 56          // first row below the feet; the page aligns this row with the edge the buddy stands on
  const TL = 240, MS = 80 // 240 frames x 80 ms = 19.2 s per loop
  const REST = [80, 180] // idle part, must loop on its own; hold(true) keeps the buddy here
  const STILL = 100      // the one frame shown when motion is reduced
  const PAL = {
    '.': null, o: '#2f3a3a',
    g: '#7cc46a', G: '#5aa354', l: '#a8e08c', // raincoat: base, shade, light
    s: '#fde3cf', p: '#f3a797', h: '#6b4a3a', e: '#2b2626', W: '#ffffff',
    b: '#f2c14b', B: '#d69a35',               // boots, buttons
    c: '#5b8fc9', C: '#41699b', w: '#9fd4f5', // watering can, water
    m: '#8a6248', M: '#6d4b38',               // soil
    y: '#ffd866', Y: '#f3a93c', k: '#8b5a34'  // flower
  }
  const Layer = canvas(W, H)

  // ---------- sprites (no outline here, outline() adds it) ----------
  const HEAD = sprite(`
    ..gggg........gggg..
    .gWWWgg......gWWWgg.
    .gWeWgg......gWeWgg.
    .ggggggggggggggggGG.
    ggllggggggggggggggGG
    glgggggggggggggggGGG
    gggggGGGGGGGGGGgggGG
    ggggGhhhhhhhhhhGggGG
    ggggGhhhhhhhhhhGggGG
    ggggGhhshhhhshhGggGG
    ggggGhsssssssshGggGG
    ggggGssssssssssGggGG
    ggggGssssssssssGggGG
    ggggGssssssssssGggGG
    .gggGssssssssssGgGG.
    ..gggGssssssssGgGG..
    ....gggGGGGGGggG....`)
  const BODY = sprite(`
    .....ggggggg....
    ....gggggggGG...
    ...ggggbggggGG..
    ...ggggggggggG..
    ..gggggbgggggGG.
    ..ggggggggggggG.
    .ggggggbgggggGGG
    .GGGGGGGGGGGGGG.`)
  const CAN = sprite(`
    ..CC........
    .C..C.....cc
    C.cccccc.cc.
    C.ccccccCc..
    C.ccccccC...
    .CccccccC...
    ..CCCCCC....`)
  const CAN_POUR = sprite(`
    ..CCC.......
    .C.ccc......
    .Cccccc.....
    ..ccccccc...
    ...cccccCc..
    ....cccC.cc.
    .....CC...cc
    ..........c.`)

  // ---------- parts ----------
  const X0 = 20, X1 = 34, SEED = 69

  function eyes(L, x, y, mode) {
    for (const ex of [x, x + 6]) {
      if (mode === 'happy') { L.dot(ex - 1, y + 2, 'e'); L.rect(ex, y + 1, 2, 1, 'e'); L.dot(ex + 2, y + 2, 'e') }
      else if (mode === 'blink') L.rect(ex, y + 2, 2, 1, 'e')
      else L.rect(ex, y, 2, 4, 'e')
    }
  }

  /** p: { x, step, look, eye, hop, hand:[x,y], pour, wave } — hand is relative to the point between the feet. */
  function child(L, p) {
    const cx = Math.round(p.x), base = GY - 1 - Math.round(p.hop) // the outline under the soles takes row GY - 1
    const bob = p.step != null && p.step % 2 ? 1 : 0
    const lift = p.step == null ? 0 : [1, 0, -1, 0][mod(p.step, 4)]
    const top = base - 27 - bob
    const l = new Layer()
    for (const side of [-1, 1]) { // boots, one lifted while walking
      const up = lift === side ? 2 : 0
      l.rect(cx + (side < 0 ? -5 : 1), base - 4 - up, 4, 3, 'b')
      l.rect(cx + (side < 0 ? -5 : 1), base - 1 - up, 5, 1, 'B')
    }
    l.sprite(BODY, cx - 8, top + 15)
    l.sprite(HEAD, cx - 10, top)
    eyes(l, cx - 4 + p.look, top + 11, p.eye)
    l.rect(cx - 5, top + 15, 2, 1, 'p'); l.rect(cx + 3, top + 15, 2, 1, 'p')
    L.add(l.outline('o'))

    const a = new Layer(), hx = cx + p.hand[0], hy = base - bob + p.hand[1]
    if (p.can) {
      const can = new Layer()
      can.sprite(p.pour ? CAN_POUR : CAN, hx - 1, hy - 3)
      L.add(can.outline('o'))
    }
    a.line(cx + 5, top + 19, hx, hy, 3, u => u > .75 ? 's' : u > .55 ? 'G' : 'g')
    L.add(a.outline('o'))
  }

  function flower(L, grow, bloom, sway) {
    if (grow <= 0) return
    const l = new Layer(), h = Math.round(grow * 27), at = j => Math.round(sway * (j / 27) ** 2)
    for (let j = 0; j <= h; j++) l.rect(SEED + at(j), GY - 1 - j, 2, 1, j % 6 === 5 ? 'g' : 'G')
    for (const [j, side] of [[7, 1], [13, -1]]) if (h > j + 3) {
      const x = SEED + at(j) + (side > 0 ? 2 : -1)
      l.rect(side > 0 ? x : x - 3, GY - 3 - j, 4, 2, 'g'); l.rect(side > 0 ? x + 2 : x - 4, GY - 4 - j, 3, 2, 'l')
    }
    const fx = SEED + .5 + at(h), fy = GY - 3 - h
    if (h < 6) { l.rect(fx - 3, fy + 1, 3, 2, 'l'); l.rect(fx + 1, fy + 1, 3, 2, 'g') }
    else if (bloom <= 0) l.disc(fx, fy, 2, 'l')
    else {
      const r = 6 * bloom
      for (let i = 0; i < 8; i++) l.disc(fx + Math.cos(i * Math.PI / 4) * r, fy + Math.sin(i * Math.PI / 4) * r, 2 * bloom, i % 2 ? 'Y' : 'y')
      l.disc(fx, fy, 4 * bloom, (dx, dy) => (dx + dy) % 3 ? 'k' : 'm')
    }
    L.add(l.outline('o'), 0, 0, GY)
  }

  function sparkle(L, x, y, u) {
    if (u <= 0 || u >= 1) return
    const r = Math.round(Math.sin(u * Math.PI) * 3)
    for (let i = 0; i <= r; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) L.dot(x + a, y + b, i ? 'y' : 'W')
  }

  // ---------- story: where everything is at frame f ----------
  const HAND = [ // frame, hand x, hand y
    [0, 9, -7], [16, 9, -7], [22, 13, -17], [60, 13, -17], [68, 9, -7],
    [182, 9, -7], [240, 9, -7]
  ]
  function pose(f) {
    const p = { x: X0, step: null, look: 1, eye: 'open', hop: 0, hand: track(HAND, f), can: true, pour: f >= 23 && f < 60 }
    if (f < 16) { p.x = lerp(X0, X1, f / 16); p.step = Math.floor(f / 2) }
    else if (f < 200) p.x = X1
    else if (f < 216) { p.x = lerp(X1, X0, (f - 200) / 16); p.step = Math.floor((f - 200) / 2); p.look = -1 }
    if (f >= 68 && f < 80) { p.eye = 'happy'; p.hop = Math.abs(Math.sin((f - 68) / 12 * Math.PI * 2)) * 3 }
    if (f >= REST[0] && f < REST[1]) {
      const k = mod(f - REST[0], 50)
      if (k === 12 || k === 13 || k === 16 || k === 17) p.eye = 'blink'
      if (k >= 30 && k < 42) p.eye = 'happy'
    }
    if (f === 226 || f === 227) p.eye = 'blink'
    if (p.eye === 'happy') p.look = 0 // the closed arcs are wider than open eyes
    return p
  }

  /** Pure function of f: no clocks, no Math.random. render(TL) equals render(0). */
  function render(f) {
    f = mod(f, TL)
    const L = new Layer(), p = pose(f)
    // Ground, drawn first so that feet and stem stand in front of it. Leave it out when the page edge is the ground.
    for (let x = 4; x < W - 4; x++) {
      const edge = Math.min(x - 4, W - 5 - x)
      if (edge < 10 && (x * 7 + 3) % 10 > edge) continue
      L.dot(x, GY, 'G'); if ((x * 5) % 11 < 4) L.dot(x, GY - 1, 'g'); if ((x * 3) % 7 < 3) L.dot(x, GY + 1, 'G')
    }
    L.rect(SEED - 5, GY - 1, 12, 2, 'm'); L.rect(SEED - 3, GY - 2, 8, 1, 'm'); L.rect(SEED - 4, GY + 1, 10, 1, 'M')

    const grow = ease(seg(f, 32, 64)) * (1 - ease(seg(f, 184, 200)))
    const bloom = ease(seg(f, 60, 70)) * (1 - seg(f, 182, 188))
    const sway = f >= 64 && f < 184 ? Math.sin((f - REST[0]) / 50 * Math.PI * 2) * 2.4 : 0
    flower(L, grow, bloom, sway)
    child(L, p)

    if (f >= 24 && f < 62) for (let i = 0; i < 9; i++) { // water
      const u = mod(i / 9 + f * .13, 1), born = f - u / .13
      if (born < 24 || born > 59) continue
      L.rect(lerp(X1 + 25, SEED + 1, u), lerp(GY - 14, GY - 2, u * u), 1, 2, i % 3 ? 'w' : 'W')
    }
    for (const [x, y, a] of [[58, 18, 65], [82, 22, 68], [79, 10, 71]]) sparkle(L, x, y, seg(f, a, a + 9))
    if (f >= 182 && f < 206) for (let i = 0; i < 8; i++) { // petals leave with the wind
      const u = seg(f, 182 + i % 3, 198 + i)
      if (u > 0 && u < 1) L.rect(SEED + Math.cos(i * .8) * 6 + u * (6 + i), GY - 30 + Math.sin(i * .8) * 6 + u * u * 22 + Math.sin(u * 9 + i) * 2, 2, u < .7 ? 2 : 1, i % 2 ? 'Y' : 'y')
    }
    return L.d
  }
  return { W, H, GY, TL, MS, REST, STILL, PAL, render }
})
