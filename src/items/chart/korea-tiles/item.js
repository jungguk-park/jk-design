import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, focus, ground, ink, num, ramp, size } from '../_kit.js';
import { params } from './item.json';
const AT = { 인천: [0, 0], 서울: [1, 0], 경기: [2, 0], 강원: [3, 0], 충남: [0, 1], 세종: [1, 1], 충북: [2, 1], 경북: [3, 1], 전북: [0, 2], 대전: [1, 2], 대구: [2, 2], 울산: [3, 2], 광주: [0, 3], 전남: [1, 3], 경남: [2, 3], 부산: [3, 3], 제주: [0, 4] };
/* 서울특별시, 충청남도, 전북특별자치도 -> 서울, 충남, 전북 */
const short = (t) => { t = String(t).replace(/\s/g, ''); const m = t.match(/^(충청|전라|경상)(남|북)도/); return m ? { 충청: '충', 전라: '전', 경상: '경' }[m[1]] + m[2] : t.slice(0, 2); };
G.chart('korea-tiles', {
  params, height: 400,
  render(c) {
    ground(c);
    const { x, y } = cols(c), P = c.params, m = new Map(c.data.map((d) => [short(d[x]), num(d[y[0]])])), vs = [...m.values()].filter((v) => v != null), [lo, hi] = d3.extent(vs), div = P.scale === 'div', far = Math.max(hi - P.mid, P.mid - lo) || 1, col = (v) => (v == null ? 'transparent' : div ? c.div((v - P.mid) / far) : c.seq(0.05 + 0.95 * (v - lo) / (hi - lo || 1))), wide = c.W >= 620 && P.list, T = Math.min(84, c.W / 4), ox = wide ? 0 : (c.W - T * 4) / 2, sets = [];
    ramp(c, c.val(div ? P.mid - far : lo), c.val(div ? P.mid + far : hi), P.scale); size(c, c.W, T * 5);
    Object.entries(AT).forEach(([k, [i, j]], z) => {
      const v = m.get(k) ?? null, f = col(v), cx = ox + (i + 0.5) * T, cy = (j + 0.5) * T, o = { style: `fill:${v == null ? 'var(--gy-text-3)' : ink(f)}` }, t = v == null ? '–' : c.fmt(v), g = s('g', {}, s('rect', { x: ox + i * T + 1.5, y: j * T + 1.5, width: T - 3, height: T - 3, rx: 8, fill: f, stroke: v == null ? 'var(--gy-line-2)' : null, 'stroke-dasharray': '3 3' }), c.text(cx, cy - 3, k, { ...o, class: 'gy-ax is-strong', style: o.style + ';font-size:15px' }), c.text(cx, cy + 15, t, o));
      c.inspect(g, () => [k, [{ color: v == null ? null : f, label: y[0], value: v ?? '값 없음' }]]); c.svg.append(g); c.fade(g, (i + j) * 60); sets.push({ key: k, nodes: [g], on: [g] });
    });
    if (wide) {
      const rows = [...m].filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]), x0 = T * 4 + 56, rh = (T * 5) / rows.length, X = d3.scaleLinear([Math.min(0, lo), Math.max(0, hi)], [x0 + 44, c.W - Math.max(...vs.map((v) => c.measure(c.val(v)))) - 14]);
      rows.forEach(([k, v], i) => { const cy = (i + 0.5) * rh, a = Math.min(X(0), X(v)), w = Math.max(2, Math.abs(X(v) - X(0))), b = s('rect', { x: a, y: cy - 4, width: w, height: 8, rx: 3, fill: div ? col(v) : c.color(0) }), g = s('g', {}, s('rect', { x: x0, y: i * rh, width: c.W - x0, height: rh, fill: 'transparent' }), c.text(x0, cy + 4, k, { 'text-anchor': 'start', class: 'gy-ax is-2' }), b, c.text(Math.max(X(v), X(0)) + 8, cy + 4, c.val(v), { 'text-anchor': 'start', class: i < 3 ? 'gy-ax is-strong' : 'gy-ax' })); c.svg.append(g); c.grow(b, 'x', X(0), i * 25); const st = sets.find((q) => q.key === k); if (st) { st.nodes.push(g); st.on.push(g); } });
    }
    focus(c, sets, false);
  },
});
