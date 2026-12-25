import G from '@gyeol/core';
import { params } from './item.json';
const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
/* k-means in OKLab over a 40x40 copy; returns {L, C, h, n} sorted by presence x colourfulness */
const extract = (img) => {
  const N = 40, c = G.h('canvas', { width: N, height: N }).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, N, N);
  const d = c.getImageData(0, 0, N, N).data, px = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) px.push(lab(d[i], d[i + 1], d[i + 2]));
  const dist = (a, b) => (a[0] - b[0]) ** 2 * 0.5 + (a[1] - b[1]) ** 2 * 3 + (a[2] - b[2]) ** 2 * 3;
  let mid = [px[0]]; while (mid.length < 7) { let far = -1, pick = px[0]; for (const p of px) { const m = Math.min(...mid.map((q) => dist(p, q))); if (m > far) { far = m; pick = p; } } mid.push(pick); }
  let sum; for (let k = 0; k < 9; k++) { sum = mid.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = 9; mid.forEach((q, i) => { const e = dist(p, q); if (e < bd) { bd = e; b = i; } }); const s = sum[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } mid = mid.map((q, i) => (sum[i][3] ? sum[i].slice(0, 3).map((v) => v / sum[i][3]) : q)); }
  return mid.map((q, i) => ({ L: q[0], C: Math.hypot(q[1], q[2]), h: (Math.atan2(q[2], q[1]) * 180 / Math.PI + 360) % 360, n: sum[i][3] / px.length })).filter((q) => q.n > 0.004).sort((a, b) => b.n ** 0.5 * (b.C + 0.012) - a.n ** 0.5 * (a.C + 0.012));
};
const PROPS = ['--gy-fx-1', '--gy-fx-2', '--gy-fx-3', '--gy-fx-4', '--gy-fx-bg', '--gy-primary', '--gy-accent'];
G.behavior('color-from-image', {
  params,
  mount(el, o) {
    const img = el.localName === 'img' ? el : el.querySelector('img'); if (!img) return;
    const box = (o.scope && (el.closest(o.scope) || document.querySelector(o.scope))) || el.closest('[data-gy-scope]') || el;
    const tell = () => document.dispatchEvent(new CustomEvent('gy:theme'));
    const run = () => {
      let p; try { p = extract(img); } catch { console.warn('Gyeol: color-from-image cannot read this image (CORS)'); return; }
      const gap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); }, a = p[0];
      /* the counterpart: another clear hue from the same picture, or a neighbour of the main one */
      const b = p.slice(1).filter((q) => q.C > 0.03 && gap(q.h, a.h) > 35).sort((x, y) => gap(y.h, a.h) * y.C * y.n ** 0.3 - gap(x.h, a.h) * x.C * x.n ** 0.3)[0] || { C: a.C, h: (a.h + 40) % 360 };
      const light = [...p].sort((x, y) => y.L - x.L)[0], k = (q, lo, hi) => Math.min(hi, Math.max(Math.min(lo, q.C * 1.6), q.C * 1.15)), col = (L1, L2, C, h) => `light-dark(oklch(${L1} ${C.toFixed(3)} ${h.toFixed(1)}), oklch(${L2} ${C.toFixed(3)} ${h.toFixed(1)}))`;
      const v = [col(0.74, 0.7, k(a, 0.1, 0.13), a.h), col(0.5, 0.42, k(a, 0.08, 0.1), a.h + 14), col(0.71, 0.68, k(b, 0.14, 0.17), b.h), col(0.88, 0.84, Math.min(0.09, light.C * 1.2 + 0.02), light.h), col(0.95, 0.15, Math.min(0.02, a.C * 0.25), a.h), col(0.45, 0.81, k(a, 0.09, 0.115), a.h), col(0.56, 0.74, k(b, 0.13, 0.16), b.h)];
      PROPS.slice(0, o.brand ? 7 : 5).forEach((n, i) => box.style.setProperty(n, v[i]));
      el.dispatchEvent(new CustomEvent('gy-palette', { bubbles: true, detail: { colors: v } })); tell();
    };
    img.addEventListener('load', run); if (img.complete && img.naturalWidth) run();
    return () => { img.removeEventListener('load', run); PROPS.forEach((n) => box.style.removeProperty(n)); tell(); };
  },
});
