import G from '@gyeol/core';
/* value = beats passed so far, as a decimal. The border between two beats drives it while crossing the middle of the
   screen, so each beat rests at a whole number and a jump to #id lands exactly on one */
G.element('gy-journey', class extends G.Element {
  setup() {
    const stage = this.$('.gy-journey-stage'), beats = this.$$('.gy-journey-beat'); if (!stage || !beats.length) return;
    const fx = stage.querySelector('[data-journey]') || [...stage.querySelectorAll('gy-fx, gy-media')].pop(), first = {}, n = beats.length;
    const sets = beats.map((b) => Object.fromEntries((b.dataset.fx || '').split(';').map((s) => { const i = s.indexOf(':'); return i > 0 && [s.slice(0, i).trim(), s.slice(i + 1).trim()]; }).filter(Boolean)));
    const keys = [...new Set(sets.flatMap(Object.keys))], links = this.$$('a[href^="#"]'); if (fx) for (const k of keys) first[k] = fx.getAttribute(k);
    const params = () => { const d = fx && G.defs[fx.localName === 'gy-fx' ? 'fx' : 'media'][fx.getAttribute(fx.localName === 'gy-fx' ? 'name' : 'fx')]; return d && d.params || {}; };
    /* a beat that does not mention a value keeps the one before it */
    const at = (k, i) => { for (; i >= 0; i--) if (k in sets[i]) return sets[i][k]; return first[k] ?? params()[k]?.default; };
    const put = (k, v) => { v = typeof v === 'number' ? String(+v.toFixed(4)) : String(v); if (fx.getAttribute(k) !== v) fx.setAttribute(k, v); };
    let cur = -1, goal = 0, raf = 0, last = 0, index = -1;
    const show = () => {
      const i = Math.min(n - 1, Math.floor(cur)), t = cur - i, now = Math.round(cur);
      if (fx) {
        for (const k of keys) { const a = at(k, i), b = at(k, Math.min(n - 1, i + 1)); if (a === undefined && b === undefined) continue; const x = a === '' ? NaN : Number(a), y = b === '' ? NaN : Number(b); put(k, Number.isFinite(x) && Number.isFinite(y) ? x + (y - x) * t : t < 0.5 ? a : b); }
        const p = params(); if (p.beat && !keys.includes('beat')) put('beat', cur); if (p.progress && !keys.includes('progress')) put('progress', n > 1 ? cur / (n - 1) : 0);
      }
      this.value = cur; this.style.setProperty('--journey', (n > 1 ? cur / (n - 1) : 0).toFixed(4));
      if (now !== index) { index = this.index = now; beats.forEach((b, k) => b.toggleAttribute('data-on', k === now)); links.forEach((a) => (a.getAttribute('href') === '#' + beats[now].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }
      this.emit('gy-journey', { value: cur, index: now, progress: n > 1 ? cur / (n - 1) : 0 });
    };
    const step = (time) => { const dt = Math.min(0.05, (time - last) / 1000 || 0.016); last = time; cur += (goal - cur) * (1 - Math.exp(-dt * 9)); raf = 0; if (Math.abs(goal - cur) < 0.0008) cur = goal; else raf = requestAnimationFrame(step); show(); };
    const read = () => {
      const h = innerHeight; let v = 0; for (let i = 1; i < n; i++) { const t = G.clamp((h * 0.85 - beats[i].getBoundingClientRect().top) / (h * 0.65)); v += t * t * (3 - 2 * t); }
      if (G.reduced) v = Math.round(v); if (v === goal && cur >= 0) return; goal = v;
      if (cur < 0 || G.reduced || Math.abs(goal - cur) > 1.5) { cur = goal; show(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    };
    this.off(G.onScroll(read)); this.off(() => cancelAnimationFrame(raf));
    this.on(this, 'gy:live', show);
    /* no WebGL: an ordinary article. Stay on the beat being read while the page gets shorter */
    const plain = () => { if (this.classList.contains('is-plain')) return; const here = beats[index]; this.classList.add('is-plain'); if (index > 0) here.scrollIntoView({ behavior: 'instant' }); };
    if (fx) { this.on(fx, 'gy:fallback', plain); if (fx.classList.contains('is-fallback')) plain(); }
  }
});
