import G from '@gyeol/core';
G.element('gy-consent', class extends G.Element {
  setup() {
    this.setAttribute('role', 'region');
    this.setAttribute('aria-labelledby', G.id(this.$('h2, h3'), 'gy-consent'));
    this.on(this, 'click', (e) => { const b = e.target.closest('[data-action]'); if (b) this.save(b.dataset.action); });
    const c = this.choices;
    this.hidden = !!c;
    if (c) queueMicrotask(() => this.emit('gy-change', { choices: c, restored: true }));
  }
  get key() { return this.str('store', 'gy-consent'); }
  get boxes() { return this.$$('input[type="checkbox"][name]'); }
  /* storage can be blocked by the browser: then the banner simply asks again */
  get choices() { try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; } }
  save(how) {
    const choices = {};
    for (const b of this.boxes) { if (how !== 'save') b.checked = how === 'all'; choices[b.name] = b.checked; }
    try { localStorage.setItem(this.key, JSON.stringify(choices)); } catch {}
    this.hidden = true;
    this.emit('gy-change', { choices });
    if (this.back) { this.back.focus(); this.back = null; }
  }
  open() {
    const c = this.choices || {};
    for (const b of this.boxes) b.checked = !!c[b.name];
    this.back = document.activeElement === document.body ? null : document.activeElement;
    this.hidden = false;
    this.$('.gy-consent-actions button').focus();
  }
});
