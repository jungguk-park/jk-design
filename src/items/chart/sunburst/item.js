import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { partition } from 'd3-hierarchy';
import { crumbs, empty, enter, fit, focus, ground, ink, keyList, pct, press, size, state, tint } from '../_kit.js';
import { branch, pathOf, tree, walk } from '../_tree.js';
import { params } from './item.json';
G.chart('sunburst', {
  params, height: (W) => Math.min(W, 420),
  render(c) {
    ground(c);
    const root = partition()(tree(c).sort((a, b) => b.value - a.value)); if (!root.value) return empty(c); const st = state(c), go0 = walk(root, st.path), at = go0.value ? go0 : root, nr = c.narrow, S = Math.min(c.W, 420), R = S / 2 - 2, levels = Math.min(c.params.rings, root.height), hole = R * 0.3, ring = (R - hole) / levels, cx = nr ? c.W / 2 : S / 2, kids = (at.children || []).filter((n) => n.value);
    if (nr) size(c, c.W, S + 20 + kids.length * 32);
    const go = (n) => { st.view = view; st.path = pathOf(n).slice(1); c.hideTip(); st.focus = true; c.redraw(); }, view = [at.x0, at.x1, at.depth], old = st.view; st.view = null;
    crumbs(c, pathOf(at), (i) => go(at.ancestors().reverse()[i]));
    const g = s('g', { transform: `translate(${cx},${S / 2})` }), box = (n, v) => { const k = 2 * Math.PI / (v[1] - v[0]), d = n.depth - v[2]; return { startAngle: G.clamp((n.x0 - v[0]) * k, 0, 2 * Math.PI), endAngle: G.clamp((n.x1 - v[0]) * k, 0, 2 * Math.PI), innerRadius: Math.max(0, hole + (d - 1) * ring), outerRadius: Math.max(0, G.clamp(hole + d * ring - 2, 0, R)) }; };
    const arc = d3.arc().cornerRadius(3).padAngle((a) => Math.min(0.008, (a.endAngle - a.startAngle) / 4)).padRadius(R), shown = (n, v) => n.depth > v[2] && n.depth <= v[2] + levels && n.x1 > v[0] + 1e-9 && n.x0 < v[1] - 1e-9;
    const col = (n) => tint(c.color(branch(root, n)), Math.max(40, 100 - (n.depth - 1) * 26)), nodes = root.descendants().filter((n) => n.depth && (shown(n, view) || (old && shown(n, old)))).map((n) => {
      const p = s('path', { fill: col(n) }), keep = shown(n, view); if (keep) { c.inspect(p, () => [pathOf(n).slice(1).join(' › '), [{ color: col(n), label: pct(n.value / at.value, 1), value: n.value }]]); if (n.children) press(c, p, () => go(n)); } g.append(p); return { n, p, keep };
    });
    const t0 = c.animate && !old ? 0 : 1, texts = s('g', { 'pointer-events': 'none' });
    enter(c, old ? 700 : 900, (t) => { const v = old ? view.map((x, i) => old[i] + (x - old[i]) * t) : view; nodes.forEach(({ n, p, keep }) => { const b = box(n, v); if (!t0) { b.startAngle *= t; b.endAngle *= t; } p.setAttribute('d', b.outerRadius <= b.innerRadius || b.endAngle - b.startAngle < 1e-4 ? '' : arc(b)); if (!keep) t === 1 ? p.remove() : p.setAttribute('opacity', 1 - t); }); }, c.animate || !!old);
    nodes.filter((o) => o.keep).forEach(({ n }) => { const b = box(n, view), a = (b.startAngle + b.endAngle) / 2, r = (b.innerRadius + b.outerRadius) / 2; if ((b.endAngle - b.startAngle) * r < 17) return; const flat = (b.endAngle - b.startAngle) * r > ring * 1.1 && b.endAngle - b.startAngle > 0.5 && b.endAngle - b.startAngle < 6.2, w = flat ? Math.min(Math.abs(Math.sin(a)) > 0.6 ? ring : ring * 2, 2 * r * Math.sin(Math.min(1.5, (b.endAngle - b.startAngle) / 2))) - 10 : ring - 12, l = fit(c, n.data.name, w); if (!l || (l.endsWith('…') && l.length < 4)) return; const deg = a * 180 / Math.PI; texts.append(s('text', { class: 'gy-ax is-strong', 'text-anchor': 'middle', dy: '.35em', transform: flat ? `translate(${Math.sin(a) * r},${-Math.cos(a) * r})` : `rotate(${deg - 90}) translate(${r},0) rotate(${deg > 180 ? 180 : 0})`, style: `fill:${ink(col(n))}` }, l)); });
    if (old && !G.reduced) texts.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 900); else c.fade(texts, 800);
    const v = c.val(at.value), mid = s('g', {}, s('circle', { r: hole - 4, fill: 'transparent' }), c.text(0, -9, fit(c, at.data.name, hole * 1.6), { class: 'gy-ax is-2' }), c.text(0, 14, v, { class: 'gy-ax is-big', style: `font-size:${Math.min(24, hole * 1.65 / c.measure(v, 1))}px` })); if (at.parent) { mid.append(c.text(0, 32, '위로')); press(c, mid, () => go(at.parent)); c.inspect(mid, () => [`${at.parent.data.name}(으)로 돌아가기`, []]); }
    g.append(texts, mid); c.svg.append(g);
    const kx = nr ? 0 : S + 48, kw = Math.min(440, c.W - kx);
    if (kw > 200) { const rows = keyList(c, kids.slice(0, 11).map((n) => ({ label: n.data.name, value: n.value, share: n.value / at.value, color: col(n) })), kx, nr ? S + 20 : Math.max(0, S / 2 - Math.min(11, kids.length) * 17), kw, nr ? 32 : 34); focus(c, kids.slice(0, 11).map((n, i) => ({ key: n.data.name, on: [rows[i]], nodes: nodes.filter((o) => o.keep && o.n.ancestors().includes(n)).map((o) => o.p) })), false); rows.forEach((r, i) => kids[i].children && ((r.style.cursor = 'pointer'), r.addEventListener('click', () => go(kids[i])))); }
    if (st.focus) { st.focus = false; setTimeout(() => (c.svg.parentNode?.querySelector('.gy-ch-crumbs button') || c.svg.querySelector('.gy-mark'))?.focus({ preventScroll: true })); }
  },
});
