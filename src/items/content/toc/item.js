import G from '@gyeol/core';
const RING = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.915"/><circle cx="18" cy="18" r="15.915"/></svg>';
G.element('gy-toc', class extends G.Element {
  setup() {
    this.refresh();
    this.on(this, 'click', (e) => {
      if (e.target.closest('.gy-toc-toggle')) return this.open(!this.hasAttribute('data-open'));
      const a = e.target.closest('a[href^="#"]'), h = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!h || e.metaKey || e.ctrlKey) return;
      e.preventDefault(); this.open(false); this._pin = this._heads.indexOf(h); this.spy(); /* keep the chosen heading lit until the reader scrolls */
      history.replaceState(history.state, '', a.hash);
      h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
      h.scrollIntoView({ behavior: G.reduced ? 'auto' : 'smooth', block: 'start' });
    });
    this.on(document, 'keydown', (e) => { if (e.key === 'Escape' && this.hasAttribute('data-open')) { this.open(false); this._btn.focus(); } });
    this.on(document, 'pointerdown', (e) => { if (!this.contains(e.target)) this.open(false); });
    for (const t of ['wheel', 'touchmove', 'keydown']) this.on(document, t, () => { this._pin = -1; }, { passive: true });
    this.off(G.onScroll(() => this.spy()));
    let box = this.parentElement; while (box && !box.contains(this._target)) box = box.parentElement;
    /* switching layout changes the size of the observed box: done inside the observer callback that is a ResizeObserver loop error in WebKit, so it waits a frame */
    const mode = this.str('mode', 'auto'), fit = () => { this.toggleAttribute('data-compact', mode === 'compact' || (mode === 'auto' && box.clientWidth < 832)); this.spy(true); };
    let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
    fit(); ro.observe(box || document.body); this.off(() => { ro.disconnect(); cancelAnimationFrame(raf); });
  }
  open(on) { this.toggleAttribute('data-open', on); this._btn.setAttribute('aria-expanded', on); }
  refresh() {
    const label = this.str('label', '목차'), sel = this.str('for');
    const t = this._target = (sel && document.querySelector(sel)) || this.closest('article, main') || document.body;
    const levels = this.str('levels', '2,3').split(',').map((n) => +n);
    this._heads = [...t.querySelectorAll(levels.map((n) => 'h' + n).join(','))].filter((h) => !this.contains(h) && h.textContent.trim());
    const min = Math.min(...this._heads.map((h) => +h.localName[1]));
    this._links = this._heads.map((h) => G.h('a', { href: '#' + encodeURIComponent(G.id(h, 'sec')), style: { '--_d': +h.localName[1] - min } }, h.textContent.trim()));
    this._mark = G.h('span', { class: 'gy-toc-mark', 'aria-hidden': 'true' });
    const nav = G.h('nav', { 'aria-label': label }, G.h('p', { class: 'gy-toc-title', 'aria-hidden': 'true' }, label), this._list = G.h('ol', null, this._links.map((a) => G.h('li', null, a))));
    this._list.append(this._mark);
    this._now = G.h('span', null, label);
    this._btn = G.h('button', { type: 'button', class: 'gy-toc-toggle', 'aria-expanded': 'false', 'aria-controls': G.id(nav, 'toc'), 'aria-label': label, html: RING + G.svg('chevron-down') });
    this._btn.lastElementChild.before(this._now);
    this.replaceChildren(this._btn, nav); this._cur = this._pin = -1; this.spy();
  }
  spy(force) {
    const n = this._heads.length; if (!n) return;
    const r = this._target.getBoundingClientRect(), line = Math.min(innerHeight * 0.3, 260);
    this._btn.style.setProperty('--_p', (G.clamp((line - r.top) / (r.height - innerHeight + line || 1)) * 100).toFixed(1));
    let i = 0; if (r.top < 0) this._heads.forEach((h, k) => { if (h.getBoundingClientRect().top <= line) i = k; });
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) i = Math.max(i, n - 1);
    if (this._pin >= 0) i = this._pin;
    if (i === this._cur && !force) return;
    const a = this._links[i];
    this._mark.style.setProperty('--_y', a.offsetTop + 4 + 'px'); this._mark.style.setProperty('--_h', a.offsetHeight - 8);
    if (i === this._cur) return;
    this._links.forEach((l, k) => (k === i ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current')));
    const text = this._now.textContent = a.textContent, first = this._cur < 0; this._cur = i;
    if (!first) this.emit('gy-change', { id: this._heads[i].id, text });
  }
});
