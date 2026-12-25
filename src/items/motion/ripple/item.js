import G from '@gyeol/core';
import { params } from './item.json';
import { token } from '../_util.js';
G.behavior('ripple', {
  params,
  mount(el, o) {
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    const layer = G.h('span', { class: 'gy-ripple', 'aria-hidden': 'true' }); el.classList.add('gy-ripple-host'); el.append(layer);
    let down = null;
    const press = (px, py) => {
      if (layer.parentNode !== el) el.append(layer); // the label may have been rewritten
      const r = el.getBoundingClientRect(), mid = o.center || px == null, x = mid ? r.width / 2 : px - r.left, y = mid ? r.height / 2 : py - r.top;
      const R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
      const ink = G.h('i', { style: { left: x - R + 'px', top: y - R + 'px', width: 2 * R + 'px', height: 2 * R + 'px' } }); layer.append(ink);
      const grow = G.reduced ? null : ink.animate({ scale: [Math.min(0.3, 18 / R), 1], opacity: [0.6, 1] }, { duration: 260 + R * 0.9, easing: token(el, 'ease') });
      down = { ink, grow };
    };
    const lift = () => { if (!down) return; const { ink, grow } = down; down = null; const fade = () => { ink.animate({ opacity: [1, 0] }, { duration: 320, fill: 'forwards' }).finished.then(() => ink.remove(), () => {}); }; if (grow && grow.currentTime < 180) setTimeout(fade, 180 - grow.currentTime); else fade(); };
    on('pointerdown', (e) => { if (e.button === 0) press(e.clientX, e.clientY); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) on(t, lift);
    on('keydown', (e) => { if (!down && !e.repeat && (e.key === 'Enter' || e.key === ' ') && e.target === el) press(); });
    return () => { ac.abort(); layer.remove(); el.classList.remove('gy-ripple-host'); };
  },
});
