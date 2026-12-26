import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, clearSpot, cols, crosses, dodge, fit, focus, ground, num, pairs, uid, xScale } from '../_kit.js';
import { params } from './item.json';
G.chart('line', {
  params,
  render(c) {
    ground(c);
    const { x: xk, y: ys } = cols(c), P = c.params, rows = c.data, n = rows.length, hl = P.highlight, on = (k) => !hl || k === hl;
    const col = (k, j) => (on(k) ? c.color(hl ? 0 : j, hl ? 1 : ys.length) : 'var(--gy-text-3)'), notes = pairs(attr(c, 'annotate')), limits = pairs(attr(c, 'limit')).map(([t, v]) => [t, +v]);
    const all = ys.flatMap((k) => rows.map((d) => num(d[k]))).filter((v) => v != null).concat(limits.map((l) => l[1])), [lo, hi] = d3.extent(all);
    const zero = P.area || P.base === 'zero' || (P.base === 'auto' && lo >= 0 && (hi - lo) / hi > 0.5), y = d3.scaleLinear([zero ? Math.min(0, lo) : lo, zero ? Math.max(0, hi) : hi], [0, 1]).nice(5);
    /* series are named at their ends while they fit; otherwise the legend takes over */
    const ends = ys.map((k, j) => { let i = n - 1; while (i >= 0 && num(rows[i][k]) == null) i--; return i < 0 ? null : { k, j, i, v: num(rows[i][k]), color: col(k, j) }; }).filter(Boolean);
    const direct = ys.length <= (c.narrow ? 4 : 8), fold = !direct && ys.includes(hl), txt = (e) => (ys.length === 1 ? c.val(e.v) : c.narrow ? e.k : `${e.k} ${c.fmt(e.v)}`);
    const R = direct ? Math.min(c.W * 0.34, Math.max(...ends.map((e) => c.measure(txt(e)))) * 1.06 + 20) : 10, top0 = notes.length ? 40 : 12,
      /* a limit near the top edge needs a line of its own for the name above it */
      top = top0 + (limits.some(([, v]) => (1 - y(v)) * (c.H - 28 - top0) < 18) ? 16 : 0);
    y.range([c.H - 28, top]); const L = c.yPad(y), X = xScale(c, rows.map((d) => String(d[xk])), L + 6, c.W - R), B = c.H - 28;
    c.yAxis(y, L, c.W - R + 6); X.axis(c.H - 8);
    const curve = { smooth: d3.curveMonotoneX, straight: d3.curveLinear, step: d3.curveStepAfter }[P.curve], ok = (k) => (d) => num(d[k]) != null, order = [...ys.keys()].sort((a, b) => on(ys[a]) - on(ys[b]));
    let lvl = -1e9, row = 0; const leads = [];
    notes.map(([a, t]) => ({ x: X.at(a), t })).filter((a) => a.x != null).sort((a, b) => a.x - b.x).forEach((a) => {
      const w = c.measure(a.t), an = a.x + w / 2 > c.W - 4 ? 'end' : a.x - w / 2 < L ? 'start' : 'middle', left = an === 'end' ? a.x - w : an === 'start' ? a.x : a.x - w / 2; row = left < lvl + 10 ? 1 - row : 0; lvl = Math.max(lvl, left + w); leads.push(a.x);
      const g = s('g', {}, s('line', { x1: a.x, x2: a.x, y1: row ? 34 : 18, y2: B, class: 'gy-ch-lead' }), c.text(a.x, row ? 29 : 13, a.t, { 'text-anchor': an, class: 'gy-ax is-2' })); c.svg.append(g); c.fade(g, 700);
    });
    limits.forEach(([, v]) => c.svg.append(s('line', { x1: L, x2: c.W - R + 6, y1: y(v), y2: y(v), class: 'gy-ch-ref' })));
    const sets = ys.map((k) => ({ key: k, nodes: [] }));
    order.forEach((j) => {
      const k = ys[j], color = col(k, j), g = s('g', { opacity: on(k) ? 1 : 0.42 }), line = d3.line().defined(ok(k)).x((d) => X.pos(rows.indexOf(d))).y((d) => y(num(d[k]))).curve(curve);
      if (P.area && on(k)) { const id = uid(); const a = s('path', { d: d3.area().defined(ok(k)).x((d) => X.pos(rows.indexOf(d))).y0(y(Math.max(0, y.domain()[0]))).y1((d) => y(num(d[k]))).curve(curve)(rows), fill: `url(#${id})` }); g.append(s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': color, 'stop-opacity': ys.length > 1 ? 0.16 : 0.3 }), s('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0.02 })), a); c.fade(a, 450); }
      /* missing stretches are bridged with dots, never drawn as if measured */
      let prev = -1; rows.forEach((d, i) => { if (!ok(k)(d)) return; if (prev >= 0 && i - prev > 1) g.append(s('line', { x1: X.pos(prev), y1: y(num(rows[prev][k])), x2: X.pos(i), y2: y(num(d[k])), stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '1 6', 'stroke-linecap': 'round' })); if ((prev < 0 || i - prev > 1) && (i === n - 1 || !ok(k)(rows[i + 1]))) g.append(s('circle', { cx: X.pos(i), cy: y(num(d[k])), r: 3, fill: color })); prev = i; });
      const path = s('path', { d: line(rows), fill: 'none', stroke: color, 'stroke-width': on(k) && hl ? 3 : 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); g.append(path); c.svg.append(g); c.draw(path, j * 90); sets[j].nodes.push(g);
      if (P.dots) rows.forEach((d, i) => ok(k)(d) && g.append(s('circle', { cx: X.pos(i), cy: y(num(d[k])), r: 4, fill: color, class: 'gy-ch-ring' })));
    });
    if (direct) dodge(ends.map((e) => Object.assign(e, { y: y(e.v) })), 17, 8, B).forEach((e) => {
      const x0 = X.pos(e.i), x1 = c.W - R + 12, g = s('g', {}, s('circle', { cx: x0, cy: e.y, r: 4.5, fill: e.color, class: 'gy-ch-ring' }), Math.abs(e.ly - e.y) > 5 || e.i < n - 1 ? s('path', { d: `M${x0 + 6},${e.y}L${x1 - 2},${e.ly}`, class: 'gy-ch-lead' }) : null, c.text(x1, e.ly + 4, fit(c, txt(e), R - 12, 12.6), { 'text-anchor': 'start', class: on(e.k) ? 'gy-ax is-strong' : 'gy-ax' }));
      c.svg.append(g); c.fade(g, 800); sets[e.j].nodes.push(g);
    });
    /* a legend of look-alike grey keys says nothing: the muted series share one */
    else c.legend(fold ? [{ label: hl, color: col(hl) }, { label: `나머지 ${ys.length - 1}개`, color: col('') }] : ys.map((k, j) => ({ label: k, color: col(k, j) })), 'line');
    focus(c, fold ? [{ key: 1, nodes: sets[ys.indexOf(hl)].nodes }, { key: 0, nodes: sets.flatMap((x) => (on(x.key) ? [] : x.nodes)) }] : sets);
    /* the name of a limit goes where no line, note or other limit is; with no such place it moves to the legend */
    const hit = crosses(ys.map((k) => rows.map((d, i) => [X.pos(i), num(d[k])]).filter((p) => p[1] != null).map(([a, b]) => [a, y(b)]))), used = [], extra = [];
    limits.forEach(([t, v]) => { const str = `${t} ${c.val(v)}`, w = c.measure(str), at = clearSpot(L + 4, c.W - R, y(v), w, (a, p, b, q) => hit(a, p, b, q) || leads.some((x) => x > a && x < b) || used.some((u) => a < u[2] && b > u[0] && p < u[3] && q > u[1]) || limits.some(([, o]) => o !== v && y(o) > p && y(o) < q), 0, B); if (at) { used.push([at.x, at.y - 12, at.x + w, at.y + 4]); c.svg.append(c.text(at.x, at.y, str, { 'text-anchor': 'start', class: 'gy-ax is-2 gy-ch-halo' })); } else extra.push({ label: str, color: 'var(--gy-text-2)', kind: 'dash' }); });
    if (extra.length) c.legend(Object.assign(extra, { force: true }));
    c.crosshair({ n, pos: X.pos, x0: L, x1: c.W, y0: top, y1: B, near: (d) => sets.forEach((x) => x.nodes.forEach((g) => g.classList.toggle('is-near', !!d && x.key === d.label))), dots: (i) => ys.map((k, j) => ({ y: y(num(rows[i][k])), color: col(k, j), v: num(rows[i][k]), label: k })).filter((d) => d.v != null), info: (i) => [X.name(i), ys.map((k, j) => ({ color: col(k, j), label: k, value: num(rows[i][k]) ?? '값 없음' }))] });
  },
});
