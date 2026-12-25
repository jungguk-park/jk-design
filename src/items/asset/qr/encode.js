/* QR Code Model 2 encoder, versions 1-10, error correction M (recovers about 15%).
   qr('text') -> square array of booleans, or null when the text does not fit in version 10. */
/* per version: error-correction bytes per block, then [blocks, data bytes] groups */
const SPEC = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const ALIGN = [[], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50]];
const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

/* GF(256) with the 0x11d polynomial */
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 0x11d : x << 1; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
const ecc = (data, n) => {
  let gen = [1];
  for (let i = 0; i < n; i++) { const next = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rem = new Array(n).fill(0);
  for (const b of data) { const f = b ^ rem.shift(); rem.push(0); for (let i = 0; i < n; i++) rem[i] ^= mul(gen[i + 1], f); }
  return rem;
};

const segment = (text) => {
  const bits = [], put = (v, n) => { while (n--) bits.push((v >>> n) & 1); };
  if (/^\d+$/.test(text)) {
    for (let i = 0; i < text.length; i += 3) { const s = text.slice(i, i + 3); put(+s, s.length * 3 + 1); }
    return { mode: 1, count: text.length, len: [10, 12], bits };
  }
  if ([...text].every((c) => ALNUM.includes(c))) {
    for (let i = 0; i < text.length; i += 2) { const a = ALNUM.indexOf(text[i]); if (i + 1 < text.length) put(a * 45 + ALNUM.indexOf(text[i + 1]), 11); else put(a, 6); }
    return { mode: 2, count: text.length, len: [9, 11], bits };
  }
  const bytes = new TextEncoder().encode(text);
  bytes.forEach((b) => put(b, 8));
  return { mode: 4, count: bytes.length, len: [8, 16], bits };
};

const groups = (v) => { const [, ...g] = SPEC[v], out = []; for (let i = 0; i < g.length; i += 2) for (let k = 0; k < g[i]; k++) out.push(g[i + 1]); return out; };

export function qr(text) {
  const seg = segment(text);
  let v = 0, lenBits, sizes, capacity;
  for (; ; v++) {
    if (v > 9) return null;
    sizes = groups(v); capacity = sizes.reduce((a, b) => a + b) * 8; lenBits = seg.len[v < 9 ? 0 : 1];
    if (seg.count < 2 ** lenBits && 4 + lenBits + seg.bits.length <= capacity) break;
  }
  /* data bytes: mode, length, payload, terminator, padding */
  const bits = [], put = (n, k) => { while (k--) bits.push((n >>> k) & 1); };
  put(seg.mode, 4); put(seg.count, lenBits); for (const b of seg.bits) bits.push(b);
  put(0, Math.min(4, capacity - bits.length)); while (bits.length % 8) bits.push(0);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const bytes = []; for (let i = 0; i < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  /* blocks, then interleave */
  let at = 0; const blocks = sizes.map((n) => bytes.slice(at, (at += n))), checks = blocks.map((b) => ecc(b, SPEC[v][0])), stream = [];
  for (let i = 0; i < Math.max(...sizes); i++) for (const b of blocks) if (i < b.length) stream.push(b[i]);
  for (let i = 0; i < SPEC[v][0]; i++) for (const c of checks) stream.push(c[i]);

  /* fixed patterns */
  const N = 21 + v * 4, M = Array.from({ length: N }, () => new Array(N).fill(false)), fixed = M.map((r) => r.slice());
  const set = (x, y, on) => { if (x < 0 || y < 0 || x >= N || y >= N) return; M[y][x] = on; fixed[y][x] = true; };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  const pos = v ? [6, ...ALIGN[v]] : [], last = pos.at(-1);
  for (const cx of pos) for (const cy of pos) { if ((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6)) continue; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  if (v >= 6) { let r = v + 1; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const info = ((v + 1) << 12) | r; for (let i = 0; i < 18; i++) { const on = !!((info >>> i) & 1), a = N - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, on); set(b, a, on); } }
  const format = (mask) => {
    let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); /* level M is 00 */
    const f = ((mask << 10) | r) ^ 0x5412, b = (i) => !!((f >>> i) & 1);
    for (let i = 0; i < 6; i++) set(8, i, b(i));
    set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, b(i));
    for (let i = 8; i < 15; i++) set(8, N - 15 + i, b(i));
    set(8, N - 8, true);
  };
  format(0);
  /* zigzag placement */
  let k = 0;
  for (let right = N - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let j = 0; j < N; j++) for (let s = 0; s < 2; s++) { const x = right - s, up = ((right + 1) & 2) === 0, y = up ? N - 1 - j : j; if (!fixed[y][x] && k < stream.length * 8) { M[y][x] = !!((stream[k >> 3] >>> (7 - (k & 7))) & 1); k++; } } }

  const RULE = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  const flip = (m) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fixed[y][x] && !RULE[m](x, y)) M[y][x] = !M[y][x]; };
  let best = 0, low = Infinity;
  for (let m = 0; m < 8; m++) { flip(m); format(m); const p = penalty(M, N); if (p < low) { low = p; best = m; } flip(m); }
  flip(best); format(best);
  return M;
}

function penalty(M, N) {
  let p = 0, dark = 0;
  for (const at of [(i, j) => M[i][j], (i, j) => M[j][i]]) for (let i = 0; i < N; i++) {
    let run = 0, prev = null, bits = 0;
    for (let j = 0; j < N; j++) {
      const c = at(i, j);
      if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { prev = c; run = 1; }
      bits = ((bits << 1) & 0x7ff) | c; if (j >= 10 && (bits === 0x05d || bits === 0x5d0)) p += 40;
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (M[y][x]) dark++; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; }
  return p + Math.floor(Math.abs((dark * 20) / (N * N) - 10)) * 10;
}
