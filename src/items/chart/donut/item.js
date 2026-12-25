import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, empty, enter, focus, ground, keyList, num, pct, size } from '../_kit.js';
import { params } from './item.json';
G.chart('donut', {
  params, height: (W, d) => (W < 480 ? Math.min(W * 0.7, 240) + 20 + Math.min(6, d.length) * 32 : 260),
  render(c) {
    ground(c);
    const { x, y } = cols(c); let rows = c.data.map((d) => ({ label: String(d[x]), value: Math.max(0, num(d[y[0]]) || 0) })).filter((d) => d.value);
    if (rows.length > 6) { const r = [...rows].sort((a, b) => b.value - a.value).slice(0, 5); rows = [...rows.filter((d) => r.includes(d)), { label: '기타', value: d3.sum(rows.filter((d) => !r.includes(d)), (d) => d.value), rest: true }]; }
    const sum = d3.sum(rows, (d) => d.value); if (!sum) return empty(c); rows.forEach((d, i) => { d.share = d.value / sum; d.color = d.rest ? 'var(--gy-text-3)' : c.color(i, rows.filter((q) => !q.rest).length); });
    const nr = c.narrow, R = nr ? Math.min(c.W * 0.35, 120) : 126, cx = nr ? c.W / 2 : R + 4, cy = R + 4, thick = R * (c.params.width / 100), arc = d3.arc().cornerRadius(4).padAngle(0.012).padRadius(R);
    const g = s('g', { transform: `translate(${cx},${cy})` }), name = c.text(cx, cy - R * 0.13, '', { class: 'gy-ax is-2', style: 'font-size:13px' }), val = c.text(cx, cy + R * 0.17, '', { class: 'gy-ax is-big' });
    const center = (d) => { name.textContent = d ? d.label : c.params.center; val.textContent = d ? pct(d.share, 1) : c.val(sum); val.style.fontSize = Math.min(34, (R - thick) * 1.75 / Math.max(1, c.measure(val.textContent, 1)), R * 0.3) + 'px'; };
    center(); const pie = d3.pie().value((d) => d.value).sort(null)(rows), nodes = pie.map((p, i) => { const n = s('path', { fill: rows[i].color }); c.inspect(n, () => [rows[i].label, [{ color: rows[i].color, label: pct(rows[i].share, 1), value: rows[i].value }]]); for (const [e, d] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) n.addEventListener(e, () => center(d && rows[i])); g.append(n); return n; });
    enter(c, 900, (t) => pie.forEach((p, i) => nodes[i].setAttribute('d', arc({ innerRadius: R - thick, outerRadius: R, startAngle: p.startAngle * t, endAngle: p.endAngle * t }))));
    c.svg.append(g, name, val);
    const top = nr ? 2 * R + 24 : Math.max(0, cy - rows.length * 17), kx = nr ? 0 : 2 * R + 48, kr = keyList(c, rows, kx, top, Math.min(c.W - kx, 440), nr ? 32 : 34);
    if (nr) size(c, c.W, top + rows.length * 32);
    focus(c, rows.map((d, i) => ({ key: i, nodes: [nodes[i], kr[i]], on: [nodes[i], kr[i]] })), false);
    kr.forEach((k, i) => { k.addEventListener('pointerenter', () => center(rows[i])); k.addEventListener('pointerleave', () => center()); });
  },
});
