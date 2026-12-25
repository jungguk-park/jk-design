import G from '@gyeol/core';
G.element('gy-read-progress', class extends G.Element {
  setup() {
    const ring = this.str('variant') === 'ring', target = this.str('for') && document.querySelector(this.str('for'));
    this.replaceChildren(ring
      ? G.h('button', { type: 'button', 'aria-label': '맨 위로', html: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.915"/><circle cx="18" cy="18" r="15.915"/></svg>' + G.svg('arrow-up') })
      : G.h('i', { 'aria-hidden': 'true' }));
    if (ring) this.on(this.firstChild, 'click', () => (target ? target.scrollIntoView({ behavior: G.reduced ? 'auto' : 'smooth' }) : scrollTo({ top: 0, behavior: G.reduced ? 'auto' : 'smooth' })));
    let done = false;
    this.off(G.onScroll(() => {
      const r = (target || document.documentElement).getBoundingClientRect(), span = r.height - innerHeight;
      const p = span > 0 ? G.clamp(-r.top / span) : +(r.bottom <= innerHeight);
      this.style.setProperty('--_p', p.toFixed(4));
      if (p >= 0.995 && !done && scrollY > 0) { done = true; this.emit('gy-complete'); }
    }));
  }
});
