import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, enter, fit, ground, num, tint } from '../_kit.js';
import { params } from './item.json';
G.chart('radial-bar', {
  params, height: (W) => Math.min(360, W),
  render(c) {
    ground(c);
    const { x, y } = cols(c), rows = c.data.slice(0, 7), max = c.params.max || d3.max(rows, (d) => num(d[y[0]])), R = c.H / 2 - 4, cx = c.W / 2, cy = c.H / 2, step = Math.min(26, (R * 0.72) / rows.length), w = step * 0.62, full = Math.PI * 1.5, hl = c.params.highlight;
    const arc = (r, a) => d3.arc()({ innerRadius: r - w, outerRadius: r, startAngle: 0, endAngle: a }), root = s('g', { transform: `translate(${cx},${cy})` }); c.svg.append(root);
    rows.forEach((d, i) => {
      const r = R - i * step, v = num(d[y[0]]) || 0, on = !hl || hl === String(d[x]), f = on ? c.color(0) : 'var(--gy-text-3)', p = s('path', { fill: on ? f : tint(f, 55) }), val = c.val(v), g = s('g', {}, s('path', { d: d3.arc().cornerRadius(w / 2)({ innerRadius: r - w, outerRadius: r, startAngle: 0, endAngle: full }), fill: tint(f, 13) }), p, c.text(-10, -r + w / 2 + 4.5, `${fit(c, d[x], cx - 24 - c.measure(val))}`, { 'text-anchor': 'end', dx: -c.measure(val) - 8, class: 'gy-ax is-2' }), c.text(-10, -r + w / 2 + 4.5, val, { 'text-anchor': 'end', class: 'gy-ax is-strong' }));
      const cap = d3.arc().cornerRadius(4); enter(c, 900 + i * 110, (t) => p.setAttribute('d', cap({ innerRadius: r - w, outerRadius: r, startAngle: 0, endAngle: Math.max(0.02, full * G.clamp(v / max) * t) })));
      c.inspect(g, () => [d[x], [{ color: f, label: y[0], value: v }, { label: '기준 대비', value: ((v / max) * 100).toFixed(0) + '%' }]]); root.append(g);
    });
  },
});
