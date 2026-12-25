import G from '@gyeol/core';
G.element('gy-mega-menu', class extends G.Element {
  setup() {
    const all = this.$$('nav > details'), tops = this.$$('nav > a, nav > details > summary');
    const wide = (d) => getComputedStyle(d.lastElementChild).position === 'absolute';
    let t, hovered = 0;
    const shut = (focus) => all.forEach((d) => { if (d.open) { d.open = false; if (focus) d.firstElementChild.focus(); } });
    for (const d of all) {
      this.on(d, 'pointerenter', (e) => { if (e.pointerType !== 'mouse' || !wide(d)) return; clearTimeout(t); t = setTimeout(() => { if (!d.open) { d.open = true; hovered = Date.now(); } }, all.some((x) => x.open) ? 60 : 140); });
      this.on(d, 'pointerleave', (e) => { if (e.pointerType !== 'mouse' || !wide(d)) return; clearTimeout(t); t = setTimeout(shut, 280); });
      /* a click right after hover opened it should not close it again */
      this.on(d.firstElementChild, 'click', (e) => { if (Date.now() - hovered < 500) e.preventDefault(); });
    }
    this.on(this, 'keydown', (e) => {
      const at = tops.indexOf(document.activeElement);
      if (e.key === 'Escape') shut(true);
      else if (at >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); tops[(at + (e.key === 'ArrowRight' ? 1 : -1) + tops.length) % tops.length].focus(); }
      else if (at >= 0 && e.key === 'ArrowDown') { const d = tops[at].closest('details'); if (d) { e.preventDefault(); d.open = true; d.lastElementChild.querySelector('a').focus(); } }
    });
    this.on(this, 'focusout', (e) => { if (e.relatedTarget && !this.contains(e.relatedTarget)) shut(); });
    this.on(document, 'pointerdown', (e) => { if (!this.contains(e.target)) shut(); });
    this.off(() => clearTimeout(t));
  }
});
