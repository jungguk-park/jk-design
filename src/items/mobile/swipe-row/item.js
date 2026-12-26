import G from '@gyeol/core';
let current = null;
G.element('gy-swipe-row', class extends G.Element {
  setup() {
    this.acts = this.$('.gy-swipe-row-actions'); const row = this.firstElementChild; if (!this.acts || !row) return;
    const id = G.id(this.acts, 'gy-swipe');
    /* Firefox puts every scroll container in the Tab order: the more button already does that job */
    this.tabIndex = -1;
    this.more ||= G.h('button', { type: 'button', class: 'gy-swipe-row-more', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': (this.str('label') + ' 동작 보기').trim(), html: G.svg('ellipsis-vertical') });
    if (!this.more.isConnected) row.append(this.more);
    this.on(this.more, 'click', () => this.toggle(!this.open));
    let raf = 0;
    this.on(this, 'scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; this.sync(); }); }, { passive: true });
    this.on(this.acts, 'focusin', () => this.toggle(true));
    this.on(this, 'keydown', (e) => { if (e.key === 'Escape' && this.open) { e.stopPropagation(); this.more.focus({ preventScroll: true }); this.toggle(false); } });
    this.on(this.acts, 'click', (e) => { const b = e.target.closest('button, a'); if (!b) return; if (this.emit('gy-action', { action: b.dataset.action }) && b.localName === 'button') this.toggle(false); });
    this.on(document, 'pointerdown', (e) => { if (this.open && !this.contains(e.target)) this.toggle(false); });
    this.off(() => { cancelAnimationFrame(raf); if (current === this) current = null; });
    this.sync();
  }
  get open() { return this.hasAttribute('open'); }
  sync() {
    const o = this.scrollLeft > this.acts.offsetWidth / 2; if (o === this.open) return;
    this.toggleAttribute('open', o); this.more.setAttribute('aria-expanded', o);
    if (o) { if (current && current !== this) current.toggle(false); current = this; }
    this.emit('gy-toggle', { open: o });
  }
  toggle(on) { this.scrollTo({ left: on ? this.acts.offsetWidth : 0, behavior: G.reduced ? 'instant' : 'smooth' }); }
  /* slide out and collapse, then remove from the page */
  async dismiss() {
    const el = this.closest('li') || this;
    if (!G.reduced) { el.style.overflow = 'clip'; await el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: el.offsetHeight + 'px', opacity: 0, offset: 0.45 }, { height: 0, opacity: 0 }], { duration: 320, easing: 'cubic-bezier(0.22,0.8,0.24,1)' }).finished; }
    el.remove();
  }
});
