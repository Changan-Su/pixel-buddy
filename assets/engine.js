// Pixel Buddy engine: an indexed-colour canvas, timing helpers and a player. No dependencies.
// Works as a browser script (window.PixelBuddy) and in Node (require).
(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.PixelBuddy = api
})(typeof self !== 'undefined' ? self : this, function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
  const lerp = (a, b, u) => a + (b - a) * u
  const mod = (a, b) => ((a % b) + b) % b
  /** Progress from 0 to 1 while f runs from a to b; clamped outside. */
  const seg = (f, a, b) => clamp((f - a) / (b - a))
  /** Slow in, slow out. */
  const ease = u => u * u * (3 - 2 * u)
  /** Rises from 0 to 1 and back to 0 between frames a and b. */
  const bell = (f, a, b) => Math.sin(seg(f, a, b) * Math.PI)
  /** Interpolates rows of [frame, value, value, ...]; returns the values at frame f. */
  function track(rows, f) {
    let i = 0
    while (i < rows.length - 2 && f >= rows[i + 1][0]) i++
    const a = rows[i], b = rows[i + 1], u = ease(seg(f, a[0], b[0]))
    return a.slice(1).map((v, j) => lerp(v, b[j + 1], u))
  }
  /** Turns a template string into sprite rows. '.' is transparent; every row must be equally wide. */
  function sprite(text) {
    const rows = text.replace(/^\n+|\s+$/g, '').split('\n').map(r => r.trim())
    rows.forEach((r, i) => {
      if (r.length !== rows[0].length) throw new Error(`Sprite row ${i} is ${r.length} wide, expected ${rows[0].length}: ${r}`)
    })
    return rows
  }

  /** Creates the Layer class for one canvas size. Pixels are palette keys; '.' is transparent. */
  function canvas(W, H) {
    return class Layer {
      constructor() { this.d = new Array(W * H).fill('.') }
      get(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? this.d[y * W + x] : '.' }
      dot(x, y, c) {
        x = Math.round(x); y = Math.round(y)
        if (c !== '.' && x >= 0 && y >= 0 && x < W && y < H) this.d[y * W + x] = c
      }
      rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c) }
      /** shift(row, col) moves single pixels sideways: use it for hems and hair in the wind. */
      sprite(rows, x, y, { flip = false, shift } = {}) {
        rows.forEach((row, j) => [...row].forEach((c, i) => {
          this.dot(x + (flip ? row.length - 1 - i : i) + (shift ? shift(j, i) : 0), y + j, c)
        }))
      }
      /** colour may be a palette key or a function (dx, dy) => key, for shading. */
      disc(cx, cy, r, colour) {
        for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
          for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
            const dx = x - cx, dy = y - cy
            if (dx * dx + dy * dy <= r * r + r * .6) this.dot(x, y, typeof colour === 'function' ? colour(dx, dy) : colour)
          }
        }
      }
      line(x0, y0, x1, y1, width, colour) {
        const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1
        const o = (width - 1) / 2
        for (let i = 0; i <= n; i++) {
          this.rect(Math.round(lerp(x0, x1, i / n) - o), Math.round(lerp(y0, y1, i / n) - o), width, width,
            typeof colour === 'function' ? colour(i / n) : colour)
        }
      }
      /** Adds a one-pixel outline around everything drawn on this layer so far. */
      outline(c) {
        const s = new Layer(); s.d = this.d.slice()
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (s.get(x, y) === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => s.get(x + i, y + j) !== '.')) this.dot(x, y, c)
        }
        return this
      }
      /** Draws another layer on top. below: first row to drop, so things can sink into the ground. */
      add(layer, dx = 0, dy = 0, below = H) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (y + dy < below) this.dot(x + dx, y + dy, layer.d[y * W + x])
        }
        return this
      }
    }
  }

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  function rgba(buddy, frame, opt) {
    const out = new Uint8ClampedArray(buddy.W * buddy.H * 4), colours = {}
    for (const k in buddy.PAL) if (buddy.PAL[k]) colours[k] = rgb(buddy.PAL[k])
    buddy.render(frame, opt).forEach((k, i) => { if (colours[k]) out.set([...colours[k], 255], i * 4) })
    return out
  }

  /**
   * Plays a buddy inside element. Returns { seek, hold, pause, play, destroy, frame }.
   * hold(true) keeps the buddy inside its REST range, for example while the user is typing.
   * With "reduce motion" switched on it shows the STILL frame. scale must be a whole number.
   */
  function mount(element, buddy, { scale = 1, ms = buddy.MS || 80, label = '' } = {}) {
    const c = document.createElement('canvas')
    c.width = buddy.W; c.height = buddy.H
    c.style.cssText = `display:block;width:${buddy.W * scale}px;height:${buddy.H * scale}px;image-rendering:pixelated;pointer-events:none`
    if (label) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', label) } else c.setAttribute('aria-hidden', 'true')
    element.append(c)
    const g = c.getContext('2d'), quiet = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, last = 0, held = false, running = true, raf = 0
    const draw = () => g.putImageData(new ImageData(rgba(buddy, quiet.matches ? buddy.STILL : frame), buddy.W, buddy.H), 0, 0)
    function tick(now) {
      raf = requestAnimationFrame(tick)
      if (!last || now - last > 1000) last = now // first frame, or the tab was in the background
      let moved = false
      while (now - last >= ms) {
        last += ms
        if (!running || quiet.matches) continue
        frame = mod(frame + 1, buddy.TL)
        if (held && buddy.REST && frame === buddy.REST[1]) frame = buddy.REST[0]
        moved = true
      }
      if (moved) draw()
    }
    quiet.addEventListener('change', draw)
    draw(); raf = requestAnimationFrame(tick)
    return {
      get frame() { return frame },
      seek(f) { frame = mod(Math.round(f), buddy.TL); draw() },
      hold(on) { held = !!on },
      play() { running = true }, pause() { running = false },
      destroy() { cancelAnimationFrame(raf); quiet.removeEventListener('change', draw); c.remove() }
    }
  }
  return { clamp, lerp, mod, seg, ease, bell, track, sprite, canvas, rgba, mount }
})
