import G from '@gyeol/core';
G.element('gy-rating', class extends G.Element {
  setup() {
    const input = this.$('input[type=range]');
    this.$$('[data-part]').forEach((n) => n.remove());
    const stars = this.$('.gy-rating-stars') || G.h('span', { class: 'gy-rating-stars' });
    if (!input) { // display only: <gy-rating readonly value="4.3">4.3</gy-rating>
      const v = this.num('value'), max = this.num('max', 5);
      stars.setAttribute('role', 'img'); stars.setAttribute('aria-label', `별점 ${max}점 만점에 ${v}점`);
      stars.style.setProperty('--_n', max); stars.style.setProperty('--_p', v / max); this.prepend(stars); return;
    }
    const max = +(input.max || 5), step = +(input.step || 1); input.min = 0;
    if (!input.parentNode.classList.contains('gy-rating-stars')) { input.before(stars); stars.append(input); }
    stars.style.setProperty('--_n', max);
    const words = this.str('words').split(',').map((w) => w.trim()).filter(Boolean);
    const text = G.h('span', { class: 'gy-rating-text', 'aria-hidden': 'true', 'data-part': '' }); stars.after(text);
    const word = (v) => !v ? this.str('empty', '별을 눌러 주세요') : words[Math.ceil(v) - 1] || `${v}점`;
    const show = (v) => { stars.style.setProperty('--_p', v / max); text.textContent = word(v); };
    const draw = this._draw = () => { const v = +input.value; show(v); input.setAttribute('aria-valuetext', v ? `${max}점 만점에 ${v}점${words.length ? ', ' + word(v) : ''}` : '아직 매기지 않음'); };
    draw();
    const at = (e) => { const r = stars.getBoundingClientRect(); return G.clamp(Math.ceil((e.clientX - r.left) / r.width * max / step - 0.02) * step, step, max); };
    const set = (v) => { if (+input.value === v) return; input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
    this.on(input, 'input', draw);
    this.on(input, 'change', () => this.emit('gy-change', { value: +input.value }));
    let from = null;
    this.on(stars, 'pointerdown', (e) => { if (e.button || input.disabled) return; e.preventDefault(); from = input.value; stars.setPointerCapture(e.pointerId); set(at(e)); input.focus({ focusVisible: false }); });
    this.on(stars, 'pointermove', (e) => { if (input.disabled) return; if (from != null) set(at(e)); else if (e.pointerType === 'mouse') show(at(e)); });
    this.on(stars, 'pointerleave', () => from == null && draw());
    this.on(stars, 'lostpointercapture', () => { const was = from; from = null; draw(); if (was !== input.value) { this.toggleAttribute('data-pop', true); setTimeout(() => this.toggleAttribute('data-pop', false), 450); input.dispatchEvent(new Event('change', { bubbles: true })); } });
    this.on(document, 'reset', (e) => { if (e.target === input.form) setTimeout(draw); });
  }
  get value() { const i = this.$('input'); return i ? +i.value : this.num('value'); }
  set value(v) { const i = this.$('input'); if (i) { i.value = v; this._draw?.(); } }
});
