import G from '@gyeol/core';
G.element('gy-slider', class extends G.Element {
  setup() {
    const input = this.$('input[type=range]'), num = (k, d) => (input[k] === '' ? d : +input[k]);
    this.$$('[data-part]').forEach((n) => n.remove());
    const bubble = G.h('span', { class: 'gy-slider-bubble', 'data-part': '', 'aria-hidden': 'true' }); this.append(bubble);
    const at = (v) => G.map01(v, num('min', 0), num('max', 100));
    const unit = this.str('unit'), fmt = (v) => this.format ? this.format(+v) : (+v).toLocaleString('ko-KR', { useGrouping: this.str('grouping') !== 'off' }) + unit;
    const list = input.list ? [...input.list.options].map((o) => [+o.value, o.label !== o.value ? o.label : '']) : [];
    const n = this.num('ticks'); if (!list.length && n > 1) for (let i = 0; i < n; i++) list.push([G.lerp(num('min', 0), num('max', 100), i / (n - 1)), '']);
    const marks = list.map(([v, label]) => G.h('i', { style: { '--_v': at(v) }, 'data-edge': at(v) === 0 ? 'start' : at(v) === 1 ? 'end' : null }, label && G.h('span', {}, label)));
    if (marks.length) this.append(G.h('span', { class: 'gy-slider-ticks', 'data-part': '', 'aria-hidden': 'true' }, marks));
    const draw = this._draw = () => {
      const label = list.find(([v, l]) => l && v === +input.value), text = label ? label[1] : fmt(input.value);
      this.style.setProperty('--_p', at(+input.value).toFixed(4)); bubble.textContent = text; input.setAttribute('aria-valuetext', text);
      list.forEach(([v], i) => marks[i].toggleAttribute('data-on', v === +input.value));
      const out = this.str('output') && document.querySelector(this.str('output')); if (out) out.textContent = text;
    };
    draw();
    this.on(input, 'input', () => { draw(); this.emit('gy-input', { value: +input.value }); });
    this.on(input, 'change', () => this.emit('gy-change', { value: +input.value }));
    this.on(document, 'reset', (e) => { if (e.target === input.form) setTimeout(draw); });
  }
  get value() { return +this.$('input').value; }
  set value(v) { this.$('input').value = v; this._draw?.(); }
});
