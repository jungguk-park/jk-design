import G from '@gyeol/core';
import { place } from '../place.js';
import { params } from './item.json';
/* one tooltip element is shared by the whole page */
let tip, owner, stop, showT, hideT, had, warm = 0;
const hide = () => {
  clearTimeout(showT); clearTimeout(hideT); if (!owner) return;
  had ? owner.setAttribute('aria-describedby', had) : owner.removeAttribute('aria-describedby'); owner = null; stop(); warm = Date.now(); tip.hidePopover();
};
const show = (el, o) => {
  clearTimeout(hideT); if (owner === el) return; hide();
  if (!tip) {
    tip = G.h('div', { class: 'gy-tooltip', role: 'tooltip', popover: 'manual', id: 'gy-tooltip' });
    tip.addEventListener('pointerenter', () => clearTimeout(hideT)); tip.addEventListener('pointerleave', later);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && owner) hide(); });
  }
  const home = el.closest('dialog, [popover]') || document.body; if (tip.parentNode !== home) home.append(tip);
  tip.replaceChildren(o.text, ...(o.key ? [G.h('kbd', null, o.key)] : []));
  tip.toggleAttribute('data-warm', Date.now() - warm < 300);
  owner = el; had = el.getAttribute('aria-describedby'); el.setAttribute('aria-describedby', (had ? had + ' ' : '') + 'gy-tooltip');
  tip.showPopover(); stop = place(tip, el, { side: o.side, gap: 6 });
};
const later = () => { clearTimeout(hideT); hideT = setTimeout(hide, 120); };
G.behavior('tooltip', {
  params,
  mount(el, o) {
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    const wait = (ms) => { clearTimeout(showT); showT = setTimeout(() => show(el, o), ms); };
    on('pointerenter', (e) => { if (e.pointerType !== 'touch') { clearTimeout(hideT); wait(owner || Date.now() - warm < 300 ? 0 : 450); } });
    on('pointerleave', () => { clearTimeout(showT); if (owner === el) later(); });
    on('pointerdown', (e) => { if (e.pointerType === 'touch') wait(500); else hide(); });
    on('pointerup', (e) => { if (e.pointerType === 'touch') { clearTimeout(showT); clearTimeout(hideT); hideT = setTimeout(hide, 1800); } });
    on('focus', () => { if (el.matches(':focus-visible')) show(el, o); });
    on('blur', () => { if (owner === el) hide(); });
    return () => { ac.abort(); if (owner === el) hide(); };
  },
});
