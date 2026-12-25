import G from '@gyeol/core';
G.element('gy-otp', class extends G.Element {
  setup() {
    const input = this.$('input'), n = input.maxLength > 0 ? input.maxLength : 6, group = this.num('group');
    this.$$('[data-part]').forEach((x) => x.remove());
    const cells = Array.from({ length: n }, () => G.h('i'));
    this.append(G.h('span', { class: 'gy-otp-cells', 'data-part': '', 'aria-hidden': 'true' }, cells.flatMap((c, i) => group && i && i % group === 0 ? [G.h('hr'), c] : [c])));
    const digits = this.str('type', 'digits') === 'digits';
    const at = () => Math.min(input.selectionStart ?? 0, n - 1);
    const draw = this._draw = () => {
      const v = input.value, live = document.activeElement === input, p = at();
      cells.forEach((c, i) => { if ((c.textContent || '') !== (v[i] || '')) c.replaceChildren(...v[i] ? [G.h('b', {}, v[i])] : []); c.toggleAttribute('data-on', live && i === p); });
    };
    /* keep one character selected, so typing replaces it instead of being blocked by maxlength */
    const go = (i) => { i = G.clamp(i, 0, Math.min(input.value.length, n - 1)); input.setSelectionRange(i, Math.min(i + 1, input.value.length)); draw(); };
    this.on(input, 'focus', () => go(input.value.length));
    this.on(input, 'blur', draw);
    this.on(input, 'input', () => {
      const p = input.selectionStart, clean = input.value.replace(digits ? /\D/g : /[^0-9a-z]/gi, '').toUpperCase().slice(0, n);
      if (clean !== input.value) input.value = clean;
      this._no(false); go(p);
      if (clean.length === n && clean !== this._sent) { this._sent = clean; this.emit('gy-complete', { value: clean }); }
      if (clean.length < n) this._sent = '';
    });
    /* maxlength would cut "인증번호 [482 913]" before we can clean it */
    this.on(input, 'paste', (e) => {
      e.preventDefault();
      const t = e.clipboardData.getData('text').replace(digits ? /\D/g : /[^0-9a-z]/gi, '').slice(0, n); if (!t) return;
      const p = t.length === n ? 0 : at(); input.value = (input.value.slice(0, p) + t + input.value.slice(p + t.length)).slice(0, n);
      input.setSelectionRange(p + t.length, p + t.length); input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    this.on(input, 'keydown', (e) => {
      const p = at(), to = { ArrowLeft: p - 1, ArrowRight: p + 1, Home: 0, End: n }[e.key];
      if (to != null && !e.shiftKey) { e.preventDefault(); go(to); }
      else if (e.key === 'Backspace' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault(); const i = p < input.value.length ? p : p - 1; if (i < 0) return;
        input.value = input.value.slice(0, i) + input.value.slice(i + 1); input.setSelectionRange(i, i); input.dispatchEvent(new Event('input', { bubbles: true })); go(i === p ? p - 1 : i);
      }
    });
    this.on(input, 'pointerdown', (e) => { e.preventDefault(); input.focus(); const i = cells.findIndex((c) => e.clientX <= c.getBoundingClientRect().right + 4); go(i < 0 ? n : i); });
    this.on(document, 'reset', (e) => { if (e.target === input.form) setTimeout(draw); });
    this._no = (on) => { on ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); };
    draw();
  }
  get value() { return this.$('input').value; }
  set value(v) { this.$('input').value = v; this._draw?.(); }
  /* wrong code: shake, clear and wait for the next try */
  fail() { this.value = ''; this._sent = ''; this._no(true); this.toggleAttribute('data-shake', true); setTimeout(() => this.toggleAttribute('data-shake', false), 400); this.$('input').focus(); }
});
