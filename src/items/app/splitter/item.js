import G from '@gyeol/core';
G.element('gy-splitter', class extends G.Element {
  setup() {
    const [a, b] = [...this.children].filter((c) => !c.classList.contains('gy-splitter-bar')); if (!b) return;
    this.v = this.str('orientation') === 'vertical'; this.key = this.str('store') && 'gy-splitter:' + this.str('store');
    let saved = null; try { saved = this.key && parseFloat(localStorage.getItem(this.key)); } catch {}
    const bar = (this.bar = G.h('div', { class: 'gy-splitter-bar', role: 'separator', tabindex: 0, 'aria-orientation': this.v ? 'horizontal' : 'vertical', 'aria-label': this.str('label', '영역 크기'), 'aria-controls': G.id(a, 'gy-pane'), 'aria-valuemin': 0, 'aria-valuemax': 100 }));
    a.after(bar); this.off(() => bar.remove());
    this.min = this.num('min', 20); this.max = this.num('max', 80);
    this.set(Number.isFinite(saved) && saved !== null ? saved : this.num('value', 50));
    let grab = null;
    const at = (e) => { const r = this.getBoundingClientRect(); return this.v ? ((e.clientY - r.top) / r.height) * 100 : ((e.clientX - r.left) / r.width) * 100; };
    this.on(bar, 'pointerdown', (e) => { if (e.button) return; e.preventDefault(); bar.focus({ focusVisible: false }); bar.setPointerCapture(e.pointerId); grab = at(e) - this.value; this.dataset.dragging = ''; });
    this.on(bar, 'pointermove', (e) => { if (grab !== null) this.set(Math.max(this.min, at(e) - grab)); });
    this.on(bar, 'lostpointercapture', () => { if (grab === null) return; grab = null; delete this.dataset.dragging; this.done(); });
    this.on(bar, 'dblclick', () => this.fold());
    this.on(bar, 'keydown', (e) => {
      const s = e.shiftKey ? 10 : 2, k = e.key, to = { [this.v ? 'ArrowUp' : 'ArrowLeft']: Math.max(this.min, this.value - s), [this.v ? 'ArrowDown' : 'ArrowRight']: Math.max(this.min, this.value + s), Home: this.min, End: this.max }[k];
      if (k === 'Enter') { e.preventDefault(); this.fold(); } else if (to != null) { e.preventDefault(); this.set(to); this.done(); }
    });
  }
  /* 0 means folded; anything else is clamped */
  set(v) { v = v <= 0 && this.bool('collapsible') ? 0 : G.clamp(v, this.min, this.max); if (v) this.last = v; this.value = v; this.style.setProperty('--_v', v); this.toggleAttribute('data-folded', !v); this.bar.setAttribute('aria-valuenow', Math.round(v)); }
  fold() { if (!this.bool('collapsible')) return; this.set(this.value ? 0 : this.last); this.done(); }
  done() { try { if (this.key) localStorage.setItem(this.key, this.value); } catch {} this.emit('gy-change', { value: this.value }); }
});
