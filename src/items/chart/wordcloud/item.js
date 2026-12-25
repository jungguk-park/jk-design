import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, ground, list, num, size } from '../_kit.js';
import { params } from './item.json';
G.chart('wordcloud', {
  params, height: (W) => Math.round(G.clamp(W * 0.5, 260, 420)),
  render(c) {
    ground(c);
    const { x, y } = cols(c), rows = c.data.map((d) => ({ w: String(d[x]), v: Math.max(0, num(d[y[0]]) || 0) })).sort((a, b) => b.v - a.v).slice(0, 80), hl = list(c.params.highlight), F = d3.scaleSqrt(d3.extent(rows, (d) => d.v), [13, Math.min(c.params.max, c.W / 7)]), used = [], W = c.W, asp = Math.min(2.6, W / c.H), put = [];
    rows.forEach((d, i) => {
      const f = Math.min(F(d.v), (W * 0.9) / (c.measure(d.w, 1) * 1.08 + 0.22)), w = c.measure(d.w, f) * 1.08 + f * 0.22, h = f * 1.02;
      /* spiral out from the centre until the word fits */
      for (let t = 0; t < 1400; t++) { const a = t * 0.32 + i, r = t * 0.42, cx = W / 2 + Math.cos(a) * r * asp * 0.8, cy = c.H / 2 + Math.sin(a) * r, b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > c.H) continue; if (used.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue; used.push(b); put.push({ ...d, f, cx, cy }); break; }
    });
    const t0 = Math.min(...used.map((b) => b[1])), t1 = Math.max(...used.map((b) => b[3])), [lo, hi] = d3.extent(put, (d) => d.f);
    put.forEach((d, i) => { const k = (d.f - lo) / (hi - lo || 1), on = hl.includes(d.w), t = c.text(d.cx, d.cy - t0 + d.f * 0.36, d.w, { style: `font-size:${d.f.toFixed(1)}px;font-weight:${Math.round(480 + k * 260)};letter-spacing:-.02em;fill:${on ? 'var(--gy-accent-text)' : hl.length ? `color-mix(in oklab, var(--gy-text) ${Math.round(35 + k * 45)}%, var(--gy-text-3))` : `color-mix(in oklab, var(--gy-primary-text) ${Math.round(15 + k * 85)}%, var(--gy-text-3))`}` }); c.inspect(t, () => [d.w, [{ label: y[0], value: d.v }]]); c.svg.append(t); if (c.animate) { t.style.transformOrigin = `${d.cx}px ${d.cy - t0}px`; t.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 22, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }); } });
    size(c, W, Math.ceil(t1 - t0 + 4));
  },
});
