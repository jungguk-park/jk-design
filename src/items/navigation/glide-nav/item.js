import G from '@gyeol/core';
import { ink } from '../ink.js';
G.element('gy-glide-nav', class extends G.Element {
  setup() {
    const nav = this.firstElementChild, mark = ink(nav, 'gy-glide-ink');
    const home = () => mark.to(this.$('[aria-current="page"]'));
    home();
    this.on(nav, 'pointerover', (e) => { const a = e.target.closest('a'); if (a && e.pointerType !== 'touch') mark.to(a); });
    this.on(nav, 'pointerleave', () => { const f = document.activeElement; if (nav.contains(f) && f.matches(':focus-visible')) mark.to(f); else home(); });
    this.on(nav, 'focusin', (e) => { if (e.target.matches(':focus-visible')) mark.to(e.target); });
    this.on(nav, 'focusout', (e) => { if (!nav.contains(e.relatedTarget)) home(); });
    const mo = new MutationObserver(home); mo.observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    this.off(() => { mo.disconnect(); mark.remove(); });
  }
});
