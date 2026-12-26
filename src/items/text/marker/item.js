import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen, token } from '../../motion/_util.js';
const NS = 'http://www.w3.org/2000/svg', svg = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
const f = (n) => n.toFixed(1);
/* a smooth curve through points */
const curve = (p) => p.reduce((d, q, i) => { if (!i) return `M${f(q[0])} ${f(q[1])}`; const a = p[i - 2] || p[i - 1], b = p[i - 1], n = p[i + 1] || q; return `${d}C${f(b[0] + (q[0] - a[0]) / 6)} ${f(b[1] + (q[1] - a[1]) / 6)} ${f(q[0] - (n[0] - b[0]) / 6)} ${f(q[1] - (n[1] - b[1]) / 6)} ${f(q[0])} ${f(q[1])}`; }, '');
/* a pen stroke: the outline swells and thins with pressure */
const pen = (p, w, r) => {
  const L = [], R = [], n = p.length - 1, a = r() * 6, b = r() * 6;
  p.forEach((q, i) => { const t = i / n, u = p[Math.min(n, i + 1)], v = p[Math.max(0, i - 1)], dx = u[0] - v[0], dy = u[1] - v[1], l = Math.hypot(dx, dy) || 1; const k = (w / 2) * (0.72 + 0.22 * Math.sin(t * 5 + a) + 0.1 * Math.sin(t * 13 + b)) * Math.min(1, 0.35 + t * 9) * Math.min(1, 0.12 + (1 - t) * 6); L.push([q[0] - (dy / l) * k, q[1] + (dx / l) * k]); R.unshift([q[0] + (dy / l) * k, q[1] - (dx / l) * k]); });
  return curve(L) + curve(R).replace('M', 'L') + 'Z';
};
const line = (x0, y0, x1, y1, bow, r) => { const n = Math.max(5, Math.min(14, Math.round(Math.abs(x1 - x0) / 34))), s = r() * 6; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [G.lerp(x0, x1, t), G.lerp(y0, y1, t) + bow * (Math.sin(t * Math.PI) + 0.35 * Math.sin(t * 7 + s))]; }); };
const make = {
  highlight(b, em, r) {
    // a chisel tip: slanted ends, two edges that wander on their own
    const top = line(b.x - em * 0.12, b.y + b.h * 0.2 + r() * 2, b.x + b.w + em * 0.16, b.y + b.h * 0.15, em * 0.02, r), low = line(b.x + b.w + em * 0.08, b.y + b.h * 0.9, b.x - em * 0.2, b.y + b.h * 0.94 - r() * 2, em * 0.022, r);
    return [{ d: curve(top) + curve(low).replace('M', 'L') + 'Z', way: [[b.x - em * 0.3, b.y + b.h * 0.55], [b.x + b.w + em * 0.3, b.y + b.h * 0.55]], reach: b.h * 1.1 }];
  },
  underline: (b, em, r) => [stroke(line(b.x - em * 0.06, b.y + b.h * 0.95, b.x + b.w + em * 0.08, b.y + b.h * 0.92, -em * 0.045, r), em * 0.13, r)],
  double: (b, em, r) => [stroke(line(b.x - em * 0.05, b.y + b.h * 0.93, b.x + b.w + em * 0.1, b.y + b.h * 0.9, -em * 0.04, r), em * 0.11, r), stroke(line(b.x + b.w * 0.97, b.y + b.h * 1.03, b.x + b.w * 0.12, b.y + b.h * 1.02, em * 0.03, r), em * 0.09, r)],
  strike: (b, em, r) => [stroke(line(b.x - em * 0.12, b.y + b.h * 0.56, b.x + b.w + em * 0.12, b.y + b.h * 0.5, em * 0.04, r), em * 0.12, r)],
  circle(b, em, r) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + em * 0.34, ry = b.h / 2 + em * 0.06, n = 30, a0 = -2.45 + r() * 0.25, turn = Math.PI * 2 + 0.55;
    return [stroke(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + turn * t, g = 1 + 0.075 * (t - 0.5) + 0.02 * Math.sin(a * 3 + 1); return [cx + Math.cos(a) * rx * g, cy + Math.sin(a) * ry * (g + 0.05 * t)]; }), em * 0.095, r)];
  },
  box(b, em, r) {
    const p = em * 0.16, l = b.x - p, t = b.y + p * 0.2, R = b.x + b.w + p, B = b.y + b.h - p * 0.1, s = [[l - 3, t, R + 2, t - 1], [R, t - 4, R - 1, B + 3], [R + 3, B, l - 2, B + 1], [l, B + 3, l + 1, t - 3]];
    return s.map(([a, c, d, e]) => stroke(Math.abs(d - a) > 9 ? line(a, c, d, e, em * 0.02, r) : line(c, a, e, d, em * 0.015, r).map(([y, x]) => [x, y]), em * 0.09, r));
  },
};
const stroke = (way, w, r) => ({ d: pen(way, w, r), way, reach: w * 3 });
let seed = 11, uid = 0;
G.behavior('marker', {
  params,
  mount(el, o) {
    const sheet = svg('svg', { class: 'gy-marker-sheet', width: 1, height: 1, 'aria-hidden': 'true' }), my = seed++, id = 'gy-mk' + uid++; let drawn = G.reduced, anims = [], key = '';
    el.classList.add('gy-marker'); el.dataset.marker = o.type;
    /* Firefox paints a wrapped inline line by line: the sheet goes in the line that keeps it under the words (over them for strike) on every line */
    const under = o.type !== 'strike'; under ? el.prepend(sheet) : el.append(sheet);
    const ink = `var(--gy-${o.color || (o.type === 'highlight' ? 'fx-4' : 'accent')})`;
    el.style.setProperty('--_ink', ink); sheet.style.color = o.type === 'highlight' ? `light-dark(${ink}, color-mix(in oklab, ${ink} 42%, transparent))` : ink;
    const lay = (play) => {
      const at = sheet.getBoundingClientRect(), em = parseFloat(getComputedStyle(el).fontSize), rows = [];
      // boxes on the same line join into one stroke
      const range = document.createRange(); range.selectNodeContents(el); under ? range.setStartAfter(sheet) : range.setEndBefore(sheet);
      for (const b of range.getClientRects()) { if (b.width < 1) continue; const mid = b.top + b.height / 2, row = rows.find((q) => Math.abs(q.mid - mid) < b.height * 0.5); if (row) { row.l = Math.min(row.l, b.left); row.r = Math.max(row.r, b.right); } else rows.push({ mid, l: b.left, r: b.right }); }
      const next = rows.map((q) => [q.l - at.left, q.mid - at.top, q.r].map(Math.round)).join('|') + em; if (next === key && !play) return; key = next;
      anims.forEach((a) => a.cancel()); anims = []; const rnd = G.rand(my * 977), h = em * 1.22, easing = token(el, 'ease-inout'); let delay = o.delay;
      sheet.replaceChildren(...rows.flatMap((q, i) => make[o.type]({ x: q.l - at.left, y: q.mid - at.top - h / 2, w: q.r - q.l, h }, em, rnd).flatMap((s, j) => {
        const mid = `${id}-${i}-${j}`, way = svg('path', { d: curve(s.way), fill: 'none', stroke: '#fff', 'stroke-width': f(s.reach), pathLength: 1, 'stroke-dasharray': '1 2', 'stroke-dashoffset': drawn ? 0 : 1.001 });
        const xs = s.way.map((p) => p[0]), ys = s.way.map((p) => p[1]), m = s.reach, mask = svg('mask', { id: mid, maskUnits: 'userSpaceOnUse', x: f(Math.min(...xs) - m), y: f(Math.min(...ys) - m), width: f(Math.max(...xs) - Math.min(...xs) + 2 * m), height: f(Math.max(...ys) - Math.min(...ys) + 2 * m) }); mask.append(way);
        if (play) { const ms = o.duration * (s.way.length > 25 ? 1.25 : 1) * (j && o.type === 'box' ? 0.6 : 1) * (o.type === 'box' ? 0.6 : 1), a = way.animate({ strokeDashoffset: [1.001, 0] }, { duration: ms, delay, easing, fill: 'both' }); anims.push(a); delay += ms * 0.82; }
        return [mask, svg('path', { d: s.d, fill: 'currentColor', mask: `url(#${mid})` })];
      })));
    };
    lay(false);
    const off = drawn ? () => {} : onSeen(el, () => { drawn = true; key = ''; lay(true); });
    const ro = new ResizeObserver(() => { if (!anims.some((a) => a.playState === 'running')) lay(false); }); let host = el.parentElement; while (host && getComputedStyle(host).display.startsWith('inline')) host = host.parentElement; if (host) ro.observe(host);
    let dead = false; document.fonts.ready.then(() => { if (!dead) lay(false); });
    return () => { dead = true; off(); ro.disconnect(); anims.forEach((a) => a.cancel()); sheet.remove(); el.classList.remove('gy-marker'); delete el.dataset.marker; el.style.removeProperty('--_ink'); };
  },
});
