import G from '@gyeol/core';
import { parse, comma, read } from './won.js';
G.element('gy-amount-input', class extends G.Element {
  setup() {
    const i = this.input = this.$('.gy-amount-input-field > input'); if (!i) return;
    const field = i.parentElement;
    this.hint = this.$('.gy-amount-input-hint') || this.appendChild(G.h('p', { class: 'gy-amount-input-hint' }));
    this.help ??= this.hint.textContent; this.hint.setAttribute('aria-live', 'polite');
    i.setAttribute('aria-describedby', G.id(this.hint, 'gy-amount'));
    /* the form receives plain digits, the person sees commas */
    if (!this.raw) { this.raw = G.h('input', { type: 'hidden', name: i.name }); i.removeAttribute('name'); field.append(this.raw, G.h('button', { type: 'button', class: 'gy-amount-input-clear', 'aria-label': '금액 지우기', html: G.svg('x') })); }
    this.on(this.$('.gy-amount-input-clear'), 'click', () => { this.value = null; i.focus(); });
    this.on(field, 'click', (e) => { if (e.target === field || e.target.localName === 'span') i.focus(); });
    let ime = false;
    this.on(i, 'compositionstart', () => (ime = true));
    this.on(i, 'compositionend', () => { ime = false; this.typed(); });
    this.on(i, 'input', (e) => { if (!ime && !e.isComposing) this.typed(); });
    this.on(this, 'click', (e) => { const b = e.target.closest('[data-add], [data-set]'); if (!b) return; const n = b.dataset.set != null ? +b.dataset.set : (this.value || 0) + +b.dataset.add; this.value = Math.min(n, this.num('max', Infinity)); });
    this.on(this.closest('form') || this, 'reset', () => setTimeout(() => this.draw(parse(i.value))));
    this.draw(parse(i.value));
  }
  get value() { return this.n; }
  set value(n) { this.draw(n); this.emit('gy-change', { value: n, text: read(n), valid: this.valid }); }
  get valid() { return this.n != null && this.n >= this.num('min', 1) && this.n <= this.num('max', Infinity); }
  typed() {
    const i = this.input, left = i.value.slice(0, i.selectionStart).replace(/\D/g, '').length, unit = /[천백십만억조]/.test(i.value);
    this.value = parse(i.value);
    /* keep the caret after the same digit, whatever commas moved */
    let p = 0, seen = 0; const t = i.value; while (p < t.length && seen < left) if (/\d/.test(t[p++])) seen++;
    if (unit) p = t.length;
    if (document.activeElement === i) i.setSelectionRange(p, p);
  }
  draw(n) {
    this.n = n; const i = this.input, t = comma(n); if (i.value !== t) i.value = t;
    this.raw.value = n ?? ''; i.parentElement.style.setProperty('--_n', t.length);
    const max = this.num('max', Infinity), min = this.num('min', 1);
    const err = n == null ? '' : n > max ? this.str('max-message', `${read(max)}까지 넣을 수 있어요`) : n < min && min > 1 ? this.str('min-message', `${read(min)}부터 넣을 수 있어요`) : '';
    this.toggleAttribute('data-invalid', !!err); i.setCustomValidity(err); err ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid');
    this.hint.textContent = err || (n >= 1e4 ? read(n) : this.help);
  }
});
