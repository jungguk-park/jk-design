import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, bar, cols, enter, even, fit, ground, num, pairs, tint } from '../_kit.js';
import { params } from './item.json';
const TONE = ['var(--gy-success)', 'var(--gy-warning)', 'var(--gy-danger)'];
G.chart('gauge', {
  params, height: (W, d, p) => (p.mode === 'bullet' ? d.length * 58 + 22 : Math.min(W, 320) * 0.82),
  render(c) {
    ground(c);
    const P = c.params, one = typeof c.data[0] !== 'object', { x, y } = one ? { y: [] } : cols(c), gk = attr(c, 'target', y[1]), goalName = gk || '목표', rows = c.data.map((d) => (one ? { name: attr(c, 'label', ''), v: num(d), goal: null } : { name: typeof d[x] === 'number' ? '' : String(d[x] ?? ''), v: num(d[y[0]]) || 0, goal: num(d[gk]) }));
    const bands = pairs(attr(c, 'bands')).map(([t, v]) => ({ t, v: +v })), at = (v) => { const i = bands.findIndex((b) => v <= b.v); return i < 0 ? bands.length - 1 : i; }, tone = (v) => (P.status && bands.length ? TONE[Math.min(2, at(v))] : c.color(0));
    if (P.mode === 'bullet') {
      const any = rows.some((d) => d.goal != null), val = even(c, rows.flatMap((d) => [d.v, d.goal]));
      /* past the target: a word next to the value plus a tone. over says whether that is good or bad */
      const OVER = { good: ['달성', 'var(--gy-success)', 'var(--gy-success-text)', (d) => d.v >= d.goal], bad: ['초과', 'var(--gy-danger)', 'var(--gy-danger-text)', (d) => d.v > d.goal], mark: ['초과', `color-mix(in oklab, ${c.color(0)} 50%, var(--gy-text))`, 'var(--gy-text-2)', (d) => d.v > d.goal] }[P.over];
      rows.forEach((d, i) => {
        const max = P.max || Math.max(d.v, d.goal || 0) * 1.15, X = d3.scaleLinear([P.min, max], [0, c.W]).clamp(true), t = i * 58, v = val(d.v), past = d.goal != null && OVER[3](d), word = past ? `${goalName} ${OVER[0]}` : '', ww = word ? c.measure(word, 13) + 12 : 0, g = s('g', {}, s('rect', { x: 0, y: t, width: c.W, height: 54, fill: 'transparent' }), c.text(0, t + 15, fit(c, d.name, c.W - c.measure(v, 15) - ww - 12, 14), { 'text-anchor': 'start', class: 'gy-ax is-name' }), c.text(c.W, t + 15, v, { 'text-anchor': 'end', class: 'gy-ax is-name is-strong' }), word ? c.text(c.W - c.measure(v, 15) - 10, t + 15, word, { 'text-anchor': 'end', class: 'gy-ax is-strong', style: `font-size:13px;fill:${OVER[2]}` }) : null), f = past && !(P.status && bands.length) ? OVER[1] : tone(d.v), id = 'gyb' + Math.round(Math.random() * 1e9);
        const zones = bands.length ? bands : [{ v: max }]; let a = P.min; g.append(s('clipPath', { id }, s('rect', { x: 0, y: t + 24, width: c.W, height: 18, rx: 4 }))); const track = s('g', { 'clip-path': `url(#${id})` }); zones.forEach((b, k) => { const e = Math.min(max, b.v); if (e > a) track.append(s('rect', { x: X(a), y: t + 24, width: Math.max(0, X(e) - X(a) - (e < max ? 2 : 0)), height: 18, fill: `color-mix(in oklab, var(--gy-text) ${7 + k * 7}%, var(--ground))` })); a = e; });
        const fillBar = s('path', { d: bar(0, t + 28.5, Math.max(4, X(d.v)), 9, 4, 'right'), fill: f }); g.append(track, fillBar); c.grow(fillBar, 'x', 0, i * 90);
        if (d.goal != null) g.append(s('rect', { x: X(d.goal) - 1.5, y: t + 21, width: 3, height: 24, rx: 1.5, fill: 'var(--gy-text)', class: 'gy-ch-ring', style: 'paint-order:stroke;stroke-width:3' }));
        c.inspect(g, () => [d.name, [{ color: f, label: y[0] || '값', value: v }, ...(d.goal != null ? [{ label: goalName, value: val(d.goal) }, { label: goalName + ' 대비', value: d.goal ? Math.round((d.v / d.goal) * 100) + '%' : '–' }] : []), ...(bands.length ? [{ label: '구간', value: bands[at(d.v)].t }] : [])]]); c.svg.append(g);
      });
      if (any) c.svg.append(s('rect', { x: 1, y: c.H - 14, width: 3, height: 13, rx: 1.5, fill: 'var(--gy-text)' }), c.text(11, c.H - 4, goalName, { 'text-anchor': 'start' }));
      return;
    }
    const d = rows[0], max = P.max || 100, S = Math.min(c.W, 320), R = S / 2 - 8, cx = c.W / 2, cy = R + 8, A0 = -2.1, A1 = 2.1, A = d3.scaleLinear([P.min, max], [A0, A1]).clamp(true), w = 20, f = tone(d.v), arc = d3.arc().cornerRadius(w / 2), g = s('g', { transform: `translate(${cx},${cy})` }), pt = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
    if (bands.length) { let a = P.min; bands.forEach((b, k) => { const e = Math.min(max, b.v), on = k === at(d.v), m = pt((A(a) + A(e)) / 2, R - w - 17); g.append(s('path', { d: d3.arc()({ innerRadius: R - w - 6, outerRadius: R - w - 3, startAngle: A(a) + 0.012, endAngle: A(e) - 0.012 }), fill: on ? f : 'var(--gy-line-2)', opacity: on ? 1 : 0.55 }), c.text(m[0], m[1] + 4, b.t, { class: on ? 'gy-ax is-strong' : 'gy-ax' })); a = e; }); }
    const val = s('path', { fill: f }), num0 = c.text(0, 14, c.val(d.v), { class: 'gy-ax is-big', style: `font-size:${Math.min(46, R * 1.05 / c.measure(c.val(d.v), 1))}px` });
    g.append(s('path', { d: arc({ innerRadius: R - w, outerRadius: R, startAngle: A0, endAngle: A1 }), fill: tint(f, 16) }), val, num0, c.text(0, 40, fit(c, d.name, R * 1.3, 13), { class: 'gy-ax is-2', style: 'font-size:13px' }));
    [[A0, P.min], [A1, max]].forEach(([a, v]) => { const p = pt(a, R - w / 2); g.append(c.text(p[0], p[1] + 28, c.fmt(v))); });
    if (d.goal != null) { const a = A(d.goal), p = pt(a, R - w - 4), q = pt(a, R + 5); g.append(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: 'var(--ground)', 'stroke-width': 7 }), s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: 'var(--gy-text)', 'stroke-width': 3, 'stroke-linecap': 'round' })); const m = pt(a, R - w - 18); if (!bands.length) g.append(c.text(m[0], m[1] + 4, `${goalName} ${c.fmt(d.goal)}`, { 'text-anchor': a > 0.4 ? 'end' : a < -0.4 ? 'start' : 'middle' })); }
    enter(c, 1100, (t) => { val.setAttribute('d', arc({ innerRadius: R - w, outerRadius: R, startAngle: A0, endAngle: Math.max(A0 + 0.14, A0 + (A(d.v) - A0) * t) })); num0.textContent = c.val(t === 1 ? d.v : Math.round((P.min + (d.v - P.min) * t) * 10) / 10); });
    c.inspect(g, () => [d.name, [{ color: f, label: bands.length ? bands[at(d.v)].t : '값', value: d.v }, ...(d.goal != null ? [{ label: goalName, value: d.goal }] : [])]]); c.svg.append(g);
  },
});
