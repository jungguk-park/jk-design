import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('spotlight', {
  params,
  mount(el, o) {
    if (G.touch) return;
    const ac = new AbortController(), cards = [...el.children].map((c) => {
      const light = G.h('span', { class: 'gy-spotlight-light', 'aria-hidden': 'true' });
      c.classList.add('gy-spotlight-card'); c.append(light); return [c, light];
    });
    el.classList.add('gy-spotlight'); el.style.setProperty('--_size', o.size / 2 + 'px'); el.style.setProperty('--_k', o.strength);
    el.addEventListener('pointermove', (e) => {
      const at = cards.map(([c]) => c.getBoundingClientRect());
      cards.forEach(([, light], i) => { light.style.setProperty('--_x', e.clientX - at[i].left + 'px'); light.style.setProperty('--_y', e.clientY - at[i].top + 'px'); });
    }, { passive: true, signal: ac.signal });
    return () => { ac.abort(); el.classList.remove('gy-spotlight'); cards.forEach(([c, light]) => { light.remove(); c.classList.remove('gy-spotlight-card'); }); };
  },
});
