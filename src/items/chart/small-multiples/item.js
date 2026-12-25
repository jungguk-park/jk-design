import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, bar, cols, fit, ground, num, size, uid, xScale } from '../_kit.js';
import { params } from './item.json';
G.chart('small-multiples', {
  params, height: 300,
  render(c) {
    ground(c);
    const { x: xk, y: ys } = cols(c), P = c.params, rows = c.data, n = rows.length, nc = Math.max(1, Math.min(P.columns || 4, ys.length, Math.floor((c.W + 24) / 148))), nr = Math.ceil(ys.length / nc), gx = 24, th = 34, bh = 24, gy = 16, fixed = parseFloat(attr(c, 'height')), ph = fixed ? Math.max(48, (fixed + gy) / nr - gy - th - bh) : 96, pw = (c.W - gx * (nc - 1)) / nc, H = nr * (th + ph + bh) + (nr - 1) * gy, all = ys.flatMap((k) => rows.map((d) => num(d[k]))).filter((v) => v != null), ext = (vs) => (P.mode === 'line' ? [Math.min(...vs), Math.max(...vs)] : [Math.min(0, ...vs), Math.max(0, ...vs)]);
    size(c, c.W, H); const rules = [], names = rows.map((d) => String(d[xk]));
    ys.forEach((k, j) => {
      const x0 = (j % nc) * (pw + gx), y0 = Math.floor(j / nc) * (th + ph + bh + gy) + th, vs = rows.map((d) => num(d[k])), y = d3.scaleLinear(ext(P.shared ? all : vs.filter((v) => v != null)), [y0 + ph, y0 + 6]).nice(3), g = s('g'), last = vs.findLast((v) => v != null), f = c.color(0); c.svg.append(g);
      const X = P.mode === 'bar' ? null : xScale(c, names, x0 + 2, x0 + pw - 4), band = P.mode === 'bar' ? d3.scaleBand(d3.range(n), [x0, x0 + pw]).paddingInner(0.26) : null, pos = (i) => (band ? band(i) + band.bandwidth() / 2 : X.pos(i)), tv = c.val(last);
      g.append(c.text(x0, y0 - 17, fit(c, k, pw - c.measure(tv) - 12, 13), { 'text-anchor': 'start', class: 'gy-ax is-strong', style: 'font-size:13px' }), c.text(x0 + pw, y0 - 17, tv, { 'text-anchor': 'end', class: 'gy-ax is-2' }), c.text(x0, y0 + ph + 17, fit(c, X ? X.name(0) : names[0], pw / 2 - 6), { 'text-anchor': 'start' }), c.text(x0 + pw, y0 + ph + 17, n > 1 ? fit(c, X ? X.name(n - 1) : names[n - 1], pw / 2 - 6) : '', { 'text-anchor': 'end' }));
      const tk = []; y.ticks(2).forEach((t) => { if (P.mode !== 'bar' && (j % nc === 0 || !P.shared) && t !== y.domain()[0]) tk.push(c.text(x0, y(t) - 4, c.fmt(t), { 'text-anchor': 'start', class: 'gy-ax gy-ch-halo', style: 'font-size:11px' })); if (P.mode !== 'bar' || t === 0) g.append(s('line', { x1: x0, x2: x0 + pw, y1: y(t), y2: y(t), class: t === 0 && y.domain()[0] <= 0 ? 'gy-base' : 'gy-grid-line' })); });
      const ln = (q) => d3.line().defined((d) => num(d[q]) != null).x((_, i) => pos(i)).y((d) => y(num(d[q]))).curve(d3.curveMonotoneX)(rows);
      if (P.mode === 'bar') vs.forEach((v, i) => { if (v == null) return; const p = s('path', { d: bar(band(i), Math.min(y(0), y(v)), band.bandwidth(), Math.abs(y(v) - y(0)), 3, v >= 0 ? 'up' : 'down'), fill: f }); g.append(p); c.grow(p, 'y', y(0), i * 20 + j * 50); });
      else {
        /* every other series stays as a grey backdrop, so each panel can be compared with the rest */
        if (P.context && P.shared) ys.forEach((q) => q !== k && g.append(s('path', { d: ln(q), fill: 'none', stroke: 'var(--gy-text-3)', 'stroke-opacity': 0.22, 'stroke-width': 1.25 })));
        if (P.mode === 'area') { const id = uid(); g.append(s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': f, 'stop-opacity': 0.35 }), s('stop', { offset: 1, 'stop-color': f, 'stop-opacity': 0.04 })), s('path', { d: d3.area().defined((d) => num(d[k]) != null).x((_, i) => pos(i)).y0(y(0)).y1((d) => y(num(d[k]))).curve(d3.curveMonotoneX)(rows), fill: `url(#${id})` })); }
        const p = s('path', { d: ln(k), fill: 'none', stroke: f, 'stroke-width': 2.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), li = vs.findLastIndex((v) => v != null); g.append(p, s('circle', { cx: pos(li), cy: y(vs[li]), r: 4, fill: f, class: 'gy-ch-ring' })); c.draw(p, j * 70);
      }
      /* one hovered date is marked in every panel */
      g.append(...tk); const mk = s('g', { visibility: 'hidden', 'pointer-events': 'none' }, s('line', { y1: y0, y2: y0 + ph, class: 'gy-cross' }), s('circle', { r: 4, fill: f, class: 'gy-ch-ring' })); rules.push((i) => { if (i == null || vs[i] == null) return mk.setAttribute('visibility', 'hidden'); mk.setAttribute('visibility', 'visible'); mk.setAttribute('transform', `translate(${pos(i)},0)`); mk.lastChild.setAttribute('cy', y(vs[i])); }); g.append(mk);
      c.crosshair({ n, pos, x0, x1: x0 + pw, y0: y0 - th + 4, y1: y0 + ph, dots: (i) => (rules.forEach((r) => r(i)), []), info: (i) => [X ? X.name(i) : names[i], [k, ...ys.filter((q) => q !== k)].slice(0, 8).map((q, z) => ({ color: z ? 'var(--gy-line-2)' : f, label: q, value: num(rows[i][q]) ?? '값 없음' }))] });
      const hit = c.svg.lastChild; hit.setAttribute('aria-label', k + ' 값 탐색'); for (const e of ['pointerleave', 'blur']) hit.addEventListener(e, () => rules.forEach((r) => r(null)));
    });
  },
});
