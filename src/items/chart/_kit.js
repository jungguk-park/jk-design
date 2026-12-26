/* Helpers shared by the chart items. Not an item: it is bundled into the charts that import it. */
import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';

/* black or white, whichever reads on that fill */
export const ink = (col) => `lch(from ${col} calc((52 - l) * 9999) 0 0)`;
export const tint = (col, pct) => `color-mix(in oklab, ${col} ${pct}%, var(--ground, var(--gy-surface)))`;
export const uid = (() => { let n = 0; return () => 'gyc' + ++n; })();
export const state = (c) => (c.el._chartState ||= {});
export const attr = (c, k, d) => c.el.getAttribute(k) || d;
export const list = (str) => (str || '').split(',').map((x) => x.trim()).filter(Boolean);
export const num = (v) => (v == null || v === '' || isNaN(v) ? null : +v);
/* "6월: 출시; 9월: 태풍" -> [['6월','출시'], ...] */
export const pairs = (str) => (str || '').split(';').map((p) => { const i = p.lastIndexOf(':'); return i < 0 ? null : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }).filter(Boolean);
export const pct = (v, d = 0) => (v * 100).toFixed(d).replace(/\.0+$/, '') + '%';

/* like c.series(), but looks at every row, so a series may begin with an empty cell */
export const cols = (c) => {
  const rows = c.data, keys = Object.keys(rows[0] || {}), isNum = (k) => rows.some((d) => typeof d[k] === 'number') && rows.every((d) => d[k] == null || d[k] === '' || typeof d[k] === 'number');
  const x = attr(c, 'x') || keys.find((k) => !isNum(k)) || keys[0], y = list(attr(c, 'y'));
  return { x, y: y.length ? y : keys.filter((k) => k !== x && isNum(k)) };
};
/* one column of numbers from [1,2,3] or from rows */
export const values = (c) => c.data.map((d) => num(typeof d === 'object' && d ? d[cols(c).y[0] ?? cols(c).x] : d)).filter((v) => v != null);

/* the colour the chart really sits on, for rings, gaps and halos */
export const ground = (c) => {
  const fig = c.svg.parentNode, set = () => { let e = c.el, v = 'var(--gy-bg)'; for (; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor, a = b === 'transparent' ? 0 : +(b.match(/\/\s*([\d.]+)\)/) || b.match(/rgba\([^)]*,\s*([\d.]+)\)/) || [0, 1])[1]; if (a >= 0.6) { v = b.replace(/\s*\/\s*[\d.]+\)/, ')'); break; } } fig.style.setProperty('--ground', v); };
  set();
  document.addEventListener('gy:theme', set); c.off(() => document.removeEventListener('gy:theme', set));
};
export const size = (c, W, H) => { c.W = W; c.H = H; c.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); c.svg.setAttribute('width', W); c.svg.setAttribute('height', H); };
export const empty = (c) => c.svg.replaceWith(G.h('p', { class: 'gy-chart-empty' }, attr(c, 'empty', '표시할 데이터가 없습니다')));
export const before = (c, node) => (c.svg.before(node), node);

/* the same number of decimals for every value of a set: 3.0 next to 3.6. Only for the default format */
export const even = (c, vals) => { const a = vals.filter((v) => v != null), f = attr(c, 'format', 'ko'), n = Math.min(2, Math.max(0, ...a.map((v) => (String(+v.toFixed(2)).split('.')[1] || '').length))); return n && f === 'ko' && a.every((v) => Math.abs(v) < 1e4) ? (v) => v.toLocaleString('ko-KR', { minimumFractionDigits: n, maximumFractionDigits: n }) + c.unit : c.val; };

