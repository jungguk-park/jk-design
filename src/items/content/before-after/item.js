import G from '@gyeol/core';
G.element('gy-before-after', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    const vert = this.bool('vertical'), names = [this.str('before', '전'), this.str('after', '후')];
    const range = G.h('input', { type: 'range', min: 0, max: 100, step: 'any', class: 'gy-before-after-range', 'aria-label': `${names[0]}, ${names[1]} 비교 위치` });
    const bar = G.h('span', { class: 'gy-before-after-bar', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>' });
    const tags = names.map((t, i) => G.h('span', { class: 'gy-before-after-tag', 'data-side': i ? 'after' : 'before' }, t));
    this._ui = [range, bar, ...tags]; this.append(...this._ui);
    let v = 0;
    const set = (n, silent) => {
      v = G.clamp(n, 0, 100); range.value = v; range.setAttribute('aria-valuetext', `${names[0]} ${Math.round(v)}퍼센트`);
      this.style.setProperty('--_x', v.toFixed(2) + '%');
      tags[0].toggleAttribute('data-off', v < 14); tags[1].toggleAttribute('data-off', v > 86);
      if (!silent) this.emit('gy-change', { value: v });
    };
    set(this.num('start', 50), true);
    const at = (e) => { const r = this.getBoundingClientRect(); set((vert ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width) * 100); };
    this.on(this, 'pointerdown', (e) => { if (e.button) return; this.setPointerCapture(e.pointerId); this.toggleAttribute('data-drag', true); if (e.pointerType !== 'touch') { e.preventDefault(); at(e); } range.focus({ preventScroll: true, focusVisible: false }); });
    this.on(this, 'pointermove', (e) => this.hasPointerCapture(e.pointerId) && at(e));
    this.on(this, 'click', at);
    this.on(this, 'lostpointercapture', () => this.removeAttribute('data-drag'));
    this.on(this, 'dragstart', (e) => e.preventDefault());
    this.on(range, 'keydown', (e) => {
      const d = { ArrowLeft: -2, ArrowDown: vert ? 2 : -2, ArrowRight: 2, ArrowUp: vert ? -2 : 2, PageDown: vert ? 10 : -10, PageUp: vert ? -10 : 10, Home: -100, End: 100 }[e.key];
      if (d) { e.preventDefault(); set(v + d); }
    });
    this.on(range, 'input', () => set(+range.value)); /* assistive tech */
  }
});
