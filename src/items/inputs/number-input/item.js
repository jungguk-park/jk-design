import G from '@gyeol/core';
import { clean, commit, mirror, onReset } from '../_lib/native.js';
/* 1234567 -> 123만 4,567 */
const korean = (n) => {
  const out = []; let v = Math.abs(Math.trunc(n));
  for (const u of ['', '만', '억', '조']) { const p = u === '조' ? v : v % 1e4; if (p) out.unshift(p.toLocaleString('ko-KR') + u); v = Math.floor(v / 1e4); }
  return (n < 0 ? '-' : '') + (out.join(' ') || '0');
};
G.element('gy-number-input', class extends G.Element {
  setup() {
    const native = this.$(':scope > input'); clean(this);
    const lim = (k) => (native[k] === '' ? null : +native[k]), step = +native.step || 1, dec = (String(step).split('.')[1] || '').length, unit = this.str('unit');
    const show = (v) => v === '' ? '' : (+v).toLocaleString('ko-KR', { maximumFractionDigits: 10 });
    const input = G.h('input', { type: 'text', inputmode: dec ? 'decimal' : 'numeric', role: 'spinbutton', autocomplete: 'off', placeholder: native.placeholder || '0' });
    const minus = G.h('button', { type: 'button', tabindex: -1, 'aria-label': '줄이기', html: G.svg('minus') }), plus = G.h('button', { type: 'button', tabindex: -1, 'aria-label': '늘리기', html: G.svg('plus') });
    this.append(G.h('div', { class: 'gy-number-input-box', 'data-part': '' }, minus, G.h('label', {}, input, unit && G.h('span', { 'aria-hidden': 'true' }, unit)), plus));
    const read = this.bool('korean') && G.h('span', { class: 'gy-number-input-read', 'data-part': '', 'aria-hidden': 'true' }); read && this.append(read);
    mirror(this, native, input);
    const paint = () => {
      const v = native.value, lo = lim('min'), hi = lim('max');
      input.style.setProperty('--_ch', (input.value || input.placeholder).length);
      minus.disabled = input.disabled || lo != null && v !== '' && +v <= lo; plus.disabled = input.disabled || hi != null && v !== '' && +v >= hi;
      if (lo != null) input.setAttribute('aria-valuemin', lo); if (hi != null) input.setAttribute('aria-valuemax', hi);
      if (v === '') { input.removeAttribute('aria-valuenow'); input.removeAttribute('aria-valuetext'); } else { input.setAttribute('aria-valuenow', v); input.setAttribute('aria-valuetext', show(v) + unit); }
      if (read) read.textContent = v === '' ? '\u00a0' : korean(+v) + unit;
    };
    const draw = this._draw = () => { input.value = show(native.value); paint(); };
    const set = (v) => { if (commit(native, String(v))) this.emit('gy-change', { value: v === '' ? null : +v }); };
    const fit = (v) => { const lo = lim('min') ?? -Infinity, hi = lim('max') ?? Infinity; return +G.clamp(v, lo, hi).toFixed(Math.max(dec, 0)); };
    const bump = (n) => {
      const base = lim('min') ?? 0, now = native.value === '' ? null : +native.value;
      const v = now == null ? (lim('min') ?? 0) : base + (n > 0 ? Math.floor((now - base) / step + 1e-9) : Math.ceil((now - base) / step - 1e-9)) * step + n * step;
      set(fit(v)); draw();
    };
    draw();
    /* commas appear while typing; the caret stays beside the same digit */
    this.on(input, 'input', (e) => {
      if (e.isComposing) return;
      const right = input.value.slice(input.selectionStart).replace(/[^\d.]/g, '').length;
      let raw = input.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[^\d.-]/g, '').replace(/(?!^)-/g, '');
      if (!dec) raw = raw.replace(/\..*/, ''); if ((lim('min') ?? -1) >= 0) raw = raw.replace('-', '');
      const [i, d] = raw.split('.'), ok = raw !== '' && raw !== '-' && raw !== '.';
      input.value = (i && i !== '-' ? show(i) : i) + (d != null ? '.' + d.slice(0, dec) : '');
      let p = input.value.length; for (let k = right; k > 0 && p > 0; p--) if (/[\d.]/.test(input.value[p - 1])) k--;
      input.setSelectionRange(p, p); set(ok ? +raw : ''); paint();
    });
    this.on(input, 'blur', () => { if (native.value !== '') set(fit(+native.value)); draw(); });
    this.on(input, 'keydown', (e) => {
      const n = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (n && !input.readOnly) { e.preventDefault(); bump(n * (e.shiftKey && Math.abs(n) === 1 ? 10 : 1)); input.select(); }
      else if (e.key === 'Enter' && !e.isComposing && native.value !== '') { set(fit(+native.value)); draw(); }
    });
    /* hold to repeat, faster the longer it is held */
    let t = 0; const stop = () => { clearTimeout(t); t = 0; }; this.off(stop);
    for (const [b, n] of [[minus, -1], [plus, 1]]) {
      this.on(b, 'pointerdown', (e) => {
        if (e.button || input.readOnly) return; e.preventDefault(); b.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') input.focus();
        let k = 0; const go = () => { bump(n); if (b.disabled) return stop(); t = setTimeout(go, k++ ? Math.max(40, 160 - k * 10) : 420); }; go();
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'contextmenu']) this.on(b, ev, stop);
      this.on(b, 'click', (e) => { if (!e.detail && !input.readOnly) bump(n); }); // assistive tech clicks without a pointer
    }
    onReset(this, native, draw);
  }
  get value() { const v = this.$(':scope > input').value; return v === '' ? null : +v; }
  set value(v) { this.$(':scope > input').value = v ?? ''; this._draw?.(); }
});