/* shorten to a width */
export const fit = (c, str, w, px = 12) => { str = String(str); if (c.measure(str, px) <= w) return str; const g = [...str]; while (g.length > 1 && c.measure(g.join('') + '…', px) > w) g.pop(); return g.length > 1 ? g.join('').trimEnd() + '…' : ''; };
/* break at spaces into at most n lines */
export const wrap = (c, str, w, n = 2, px = 12) => { const out = ['']; for (const word of String(str).split(' ')) { const cur = out[out.length - 1], t = cur ? cur + ' ' + word : word; if (c.measure(t, px) <= w || !cur) out[out.length - 1] = t; else if (out.length < n) out.push(word); else { out[out.length - 1] = t; } } return out.map((l) => fit(c, l, w, px)); };
/* move labels apart vertically as little as possible: reads d.y, writes d.ly */
export const dodge = (items, gap, lo, hi) => {
  const a = [...items].sort((p, q) => p.y - q.y), B = [];
  a.forEach((d, i) => { let b = { v: d.y - i * gap, n: 1 }; while (B.length && B[B.length - 1].v > b.v) { const p = B.pop(); b = { v: (p.v * p.n + b.v * b.n) / (p.n + b.n), n: p.n + b.n }; } B.push(b); });
  let i = 0; for (const b of B) for (let k = 0; k < b.n; k++, i++) a[i].ly = G.clamp(b.v, lo, Math.max(lo, hi - (a.length - 1) * gap)) + i * gap;
  return items;
};
/* greedy label placement around points. pts: {x,y,r,text}. Boxes already in taken are kept clear */
export const place = (c, pts, box, px = 12, taken = []) => {
  const used = pts.map((p) => [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r]).concat(taken), hit = (a, own) => used.some((b, i) => i !== own && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  return pts.map((p, i) => { if (!p.text) return null; const w = c.measure(p.text, px) + 4, h = px + 3;
    for (const [x, y, an] of [[p.x + p.r + 5, p.y, 'start'], [p.x - p.r - 5, p.y, 'end'], [p.x, p.y - p.r - 10, 'middle'], [p.x, p.y + p.r + 10, 'middle']]) { /* above and below, the name slides sideways to stay inside */ const x0 = an === 'start' ? x : an === 'end' ? x - w : G.clamp(x - w / 2, box[0], Math.max(box[0], box[2] - w)), b = [x0, y - h / 2, x0 + w, y + h / 2]; if (b[0] < box[0] || b[2] > box[2] || b[1] < box[1] || b[3] > box[3] || hit(b, i)) continue; used.push(b); return { p, x: an === 'middle' ? x0 + w / 2 : x, y: y + 4, an }; }
    return null; }).filter(Boolean);
};

/* a free spot for the name of a reference line, or null. busy(left, top, right, bottom) -> true when something is drawn there */
export const clearSpot = (x0, x1, y, w, busy, lo, hi) => {
  for (const by of [y - 7, y + 16]) { if (by - 12 < lo || by + 4 > hi) continue; for (let k = 0; k <= 12; k++) { const x = x0 + (x1 - w - x0) * k / 12; if (x1 - w >= x0 && !busy(x - 3, by - 12, x + w + 3, by + 4)) return { x, y: by }; } }
  return null;
};
/* do any of these polylines pass through the box? */
export const crosses = (lines) => (a, t, b, u) => lines.some((l) => { for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]]; if (q[0] < a || p[0] > b) continue; const f = (x) => (q[0] === p[0] ? q[1] : p[1] + (q[1] - p[1]) * (G.clamp(x, p[0], q[0]) - p[0]) / (q[0] - p[0])), m = f(a), n = f(b); if (Math.min(m, n) < u + 3 && Math.max(m, n) > t - 3) return true; } return false; });

