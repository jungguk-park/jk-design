import G from '@gyeol/core';
const { h } = G;
G.element('gy-inline-edit', class extends G.Element {
  setup() {
    this.val ??= this.textContent.trim(); this.multi = this.bool('multiline'); const label = this.str('label', '값');
    this.view = h('button', { type: 'button', class: 'gy-inline-edit-view' }, h('span'), h('gy-icon', { name: 'pencil' }));
    this.live = h('span', { class: 'gy-sr', role: 'status' });
    this.hiddenInput = this.hasAttribute('name') && h('input', { type: 'hidden', name: this.str('name') });
    this.replaceChildren(this.view, ...[this.hiddenInput, this.live].filter(Boolean)); this.label = label; this.show();
    this.on(this.view, 'click', () => this.edit());
  }
  get value() { return this.val; }
  set value(v) { this.val = v; if (this.view) this.show(); }
  show() {
    const t = this.view.firstChild; t.textContent = this.val || this.str('placeholder', '비어 있음'); this.view.toggleAttribute('data-empty', !this.val);
    this.view.setAttribute('aria-label', `${this.label} 고치기: ${this.val || '비어 있음'}`); if (this.hiddenInput) this.hiddenInput.value = this.val;
  }
  edit() {
    if (this.field) return;
    const f = (this.field = h(this.multi ? 'textarea' : 'input', { class: 'gy-inline-edit-field', 'aria-label': this.label, placeholder: this.str('placeholder') || null, enterkeyhint: 'done', autocomplete: 'off', rows: this.multi ? 1 : null }));
    f.value = this.val; this.mirror = this.multi ? null : h('span', { class: 'gy-inline-edit-size', 'aria-hidden': 'true' }, this.val || ' ');
    const box = (this.box = h('span', { class: 'gy-inline-edit-box' }, this.mirror, f)); this.view.hidden = true; this.prepend(box);
    const fit = () => { if (this.mirror) this.mirror.textContent = f.value || f.placeholder || ' '; else { f.style.height = 'auto'; f.style.height = f.scrollHeight + 'px'; } };
    f.addEventListener('input', fit); fit(); f.focus(); f.select();
    f.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(true); }
      else if (e.key === 'Enter' && (!this.multi || e.ctrlKey || e.metaKey)) { e.preventDefault(); this.save(true); }
    });
    f.addEventListener('blur', () => this.save(false));
  }
  close(focus) { const b = this.box; this.field = this.box = null; if (b) b.remove(); this.view.hidden = false; if (focus) this.view.focus(); }
  async save(focus) {
    if (!this.field) return;
    const v = this.field.value.trim(), old = this.val; this.close(focus);
    if (v === old) return;
    if (!v && this.bool('required')) { this.live.textContent = '비워 둘 수 없어 되돌렸습니다'; this.flash('failed'); return; }
    let wait; const ok = this.emit('gy-save', { value: v, old, waitUntil: (p) => (wait = p) });
    if (!ok) return;
    this.value = v;
    if (wait) { this.view.setAttribute('aria-busy', 'true'); try { await wait; } catch { this.value = old; this.live.textContent = '저장하지 못해 이전 값으로 되돌렸습니다'; this.flash('failed'); this.view.removeAttribute('aria-busy'); return; } this.view.removeAttribute('aria-busy'); }
    this.live.textContent = '저장했습니다'; this.flash('saved');
  }
  flash(k) { const d = this.view.dataset; d[k] = ''; setTimeout(() => delete d[k], 900); }
  teardown() { this.field = this.box = null; this.replaceChildren(this.val); }
});
