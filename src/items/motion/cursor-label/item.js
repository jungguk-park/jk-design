import G from '@gyeol/core';
import { params } from './item.json';
/* one label is shared, so moving between neighbours changes its words instead of blinking */
let tag = null, owner = null, sx, sy;
const make = () => {
  tag = G.h('span', { class: 'gy-cursor-label', popover: 'manual', 'aria-hidden': 'true' }, G.h('b', {}));
  const cfg = { stiffness: 260, damping: 26 };
  sx = G.spring((v) => tag.style.setProperty('--_x', v.toFixed(1) + 'px'), cfg); sy = G.spring((v) => tag.style.setProperty('--_y', v.toFixed(1) + 'px'), cfg);
};
const hide = () => { owner = null; tag.classList.remove('is-on'); setTimeout(() => { if (!owner && tag.matches(':popover-open')) tag.hidePopover(); }, 220); };
G.behavior('cursor-label', {
  params,
  mount(el, o) {
    if (G.touch) return;
    if (!tag) make();
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { passive: true, signal: ac.signal });
    on('pointerenter', (e) => {
      const host = el.closest('dialog, body [data-theme], body [data-mode]') || document.body, fresh = !tag.matches(':popover-open');
      if (tag.parentNode !== host) host.append(tag);
      if (!tag.matches(':popover-open')) tag.showPopover();
      owner = el; tag.firstChild.textContent = o.label;
      if (fresh) { sx.jump(e.clientX); sy.jump(e.clientY); }
      requestAnimationFrame(() => tag.classList.toggle('is-on', !!owner));
    });
    on('pointermove', (e) => { const w = tag.offsetWidth, flip = e.clientX + w + 28 > innerWidth; sx.set(flip ? e.clientX - w - 32 : e.clientX); sy.set(e.clientY); });
    on('pointerleave', () => { if (owner === el) hide(); });
    return () => { ac.abort(); if (owner === el) hide(); };
  },
});
