import G from '@gyeol/core';
G.element('gy-fab-menu', class extends G.Element {
  setup() {
    this.btn = this.$(':scope > button'); this.list = this.$(':scope > ul'); if (!this.btn || !this.list) return;
    const items = () => this.$$('li :is(a, button)');
    this.btn.setAttribute('aria-controls', G.id(this.list, 'gy-fab')); this.btn.setAttribute('aria-expanded', this.open);
    [...this.list.children].reverse().forEach((li, i) => li.style.setProperty('--_k', i));
    this.on(this.btn, 'click', (e) => { this.toggle(!this.open); if (this.open && e.detail === 0) items().at(-1)?.focus(); });
    this.on(this.list, 'click', (e) => { if (e.target.closest('a, button')) { this.toggle(false); } });
    this.on(this, 'keydown', (e) => {
      if (!this.open) return; const all = [...items(), this.btn], i = all.indexOf(document.activeElement);
      if (e.key === 'Escape') { this.toggle(false); this.btn.focus(); e.stopPropagation(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); }
    });
    this.on(document, 'pointerdown', (e) => { if (this.open && !this.contains(e.target)) this.toggle(false); });
    this.on(this, 'focusout', (e) => { if (this.open && e.relatedTarget && !this.contains(e.relatedTarget)) this.toggle(false); });
  }
  get open() { return this.hasAttribute('open'); }
  toggle(on) { if (on === this.open) return; this.toggleAttribute('open', on); this.btn.setAttribute('aria-expanded', on); this.emit('gy-toggle', { open: on }); }
});
