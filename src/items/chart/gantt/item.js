import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, fit, ground, ink, num, tint, timeTicks } from '../_kit.js';
import { params } from './item.json';
const day = (v) => new Date(String(v).slice(0, 10) + 'T00:00'), nm = (W) => W < 560;
G.chart('gantt', {
  params, height: (W, d) => d.length * (nm(W) ? 46 : 38) + 44,
  render(c) {
    ground(c);
    const r0 = c.data[0], K = Object.keys(r0), iso = K.filter((k) => /^\d{4}-\d\d-\d\d/.test(r0[k])), nk = attr(c, 'x', K[0]), sk = attr(c, 'start', iso[0]), ek = attr(c, 'end', iso[1]), pk = attr(c, 'progress') || K.find((k) => typeof r0[k] === 'number'), gk = attr(c, 'group') || K.find((k) => k !== nk && !iso.includes(k) && typeof r0[k] === 'string');
    const rows = c.data.map((d) => ({ n: String(d[nk]), a: day(d[sk]), b: day(d[ek] || d[sk]), p: pk ? num(d[pk]) : null, g: gk ? String(d[gk]) : '' })), groups = [...new Set(rows.map((d) => d.g))], small = nm(c.W), T = 30, rh = small ? 46 : 38, L = small ? 0 : Math.min(c.W * 0.26, Math.max(...rows.map((d) => c.measure(d.n, 13))) + 20), x = d3.scaleTime([d3.min(rows, (d) => d.a), d3.timeDay.offset(d3.max(rows, (d) => d.b), 1)], [L, c.W - (+rows.reduce((m, d) => (d.b > m.b ? d : m)).a === +d3.max(rows, (d) => d.b) ? 14 : 2)]), B = c.H - 6;
    const now = attr(c, 'today'), td = now && (now === 'now' ? new Date() : day(now)), tx = td && td >= x.domain()[0] && td <= x.domain()[1] ? x(td) : null;
    axisX(c, timeTicks(x, (c.W - L) / 80).map((k) => ({ ...k, t: tx != null && Math.abs(k.x - tx) < 38 ? '' : k.t })), 14, { grid: [T - 8, B] });
    rows.forEach((d, i) => {
      const top = T + i * rh, f = c.color(groups.indexOf(d.g)), h = small ? 14 : 18, by = small ? top + 22 : top + (rh - h) / 2, x0 = x(d.a), w = Math.max(4, x(d3.timeDay.offset(d.b, 1)) - x0), mile = +d.a === +d.b, days = Math.round((d.b - d.a) / 864e5) + 1, g = s('g', {}, s('rect', { x: 0, y: top, width: c.W, height: rh, fill: 'transparent' }), c.text(0, small ? top + 14 : top + rh / 2 + 4.5, fit(c, d.n, small ? c.W : L - 12, 13), { 'text-anchor': 'start', class: 'gy-ax is-2', style: 'font-size:13px' }));
      if (i) c.svg.append(s('line', { x1: 0, x2: c.W, y1: top, y2: top, class: 'gy-grid-line', opacity: 0.6 }));
      if (mile) { const m = s('path', { d: `M${x0 + 4},${by + h / 2 - 9}l9,9l-9,9l-9,-9Z`, fill: groups.length > 1 ? f : 'var(--gy-text)' }); g.append(m); c.fade(m, 500 + i * 50); }
      else { const base = s('rect', { x: x0, y: by, width: w, height: h, rx: Math.min(5, w / 2), fill: d.p == null ? f : tint(f, 30) }), pw = d.p == null ? 0 : w * G.clamp(d.p / 100), done = pw > 1 ? s('rect', { x: x0, y: by, width: pw, height: h, rx: Math.min(5, pw / 2), fill: f }) : null; g.append(base); c.grow(base, 'x', x0, i * 50); if (done) { g.append(done); c.grow(done, 'x', x0, 250 + i * 50); } if (d.p != null && !small) { const t = `${d.p}%`, tw = c.measure(t), near = tx > x0 + w && tx < x0 + w + 12 + tw, out = x0 + w + 7 + tw + (near ? 20 : 0) < c.W, left = x0 - 7 - tw > L; g.append(out || left ? c.text(out ? (near ? tx + 6 : x0 + w + 7) : x0 - 7, by + h / 2 + 4, t, { 'text-anchor': out ? 'start' : 'end', class: 'gy-ax gy-ch-halo' }) : c.text(x0 + 8, by + h / 2 + 4, t, { 'text-anchor': 'start', style: `fill:${ink(pw > tw / 2 + 8 ? f : tint(f, 30))}` })); } }
      const md = (q) => `${q.getMonth() + 1}월 ${q.getDate()}일`; c.inspect(g, () => [d.n, [...(d.g ? [{ color: f, label: gk, value: d.g }] : []), mile ? { label: '날짜', value: md(d.a) } : { label: '기간', value: `${md(d.a)}~${md(d.b)}, ${days}일` }, ...(d.p != null && !mile ? [{ label: '진행', value: d.p + '%' }] : [])]]); c.svg.append(g);
    });
    if (tx != null) c.svg.append(s('g', { 'pointer-events': 'none' }, s('path', { d: small ? `M${tx},${T - 8}v8` + rows.map((_, i) => `M${tx},${T + i * rh + 19}v20`).join('') : `M${tx},${T - 8}V${B}`, stroke: 'var(--gy-accent)', 'stroke-width': 1.5 }), s('rect', { x: G.clamp(tx - 17, 0, c.W - 34), y: 1, width: 34, height: 19, rx: 4, fill: 'var(--gy-accent)' }), c.text(G.clamp(tx, 17, c.W - 17), 14.5, '오늘', { class: 'gy-ax is-strong', style: 'fill:var(--gy-on-accent)' })));
    c.legend(groups.map((g, i) => ({ label: g, color: c.color(i) })));
  },
});
