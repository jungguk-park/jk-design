import G from '@gyeol/core';
G.element('gy-address-input', class extends G.Element {
  setup() {
    this.$$('[data-part]').forEach((n) => n.remove());
    const f = this.fields = { postcode: this.$('[autocomplete~="postal-code"]'), address: this.$('[autocomplete~="address-line1"]'), detail: this.$('[autocomplete~="address-line2"]') };
    const find = this.$('[data-find]'); if (!find || !f.address) return;
    const slot = G.h('div', { class: 'gy-address-input-slot' }), shut = G.h('button', { type: 'button', class: 'gy-address-input-shut', 'aria-label': '주소 찾기 닫기', html: G.svg('x') });
    const panel = G.h('div', { class: 'gy-address-input-panel', 'data-part': '', id: G.id(this, 'gy-addr') + '-find', role: 'group', 'aria-label': '주소 찾기', tabindex: -1, hidden: true }, shut, slot), say = G.h('span', { class: 'gy-sr', role: 'status', 'data-part': '' });
    find.closest('.gy-address-input-code').after(panel); this.append(say); find.setAttribute('aria-expanded', 'false'); find.setAttribute('aria-controls', panel.id);
    const open = (on) => { panel.hidden = !on; find.setAttribute('aria-expanded', on); if (!on) slot.replaceChildren(); };
    const close = () => { open(false); find.focus(); };
    this.on(find, 'click', () => {
      if (!panel.hidden) return close();
      open(true); let used = false;
      const done = (r) => { if (used || !this.isConnected) return; used = true; open(false); this.value = r; say.textContent = `${r.address} 주소를 넣었습니다`; (f.detail || f.address).focus(); this.change(); };
      /* preventDefault means "I will show a search in detail.slot" */
      if (this.emit('gy-find', { slot, done, cancel: close, query: f.address.value })) { open(false); (f.postcode || f.address).focus(); }
      else if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    });
    this.on(shut, 'click', close);
    this.on(panel, 'keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); close(); } });
    /* only digits belong in a postcode */
    if (f.postcode) this.on(f.postcode, 'input', () => { const v = f.postcode.value.normalize('NFKC').replace(/\D/g, '').slice(0, 5); if (v !== f.postcode.value) f.postcode.value = v; });
    this.on(this, 'change', (e) => { if (e.isTrusted && Object.values(f).includes(e.target)) this.change(); });
  }
  change() { this.emit('gy-change', this.value); }
  get value() { const o = {}; for (const k in this.fields) o[k] = this.fields[k]?.value.trim() ?? ''; return o; }
  /* written the way a person would, so frameworks and error messages notice */
  set value(v) { for (const k in this.fields) { const x = this.fields[k]; if (!x || v[k] == null || x.value === v[k]) continue; x.value = v[k]; for (const t of ['input', 'change']) x.dispatchEvent(new Event(t, { bubbles: true })); } }
});
