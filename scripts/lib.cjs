// Shared by the scripts: load a buddy, encode PNG and GIF. Node 18+, no packages.
const path = require('node:path')
const zlib = require('node:zlib')

exports.load = file => {
  const b = require(path.resolve(file))
  for (const k of ['W', 'H', 'GY', 'TL', 'STILL', 'PAL', 'render']) if (b[k] == null) throw new Error(`${file} does not export ${k}`)
  return b
}
exports.rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 })
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0 }
/** data is RGBA, 4 bytes per pixel. */
exports.png = (w, h, data) => {
  const raw = Buffer.alloc((w * 4 + 1) * h)
  for (let y = 0; y < h; y++) Buffer.from(data.buffer, data.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
  const chunk = (type, body) => {
    const out = Buffer.alloc(body.length + 12)
    out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8)
    out.writeUInt32BE(crc(out.subarray(4, 8 + body.length)), 8 + body.length)
    return out
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

function lzw(pixels, bits) {
  const out = [], clear = 1 << bits, end = clear + 1
  let size = bits + 1, next = end + 1, dict = new Map(), acc = 0, n = 0
  const emit = code => { acc |= code << n; n += size; while (n >= 8) { out.push(acc & 255); acc >>>= 8; n -= 8 } }
  emit(clear)
  let cur = pixels[0]
  for (let i = 1; i < pixels.length; i++) {
    const key = cur * 4096 + pixels[i]
    if (dict.has(key)) { cur = dict.get(key); continue }
    emit(cur)
    if (next < 4096) { dict.set(key, next); if (next++ === 1 << size && size < 12) size++ }
    else { emit(clear); dict = new Map(); size = bits + 1; next = end + 1 }
    cur = pixels[i]
  }
  emit(cur); emit(end); if (n) out.push(acc & 255)
  return out
}
/** Transparent looping GIF. step: keep every n-th frame. */
exports.gif = (buddy, { step = 1, scale = 1 } = {}) => {
  const keys = Object.keys(buddy.PAL).filter(k => buddy.PAL[k]), index = Object.fromEntries(keys.map((k, i) => [k, i + 1]))
  const bits = Math.max(2, Math.ceil(Math.log2(keys.length + 1))), W = buddy.W * scale, H = buddy.H * scale
  if (bits > 8) throw new Error('A GIF holds at most 255 colours')
  const u16 = v => [v & 255, v >> 8], parts = []
  parts.push(Buffer.from('GIF89a'), Buffer.from([...u16(W), ...u16(H), 0x80 | bits - 1, 0, 0]))
  const table = Buffer.alloc(3 << bits); keys.forEach((k, i) => table.set(exports.rgb(buddy.PAL[k]), (i + 1) * 3)); parts.push(table)
  parts.push(Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0]))
  let due = 0, spent = 0
  for (let f = 0; f < buddy.TL; f += step) {
    due += Math.min(step, buddy.TL - f) * (buddy.MS || 80) / 10
    const delay = Math.round(due - spent); spent += delay
    const d = buddy.render(f), px = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px[y * W + x] = index[d[(y / scale | 0) * buddy.W + (x / scale | 0)]] || 0
    const body = lzw(px, bits)
    parts.push(Buffer.from([0x21, 0xf9, 4, 2 << 2 | 1, ...u16(delay), 0, 0, 0x2c, 0, 0, 0, 0, ...u16(W), ...u16(H), 0, bits]))
    for (let i = 0; i < body.length; i += 255) { const s = body.slice(i, i + 255); parts.push(Buffer.from([s.length, ...s])) }
    parts.push(Buffer.from([0]))
  }
  parts.push(Buffer.from([0x3b]))
  return Buffer.concat(parts)
}
