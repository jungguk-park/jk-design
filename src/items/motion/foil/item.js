import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('foil', {
  params,
  mount(el, o) {
    const ac = new AbortController(), film = G.h('span', { class: o.over ? 'gy-foil-film is-over' : 'gy-foil-film', 'aria-hidden': 'true', 'data-pattern': o.pattern, style: { '--_k': o.strength } }, G.h('i', {}), G.h('i', {}), G.h('i', {}));
    el.classList.add('gy-foil'); el.append(film);
    const put = (n) => (v) => film.style.setProperty(n, v.toFixed(4)), cfg = { stiffness: 90, damping: 16 };
    const sx = G.spring(put('--_x'), cfg), sy = G.spring(put('--_y'), cfg);
    sx.jump(0.34); sy.jump(0.28);
    let off = () => {};
    if (G.touch) { if (!G.reduced) off = G.progress(el, (p) => { sx.set(p); sy.set(1 - p); }); }
    else if (!G.reduced) {
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); sx.set((e.clientX - r.left) / r.width); sy.set((e.clientY - r.top) / r.height); film.classList.add('is-lit'); }, { passive: true, signal: ac.signal });
      el.addEventListener('pointerleave', () => { sx.set(0.34); sy.set(0.28); film.classList.remove('is-lit'); }, { signal: ac.signal });
    }
    return () => { ac.abort(); off(); sx.stop(); sy.stop(); film.remove(); el.classList.remove('gy-foil'); };
  },
});
