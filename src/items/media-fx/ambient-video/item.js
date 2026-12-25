import G from '@gyeol/core';
G.element('gy-ambient-video', class extends G.Element {
  setup() {
    const v = this.v = this.$('video'); if (!v) return;
    v.muted = true; /* the attribute alone is ignored when the node is made by script */
    const cover = v.poster && G.h('img', { class: 'gy-ambient-video-poster', src: v.poster, alt: '', 'aria-hidden': 'true' }); if (cover) { v.after(cover); this.off(() => cover.remove()); }
    const b = this.b = G.h('button', { type: 'button', class: 'gy-ambient-video-toggle' }); this.append(b); this.off(() => b.remove());
    this.want = !G.reduced && !G.saveData; this.seen = false;
    this.on(b, 'click', () => (this.want ? this.pause() : this.play()));
    this.on(v, 'playing', () => { this.classList.add('is-playing'); this.emit('gy-play'); }); this.on(v, 'pause', () => this.emit('gy-pause'));
    this.off(G.inView(this, (yes) => { this.seen = yes; this.sync(); }, { both: true })); this.on(document, 'visibilitychange', () => this.sync());
    this.off(() => { v.pause(); this.classList.remove('is-playing'); });
    this.label();
  }
  sync() { if (this.want && this.seen && !document.hidden) this.v.play().catch((e) => { if (e.name === 'NotAllowedError') { this.want = false; this.label(); } }); else this.v.pause(); }
  play() { this.want = true; this.label(); this.sync(); }
  pause() { this.want = false; this.label(); this.sync(); }
  label() { this.b.innerHTML = G.svg(this.want ? 'pause' : 'play'); this.b.setAttribute('aria-label', this.want ? '배경 영상 멈추기' : '배경 영상 재생'); }
});
