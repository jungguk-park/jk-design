import G from '@gyeol/core';
G.element('gy-story', class extends G.Element {
  setup() {
    this.pages = [...this.children].filter((c) => c.localName === 'article'); const n = this.pages.length; if (!n) return;
    this.setAttribute('role', 'region'); if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.str('label', '이야기'));
    /* Firefox makes a video without controls a Tab stop */
    this.pages.forEach((p, i) => { p.setAttribute('aria-label', `${n}장 중 ${i + 1}장`); p.querySelector('video')?.setAttribute('tabindex', '-1'); });
    const btn = (label, icon, fn) => G.h('button', { type: 'button', 'aria-label': label, html: G.svg(icon), onclick: fn });
    this.toggleBtn = btn('잠시 멈춤', 'pause', () => this.pause(!this.paused));
    const bars = G.h('div', { class: 'gy-story-bars', 'aria-hidden': 'true' }, this.pages.map(() => G.h('i', null, G.h('b')))); this.bars = [...bars.children];
    const top = G.h('div', { class: 'gy-story-top' }, bars, G.h('div', { class: 'gy-story-head' }, G.h('strong', null, this.str('label')), this.toggleBtn, this.bool('closable') && btn('이야기 닫기', 'x', () => this.emit('gy-close'))));
    const zones = [-1, 1].map((d) => G.h('button', { type: 'button', class: 'gy-story-zone', 'data-d': d, 'aria-label': d < 0 ? '이전 장' : '다음 장' }));
    this.append(top, ...zones); this.off(() => { this.anim?.cancel(); top.remove(); zones.forEach((z) => z.remove()); });
    /* tap to move, hold to look longer */
    let hold = 0, held = false;
    zones.forEach((z) => {
      this.on(z, 'pointerdown', () => { held = false; hold = setTimeout(() => { held = true; this.dataset.holding = ''; this.run(); }, 220); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) this.on(z, t, () => { clearTimeout(hold); if ('holding' in this.dataset) { delete this.dataset.holding; this.run(); } });
      this.on(z, 'click', () => { if (held) { held = false; return; } this.go(this.i + +z.dataset.d); });
      this.on(z, 'contextmenu', (e) => e.preventDefault());
    });
    this.on(this, 'keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); this.go(this.i + d); } else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); this.pause(!this.paused); } });
    this.paused = G.reduced; this.seen = false; this.i = -1;
    this.off(G.inView(this, (v) => { this.seen = v; this.run(); }, { both: true, threshold: 0.5 }));
    this.on(document, 'visibilitychange', () => this.run());
    this.go(0);
  }
  pause(on) { this.paused = on; this.run(); this.emit('gy-toggle', { paused: on }); }
  run() {
    const b = this.toggleBtn; b.innerHTML = G.svg(this.paused ? 'play' : 'pause'); b.setAttribute('aria-label', this.paused ? '이어서 보기' : '잠시 멈춤');
    const go = !this.paused && this.seen && !document.hidden && !('holding' in this.dataset), v = this.pages[this.i]?.querySelector('video');
    if (this.anim && this.anim.playState !== 'finished') this.anim[go ? 'play' : 'pause'](); if (v) go ? v.play().catch(() => {}) : v.pause();
  }
  go(i) {
    const n = this.pages.length;
    if (i >= n) { this.anim?.cancel(); this.bars[n - 1].dataset.done = ''; if (this.emit('gy-end') && this.bool('loop')) return this.go(0); this.paused = true; this.run(); return; }
    i = Math.max(0, i); const p = this.pages[i], v = p.querySelector('video'); this.anim?.cancel(); this.i = i;
    this.pages.forEach((x, k) => { x.toggleAttribute('data-on', k === i); x.inert = k !== i; if (k !== i) x.querySelector('video')?.pause(); });
    this.bars.forEach((b, k) => b.toggleAttribute('data-done', k < i || (k === i && G.reduced)));
    if (v) v.currentTime = 0;
    const ms = 1000 * (parseFloat(p.dataset.duration) || (v && v.duration) || this.num('duration', 5));
    const a = (this.anim = this.bars[i].firstChild.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: ms, fill: 'both' })); a.pause();
    a.onfinish = () => a === this.anim && this.go(i + 1);
    this.emit('gy-change', { index: i }); this.run();
  }
});
