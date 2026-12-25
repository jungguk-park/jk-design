import G from '@gyeol/core';
const h = G.h, norm = (s) => s.toLowerCase().replace(/\s+/g, '').normalize('NFC');
G.element('gy-fill-blank', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    const ins = this._ins = this.$$('input[data-answer]'), first = (i) => i.dataset.answer.split('|')[0].trim(), useBank = this.hasAttribute('bank');
    const len = Math.max(...ins.map((i) => first(i).length)); /* equal widths give nothing away */
    ins.forEach((i, k) => { i.style.setProperty('--_w', G.clamp(len, 2, 12)); i.autocomplete = 'off'; i.setAttribute('aria-label', `빈칸 ${k + 1}`); if (useBank) i.inputMode = 'none'; });
    this._go = h('button', { type: 'button', onclick: () => (this._done ? this.reset(true) : this.check()) }); this._msg = h('p', { 'aria-live': 'polite' });
    this._ui = [h('div', { class: 'gy-fill-blank-foot' }, this._go, this._msg)];
    this._bank = null;
    if (useBank) {
      const words = [...ins.map(first), ...this.str('bank').split(',').map((s) => s.trim()).filter(Boolean)].sort((a, b) => a.localeCompare(b, 'ko'));
      this._bank = h('div', { class: 'gy-fill-blank-bank', role: 'group', 'aria-label': '보기 낱말' }, words.map((w) => h('button', { type: 'button', onclick: (e) => this.put(e.currentTarget) }, w)));
      this._ui.unshift(this._bank);
      this.on(this, 'focusin', (e) => { if (ins.includes(e.target)) this.aim(e.target); });
      for (const i of ins) {
        this.on(i, 'beforeinput', (e) => e.preventDefault());
        this.on(i, 'click', () => this.pull(i));
        this.on(i, 'keydown', (e) => { if (['Enter', 'Backspace', 'Delete', ' '].includes(e.key)) { e.preventDefault(); this.pull(i); } });
      }
    } else for (const i of ins) this.on(i, 'keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const n = ins.find((x) => !x.value.trim()); n ? n.focus() : this.check(); });
    this.append(...this._ui); this.on(this, 'input', () => this.sync()); this.reset();
  }
  aim(i) { if (this._done) return; this._aim = i; this._ins.forEach((x) => x.toggleAttribute('data-target', x === i)); }
  put(btn) {
    const i = (this._aim && !this._aim.value && this._aim) || this._ins.find((x) => !x.value); if (!i || this._done) return;
    i.value = btn.textContent; i._chip = btn; btn.disabled = true;
    const next = this._ins.find((x) => !x.value); this.aim(next || null); this.sync();
    if (!next) this._go.focus(); else if (document.activeElement === btn || document.activeElement === document.body) [...this._bank.children].find((b) => !b.disabled)?.focus({ preventScroll: true });
  }
  pull(i) { if (!i.value || this._done) return; i.value = ''; i._chip.disabled = false; i._chip = null; this.aim(i); this.sync(); }
  sync() { this._go.disabled = !this._done && this._ins.some((i) => !i.value.trim()); }
  check() {
    let score = 0; this._done = true;
    for (const i of this._ins) {
      const ok = i.dataset.answer.split('|').some((a) => norm(a) === norm(i.value)); if (ok) score++;
      i.dataset.ok = ok; i.readOnly = true; i.removeAttribute('data-target');
      i.after(h('span', { class: 'gy-fill-blank-fix', html: ok ? G.svg('check') + '<span class="gy-sr">맞음</span>' : `<span class="gy-sr">정답 </span>${G.esc(i.dataset.answer.split('|')[0].trim())}` }));
    }
    this._bank?.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const total = this._ins.length; this._msg.textContent = score === total ? '모두 맞았습니다.' : `${total}칸 중 ${score}칸 맞았습니다.`; this._go.textContent = '다시 풀기';
    this.emit('gy-complete', { score, total });
  }
  reset(focus) {
    this._done = false; this._msg.textContent = ''; this._go.textContent = '정답 확인'; this.$$('.gy-fill-blank-fix').forEach((n) => n.remove());
    for (const i of this._ins) { i.value = ''; i.readOnly = false; i._chip = null; delete i.dataset.ok; }
    this._bank?.querySelectorAll('button').forEach((b) => { b.disabled = false; });
    if (this._bank) this.aim(this._ins[0]); this.sync(); if (focus) this._ins[0].focus();
  }
});
