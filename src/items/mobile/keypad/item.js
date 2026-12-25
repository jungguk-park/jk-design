import G from '@gyeol/core';
const BACK = '<svg viewBox="0 0 28 24" aria-hidden="true"><path d="M10 5h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-7-7z"/><path d="m13.500 9.500 5 5m0-5-5 5"/></svg>';
G.element('gy-keypad', class extends G.Element {
  setup() {
    const i = this.input = this.$('input:not([type="hidden"])'); if (!i) return;
    /* typing and pasting stay possible, only the on-screen keyboard is replaced */
    i.setAttribute('inputmode', 'none');
    const extra = this.str('extra', '00');
    const key = (k) => k ? G.h('button', { type: 'button', tabindex: '-1', 'data-k': k, 'aria-label': k === 'back' ? '지우기' : null, html: k === 'back' ? BACK : `<span>${k}</span>` }) : G.h('span');
    this.keys?.remove();
    this.keys = G.h('div', { class: 'gy-keypad-keys', role: 'group', 'aria-label': '숫자 키패드' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key('' + n)), key(extra === 'none' ? '' : extra), key('0'), key('back'));
    this.append(this.keys);
    let hold = 0, rep = 0;
    const stop = () => { clearTimeout(hold); clearInterval(rep); }; this.off(stop);
    this.on(this.keys, 'pointerdown', (e) => {
      e.preventDefault(); /* focus and caret stay in the field */
      if (e.target.closest('[data-k="back"]')) { stop(); hold = setTimeout(() => (rep = setInterval(() => this.press('back'), 70)), 420); }
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) this.on(this.keys, t, stop);
    this.on(this.keys, 'contextmenu', (e) => e.preventDefault());
    this.on(this.keys, 'click', (e) => { const b = e.target.closest('button'); if (b) this.press(b.dataset.k); });
    /* light the matching key for a hardware keyboard */
    this.on(i, 'keydown', (e) => { const b = this.keys.querySelector(`[data-k="${e.key === 'Backspace' ? 'back' : CSS.escape(e.key)}"]`); if (b) { b.dataset.hit = ''; setTimeout(() => delete b.dataset.hit, 110); } });
  }
  press(k) {
    const i = this.input; if (i.disabled || i.readOnly) return;
    let [a, b] = [i.selectionStart ?? i.value.length, i.selectionEnd ?? i.value.length];
    if (document.activeElement !== i) a = b = i.value.length;
    if (k === 'back') {
      if (a === b) { if (!a) return; do a--; while (a > 0 && /\D/.test(i.value[a])); }
      i.setRangeText('', a, b, 'end');
    } else {
      if (i.maxLength > 0 && i.value.length - (b - a) + k.length > i.maxLength) return;
      i.setRangeText(k, a, b, 'end');
    }
    i.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: k === 'back' ? 'deleteContentBackward' : 'insertText', data: k === 'back' ? null : k }));
    this.emit('gy-key', { key: k, value: i.value });
  }
});
