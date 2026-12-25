import G from '@gyeol/core';
G.element('gy-ambilight', class extends G.Element {
  setup() {
    const m = this.$('img,video'); if (!m) return;
    const cv = G.h('canvas', { class: 'gy-ambilight-glow', width: 32, height: 18, 'aria-hidden': 'true' }), c = cv.getContext('2d', { alpha: false }); this.prepend(cv); this.off(() => cv.remove());
    cv.style.setProperty('--_strength', this.num('strength', 0.75)); cv.style.setProperty('--_spread', this.num('spread', 48) + 'px');
    let first = true;
    const paint = () => { const w = m.videoWidth || m.naturalWidth; if (!w) return; c.globalAlpha = first ? 1 : 0.16; c.drawImage(m, 0, 0, 32, 18); if (first) { first = false; cv.classList.add('is-on'); } };
    if (m.localName === 'img') { this.on(m, 'load', () => { first = true; paint(); }); if (m.complete) paint(); return; }
    this.on(m, 'loadeddata', paint); this.on(m, 'seeked', () => { if (m.paused) { first = true; paint(); } }); if (m.readyState > 1) paint();
    if (G.reduced) return;
    /* each painted frame blends into the last, so the light trails the picture a little */
    const rv = 'requestVideoFrameCallback' in m; let id, seen = false; const stop = () => { rv ? m.cancelVideoFrameCallback(id) : clearTimeout(id); id = 0; };
    const tick = () => { if (!m.paused) paint(); id = seen ? (rv ? m.requestVideoFrameCallback(tick) : setTimeout(tick, 60)) : 0; };
    this.off(G.inView(this, (yes) => { seen = yes; stop(); if (yes) tick(); }, { both: true })); this.off(stop);
  }
});
