import G from '@gyeol/core';
import { place } from '../place.js';
G.element('gy-hover-card', class extends G.Element {
  setup() {
    const [link, card] = this.children;
    if (!card.hasAttribute('popover')) card.popover = 'manual';
    /* line breaks around the link would show as a gap before a particle such as 에서 */
    for (const n of [...this.childNodes]) if (n.nodeType === 3 && !n.data.trim()) n.remove();
    let t, stop;
    const set = (open) => {
      clearTimeout(t); if (open === card.matches(':popover-open')) return;
      if (open) { card.showPopover(); stop = place(card, link, { side: this.str('side', 'bottom'), align: 'start', gap: 8 }); } else { stop(); card.hidePopover(); }
      this.emit('gy-toggle', { open });
    };
    const wait = (open, ms) => { clearTimeout(t); t = setTimeout(set, ms, open); };
    for (const el of [link, card]) {
      this.on(el, 'pointerenter', (e) => { if (e.pointerType !== 'touch') wait(true, el === card ? 0 : this.num('delay', 350)); });
      this.on(el, 'pointerleave', (e) => { if (e.pointerType !== 'touch') wait(false, 220); });
    }
    this.on(this, 'focusin', () => { if (link.matches(':focus-visible')) set(true); });
    this.on(this, 'focusout', (e) => { if (!this.contains(e.relatedTarget)) set(false); });
    this.on(document, 'keydown', (e) => { if (e.key === 'Escape' && card.matches(':popover-open')) { e.preventDefault(); if (card.contains(document.activeElement)) link.focus(); set(false); } });
    this.off(() => { clearTimeout(t); if (card.matches(':popover-open')) { stop(); card.hidePopover(); } });
  }
});
