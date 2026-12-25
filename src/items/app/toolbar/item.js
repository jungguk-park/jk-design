import G from '@gyeol/core';
const SEL = 'button, a[href], select, input:not([type="hidden"])';
G.element('gy-toolbar', class extends G.Element {
  setup() {
    const v = this.str('orientation') === 'vertical';
    this.setAttribute('role', 'toolbar'); this.setAttribute('aria-label', this.str('label', '도구')); this.setAttribute('aria-orientation', v ? 'vertical' : 'horizontal');
    const all = () => this.$$(SEL).filter((b) => !b.disabled && !b.closest('[hidden]'));
    const mark = (b) => this.$$(SEL).forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    mark(all()[0]);
    this.on(this, 'focusin', (e) => { const b = e.target.closest(SEL); if (b) mark(b); });
    this.on(this, 'keydown', (e) => {
      const l = all(), i = l.indexOf(e.target.closest(SEL)); if (i < 0) return;
      if (e.target.matches('input:not([type="checkbox"], [type="radio"])') && /^(Arrow|Home|End)/.test(e.key)) return;
      const to = { [v ? 'ArrowDown' : 'ArrowRight']: (i + 1) % l.length, [v ? 'ArrowUp' : 'ArrowLeft']: (i - 1 + l.length) % l.length, Home: 0, End: l.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); l[to].focus(); }
    });
    this.on(this, 'click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const one = b.closest('[data-single]');
      if (one) one.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', x === b)); else if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
      this.emit('gy-action', { value: b.dataset.value, pressed: b.hasAttribute('aria-pressed') ? b.getAttribute('aria-pressed') === 'true' : null, button: b });
    });
    /* a button that becomes disabled must not keep the only tab stop */
    const mo = new MutationObserver(() => { const l = all(); if (l.length && !l.some((b) => b.tabIndex === 0)) mark(l[0]); });
    mo.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'hidden'] }); this.off(() => mo.disconnect());
  }
});