/* x positions for rows: a real time scale for ISO dates, even steps otherwise */
export const xScale = (c, names, x0, x1) => {
  const iso = names.length > 1 && names.every((n) => /^\d{4}-\d\d(-\d\d)?/.test(n));
  if (!iso) { const p = d3.scalePoint(names.map((_, i) => i), [x0, x1]); return { pos: (i) => p(i), name: (i) => String(names[i]), at: (v) => { const i = names.findIndex((n) => String(n) === v); return i < 0 ? null : p(i); }, axis: (y) => axisX(c, names.map((n, i) => ({ x: p(i), t: String(n) })), y) }; }
  const D = names.map((n) => new Date(n.length === 7 ? n + '-01T00:00' : n.slice(0, 10) + 'T00:00')), t = d3.scaleTime(d3.extent(D), [x0, x1]);
  const full = names[0].length === 7 ? (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월` : (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return { t, pos: (i) => t(D[i]), name: (i) => full(D[i]), at: (v) => { const d = new Date(v.length === 7 ? v + '-01T00:00' : v + 'T00:00'); return isNaN(d) ? null : t(d); }, axis: (y) => axisX(c, D.length <= 16 ? dataTicks(D, t) : timeTicks(t, (x1 - x0) / 76), y) };
};
/* a count that d3 answers with a single tick is raised until there are two */
export const timeTicks = (t, n) => { let k = Math.max(2, Math.min(9, n)), a = t.ticks(k); while (a.length < 2 && k < 9) a = t.ticks(++k); return a.map((d) => ({ x: t(d), t: d.getMonth() === 0 && d.getDate() === 1 ? d.getFullYear() + '년' : d.getDate() === 1 ? d.getMonth() + 1 + '월' : `${d.getMonth() + 1}/${d.getDate()}` })); };
/* with few rows every label is a date that is really in the data */
const dataTicks = (D, t) => { const months = D.every((d) => d.getDate() === 1); return D.map((d) => ({ x: t(d), t: !months ? `${d.getMonth() + 1}/${d.getDate()}` : d.getMonth() ? d.getMonth() + 1 + '월' : d.getFullYear() + '년' })); };
/* labels that keep clear of each other; the first and last stay inside the svg */
export const axisX = (c, ticks, y, o = {}) => {
  const span = ticks.length > 1 ? Math.abs(ticks[ticks.length - 1].x - ticks[0].x) / (ticks.length - 1) : c.W, cap = Math.max(76, span - 12); ticks = ticks.map((k) => ({ ...k, t: fit(c, k.t, cap) }));
  const g = s('g'), w = ticks.map((k) => c.measure(k.t) + 12); let end = -1e9; const step = Math.max(1, Math.ceil(Math.max(...w) / Math.max(1, Math.abs((ticks[ticks.length - 1].x - ticks[0].x) / Math.max(1, ticks.length - 1)))));
  ticks.forEach((k, i) => { if (i % step) return; const x = G.clamp(k.x, w[i] / 2 - 6, c.W - w[i] / 2 + 6); if (x - w[i] / 2 < end) return; end = x + w[i] / 2; if (o.grid) g.append(s('line', { x1: k.x, x2: k.x, y1: o.grid[0], y2: o.grid[1], class: 'gy-grid-line' })); g.append(c.text(x, y, k.t)); });
  c.svg.append(g); return g;
};
export const linTicks = (c, scale, n = 6) => scale.ticks(n).map((v) => ({ x: scale(v), t: c.fmt(v) }));

/* bar outline, rounded at the data end only */
export const bar = (x, y, w, h, r, dir) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); return dir === 'up' ? `M${x},${y + h}V${y + r}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}V${y + h}Z` : dir === 'down' ? `M${x},${y}V${y + h - r}q0,${r} ${r},${r}h${w - 2 * r}q${r},0 ${r},${-r}V${y}Z` : dir === 'right' ? `M${x},${y}H${x + w - r}q${r},0 ${r},${r}v${h - 2 * r}q0,${r} ${-r},${r}H${x}Z` : dir === 'left' ? `M${x + w},${y}H${x + r}q${-r},0 ${-r},${r}v${h - 2 * r}q0,${r} ${r},${r}H${x + w}Z` : dir === 'all' ? `M${x + r},${y}h${w - 2 * r}q${r},0 ${r},${r}v${h - 2 * r}q0,${r} ${-r},${r}h${2 * r - w}q${-r},0 ${-r},${-r}v${2 * r - h}q0,${-r} ${r},${-r}Z` : `M${x},${y}h${w}v${h}h${-w}Z`; };

/* tween for geometry that CSS cannot animate */
export const enter = (c, ms, fn, on = c.animate) => { if (!on || G.reduced) return fn(1); fn(0); const t = G.tween(ms, (k) => fn(Math.max(0, k))); c.off(() => t.cancel()); };
/* click plus Enter and Space on a mark */
export const press = (c, node, fn) => { node.style.cursor = 'pointer'; node.addEventListener('click', fn); node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }); setTimeout(() => node.setAttribute('role', 'button')); };
/* dim everything except one key. sets: [{key, nodes}]. The legend keys are wired too, in the same order */
export const focus = (c, sets, legend = true) => {
  const show = (k) => sets.forEach((x) => x.nodes.forEach((n) => n && n.classList.toggle('is-dim', k != null && (typeof k === 'function' ? !k(x.key) : x.key !== k))));
  if (legend) c.svg.parentNode.querySelectorAll('.gy-chart-key').forEach((k, i) => { if (!sets[i]) return; k.addEventListener('pointerenter', () => show(sets[i].key)); k.addEventListener('pointerleave', () => show(null)); });
  sets.forEach((x) => (x.on || []).forEach((n) => { n.addEventListener('pointerenter', () => show(x.key)); n.addEventListener('pointerleave', () => show(null)); if (!n.matches('.gy-mark')) return; /* a focus listener alone would make a plain svg node a tab stop */ n.addEventListener('focus', () => show(x.key)); n.addEventListener('blur', () => show(null)); }));
  return show;
};
/* legend for a continuous scale */
export const ramp = (c, lo, hi, kind = 'seq') => before(c, G.h('div', { class: 'gy-ch-ramp' }, G.h('span', {}, lo), G.h('i', { class: 'is-' + kind }), G.h('span', {}, hi)));
/* rows of swatch, name, value, share next to a part-to-whole figure */
export const keyList = (c, items, x, y, w, rh = 32) => items.map((d, i) => {
  const cy = y + rh * i + rh / 2, v = c.val(d.value), sw = c.measure('100%', 14) + 8, vw = c.measure(v) + 16, g = s('g', { class: 'gy-ch-keyrow' }, s('rect', { x, y: y + rh * i, width: w, height: rh, fill: 'transparent' }), i ? s('line', { x1: x, x2: x + w, y1: y + rh * i, y2: y + rh * i, class: 'gy-grid-line' }) : null,
    s('rect', { x, y: cy - 5, width: 10, height: 10, rx: 3, fill: d.color }), c.text(x + 20, cy + 5, fit(c, d.label, w - 20 - sw - vw, 14), { 'text-anchor': 'start', class: 'gy-ax is-name' }), c.text(x + w - sw, cy + 4, v, { 'text-anchor': 'end' }), c.text(x + w, cy + 5, pct(d.share), { 'text-anchor': 'end', class: 'gy-ax is-name is-strong' }));
  c.svg.append(g); c.fade(g, 200 + i * 60); return g;
});
/* breadcrumb of buttons for drill-down charts */
export const crumbs = (c, path, go) => before(c, G.h('nav', { class: 'gy-ch-crumbs', 'aria-label': '현재 위치' }, path.flatMap((p, i) => i === path.length - 1 ? G.h('span', { 'aria-current': 'true' }, p) : [G.h('button', { type: 'button', onclick: () => go(i) }, p), G.h('i', { 'aria-hidden': 'true', html: G.svg('chevron-right') })])));
/* gaussian kernel density over a grid */
export const kde = (vals, grid, k = 0.9) => { const sd = d3.deviation(vals) || 1, q = (d3.quantile(vals, 0.75) - d3.quantile(vals, 0.25)) / 1.34 || sd, h = k * Math.min(sd, q) * Math.pow(vals.length, -0.2) || 1; return grid.map((g) => d3.sum(vals, (v) => Math.exp(-0.5 * ((g - v) / h) ** 2)) / (vals.length * h * 2.5066)); };
/* [{source,target,value}] from rows or {links} */
export const links = (c) => { const rows = Array.isArray(c.data) ? c.data : c.data.links || [], k = Object.keys(rows[0] || {}), v = attr(c, 'value') || k.find((x) => typeof rows[0][x] === 'number'); return rows.map((r) => ({ source: String(r[attr(c, 'source', k[0])]), target: String(r[attr(c, 'target', k[1])]), value: v ? +r[v] || 0 : 1 })); };

G.css('chart-kit', `
.gy-chart-svg .is-dim{opacity:.14}
.gy-chart-svg .is-near{opacity:1}
.gy-chart-svg .is-near .gy-ax{fill:var(--gy-text)}
.gy-chart-svg [class],.gy-chart-svg path,.gy-chart-svg g{transition:opacity 160ms}
.gy-ax.is-name{font-size:14px;fill:var(--gy-text)}
.gy-ax.is-big{font-weight:var(--gy-fw-display);fill:var(--gy-text);font-variant-numeric:normal;letter-spacing:-.02em}
.gy-ax.is-2{fill:var(--gy-text-2)}
.gy-ch-halo{paint-order:stroke;stroke:var(--ground,var(--gy-surface));stroke-width:4px;stroke-linejoin:round}
.gy-ch-ring{stroke:var(--ground,var(--gy-surface));stroke-width:2}
.gy-dot{stroke:var(--ground,var(--gy-surface))}
.gy-chart-key i.is-ring{border-radius:50%;background:none;border:2px solid var(--k)}
.gy-ch-ref{stroke:var(--gy-text-2);stroke-width:1.5;stroke-dasharray:6 4;fill:none}
.gy-ch-lead{stroke:color-mix(in oklab,var(--gy-line-2) 65%,transparent);stroke-width:1;fill:none}
.gy-ch-ramp{display:flex;align-items:center;gap:.6rem;font-size:var(--gy-fs-xs);color:var(--gy-text-2);font-variant-numeric:tabular-nums}
.gy-ch-ramp i{width:min(9rem,40%);height:8px;border-radius:4px}
.gy-ch-ramp .is-seq{background:linear-gradient(90deg in oklab,var(--gy-seq-0),var(--gy-seq-1))}
.gy-ch-ramp .is-div{background:linear-gradient(90deg in oklab,var(--gy-div-neg),var(--gy-div-mid),var(--gy-div-pos))}
.gy-ch-cols{display:flex;flex-wrap:wrap;gap:.2rem .9rem;margin:0;padding:0;list-style:none;font-size:var(--gy-fs-sm);color:var(--gy-text)}
.gy-ch-cols b{margin-inline-end:.35rem;font-variant-numeric:tabular-nums}
.gy-ch-cols span{margin-inline-start:.35rem;color:var(--gy-text-3)}
.gy-ch-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.15rem;min-height:2rem;font-size:var(--gy-fs-sm)}
.gy-ch-crumbs button{border:0;background:none;padding:.3rem .5rem;margin-inline-start:-.5rem;border-radius:var(--gy-r-sm);color:var(--gy-primary-text);font-weight:var(--gy-fw-medium)}
.gy-ch-crumbs button:hover{background:var(--gy-primary-soft)}
.gy-ch-crumbs i{width:.9rem;height:.9rem;color:var(--gy-text-3);margin-inline-end:.5rem}.gy-ch-crumbs svg{display:block}
.gy-ch-crumbs span{font-weight:var(--gy-fw-bold)}
.gy-ch-ctl{display:flex;align-items:center;gap:var(--gy-sp-3);font-size:var(--gy-fs-sm);color:var(--gy-text-2)}
.gy-ch-ctl button{display:grid;place-items:center;width:2.75rem;height:2.75rem;flex:none;border:var(--gy-border) solid var(--gy-line-2);border-radius:var(--gy-r-control);background:var(--gy-surface);color:var(--gy-text)}
.gy-ch-ctl button:hover{background:var(--gy-surface-2)}
.gy-ch-ctl button svg{width:1.1rem;height:1.1rem}
.gy-ch-ctl input{flex:1;min-width:0;accent-color:var(--gy-primary);height:2.75rem;margin:0;background:none}
/* Firefox paints its own track light in dark mode too */
.gy-ch-ctl input::-moz-range-track{height:4px;border-radius:2px;background:color-mix(in oklab,var(--gy-text) 22%,transparent)}
.gy-ch-ctl input::-moz-range-progress{height:4px;border-radius:2px;background:var(--gy-primary)}
.gy-ch-ctl input::-moz-range-thumb{box-sizing:border-box;width:1rem;height:1rem;border:2px solid var(--gy-primary);border-radius:50%;background:var(--gy-overlay)}
@media (prefers-reduced-motion:reduce){.gy-chart-svg [class],.gy-chart-svg path,.gy-chart-svg g{transition:none}}
`);
