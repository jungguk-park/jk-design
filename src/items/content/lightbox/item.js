import G from '@gyeol/core';
/* thumbnail <-> full image morph; plain update where view transitions are missing */
const morph = (from, to, update) => {
  if (G.reduced || !document.startViewTransition) return update();
  const a = from(); if (a) a.style.viewTransitionName = 'gy-lightbox';
  const vt = document.startViewTransition(() => { if (a) a.style.viewTransitionName = ''; update(); const b = to(); if (b) b.style.viewTransitionName = 'gy-lightbox'; });
  vt.finished.finally(() => { const b = to(); if (b) b.style.viewTransitionName = ''; });
};
G.element('gy-lightbox', class extends G.Element {
  setup() {
    this.on(this, 'click', (e) => { const a = e.target.closest('a'), i = this.links.indexOf(a); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); this.open(i); });
  }
  teardown() { this._dlg?.remove(); this._dlg = null; }
  get links() { return this.$$('a').filter((a) => a.querySelector('img')); }
  build() {
    const b = (label, icon, fn, props) => G.h('button', Object.assign({ type: 'button', 'aria-label': label, html: G.svg(icon) || `<gy-icon name="${icon}"></gy-icon>`, onclick: fn }, props));
    this._stage = G.h('div', { class: 'gy-lightbox-stage' });
    this._prev = b('이전 사진', 'chevron-left', () => this.go(this._i - 1), { class: 'gy-lightbox-nav', 'data-to': -1 });
    this._next = b('다음 사진', 'chevron-right', () => this.go(this._i + 1), { class: 'gy-lightbox-nav', 'data-to': 1 });
    this._stage.append(this._prev, this._next);
    this._cap = G.h('p', { class: 'gy-lightbox-cap', 'aria-live': 'polite' });
    this._count = G.h('span');
    this._zoomBtn = b('확대', 'zoom-in', () => this.zoom(this._z > 1 ? 1 : 2.5));
    this._dlg = G.h('dialog', { class: 'gy-lightbox-dialog', 'aria-label': '사진 크게 보기' }, G.h('div', { class: 'gy-lightbox-top' }, this._count, this._zoomBtn, b('닫기', 'x', () => this.close())), this._stage, this._cap);
    document.body.append(this._dlg);
    this.on(this._dlg, 'cancel', (e) => { e.preventDefault(); this.close(); });
    this.on(this._dlg, 'keydown', (e) => {
      const f = { ArrowLeft: () => this.go(this._i - 1), ArrowRight: () => this.go(this._i + 1), Home: () => this.go(0), End: () => this.go(this.links.length - 1), '+': () => this.zoom(this._z * 1.5), '=': () => this.zoom(this._z * 1.5), '-': () => this.zoom(this._z / 1.5), 0: () => this.zoom(1) }[e.key];
      if (f) { e.preventDefault(); f(); }
    });
    this.gestures();
  }
  gestures() {
    const s = this._stage, pts = new Map(); let sx, sy, ox, oy, dist = 0, z0 = 1, moved, last = 0;
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const grab = (e) => { sx = e.clientX; sy = e.clientY; ox = this._x; oy = this._y; };
    this.on(s, 'pointerdown', (e) => {
      if (e.button || e.target.closest('button')) return;
      s.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); s.toggleAttribute('data-drag', true);
      if (pts.size === 2) { dist = gap(); z0 = this._z; moved = true; } else { grab(e); moved = false; }
    });
    this.on(s, 'pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) return this.zoom(z0 * gap() / dist);
      const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.hypot(dx, dy) > 6) moved = true;
      if (this._z > 1) this.pan(ox + dx, oy + dy); else if (pts.size === 1) this.pan(Math.abs(dx) > Math.abs(dy) ? dx : 0, Math.abs(dy) > Math.abs(dx) ? Math.max(0, dy) : 0, true);
    });
    const end = (e) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size) { const [p] = pts.values(); return grab({ clientX: p.x, clientY: p.y }); }
      s.removeAttribute('data-drag');
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (this._z > 1) { if (moved || e.type !== 'pointerup') return; } else {
        if (moved && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return this.go(this._i - Math.sign(dx)) || this.pan(0, 0);
        if (moved && dy > 110) return this.close();
        this.pan(0, 0); if (moved || e.type !== 'pointerup') return;
      }
      /* mouse: one click toggles. touch: double tap */
      if (e.pointerType !== 'mouse') { const t = performance.now(), dbl = t - last < 320; last = dbl ? 0 : t; if (!dbl) return; }
      this.zoom(this._z > 1 ? 1 : 2.5, e);
    };
    this.on(s, 'pointerup', end); this.on(s, 'pointercancel', end);
    this.on(s, 'wheel', (e) => { e.preventDefault(); this.zoom(this._z * Math.exp(-e.deltaY * 0.0022), e); }, { passive: false });
  }
  pan(x, y, free) {
    const mx = free ? Infinity : this._stage.clientWidth * (this._z - 1) / 2, my = free ? Infinity : this._stage.clientHeight * (this._z - 1) / 2;
    this._x = G.clamp(x, -mx, mx); this._y = G.clamp(y, -my, my);
    this._stage.style.setProperty('--_x', this._x + 'px'); this._stage.style.setProperty('--_y', this._y + 'px');
  }
  /* keeps the point under the pointer still */
  zoom(z, at) {
    z = G.clamp(z, 1, 6); if (z < 1.05) z = 1;
    const r = this._stage.getBoundingClientRect(), k = z / this._z, px = at ? at.clientX - r.left - r.width / 2 : 0, py = at ? at.clientY - r.top - r.height / 2 : 0;
    this._z = z; this._stage.style.setProperty('--_z', z); this.pan(px - (px - this._x) * k, py - (py - this._y) * k);
    this._stage.toggleAttribute('data-zoomed', z > 1); this._zoomBtn.setAttribute('aria-label', z > 1 ? '원래 크기' : '확대'); this._zoomBtn.setAttribute('aria-pressed', z > 1);
  }
  show(i) {
    const all = this.links, a = all[i], t = a.querySelector('img');
    this._i = i; this._z = 1; this._x = this._y = 0; this.zoom(1);
    this._img?.remove(); this._img = G.h('img', { src: a.href, alt: t.alt, draggable: 'false' }); this._stage.prepend(this._img);
    this._cap.textContent = a.dataset.caption || t.alt; this._count.textContent = `${i + 1} / ${all.length}`;
    this._prev.setAttribute('aria-disabled', i === 0); this._next.setAttribute('aria-disabled', i === all.length - 1);
    for (const n of [all[i + 1], all[i - 1]]) if (n) new Image().src = n.href;
  }
  open(i = 0) {
    if (!this._dlg) this.build();
    const thumb = this.links[i].querySelector('img');
    morph(() => thumb, () => this._img, () => { this.show(i); this._dlg.showModal(); });
    this.emit('gy-open', { index: i });
  }
  go(i) {
    if (i < 0 || i >= this.links.length || i === this._i) return false;
    const dir = Math.sign(i - this._i); this.show(i); this.emit('gy-change', { index: i });
    if (!G.reduced) this._img.animate([{ opacity: 0, translate: `${dir * 48}px` }, { opacity: 1, translate: 0 }], { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' });
    return true;
  }
  close() {
    if (!this._dlg?.open) return;
    const a = this.links[this._i], thumb = a?.querySelector('img');
    morph(() => this._img, () => thumb, () => { this._dlg.close(); a?.focus({ preventScroll: true }); a?.scrollIntoView({ block: 'nearest' }); });
    this.emit('gy-close');
  }
});
