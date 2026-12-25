import G from '@gyeol/core';
/* does this Korean word end in a consonant? picks 을/를, 이/가 */
const jong = (w) => { const c = w.replace(/[)\]"'\s]+$/, '').slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
const nameOf = (el) => {
  const group = (el.type === 'radio' || (el.type === 'checkbox' && el.form.elements[el.name] !== el)) && (el.closest('gy-slot-picker') || el).closest('fieldset')?.querySelector('legend'); /* a slot picker has a legend per day: the question is outside it */
  const l = group || el.labels?.[0], c = l?.cloneNode(true); c?.querySelectorAll('small, input, select, [data-part]').forEach((n) => n.remove());
  return (el.dataset.name || c?.textContent || el.getAttribute('aria-label') || el.name).replace(/\s+/g, ' ').trim();
};
const say = (el) => {
  const v = el.validity, n = nameOf(el), type = el.type; if (el.dataset.msg) return el.dataset.msg;
  if (v.valueMissing) return type === 'checkbox' ? `'${n}'에 표시해 주세요` : /^(radio|select|date|time|file|color)/.test(type) ? `${n}${jong(n) ? '을' : '를'} 골라 주세요` : `${n}${jong(n) ? '을' : '를'} 적어 주세요`;
  if (v.typeMismatch) return type === 'email' ? `${n}: name@example.com처럼 적어 주세요` : `${n}: https://로 시작하는 주소를 적어 주세요`;
  if (v.tooShort) return `${n}: ${el.minLength}자 이상 적어 주세요`; if (v.tooLong) return `${n}: ${el.maxLength}자까지 적을 수 있습니다`;
  if (v.rangeUnderflow) return `${n}: ${el.min} 이상이어야 합니다`; if (v.rangeOverflow) return `${n}: ${el.max} 이하여야 합니다`;
  if (v.patternMismatch) return `${n}: ${el.title || '형식에 맞게 적어 주세요'}`;
  return v.customError ? el.validationMessage : `${n}: 값을 다시 확인해 주세요`;
};
G.element('gy-form-summary', class extends G.Element {
  setup() {
    const form = this.closest('form') || document.getElementById(this.str('for')); 
    /* a form that says novalidate checks itself: stay out of its submit and wait for check() */
    if (!form.noValidate) { form.noValidate = true; this.dataset.auto = ''; }
    this.replaceChildren(); delete this.dataset.state;
    const own = new Set(); let list = [];
    const bad = () => { const seen = new Set(); return [...form.elements].filter((el) => el.willValidate && !el.validity.valid && !(el.type === 'radio' && (seen.has(el.name) || !seen.add(el.name)))); };
    const errorOf = (el) => document.getElementById(el.getAttribute('aria-errormessage')) || el.closest('.gy-field')?.querySelector('.gy-field-error');
    const flag = (el, on) => {
      const e = errorOf(el);
      if (on) { el.setAttribute('aria-invalid', 'true'); if (e) { if (!e.textContent.trim() || own.has(e)) { own.add(e); e.textContent = say(el).replace(nameOf(el) + ': ', ''); } const d = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean); if (!d.includes(G.id(e))) el.setAttribute('aria-describedby', [...d, e.id].join(' ')); } }
      else { el.removeAttribute('aria-invalid'); if (e) { const d = (el.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== e.id); d.length ? el.setAttribute('aria-describedby', d.join(' ')) : el.removeAttribute('aria-describedby'); if (own.has(e)) e.textContent = ''; } }
    };
    const msg = (el) => el.dataset.msg || (errorOf(el) && !own.has(errorOf(el)) && errorOf(el).textContent.trim() && !el.validity.valueMissing ? `${nameOf(el)}: ${errorOf(el).textContent.trim()}` : say(el));
    const draw = (first) => {
      if (first) this.replaceChildren(G.h('div', { class: 'gy-form-summary-box', tabindex: -1, role: 'group' }, G.h('h2', { id: G.id(this, 'gy-fs') + '-t' }), G.h('ul')));
      const box = this.firstElementChild, h = box.firstElementChild; box.setAttribute('aria-labelledby', h.id);
      const fixed = !list.length; this.dataset.state = fixed ? 'fixed' : 'error';
      h.innerHTML = G.svg(fixed ? 'circle-check' : 'circle-alert') + G.esc(fixed ? this.str('fixed', '모두 고쳤습니다. 다시 보내 주세요.') : this.str('title', `${list.length}곳을 고쳐 주세요`));
      box.lastElementChild.replaceChildren(...list.map((el) => G.h('li', {}, G.h('a', { href: '#' + G.id(el), onclick: (e) => { e.preventDefault(); el.scrollIntoView({ block: 'center', behavior: G.reduced ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); } }, msg(el)))));
    };
    const run = this._run = (e) => {
      const before = list; list = bad(); before.filter((el) => !list.includes(el)).forEach((el) => flag(el, false));
      if (!list.length) { this.replaceChildren(); delete this.dataset.state; return true; }
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); } list.forEach((el) => flag(el, true)); draw(true);
      this.scrollIntoView({ block: 'nearest', behavior: G.reduced ? 'auto' : 'smooth' }); this.firstElementChild.focus({ preventScroll: true });
      this.emit('gy-invalid', { fields: list }); return false;
    };
    if ('auto' in this.dataset) this.on(form, 'submit', run, { capture: true });
    /* after the first try, clear each error as soon as it is fixed */
    const again = () => { if (!this.dataset.state) return; const now = list.filter((el) => !el.validity.valid); if (now.length === list.length) return; list.filter((el) => el.validity.valid).forEach((el) => flag(el, false)); list = now; draw(); };
    this.on(form, 'input', again); this.on(form, 'change', again);
    this.on(form, 'reset', () => { list.forEach((el) => flag(el, false)); list = []; this.replaceChildren(); delete this.dataset.state; });
  }
  check() { return this._run(); }
});
