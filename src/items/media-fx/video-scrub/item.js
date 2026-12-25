import G from '@gyeol/core';
G.element('gy-video-scrub', class extends G.Element {
  setup() {
    const view = this.$('.gy-video-scrub-view'); this.video = view && view.querySelector('video'); if (!view || (!this.video && !this.str('frames'))) return;
    const drag = this.str('mode') === 'drag', scroll = !drag && !G.reduced;
    this.to = this.at = 0; this.dataset.live = scroll ? 'scroll' : 'drag'; this.cues = scroll ? this.$$('[data-at]').map((el) => [el, ...el.dataset.at.split(/[\s,]+/).map(Number)]) : [];
    this.off(() => { cancelAnimationFrame(this.raf); this.raf = 0; delete this.dataset.live; this.cues.forEach(([el]) => el.classList.remove('is-on')); });
    if (this.video) { const v = this.video; v.pause(); this.on(v, 'loadedmetadata', () => this.kick()); this.on(v, 'seeked', () => this.kick()); this.off(G.inView(this, () => { v.preload = 'auto'; if (!v.readyState) v.load(); }, { margin: '600px' })); }
    else this.sequence(view);
    if (scroll) {
      this.style.setProperty('--_len', this.num('length', 3));
      const bar = G.h('span', { class: 'gy-video-scrub-bar', 'aria-hidden': 'true' }); view.append(bar); this.off(() => bar.remove());
      this.off(G.onScroll(() => { const r = this.getBoundingClientRect(); this.go(G.clamp(-r.top / (r.height - innerHeight || 1))); }));
      return;
    }
    const range = this.range = G.h('input', { type: 'range', class: 'gy-video-scrub-range', min: 0, max: 1, step: 0.005, value: 0, 'aria-label': this.str('label', '장면 넘기기') }); view.after(range); this.off(() => range.remove());
    this.on(range, 'input', () => this.go(+range.value));
    let x = null, p0 = 0;
    this.on(view, 'pointerdown', (e) => { if (e.button) return; x = e.clientX; p0 = this.to; view.setPointerCapture(e.pointerId); });
    this.on(view, 'pointermove', (e) => { if (x !== null) this.seek(p0 + (e.clientX - x) / view.clientWidth); });
    for (const t of ['pointerup', 'pointercancel']) this.on(view, t, () => { x = null; });
    this.go(0);
  }
  seek(p) { p = G.clamp(p); if (this.range) this.range.value = p; this.go(p); }
  go(p) {
    if (p !== this.to) this.emit('gy-scrub', { progress: p }); this.to = p;
    this.style.setProperty('--_p', p.toFixed(4)); for (const [el, a, b] of this.cues) el.classList.toggle('is-on', p >= a && p <= b);
    this.kick();
  }
  kick() { this.raf ||= requestAnimationFrame(() => this.step()); }
  /* ease toward the target; never queue a seek while the decoder is still busy with the last one */
  step() {
    this.raf = 0; const d = this.to - this.at; this.at = G.reduced || Math.abs(d) < 0.0015 ? this.to : this.at + d * 0.2;
    if (this.video) { const v = this.video, t = this.at * Math.max(0, (v.duration || 0) - 0.05); if (v.readyState && !v.seeking && Math.abs(v.currentTime - t) > 0.012) v.currentTime = t; } else this.draw();
    if (this.at !== this.to) this.kick();
  }
  sequence(view) {
    const n = this.n = this.num('count', 1), cv = G.h('canvas', { role: 'img', 'aria-label': this.str('label') }); view.append(cv); this.off(() => cv.remove()); this.cv = cv; this.pics = [];
    const src = (i) => this.str('frames').replace('{i}', i + 1), get = (i) => { const im = new Image(); im.src = src(i); return im.decode().then(() => { this.pics[i] = im; if (this.isConnected) this.kick(); }, () => {}); };
    /* coarse frames first, then the ones in between, four at a time */
    const order = []; for (let s = 16; s >= 1; s >>= 1) for (let i = 0; i < n; i += s) if (!order.includes(i)) order.push(i);
    this.off(G.inView(this, () => { const next = () => order.length && this.isConnected ? get(order.shift()).then(next) : 0; for (let k = 0; k < 4; k++) next(); }, { margin: '600px' }));
    const ro = new ResizeObserver(() => { const r = Math.min(2, devicePixelRatio); cv.width = view.clientWidth * r; cv.height = view.clientHeight * r; this.kick(); }); ro.observe(view); this.off(() => ro.disconnect());
  }
  draw() {
    const want = Math.round(this.at * (this.n - 1)); let im; for (let d = 0; d < this.n && !im; d++) im = this.pics[want - d] || this.pics[want + d]; if (!im) return;
    const { width: w, height: h } = this.cv, k = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; this.cv.getContext('2d').drawImage(im, (w - a) / 2, (h - b) / 2, a, b);
  }
});
