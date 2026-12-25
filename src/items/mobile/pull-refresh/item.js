import G from '@gyeol/core';
const REST = 64, FIRE = 72;
G.element('gy-pull-refresh', class extends G.Element {
  setup() {
    this.text = G.h('span', { role: 'status' });
    this.hint = G.h('div', { class: 'gy-pull-refresh-hint', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="track" cx="12" cy="12" r="9"/><circle class="arc" cx="12" cy="12" r="9" pathLength="1"/></svg>' }, this.text);
    this.prepend(this.hint); this.off(() => this.hint.remove());
    if (!this.$('[data-refresh]')) { const b = G.h('button', { type: 'button', class: 'gy-pull-refresh-btn', 'data-refresh': true }, '새로고침'); this.prepend(b); this.off(() => b.remove()); }
    this.y = G.spring((v) => { this.style.transform = v > 0.3 ? `translateY(${v.toFixed(1)}px)` : ''; }, { stiffness: 260, damping: 30 }); this.off(() => this.y.stop());
    this.on(document, 'click', (e) => { const b = e.target.closest('[data-refresh]'); if (b && (this.contains(b) || b.dataset.refresh === this.id && this.id)) this.refresh(); });
    /* the scroll container: keep the browser's own pull-to-refresh out of the way */
    let s = this.parentElement; while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement;
    const box = s || document.documentElement, old = box.style.overscrollBehaviorY; box.style.overscrollBehaviorY = 'contain'; this.off(() => (box.style.overscrollBehaviorY = old));
    const top = () => (s ? s.scrollTop : scrollY) <= 0;
    let p = null, d = 0;
    this.on(this, 'touchstart', (e) => { p = e.touches.length === 1 && !this.busy && top() ? { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false } : null; }, { passive: true });
    this.on(this, 'touchmove', (e) => {
      if (!p) return; const t = e.touches[0], dy = t.clientY - p.y;
      if (!p.on) { if (Math.abs(dy) < 5 && Math.abs(t.clientX - p.x) < 5) return; if (dy <= Math.abs(t.clientX - p.x) || !top()) { p = null; return; } p.on = true; p.y = t.clientY; return; }
      if (e.cancelable) e.preventDefault();
      d = 160 * (1 - Math.exp(-Math.max(0, dy) / 220)); this.y.stop(); this.y.jump(d);
      const ready = d >= FIRE; if (ready && this.dataset.state !== 'ready' && navigator.vibrate) navigator.vibrate(8);
      this.state(ready ? 'ready' : 'pull'); this.hint.style.setProperty('--_t', G.clamp(d / FIRE));
    }, { passive: false });
    const end = () => { if (!p || !p.on) { p = null; return; } p = null; if (d >= FIRE) this.refresh(); else { this.y.set(0); this.state(); } d = 0; };
    this.on(this, 'touchend', end); this.on(this, 'touchcancel', () => { d = 0; end(); });
  }
  state(s) {
    if (!s) return delete this.dataset.state;
    if (this.dataset.state === s) return; this.dataset.state = s;
    this.text.textContent = { pull: '당기면 새로고침', ready: '놓으면 새로 불러와요', loading: '불러오는 중', done: '새 내용으로 바꿨어요', error: '불러오지 못했어요. 다시 당겨 주세요' }[s];
  }
  async refresh() {
    if (this.busy) return; this.busy = true; this.setAttribute('aria-busy', 'true'); this.state('loading'); this.y.set(REST);
    const jobs = []; let r = 'done';
    this.emit('gy-refresh', { waitUntil: (x) => jobs.push(x) });
    try { await Promise.all([...jobs, new Promise((k) => setTimeout(k, 500))]); } catch { r = 'error'; }
    this.busy = false; this.removeAttribute('aria-busy'); if (!this.isConnected) return;
    this.state(r); setTimeout(() => { if (this.busy || this.dataset.state !== r) return; this.y.set(0); setTimeout(() => { if (this.dataset.state === r) this.state(); }, 350); }, r === 'error' ? 1600 : 700);
  }
});
