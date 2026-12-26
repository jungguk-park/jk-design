import G from '@gyeol/core';
G.element('gy-carousel', class extends G.Element {
  setup() {
    this._bar?.remove();
    const track = this._track = this.firstElementChild, btn = (label, icon, fn) => G.h('button', { type: 'button', class: 'gy-carousel-btn', 'aria-label': label, html: G.svg(icon), onclick: fn });
    this.setAttribute('role', 'region'); if (this.str('label')) this.setAttribute('aria-label', this.str('label'));
    track.tabIndex = 0; track.setAttribute('aria-label', '넘겨 보기 목록'); if (!/^[uo]l$/.test(track.localName)) track.setAttribute('role', 'group');
    this._dots = G.h('div', { class: 'gy-carousel-dots' });
    this._prev = btn('이전', 'arrow-left', () => this.prev()); this._next = btn('다음', 'arrow-right', () => this.next());
    this._sec = this.num('autoplay'); this._on = this._sec > 0 && !G.reduced;
    this._pp = this._sec > 0 && btn('', 'pause', () => (this._on ? this.pause() : this.play()));
    this._bar = G.h('div', { class: 'gy-carousel-bar' }, this._dots, this._pp, this._prev, this._next); this.append(this._bar);
    this._i = 0; this._goal = null;
    let raf = 0; const sync = () => { raf ||= requestAnimationFrame(() => { raf = 0; this.sync(); }); };
    let end = 0; const settle = () => { this._goal = null; }; /* Safari has scrollend only from 26.2 */
    this.on(track, 'scroll', () => { sync(); if (!('onscrollend' in window)) { clearTimeout(end); end = setTimeout(settle, 140); } }, { passive: true }); this.on(track, 'scrollend', settle); this.off(() => clearTimeout(end));
    this.on(track, 'keydown', (e) => {
      if (e.target !== track) return;
      const f = { ArrowLeft: () => this.prev(), ArrowRight: () => this.next(), Home: () => this.go(0), End: () => this.go(this._stops.length - 1) }[e.key];
      if (f) { e.preventDefault(); f(); }
    });
    const ro = new ResizeObserver(() => this.measure()); ro.observe(track); this.off(() => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(this._t); });
    if (this._pp) {
      /* hover and keyboard focus each hold it; leaving one does not release the other */
      let over = false, focus = false; const hold = () => { this._hold = over || focus; this.tick(); };
      this.on(this, 'pointerenter', () => { over = true; hold(); }); this.on(this, 'pointerleave', () => { over = false; hold(); });
      this.on(this, 'focusin', (e) => { focus = e.target.matches(':focus-visible'); hold(); }); this.on(this, 'focusout', () => { focus = false; hold(); });
      this.off(G.inView(this, (v) => { this._seen = v; this.tick(); }, { both: true, threshold: 0.4 }));
      this.label();
    }
  }
  /* where each slide would stop; slides that share the last position become one dot */
  measure() {
    const t = this._track, max = t.scrollWidth - t.clientWidth, focus = this.str('effect') === 'focus', pad = parseFloat(getComputedStyle(t).scrollPaddingLeft) || 0, r = t.getBoundingClientRect();
    this._stops = [...new Set([...t.children].map((c) => { const b = c.getBoundingClientRect(), x = b.left - r.left + t.scrollLeft; return Math.round(G.clamp(focus ? x + b.width / 2 - t.clientWidth / 2 : x - pad, 0, max)); }))];
    this._bar.hidden = this._stops.length < 2;
    if (this._dots.childElementCount !== this._stops.length) this._dots.replaceChildren(...this._stops.map((_, i) => G.h('button', { type: 'button', 'aria-label': `${i + 1}번째로`, onclick: () => this.go(i) })));
    this._i = -1; this.sync(true);
  }
  sync(quiet) {
    const x = this._track.scrollLeft; let i = 0; this._stops.forEach((s, k) => { if (Math.abs(s - x) < Math.abs(this._stops[i] - x)) i = k; });
    if (i === this._i) return; this._i = i;
    [...this._dots.children].forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    this._prev.setAttribute('aria-disabled', i === 0); this._next.setAttribute('aria-disabled', i === this._stops.length - 1);
    if (!quiet) this.emit('gy-change', { index: i });
    this.tick();
  }
  go(i) { i = this._goal = G.clamp(i, 0, this._stops.length - 1); this._track.scrollTo({ left: this._stops[i], behavior: G.reduced ? 'auto' : 'smooth' }); }
  next() { this.go((this._goal ?? this._i) + 1); }
  prev() { this.go((this._goal ?? this._i) - 1); }
  label() { this._pp.innerHTML = G.svg(this._on ? 'pause' : 'play'); this._pp.setAttribute('aria-label', this._on ? '자동 넘김 멈추기' : '자동 넘김 시작'); }
  pause() { this._on = false; this.label(); this.tick(); }
  play() { this._on = true; this.label(); this.tick(); }
  tick() { clearTimeout(this._t); if (this._on && this._seen && !this._hold && !document.hidden) this._t = setTimeout(() => this.go(this._i >= this._stops.length - 1 ? 0 : this._i + 1), this._sec * 1000); }
});
