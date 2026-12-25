import G from '@gyeol/core';
G.element('gy-agreement', class extends G.Element {
  setup() {
    this.on(this, 'change', (e) => {
      const c = e.target; if (c.type !== 'checkbox') return;
      if (c === this.all) this.items.forEach((x) => (x.checked = c.checked));
      else { this.kids(c).forEach((x) => (x.checked = c.checked)); const p = this.parentOf(c); if (p) p.checked = this.kids(p).some((x) => x.checked); }
      this.sync(); this.emit('gy-change', this.value);
    });
    this.on(this.closest('form') || this, 'reset', () => setTimeout(() => this.sync()));
    this.sync();
  }
  get all() { return this.$('.gy-agreement-all input'); }
  get items() { return this.$$('input[type="checkbox"]').filter((x) => x !== this.all); }
  /* channels nested under a consent, such as SMS and e-mail under marketing */
  kids(c) { const li = c.closest('li'), ul = li && li.querySelector(':scope > ul'); return ul && !ul.contains(c) ? [...ul.querySelectorAll('input')] : []; }
  parentOf(c) { const li = c.closest('li')?.parentElement.closest('li'); return li && this.contains(li) ? li.querySelector('input') : null; }
  get value() {
    const v = {}; this.items.forEach((x) => { if (x.name) v[x.name] = x.checked; });
    return { valid: this.items.every((x) => !x.required || x.checked), all: this.items.every((x) => x.checked), values: v };
  }
  sync() {
    const its = this.items, n = its.filter((x) => x.checked).length;
    if (this.all) { this.all.checked = n === its.length; this.all.indeterminate = n > 0 && n < its.length; }
    its.forEach((x) => { const k = this.kids(x), m = k.filter((y) => y.checked).length; if (k.length) x.indeterminate = m > 0 && m < k.length; });
    const { valid } = this.value; this.toggleAttribute('data-valid', valid);
    const btn = this.str('submit') && document.getElementById(this.str('submit')); if (btn) btn.disabled = !valid;
  }
});
