import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { bar, cols, ground, num, size, uid } from '../_kit.js';
import { params } from './item.json';
G.chart('sparkline', {
  params, height: 32,
  render(c) {
    ground(c);
    const P = c.params, one = typeof c.data[0] !== 'object' || c.data[0] === null, k = one ? null : cols(c), v = c.data.map((d) => num(one ? d : d[k.y[0]])), n = v.length, W = Math.max(40, c.el.clientWidth), H = Math.max(16, c.el.clientHeight), ok = v.filter((q) => q != null), last = v.findLastIndex((q) => q != null), col = P.tone === 'auto' ? (ok[ok.length - 1] >= ok[0] ? 'var(--gy-success)' : 'var(--gy-danger)') : P.tone === 'muted' ? 'var(--gy-text-3)' : c.color(0);
    size(c, W, H); c.svg.setAttribute('aria-label', `${c.svg.getAttribute('aria-label')}. 처음 ${c.val(ok[0])}, 마지막 ${c.val(ok[ok.length - 1])}, 최저 ${c.val(d3.min(ok))}, 최고 ${c.val(d3.max(ok))}`);
    let at;
    if (P.mode === 'line') {
      const x = d3.scaleLinear([0, n - 1], [4, W - 5]), y = d3.scaleLinear(d3.extent(ok), [H - 5, 5]), ln = d3.line().defined((q) => q != null).x((_, i) => x(i)).y((q) => y(q)).curve(d3.curveMonotoneX), id = uid(), p = s('path', { d: ln(v), fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); at = (i) => [x(i), y(v[i])];
      if (P.fill) { const a = s('path', { d: d3.area().defined((q) => q != null).x((_, i) => x(i)).y0(H).y1((q) => y(q)).curve(d3.curveMonotoneX)(v), fill: `url(#${id})` }); c.svg.append(s('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': col, 'stop-opacity': 0.28 }), s('stop', { offset: 1, 'stop-color': col, 'stop-opacity': 0 })), a); c.fade(a, 400); }
      c.svg.append(p); c.draw(p); const e = s('circle', { cx: x(last), cy: y(v[last]), r: 3.5, fill: col, class: 'gy-ch-ring', style: 'stroke-width:1.5' }); c.svg.append(e); c.fade(e, 900);
    } else {
      const win = P.mode === 'winloss', b = d3.scaleBand(d3.range(n), [0, W]).paddingInner(0.28), y = d3.scaleLinear(win ? [-1, 1] : [Math.min(0, d3.min(ok)), Math.max(0, d3.max(ok))], [H - 1, 1]), val = (q) => (win ? Math.sign(q) : q); at = (i) => [b(i) + b.bandwidth() / 2, y(val(v[i]))];
      v.forEach((q, i) => { if (!q) return; const t = val(q), p = s('path', { d: bar(b(i), Math.min(y(0), y(t)) + (win && q < 0 ? 1 : 0), b.bandwidth(), Math.max(1, Math.abs(y(t) - y(0)) - (win ? 1 : 0)), 2, t > 0 ? 'up' : 'down'), fill: q < 0 ? (win ? c.color(1) : `color-mix(in oklab, ${col} 45%, var(--ground))`) : win || i === last ? col : `color-mix(in oklab, ${col} 45%, var(--ground))` }); c.svg.append(p); c.grow(p, 'y', y(0), i * 14); });
    }
    const dot = s('circle', { r: 3, fill: col, class: 'gy-ch-ring', style: 'stroke-width:1.5', visibility: 'hidden' }); if (P.mode === 'line') c.svg.append(dot);
    const move = (e) => { const b = c.svg.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W; let i = d3.minIndex(v, (q, j) => (q == null ? 1e9 : Math.abs(at(j)[0] - px))); if (i < 0) return; const p = at(i); dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); dot.setAttribute('visibility', 'visible'); c.tip(e, one ? '' : c.data[i][k.x], [{ color: col, label: one ? `${i + 1}번째` : k.y[0], value: v[i] }]); };
    c.svg.addEventListener('pointermove', move); c.svg.addEventListener('pointerdown', move); c.svg.addEventListener('pointerleave', () => { dot.setAttribute('visibility', 'hidden'); c.hideTip(); });
  },
});
