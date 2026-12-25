import G from '@gyeol/core';
/* where the hyphens go, for a number that may still be half typed */
const hyphen = (d) => {
  const cut = (...n) => { const out = []; let i = 0; for (const k of n) { if (i < d.length) out.push(d.slice(i, i + k)); i += k; } return out.join('-'); };
  if (/^1[5-9]/.test(d)) return cut(4, 4);
  const a = d.startsWith('02') ? 2 : /^050[2-9]/.test(d) ? 4 : 3;
  return cut(a, d.startsWith('010') || d.length > a + 7 ? 4 : 3, 4);
};
const MOBILE = /^(010\d{8}|01[16789]\d{7,8})$/, ANY = /^(02\d{7,8}|0(3[1-3]|4[1-4]|5[1-5]|6[1-4])\d{7,8}|070\d{8}|080\d{7,8}|050[2-9]\d{7,8}|1[5-9]\d{6})$/;
/* +82 10-1234-5678 and full-width digits arrive from autofill and paste */
const digits = (s) => { s = s.normalize('NFKC'); let d = s.replace(/\D/g, ''); if (/^\s*(\+\s*|00)82/.test(s)) d = '0' + d.replace(/^(00)?82/, '').replace(/^0/, ''); return d; };
G.element('gy-phone-input', class extends G.Element {
  setup() {
    const input = this.input = this.$('input'), any = this.str('kind') === 'any'; if (!input) return;
    input.type = 'tel'; input.inputMode = 'tel'; if (!input.autocomplete) input.autocomplete = 'tel';
    let last = input.value;
    const cap = (d) => d.slice(0, /^1[5-9]/.test(d) ? 8 : d.startsWith('02') ? 10 : /^050[2-9]/.test(d) ? 12 : 11);
    const ok = (d) => MOBILE.test(d) || (any && ANY.test(d));
    const judge = () => {
      const d = digits(input.value), good = ok(d); this.toggleAttribute('data-valid', good); if (good === !input.validity.customError && d) return;
      input.setCustomValidity(!d || good ? '' : any ? '지역번호부터 전화번호를 모두 적어 주세요' : '010으로 시작하는 휴대전화 번호 11자리를 적어 주세요');
    };
    const draw = this._draw = () => { last = input.value = hyphen(cap(digits(input.value))); judge(); };
    draw();
    this.on(input, 'input', (e) => {
      if (e.isComposing) return;
      let right = input.value.slice(input.selectionStart).replace(/\D/g, '').length, d = digits(input.value);
      /* erasing only the hyphen means the digit next to it */
      if (d === digits(last) && input.value.length < last.length) {
        const at = d.length - right;
        if (e.inputType === 'deleteContentBackward') d = d.slice(0, at - 1) + d.slice(at); else if (e.inputType === 'deleteContentForward') { d = d.slice(0, at) + d.slice(at + 1); right--; }
      }
      last = input.value = hyphen(cap(d));
      let p = last.length; for (let k = right; k > 0 && p > 0; p--) if (last[p - 1] !== '-') k--;
      if (document.activeElement === input) input.setSelectionRange(p, p);
      judge(); this.emit('gy-change', { value: last, digits: this.digits, valid: this.valid });
    }, { capture: true });
    this.on(document, 'reset', (e) => { if (e.target === input.form) setTimeout(draw); });
  }
  get value() { return this.input.value; }
  set value(v) { this.input.value = v ?? ''; this._draw(); }
  get digits() { return this.input.value.replace(/\D/g, ''); }
  get valid() { return this.hasAttribute('data-valid'); }
});
