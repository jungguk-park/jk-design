import G from '@gyeol/core';
G.element('gy-segmented', class extends G.Element {
  setup() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'radiogroup');
    this.$('.gy-segmented-thumb')?.remove();
    const thumb = G.h('span', { class: 'gy-segmented-thumb', 'aria-hidden': 'true' }); this.append(thumb);
    this._move = () => {
      const l = this.$('input:checked')?.closest('label');
      thumb.hidden = !l; if (!l) return;
      const x = l.offsetLeft, w = l.offsetWidth;
      thumb.style.setProperty('--_x', x + 'px'); thumb.style.setProperty('--_w', w + 'px');
    };
    this._move();
    requestAnimationFrame(() => requestAnimationFrame(() => thumb.toggleAttribute('data-live', true)));
    const ro = new ResizeObserver(this._move); this.$$('label').forEach((l) => ro.observe(l)); this.off(() => ro.disconnect());
    this.on(this, 'change', (e) => { this._move(); this.emit('gy-change', { value: e.target.value }); });
    this.on(document, 'reset', (e) => { if (e.target === this.$('input')?.form) setTimeout(this._move); });
  }
  get value() { return this.$('input:checked')?.value ?? ''; }
  set value(v) { const i = this.$$('input').find((x) => x.value === String(v)); if (i) { i.checked = true; this._move?.(); } }
});
