import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('tilt', {
  params,
  mount(el, o) {
    if (G.touch || G.reduced) return;
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    el.classList.add('gy-tilt');
    const glare = G.h('span', { class: 'gy-tilt-glare', 'aria-hidden': 'true', style: { '--_g': o.glare } }); el.append(glare);
    const rx = G.spring((v) => el.style.setProperty('--_rx', v.toFixed(2) + 'deg')), ry = G.spring((v) => el.style.setProperty('--_ry', v.toFixed(2) + 'deg'));
    on('pointermove', (e) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; ry.set((x - 0.5) * 2 * o.max); rx.set((0.5 - y) * 2 * o.max); el.style.setProperty('--_x', x * 100 + '%'); el.style.setProperty('--_y', y * 100 + '%'); });
    on('pointerleave', () => { rx.set(0); ry.set(0); });
    return () => { ac.abort(); rx.stop(); ry.stop(); glare.remove(); el.classList.remove('gy-tilt'); };
  },
});
