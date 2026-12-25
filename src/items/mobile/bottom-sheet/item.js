import G from '@gyeol/core';
G.element('gy-bottom-sheet', class extends G.Element {
  setup() {
    const d = this.dialog = this.$(':scope > dialog'); if (!d) return;
    this.snaps = this.str('snaps').split(',').map(parseFloat).filter((n) => n > 0).sort((a, b) => a - b);
    this.i = Math.min(this.snaps.length - 1, Math.max(0, this.num('start', 0)));
    this.grip ||= G.h('button', { type: 'button', class: 'gy-bottom-sheet-grip' });
    if (this.grip.parentNode !== d) d.prepend(this.grip);
    this.apply();
    /* opened by command, showModal() or show(): all end up here */
    let was = d.open;
    const mo = new MutationObserver(() => { if (d.open === was) return; was = d.open; was ? this.opened() : this.closed(); });
    mo.observe(d, { attributes: true, attributeFilter: ['open'] }); this.off(() => mo.disconnect());
    this.on(d, 'click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close(); });
    this.on(this.grip, 'click', () => { if (this.moved) return; if (this.snaps.length > 1) this.snapTo((this.i + 1) % this.snaps.length); else d.close(); });
    this.on(this.grip, 'keydown', (e) => {
      if (e.key === 'ArrowUp') this.snapTo(this.i + 1);
      else if (e.key === 'ArrowDown') { if (this.i > 0) this.snapTo(this.i - 1); else d.close(); }
      else return;
      e.preventDefault();
    });
    this.drag(d);
    const vv = window.visualViewport;
    if (vv) for (const t of ['resize', 'scroll']) this.on(vv, t, () => d.open && this.keyboard());
    if (d.open) this.opened();
  }
  apply() {
    const n = this.snaps.length;
    if (n) this.dialog.style.setProperty('--_f', this.snaps[this.i]);
    this.grip.setAttribute('aria-label', n > 1 ? (this.i === n - 1 ? '시트 줄이기' : '시트 펼치기') : '닫기');
  }
  keyboard() {
    const vv = window.visualViewport, d = this.dialog, kb = vv.scale > 1.05 ? 0 : Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
    d.style.setProperty('--_kb', kb + 'px');
    if (d.toggleAttribute('data-kb', kb > 80) && d.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  opened() { this.i = Math.min(this.i, this.snaps.length - 1); this.apply(); this.emit('gy-open'); }
  closed() {
    const d = this.dialog; for (const p of ['--_drag', '--_p', '--_kb']) d.style.removeProperty(p);
    d.removeAttribute('data-dragging'); d.removeAttribute('data-kb');
    this.i = Math.min(this.snaps.length - 1, Math.max(0, this.num('start', 0)));
    this.emit('gy-close', { value: d.returnValue });
  }
  drag(d) {
    let on = false, y0 = 0, h0 = 0, drop = 0, last = [];
    const start = (y) => { on = true; this.moved = false; y0 = y; h0 = d.offsetHeight; drop = 0; last = [[y, performance.now()]]; d.setAttribute('data-dragging', ''); };
    const move = (y) => {
      const dy = y - y0, vh = innerHeight; if (Math.abs(dy) > 4) this.moved = true;
      last.push([y, performance.now()]); if (last.length > 5) last.shift();
      if (this.snaps.length) {
        const lo = this.snaps[0] * vh, hi = this.snaps.at(-1) * vh, h = h0 - dy;
        d.style.setProperty('--_f', G.clamp(h, lo, hi) / vh); drop = Math.max(0, lo - h);
      } else drop = Math.max(0, dy);
      d.style.setProperty('--_drag', drop + 'px'); d.style.setProperty('--_p', G.clamp(drop / h0) * 0.7);
    };
    const end = (cancel) => {
      if (!on) return; on = false;
      const [a, b] = [last[0], last.at(-1)], v = cancel ? 0 : (b[0] - a[0]) / Math.max(16, performance.now() - a[1]); // px per ms
      const h = d.offsetHeight;
      d.removeAttribute('data-dragging'); d.style.removeProperty('--_drag'); d.style.removeProperty('--_p');
      if (drop > 0 && (drop + v * 160 > h * 0.4 || v > 0.7)) return d.close();
      if (this.snaps.length) { const want = (h - v * 180) / innerHeight; let best = 0; this.snaps.forEach((s, i) => { if (Math.abs(s - want) < Math.abs(this.snaps[best] - want)) best = i; }); this.snapTo(best, true); }
      setTimeout(() => (this.moved = false));
    };
    /* grip and header: any pointer */
    this.on(d, 'pointerdown', (e) => {
      const zone = e.target.closest('.gy-bottom-sheet-grip, header'); if (!zone || zone.parentNode !== d || e.button || (zone !== this.grip && e.target.closest('a, button, input'))) return;
      zone.setPointerCapture(e.pointerId); start(e.clientY);
      const ac = new AbortController(), o = { signal: ac.signal };
      zone.addEventListener('pointermove', (m) => on && move(m.clientY), o);
      for (const t of ['pointerup', 'pointercancel']) zone.addEventListener(t, (u) => { ac.abort(); end(u.type === 'pointercancel'); }, o);
    });
    /* body: a downward pull at the top of the scroll moves the sheet */
    let t0 = null;
    this.on(d, 'touchstart', (e) => { const b = e.target.closest('.gy-bottom-sheet-body'); t0 = b && e.touches.length === 1 && !e.target.closest('gy-wheel-picker, input[type="range"], [data-no-drag]') ? { b, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    this.on(d, 'touchmove', (e) => {
      if (!t0) return; const t = e.touches[0], dy = t.clientY - t0.y;
      if (!on) { if (Math.abs(dy) < 6 && Math.abs(t.clientX - t0.x) < 6) return; if (dy <= Math.abs(t.clientX - t0.x) || t0.b.scrollTop > 0) { t0 = null; return; } start(t.clientY); }
      e.preventDefault(); move(t.clientY);
    }, { passive: false });
    for (const t of ['touchend', 'touchcancel']) this.on(d, t, () => { if (t0) end(t === 'touchcancel'); t0 = null; });
  }
  show() { if (!this.dialog.open) this.dialog.showModal(); }
  close(value) { this.dialog.close(value); }
  snapTo(i, force) {
    if (!this.snaps.length) return;
    i = G.clamp(i, 0, this.snaps.length - 1); const changed = i !== this.i; if (!changed && !force) return;
    this.i = i; this.apply(); if (changed) this.emit('gy-snap', { index: i, value: this.snaps[i] });
  }
});
