import G from '@gyeol/core';
const has = (spec, i) => spec.split(',').some((p) => { const [a, b = a] = p.split('-').map(Number); return i >= a && i <= b; });
G.element('gy-scrolly', class extends G.Element {
  setup() {
    const steps = [...this.$('.gy-scrolly-steps').children], stage = this.$('.gy-scrolly-stage'), over = this.str('layout') === 'over';
    let cur = -1;
    this.off(G.onScroll(() => {
      const h = innerHeight, s = stage.getBoundingClientRect(), stacked = !over && s.bottom < h * 0.7; /* narrow: read below the sticky picture */
      const line = stacked ? s.bottom + (h - s.bottom) * 0.45 : h * (over ? 0.72 : 0.5), rs = steps.map((e) => e.getBoundingClientRect());
      let i = 0; rs.forEach((r, k) => { if (r.top <= line) i = k; });
      const end = i + 1 < rs.length ? rs[i + 1].top : rs[i].bottom, p = G.clamp((line - rs[i].top) / (end - rs[i].top || 1));
      this.style.setProperty('--progress', p.toFixed(3)); this.style.setProperty('--total', ((i + p) / rs.length).toFixed(4));
      if (i === cur) return;
      const first = cur < 0; cur = i; this.dataset.step = i;
      steps.forEach((e, k) => e.toggleAttribute('data-on', k === i));
      stage.querySelectorAll('[data-at]').forEach((e) => e.toggleAttribute('data-on', has(e.dataset.at, i)));
      if (!first) this.emit('gy-step', { index: i, step: steps[i] });
    }));
  }
});
