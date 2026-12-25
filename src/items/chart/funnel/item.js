import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, fit, ground, num, pct, tint } from '../_kit.js';
import { params } from './item.json';
const tall = (W, n) => W < n * 116;
G.chart('funnel', {
  params, height: (W, d) => (tall(W, d.length) ? d.length * 76 : 290),
  render(c) {
    ground(c);
    const { x, y } = cols(c), rows = c.data.map((d) => ({ name: String(d[x]), v: Math.max(0, num(d[y[0]]) || 0) })), n = rows.length, max = d3.max(rows, (d) => d.v) || 1, t = tall(c.W, n), rate = rows.map((d, i) => (!i ? 1 : rows[i - 1].v ? d.v / rows[i - 1].v : null)), low = d3.min(rate), worst = low < 1 ? rate.indexOf(low) : -1, share = (v, d) => (v == null || !isFinite(v) ? '–' : pct(v, d));
    /* a: position along the flow, b: distance from the centre line */
    const step = (t ? c.H : c.W) / n, half = t ? c.W * 0.31 : 78, mid = t ? c.W - half : 144, th = (v) => Math.max(2, (v / max) * half), P = (a, b) => (t ? `${mid + b},${a}` : `${a},${mid + b}`);
    rows.forEach((d, i) => {
      const a0 = i * step, a1 = a0 + step - 2, b0 = th(d.v), nx = rows[i + 1] ? th(rows[i + 1].v) : b0, k = a0 + step * 0.42, m = (k + a1) / 2, f = tint(c.color(0), 100 - (n > 1 ? (i / (n - 1)) * 52 : 0));
      const shape = s('path', { d: `M${P(a0, -b0)}L${P(k, -b0)}C${P(m, -b0)} ${P(m, -nx)} ${P(a1, -nx)}L${P(a1, nx)}C${P(m, nx)} ${P(m, b0)} ${P(k, b0)}L${P(a0, b0)}Z`, fill: f }), g = s('g', {}, s('rect', t ? { x: 0, y: a0, width: c.W, height: step, fill: 'transparent' } : { x: a0, y: 0, width: step, height: c.H, fill: 'transparent' }), shape);
      const lab = t ? [0, a0 + 17] : [a0 + 2, 15], room = t ? c.W - half * 2 - 10 : step - 12;
      g.append(c.text(lab[0], lab[1], fit(c, d.name, room), { 'text-anchor': 'start', class: 'gy-ax is-2' }), c.text(lab[0], lab[1] + 23, c.val(d.v), { 'text-anchor': 'start', class: 'gy-ax is-big', style: `font-size:${Math.min(19, room / (c.measure(c.val(d.v), 1) * 1.08))}px` }));
      if (i) { const bad = i === worst && c.params.worst; g.append(c.text(lab[0], t ? a0 + 57 : 246, `앞 단계의 ${share(rate[i])}`, { 'text-anchor': 'start', class: 'gy-ax', style: bad ? 'fill:var(--gy-danger-text);font-weight:var(--gy-fw-bold)' : null })); if (bad && !t) g.append(c.text(lab[0], 263, step - 6 < c.measure(`이탈률 최고, ${c.val(rows[i - 1].v - d.v)} 빠짐`, 12) ? '이탈률 최고' : `이탈률 최고, ${c.val(rows[i - 1].v - d.v)} 빠짐`, { 'text-anchor': 'start', style: 'fill:var(--gy-danger-text)' })); }
      c.inspect(g, () => [d.name, [{ color: f, label: '인원', value: d.v }, ...(i ? [{ label: '앞 단계 대비', value: share(rate[i], 1) }, { label: '처음 대비', value: share(d.v / rows[0].v, 1) }] : [])]]); c.svg.append(g);
      if (c.animate) { shape.style.transformOrigin = t ? `${mid}px 0` : `0 ${mid}px`; shape.animate([{ transform: t ? 'scaleX(0)' : 'scaleY(0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 650, delay: i * 110, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }); }
    });
  },
});
