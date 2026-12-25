import G from '@gyeol/core';
G.element('gy-banner', class extends G.Element {
  setup() {
    const key = this.hasAttribute('remember') && 'gy-banner:' + this.str('remember');
    try { if (key && localStorage.getItem(key)) { this.remove(); return; } } catch { /* storage blocked */ }
    this.setAttribute('role', 'region'); if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', '공지');
    if (this.bool('no-close')) return;
    if (!this.btn) this.append(this.btn = G.h('button', { type: 'button', 'aria-label': '공지 닫기', html: G.svg('x') }));
    this.on(this.btn, 'click', async () => {
      if (!this.emit('gy-dismiss')) return;
      try { if (key) localStorage.setItem(key, '1'); } catch { /* storage blocked */ }
      if (!G.reduced) await this.animate([{ height: this.offsetHeight + 'px' }, { height: 0, paddingBlock: 0, opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.22,.8,.24,1)' }).finished;
      this.remove();
    });
  }
});
