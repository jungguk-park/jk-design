import G from '@gyeol/core';
/* Hangul built from geometry: every jamo is a set of strokes in a unit box, the box depends on the syllable type.
   Commands: M x y, H x, V y, L x y, Z, and O (ellipse filling x0 y0 x1 y1). */
const CON = {
  'ㄱ': 'M0 0H1V1', 'ㄴ': 'M0 0V1H1', 'ㄷ': 'M1 0H0V1H1', 'ㄹ': 'M0 0H1V.5H0V1H1', 'ㅁ': 'M0 0H1V1H0Z', 'ㅂ': 'M0 0V1H1V0M0 .5H1', 'ㅅ': 'M.5 0V.22L0 1M.5 .22L1 1',
  'ㅇ': 'O0 0 1 1', 'ㅈ': 'M0 0H1M.5 0V.3L0 1M.5 .3L1 1', 'ㅊ': 'M.28 0H.72M0 .3H1M.5 .3V.5L0 1M.5 .5L1 1', 'ㅋ': 'M0 0H1V1M0 .5H1', 'ㅌ': 'M1 0H0V1H1M0 .5H1', 'ㅍ': 'M0 0H1M0 1H1M.27 0V1M.73 0V1', 'ㅎ': 'M.28 0H.72M0 .28H1O.1 .5 .9 1',
};
const VOW = {
  'ㅏ': 'M0 0V1M0 .46H1', 'ㅑ': 'M0 0V1M0 .34H1M0 .62H1', 'ㅓ': 'M1 0V1M0 .46H1', 'ㅕ': 'M1 0V1M0 .34H1M0 .62H1', 'ㅣ': 'M1 0V1',
  'ㅐ': 'M0 0V1M1 0V1M0 .46H1', 'ㅒ': 'M0 0V1M1 0V1M0 .34H1M0 .62H1', 'ㅔ': 'M.5 0V1M1 0V1M0 .46H.5', 'ㅖ': 'M.5 0V1M1 0V1M0 .34H.5M0 .62H.5',
  'ㅗ': 'M0 1H1M.5 0V1', 'ㅛ': 'M0 1H1M.3 0V1M.7 0V1', 'ㅜ': 'M0 0H1M.5 0V1', 'ㅠ': 'M0 0H1M.3 0V1M.7 0V1', 'ㅡ': 'M0 .5H1',
};
const I1 = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], I2 = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], I3 = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const PAIR = { 'ㄲ': 'ㄱㄱ', 'ㄸ': 'ㄷㄷ', 'ㅃ': 'ㅂㅂ', 'ㅆ': 'ㅅㅅ', 'ㅉ': 'ㅈㅈ', 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
const MIX = { 'ㅘ': 'ㅗㅏ', 'ㅙ': 'ㅗㅐ', 'ㅚ': 'ㅗㅣ', 'ㅝ': 'ㅜㅓ', 'ㅞ': 'ㅜㅔ', 'ㅟ': 'ㅜㅣ', 'ㅢ': 'ㅡㅣ' };
const ROWS = { 'ㄹ': 3, 'ㅂ': 3, 'ㅌ': 3, 'ㅊ': 3.4, 'ㅎ': 4.2, 'ㅋ': 3, 'ㅈ': 2.6 };
const split = (ch) => { const c = ch.charCodeAt(0) - 0xac00; if (c < 0 || c > 11171) return null; return [I1[Math.floor(c / 588)], I2[Math.floor((c % 588) / 28)], I3[c % 28]]; };
const place = (d, [x0, y0, x1, y1]) => {
  const X = (v) => +(x0 + v * (x1 - x0)).toFixed(2), Y = (v) => +(y0 + v * (y1 - y0)).toFixed(2);
  return d.replace(/([MLHVO])([^MLHVOZ]+)/g, (_, k, a) => { const n = a.trim().split(/\s+/).map(Number); if (k === 'H') return 'H' + X(n[0]); if (k === 'V') return 'V' + Y(n[0]); if (k === 'O') { const rx = (X(n[2]) - X(n[0])) / 2, ry = (Y(n[3]) - Y(n[1])) / 2; return `M${X(n[0])} ${Y(n[1]) + ry}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0Z`; } return `${k}${X(n[0])} ${Y(n[1])}`; });
};
/* boxes are stroke centre lines, so half the stroke is kept free all around */
const layout = ([c, v, f], s) => {
  const mix = MIX[v], h = mix ? mix[0] : 'ㅗㅛㅜㅠㅡ'.includes(v) ? v : '', u = mix ? mix[1] : h ? '' : v, a = s / 2, z = 100 - a, wide = 'ㅐㅒㅔㅖ'.includes(u) ? 30 : 20;
  const out = [], put = (j, box, role) => { const two = PAIR[j]; if (!two) out.push([CON[j] || VOW[j], box, role, j]); else { const [x0, y0, x1, y1] = box, g = s * 1.35, w = (x1 - x0 - g) / 2; out.push([CON[two[0]], [x0, y0, x0 + w, y1], role, two[0]], [CON[two[1]], [x1 - w, y0, x1, y1], role, two[1]]); } };
  const bot = f ? (h ? 40 : 52) : z, tick = h ? (h === 'ㅡ' ? 0 : 15 + s * 0.2) : 0, right = u ? z - wide - (u === 'ㅓ' || u === 'ㅕ' || u === 'ㅔ' || u === 'ㅖ' ? s * 0.35 : s * 1.5) : z;
  if (u) put(u, [z - wide, a, u === 'ㅣ' ? z : z, f ? 60 - a * 0.4 : z], 'v');
  if (h) { const cb = f ? 33 : 48, vb = f ? cb + s * 1.1 : cb + s * 1.3, down = h === 'ㅜ' || h === 'ㅠ'; put(c, [u ? a + 2 : 24, a, u ? right - 4 : 76, cb], 'c'); put(h, h === 'ㅡ' ? [a, vb + 4, u ? right + 2 : z, vb + 4] : [a, vb - (down ? 0 : 3), u ? right + 2 : z, vb + tick + (f ? 0 : down ? 22 : 8)], 'v'); }
  else put(c, [a, f ? a : 16, right, f ? bot - 2 : 84], 'c');
  if (f) put(f, [h && !u ? 20 : 22, h ? 78 : 73, h && !u ? 80 : z, z], 'f');
  return out;
};
let uid = 0;
class Glyph extends G.Element {
  static observedAttributes = ['text', 'mode', 'weight'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() { this._src ??= this.textContent.trim(); this.draw(); }
  draw() {
    const text = this.str('text') || this._src, mode = this.str('mode', 'solid'), want = this.num('weight', 14);
    this.innerHTML = `<span class="gy-sr">${G.esc(text)}</span>` + [...text].map((ch, n) => {
      if (ch === ' ') return '<span class="gap" aria-hidden="true"></span>';
      const jamo = split(ch); if (!jamo) return `<b aria-hidden="true">${G.esc(ch)}</b>`;
      /* one weight per syllable, thin enough for its most crowded jamo */
      let s = want; for (let i = 0; i < 3; i++) for (const [, b, role, j] of layout(jamo, s)) { const r = ROWS[j] || 2; if (role !== 'v') s = Math.min(s, ((b[3] - b[1]) / (r - 1)) * 0.66, (b[2] - b[0]) * 0.46); }
      const id = 'gy-gl-' + ++uid, parts = layout(jamo, s), ds = parts.map(([d, b, role]) => [place(d, b), role]);
      const cut = mode === 'gyeol' ? [0.8, 0.6, 0.4, 0.2] : mode === 'line' ? [0.74] : [];
      const mask = cut.length ? `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${[1, ...cut].map((k, i) => `<path d="${ds.map((x) => x[0]).join('')}" fill="none" stroke="${i % 2 ? '#000' : '#fff'}" stroke-width="${+(s * k).toFixed(2)}" stroke-miterlimit="8"/>`).join('')}</mask>` : '';
      return `<svg viewBox="0 0 100 100" aria-hidden="true" class="n${n % 4}">${mask}<g${mask ? ` mask="url(#${id})"` : ''} fill="none" stroke-width="${+s.toFixed(2)}" stroke-miterlimit="8">${ds.map(([d, role]) => `<path class="${role}" d="${d}"/>`).join('')}</g></svg>`;
    }).join('');
  }
}
G.element('gy-glyphs', Glyph);
G.element('gy-glyph', class extends Glyph {});
