import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('shake', {
  params,
  mount(el, o) {
    const ac = new AbortController(), d = o.distance;
    const shake = (t) => {
      if (G.reduced) return; const who = t.closest('[data-shake]') || t;
      who.getAnimations().forEach((a) => a.id === 'gy-shake' && a.cancel());
      who.animate({ translate: [0, -d, d * 0.8, -d * 0.55, d * 0.35, -d * 0.15, 0].map((v) => `${v}px 0px`) }, { duration: 430, easing: 'ease-in-out', id: 'gy-shake' });
    };
    el.addEventListener('invalid', (e) => shake(e.target), { capture: true, signal: ac.signal });
    el.addEventListener('gy-shake', (e) => shake(e.target), { signal: ac.signal });
    const mo = new MutationObserver((ms) => ms.forEach((m) => { if (m.target.getAttribute('aria-invalid') === 'true') shake(m.target); }));
    mo.observe(el, { subtree: true, attributes: true, attributeFilter: ['aria-invalid'] });
    return () => { ac.abort(); mo.disconnect(); };
  },
});
