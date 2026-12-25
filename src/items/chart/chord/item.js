import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { chord, ribbon } from 'd3-chord';
import { empty, enter, fit, ground, links } from '../_kit.js';
import { params } from './item.json';
G.chart('chord', {
  params, height: (W) => Math.min(460, W * 0.95),
  render(c) {
    ground(c);
    const L = links(c).filter((l) => l.value > 0); if (!L.length) return empty(c);
    const names = [...new Set(L.flatMap((l) => [l.source, l.target]))], M = names.map(() => names.map(() => 0)); L.forEach((l) => (M[names.indexOf(l.source)][names.indexOf(l.target)] += l.value));
    const lw = Math.min(c.W * 0.22, Math.max(...names.map((n) => c.measure(n))) + 16), R = Math.min(c.W / 2 - lw, c.H / 2 - 22), r0 = R - 14, ch = chord().padAngle(0.045)(M), g = s('g', { transform: `translate(${c.W / 2},${c.H / 2})` }), arc = d3.arc().cornerRadius(3), rib = ribbon().radius(r0 - 4), RB = s('g'); c.svg.append(g); g.append(RB);
    const owner = (d) => (d.source.value >= d.target.value ? d.source.index : d.target.index), ribs = [...ch].sort((a, b) => b.source.value - a.source.value).map((d) => {
      const a = names[d.source.index], b = names[d.target.index], p = s('path', { d: rib(d), fill: c.color(owner(d)), 'fill-opacity': 0.5 });
      c.inspect(p, () => (a === b ? [`${a} 안에서`, [{ color: c.color(d.source.index), label: '이동', value: d.source.value }]] : [`${a}, ${b}`, [{ color: c.color(d.source.index), label: `${a} → ${b}`, value: M[d.source.index][d.target.index] }, { color: c.color(d.target.index), label: `${b} → ${a}`, value: M[d.target.index][d.source.index] }]])); RB.append(p); return { d, p };
    });
    const show = (f) => ribs.forEach(({ d, p }) => { p.classList.toggle('is-dim', !!f && !f(d)); p.setAttribute('fill-opacity', f && f(d) ? 0.78 : 0.5); }), watch = (n, f) => { for (const e of ['pointerenter', 'focus']) n.addEventListener(e, () => show(f)); for (const e of ['pointerleave', 'blur']) n.addEventListener(e, () => show()); };
    ribs.forEach((o) => watch(o.p, (d) => d === o.d));
    const arcs = ch.groups.map((q) => { const a = (q.startAngle + q.endAngle) / 2, x = Math.sin(a) * (R + 10), y = -Math.cos(a) * (R + 10), out = d3.sum(M[q.index]), inn = d3.sum(M, (m) => m[q.index]), p = s('path', { fill: c.color(q.index) }), sx = Math.sin(a), n = s('g', {}, p, c.text(x, y + 4 + (Math.abs(sx) < 0.3 ? -Math.cos(a) * 6 : 0), fit(c, names[q.index], lw - 8), { 'text-anchor': Math.abs(sx) < 0.3 ? 'middle' : sx > 0 ? 'start' : 'end', class: 'gy-ax is-strong' })); c.inspect(n, () => [names[q.index], [{ label: '나감', value: out }, { label: '들어옴', value: inn }, { label: '차이', value: `${inn - out > 0 ? '+' : ''}${c.val(inn - out)}` }]]); watch(n, (d) => d.source.index === q.index || d.target.index === q.index); g.append(n); return { q, p }; });
    enter(c, 900, (t) => { arcs.forEach(({ q, p }) => p.setAttribute('d', arc({ innerRadius: r0, outerRadius: R, startAngle: q.startAngle * t, endAngle: q.endAngle * t }))); }); c.fade(RB, 600);
  },
});
