import G from '@gyeol/core';
G.element('gy-sidebar', class extends G.Element {
  setup() {
    const key = this.hasAttribute('remember') && 'gy-sidebar:' + this.str('remember');
    this.key = key;
    try { const v = key && localStorage.getItem(key); if (v) this.toggleAttribute('collapsed', v === '1'); } catch { /* storage blocked */ }
    if (!this.bool('no-collapse') && !this.btn) this.append(this.btn = G.h('button', { type: 'button', class: 'gy-sidebar-fold', html: G.svg('chevron-left') + '<span></span>' }));
    if (this.btn) this.on(this.btn, 'click', () => this.fold(!this.hasAttribute('collapsed')));
    this.on(this, 'command', (e) => { if (e.command === '--toggle') this.toggle(); });
    this.on(this, 'toggle', (e) => { if (e.target === this) this.emit('gy-toggle', { collapsed: false, open: e.newState === 'open' }); });
    this.on(this, 'click', (e) => { if (this.mobile && e.target.closest('a')) this.hidePopover(); });
    const ro = new ResizeObserver(() => { const m = this.parentElement.clientWidth < 704; if (m !== this.mobile) this.fit(m); });
    this.fit(this.parentElement.clientWidth < 704); ro.observe(this.parentElement);
    this.off(() => ro.disconnect());
  }
  fit(mobile) {
    this.mobile = mobile;
    if (!mobile && this.matches(':popover-open')) this.hidePopover();
    this.toggleAttribute('data-mobile', mobile); mobile ? this.setAttribute('popover', 'auto') : this.removeAttribute('popover');
    this.sync();
  }
  sync() {
    const c = this.hasAttribute('collapsed') && !this.mobile;
    this.toggleAttribute('data-rail', c);
    if (this.btn) { this.btn.setAttribute('aria-expanded', !c); this.btn.lastChild.textContent = c ? '메뉴 펴기' : '메뉴 접기'; }
    for (const a of this.$$('a, .gy-sidebar-fold')) { const s = a.querySelector('span'); if (!s) continue; if (c) a.setAttribute('data-gy-tooltip', `text: ${s.textContent.trim()}; side: right`); else a.removeAttribute('data-gy-tooltip'); }
  }
  fold(c) {
    this.toggleAttribute('collapsed', c); this.sync();
    try { if (this.key) localStorage.setItem(this.key, c ? '1' : '0'); } catch { /* storage blocked */ }
    this.emit('gy-toggle', { collapsed: c, open: true });
  }
  toggle() { this.mobile ? this.togglePopover() : this.fold(!this.hasAttribute('collapsed')); }
});
