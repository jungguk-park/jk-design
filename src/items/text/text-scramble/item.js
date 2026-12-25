import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen, paper } from '../../motion/_util.js';
import { split, isHangul, join, build, CHO } from '../_split.js';
const pick = (s) => s[(Math.random() * s.length) | 0], LAT = 'ABCDEFGHJKLMNPQRSTUVWXYZ', SIGN = "/|-:·.'";
const noise = (c) => (isHangul(c) ? (Math.random() < 0.45 ? pick(CHO) : join((Math.random() * 19) | 0, pick([0, 4, 8, 13, 18, 20]), pick([0, 0, 1, 4, 8, 21]))) : /\d/.test(c) ? pick('0123456789') : /[a-z]/.test(c) ? pick(LAT).toLowerCase() : /[A-Z]/.test(c) ? pick(LAT) : pick(SIGN));
/* k 0..1 inside a glyph's own settling time */
const settle = (c, k) => { if (!isHangul(c)) return k < 0.6 ? noise(c) : c; const s = build(c); return s[Math.min(s.length - 1, Math.floor(k * s.length))]; };
G.behavior('text-scramble', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    let s = null, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); raf = 0; if (s) s.restore(); s = null; };
    const run = () => {
      if (raf) return; s = split(el, 'char');
      const cells = s.units.map((u) => ({ u, c: u.textContent, w: u.getBoundingClientRect().width })), n = cells.length, wind = Math.min(420, o.duration * 0.4);
      cells.forEach(({ u, w }) => { u.style.width = w + 'px'; u.classList.add('gy-scramble-c'); });
      const t0 = performance.now(); let last = -1;
      const step = (now) => {
        const t = now - t0, tick = Math.floor(t / 45);
        if (tick !== last) {
          last = tick; let open = 0;
          cells.forEach((x, i) => {
            if (x.done) return; const at = ((o.duration - wind) * i) / Math.max(1, n - 1), k = (t - at) / wind;
            if (k >= 1) { x.done = true; x.u.textContent = x.c; x.u.classList.add('is-set'); return; }
            open++; x.u.textContent = k > 0.4 ? settle(x.c, (k - 0.4) / 0.6) : noise(x.c); x.u.classList.toggle('is-near', k > 0.4);
          });
          if (!open) return stop();
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    if (o.on === 'view') { const off = onSeen(el, run); return () => { off(); stop(); }; }
    const host = el.closest('a, button') || el, ac = new AbortController();
    for (const t of ['pointerenter', 'focus']) host.addEventListener(t, run, { signal: ac.signal });
    return () => { ac.abort(); stop(); };
  }, true),
});
