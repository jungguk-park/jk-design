import G from '@gyeol/core';
import { qr } from './encode.js';
const Q = 4; /* quiet zone the standard asks for */
const box = (x, y, s, r) => `M${x + r} ${y}h${s - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${s - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - s}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - s}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
G.element('gy-qr', class extends G.Element {
  static observedAttributes = ['value', 'shape'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() { this.draw(); }
  draw() {
    const value = this.str('value') || this.$('a')?.href || '', M = value && qr(value);
    this._svg?.remove();
    if (!M) { console.warn(value ? 'Gyeol: gy-qr text is too long (about 210 bytes at most)' : 'Gyeol: gy-qr needs a value or a link inside'); return; }
    const N = M.length, S = N + Q * 2, shape = this.str('shape', 'round'), eye = (x, y) => x < 7 && y < 7 || x >= N - 7 && y < 7 || x < 7 && y >= N - 7;
    let d = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!M[y][x] || eye(x, y)) continue;
      const X = x + Q, Y = y + Q;
      if (shape === 'square') d += `M${X} ${Y}h1v1h-1Z`;
      else if (shape === 'dot') d += box(X + 0.06, Y + 0.06, 0.88, 0.44);
      else { /* gyeol: horizontal runs become grain lines. round: runs with softened ends */
        if (x && M[y][x - 1] && !eye(x - 1, y)) continue;
        let n = 1; while (x + n < N && M[y][x + n] && !eye(x + n, y)) n++;
        const g = shape === 'gyeol' ? 0.1 : 0, r = shape === 'gyeol' ? 0.4 : 0.32, h = 1 - 2 * g;
        d += `M${X + r} ${Y + g}h${n - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${+(h - 2 * r).toFixed(2)}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - n}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r).toFixed(2)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
      }
    }
    const k = { square: 0, dot: 1, round: 0.72, gyeol: 1 }[shape] ?? 0.72;
    const eyes = [[Q, Q], [Q + N - 7, Q], [Q, Q + N - 7]].map(([x, y]) => box(x, y, 7, 2.2 * k) + box(x + 1, y + 1, 5, 1.45 * k) + box(x + 2, y + 2, 3, 1 * k)).join('');
    const label = this.str('label', this.$('a')?.textContent.trim() || value);
    this.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${S} ${S}" role="img" aria-label="${G.esc('QR 코드: ' + label)}"${shape === 'square' ? ' shape-rendering="crispEdges"' : ''}><rect class="gy-qr-bg" width="${S}" height="${S}" rx="${shape === 'square' ? 0 : 1.6}"/><path class="gy-qr-ink" d="${d}"/><path class="gy-qr-eye" fill-rule="evenodd" d="${eyes}"/></svg>`);
    this._svg = this.firstElementChild;
  }
  /* a standalone SVG file with the current colours, for print */
  toSVG() {
    const s = this._svg.cloneNode(true); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    for (const p of s.children) { const c = this._svg.querySelector('.' + p.getAttribute('class')); p.setAttribute('fill', G.hex(c, getComputedStyle(c).fill)); p.removeAttribute('class'); }
    return s.outerHTML;
  }
});
