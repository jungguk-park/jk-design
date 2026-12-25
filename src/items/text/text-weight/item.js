import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen, paper } from '../../motion/_util.js';
import { split } from '../_split.js';
G.behavior('text-weight', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    const s = split(el, 'char'), cells = s.units.map((u) => ({ u, w: o.min, to: o.min, x: 0, y: 0 })), ac = new AbortController(); let raf = 0;
    // each glyph keeps the width it has halfway, so neighbours never shift
    const fit = () => {
      cells.forEach(({ u }) => { u.style.width = ''; u.style.fontWeight = (o.min + o.max) / 2; });
      const wide = cells.map(({ u }) => u.getBoundingClientRect().width);
      cells.forEach((c, i) => { c.u.style.width = wide[i] + 'px'; c.u.style.fontWeight = c.w; });
    };
    const step = () => { let busy = false; for (const c of cells) { const d = c.to - c.w; if (Math.abs(d) < 0.5) continue; c.w += d * 0.14; c.u.style.fontWeight = c.w.toFixed(0); busy = true; } raf = busy ? requestAnimationFrame(step) : 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const aim = (px, py) => { const at = cells.map((c) => c.u.getBoundingClientRect()); cells.forEach((c, i) => { const r = at[i], k = G.clamp(1 - Math.hypot(px - r.left - r.width / 2, py - r.top - r.height / 2) / o.radius); c.to = o.min + (o.max - o.min) * k * k * (3 - 2 * k); }); kick(); };
    const calm = () => { cells.forEach((c) => { c.to = o.min; }); kick(); };
    s.units.forEach((u) => u.classList.add('gy-weight-c')); fit(); document.fonts.ready.then(() => { if (!ac.signal.aborted) fit(); });
    let w0 = el.clientWidth; const ro = new ResizeObserver(() => { if (el.clientWidth !== w0) { w0 = el.clientWidth; fit(); } }); ro.observe(el);
    let tour = null;
    const wave = () => { const r = el.getBoundingClientRect(); tour = G.tween(1900, (t) => { const b = el.getBoundingClientRect(); aim(b.left - o.radius + (r.width + 2 * o.radius) * t, b.top + b.height / 2); }, (t) => t); tour.then(calm); };
    const off = onSeen(el, wave);
    if (!G.touch) {
      document.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), m = o.radius; const near = e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; if (near) { if (tour) { tour.cancel(); tour = null; } aim(e.clientX, e.clientY); } else if (!tour) calm(); }, { passive: true, signal: ac.signal });
    }
    return () => { ac.abort(); off(); ro.disconnect(); if (tour) tour.cancel(); cancelAnimationFrame(raf); s.restore(); };
  }, true),
});
