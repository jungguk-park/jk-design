import G from '@gyeol/core';
G.element('gy-navbar', class extends G.Element {
  setup() {
    const nav = this.$(':scope > nav');
    this.toggle ||= G.h('button', { type: 'button', class: 'gy-navbar-toggle', 'aria-label': '메뉴', 'aria-controls': G.id(nav, 'gy-navbar'), html: '<i></i><i></i>' });
    if (!this.toggle.isConnected) this.append(this.toggle);
    const set = (open) => { this.toggleAttribute('open', open); this.toggle.setAttribute('aria-expanded', open); };
    set(false);
    this.on(this.toggle, 'click', () => set(!this.hasAttribute('open')));
    this.on(nav, 'click', (e) => { if (e.target.closest('a')) set(false); });
    this.on(this, 'keydown', (e) => { if (e.key === 'Escape' && this.hasAttribute('open')) { set(false); this.toggle.focus(); } });
    this.on(document, 'pointerdown', (e) => { if (!this.contains(e.target)) set(false); });
    this.on(this, 'focusout', (e) => { if (e.relatedTarget && !this.contains(e.relatedTarget)) set(false); });
    /* works in the page or inside a scrolling box */
    let box = this.parentElement; while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    if (box === document.body || box === document.documentElement) box = null;
    const pos = () => (box ? box.scrollTop : scrollY);
    let last = pos();
    this.off(G.onScroll(() => {
      const y = pos(), top = this.offsetTop;
      this.toggleAttribute('data-stuck', y > 4 && !this.bool('static') && (box ? true : top <= y + 1));
      if (this.bool('hide-on-scroll') && Math.abs(y - last) > 6) { this.toggleAttribute('data-hidden', y > last && y > this.offsetHeight && !this.hasAttribute('open') && !this.matches(':focus-within')); last = y; }
    }));
    this.on(this, 'focusin', () => this.removeAttribute('data-hidden'));
  }
});
