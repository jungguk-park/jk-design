import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force';
import { empty, ground, links, place } from '../_kit.js';
import { params } from './item.json';
G.chart('network', {
  params, height: (W) => Math.round(G.clamp(W * 0.62, 340, 500)),
  render(c) {
    ground(c);
    const L = links(c).map((l) => ({ ...l, value: Math.max(0, l.value) })), given = (c.data.nodes || []).map((n) => ({ ...n, id: String(n.id) })), names = new Set(given.map((n) => n.id)); L.forEach((l) => [l.source, l.target].forEach((id) => { if (!names.has(id)) { names.add(id); given.push({ id }); } }));
    if (!given.length) return empty(c);
    const N = given, by = new Map(N.map((n) => [n.id, n])), groups = [...new Set(N.map((n) => n.group).filter(Boolean))], deg = new Map(N.map((n) => [n.id, 0])); L.forEach((l) => { deg.set(l.source, deg.get(l.source) + l.value); deg.set(l.target, deg.get(l.target) + l.value); });
    const r = d3.scaleSqrt([0, d3.max([...deg.values()]) || 1], [c.narrow ? 4 : 5, c.narrow ? 14 : 20]), W = c.W, H = c.H, rnd = G.rand(3); N.forEach((n) => { n.r = r(Math.max(0, n.value ?? deg.get(n.id))); n.x = W / 2 + (rnd() - 0.5) * W * 0.5; n.y = H / 2 + (rnd() - 0.5) * H * 0.5; });
    const E = L.map((l) => ({ ...l })), lw = d3.scaleSqrt([0, d3.max(E, (l) => l.value) || 1], [0.5, 5]), pull = Math.min(1, H / W), col = (n) => c.color(Math.max(0, groups.indexOf(n.group)));
    const k = Math.sqrt((W * H) / N.length) / 112, sim = forceSimulation(N).force('l', forceLink(E).id((n) => n.id).distance((l) => 62 * k + l.source.r + l.target.r).strength(0.5)).force('q', forceManyBody().strength(-300 * k * k)).force('x', forceX(W / 2).strength(0.075 * pull)).force('y', forceY(H / 2).strength(0.11)).force('c', forceCollide((n) => n.r + 7)).randomSource(rnd).stop(); sim.tick(260);
    const keep = () => N.forEach((n) => { n.x = G.clamp(n.x, n.r + 3, W - n.r - 3); n.y = G.clamp(n.y, n.r + 3, H - n.r - 3); }); keep();
    const lines = E.map((l) => { const e = s('line', { 'stroke-width': lw(l.value), stroke: 'color-mix(in oklab, var(--gy-text) 24%, var(--ground))', 'stroke-linecap': 'round', style: 'transition:opacity 160ms' }); c.svg.append(e); return e; });
    const near = new Map(N.map((n) => [n, new Set([n])])); E.forEach((l) => { near.get(l.source).add(l.target); near.get(l.target).add(l.source); });
    const lab = new Map(place(c, [...N].sort((a, b) => b.r - a.r).map((n) => ({ n, x: n.x, y: n.y, r: n.r + 1, text: n.id })), [0, 0, W, H]).map((q) => [q.p.n, q]));
    const show = (n) => { nodes.forEach((g, i) => g.classList.toggle('is-dim', !!n && !near.get(n).has(N[i]))); lines.forEach((e, i) => { const on = !n || E[i].source === n || E[i].target === n; e.style.opacity = on ? 1 : 0.12; e.style.stroke = n && on ? col(n) : ''; }); };
    const nodes = N.map((n, i) => {
      const q = lab.get(n), dot = s('circle', { r: n.r, fill: col(n), class: 'gy-ch-ring' }), g = s('g', { style: 'cursor:grab;touch-action:none' }, s('circle', { r: Math.max(16, n.r + 4), fill: 'transparent' }), dot, q ? c.text(q.x - n.x, q.y - n.y, n.id, { 'text-anchor': q.an, class: 'gy-ax is-2 gy-ch-halo', 'pointer-events': 'none' }) : null);
      c.inspect(g, () => [n.id, [...(n.group ? [{ color: col(n), label: attr(c), value: n.group }] : []), { label: '연결', value: `${near.get(n).size - 1}곳` }, ...(c.unit ? [{ label: '합계', value: deg.get(n.id) }] : [])]]);
      for (const [e, on] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) g.addEventListener(e, () => { if (!held) show(on ? n : null); });
      g.addEventListener('pointerdown', (e) => { if (e.button) return; g.setPointerCapture(e.pointerId); held = n; g.style.cursor = 'grabbing'; show(n); if (!G.reduced) sim.alphaTarget(0.25).restart(); });
      g.addEventListener('pointermove', (e) => { if (held !== n) return; const b = c.svg.getBoundingClientRect(); n.fx = G.clamp((e.clientX - b.left) * W / b.width, n.r, W - n.r); n.fy = G.clamp((e.clientY - b.top) * H / b.height, n.r, H - n.r); c.hideTip(); if (G.reduced) { n.x = n.fx; n.y = n.fy; draw(); } });
      for (const e of ['pointerup', 'pointercancel']) g.addEventListener(e, () => { if (held !== n) return; held = null; n.fx = n.fy = null; g.style.cursor = 'grab'; sim.alphaTarget(0); show(null); });
      if (c.animate) dot.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 600, delay: 250 + i * 18, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' });
      c.svg.append(g); return g;
    });
    let held = null; const draw = () => { keep(); E.forEach((l, i) => { const e = lines[i]; e.setAttribute('x1', l.source.x); e.setAttribute('y1', l.source.y); e.setAttribute('x2', l.target.x); e.setAttribute('y2', l.target.y); }); N.forEach((n, i) => nodes[i].setAttribute('transform', `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`)); };
    draw(); lines.forEach((e) => c.fade(e, 500)); sim.on('tick', draw); c.off(() => sim.stop());
    c.legend(groups.map((g, i) => ({ label: g, color: c.color(i) })), 'dot');
  },
});
const attr = (c) => c.el.getAttribute('group') || '묶음';
