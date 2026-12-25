import G from '@gyeol/core';
G.element('gy-onboarding', class extends G.Element {
  setup() {
    const s = this.box = this.$('.gy-onboarding-pages'); if (!s) return; this.pages = [...s.children]; const n = this.pages.length;
    s.tabIndex = 0; s.setAttribute('role', 'group'); s.setAttribute('aria-label', this.str('label', '앱 소개'));
    this.dots = G.h('div', { class: 'gy-onboarding-dots', 'aria-hidden': 'true' }, this.pages.map((_, k) => G.h('i', { style: { '--_k': k } })));
    this.next = G.h('button', { type: 'button', class: 'gy-onboarding-next' });
    this.skip = G.h('button', { type: 'button', class: 'gy-onboarding-skip' }, this.str('skip', '건너뛰기'));
    this.live = G.h('span', { class: 'gy-sr', role: 'status' });
    const foot = G.h('div', { class: 'gy-onboarding-foot' }, this.dots, this.next, this.live);
    this.append(foot); this.prepend(this.skip); this.off(() => { foot.remove(); this.skip.remove(); });
    this.i = -1;
    const sync = () => { const x = s.scrollLeft / (s.clientWidth || 1); this.dots.style.setProperty('--_x', x.toFixed(3)); this.mark(G.clamp(Math.round(x), 0, n - 1)); };
    let raf = 0; this.on(s, 'scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; sync(); }); }, { passive: true }); this.off(() => cancelAnimationFrame(raf));
    this.on(this.next, 'click', () => (this.i === n - 1 ? this.emit('gy-complete', { skipped: false }) : this.to(this.i + 1)));
    this.on(this.skip, 'click', () => this.emit('gy-complete', { skipped: true }));
    this.on(this, 'keydown', (e) => { if (e.target.closest('input, textarea')) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); this.to(this.i + d); } });
    const ro = new ResizeObserver(() => { if (this.i > 0) s.scrollLeft = this.i * s.clientWidth; }); ro.observe(s); this.off(() => ro.disconnect());
    sync();
  }
  mark(i) {
    if (i === this.i) return; const first = this.i < 0; this.i = i; const n = this.pages.length, end = i === n - 1;
    this.next.textContent = end ? this.str('done', '시작하기') : this.str('next', '다음');
    this.skip.toggleAttribute('data-off', end);
    this.pages.forEach((p, k) => (p.inert = k !== i));
    if (!first) { this.live.textContent = `${n}쪽 중 ${i + 1}쪽. ${this.pages[i].querySelector('h1, h2')?.textContent || ''}`; this.emit('gy-change', { index: i }); }
  }
  to(i) { i = G.clamp(i, 0, this.pages.length - 1); this.box.scrollTo({ left: i * this.box.clientWidth, behavior: G.reduced ? 'instant' : 'smooth' }); }
});
