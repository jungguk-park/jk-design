import G from '@gyeol/core';
G.element('gy-range', class extends G.Element {
  setup() {
    const [lo, hi] = this.$$('input[type=range]'), min = +(lo.min || 0), max = +(lo.max || 100), step = +(lo.step || 1), gap = this.num('gap') || 0;
    this.$$('[data-part]').forEach((n) => n.remove());
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    const a = G.h('span'), b = G.h('span'), bar = G.h('span', { class: 'gy-range-bar', 'data-part': '' });
    this.prepend(G.h('span', { class: 'gy-range-text', 'data-part': '', 'aria-hidden': 'true' }, a, b), bar);
    const unit = this.str('unit'), fmt = (v) => this.format ? this.format(+v) : (+v).toLocaleString('ko-KR') + unit;
    const draw = this._draw = () => {
      this.style.setProperty('--_a', G.map01(+lo.value, min, max)); this.style.setProperty('--_b', G.map01(+hi.value, min, max));
      const edge = this.str('open'); // e.g. "이상": the top end means "and above"
      a.textContent = fmt(lo.value); b.textContent = fmt(hi.value) + (edge && +hi.value === max ? ' ' + edge : '');
      lo.setAttribute('aria-valuetext', a.textContent); hi.setAttribute('aria-valuetext', b.textContent);
      lo.toggleAttribute('data-top', +lo.value > (min + max) / 2); // when both sit at the end, the lower thumb must stay reachable
    };
    const keep = (el) => { if (el === lo) lo.value = Math.min(+lo.value, +hi.value - gap); else hi.value = Math.max(+hi.value, +lo.value + gap); };
    const say = (type) => this.emit(type, { min: +lo.value, max: +hi.value });
    keep(hi); draw();
    for (const el of [lo, hi]) {
      this.on(el, 'input', () => { keep(el); draw(); say('gy-input'); });
      this.on(el, 'change', () => say('gy-change'));
    }
    /* press on the bar: the nearer thumb comes and follows */
    this.on(bar, 'pointerdown', (e) => {
      if (e.button) return; e.preventDefault();
      const r = bar.getBoundingClientRect(), pad = (G.touch ? 13 : 10); // half a thumb
      const val = (x) => min + Math.round(G.map01(x, r.left + pad, r.right - pad) * (max - min) / step) * step;
      const v0 = val(e.clientX), el = v0 <= (+lo.value + +hi.value) / 2 ? lo : hi;
      const move = (ev) => { const was = el.value; el.value = val(ev.clientX); keep(el); if (el.value !== was) el.dispatchEvent(new Event('input', { bubbles: true })); };
      bar.setPointerCapture(e.pointerId); move(e); el.focus({ focusVisible: false });
      const up = () => { bar.removeEventListener('pointermove', move); el.dispatchEvent(new Event('change', { bubbles: true })); };
      bar.addEventListener('pointermove', move); bar.addEventListener('lostpointercapture', up, { once: true });
    });
    this.on(document, 'reset', (e) => { if (e.target === lo.form) setTimeout(draw); });
  }
  get value() { return this.$$('input').map((i) => +i.value); }
  set value([a, b]) { const [lo, hi] = this.$$('input'); lo.value = a; hi.value = b; this._draw?.(); }
});
