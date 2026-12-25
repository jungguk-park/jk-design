import G from '@gyeol/core';
G.element('gy-dock', class extends G.Element {
  setup() {
    const items = this.$$('a, button'), cells = [...this.children].filter((c) => !c.classList.contains('gy-dock-bg'));
    this.bg ||= G.h('span', { class: 'gy-dock-bg', 'aria-hidden': 'true' }); if (!this.bg.isConnected) this.prepend(this.bg);
    this.setAttribute('role', 'toolbar'); this.setAttribute('aria-label', this.str('label', '도구'));
    const rove = (el) => items.forEach((i) => { i.tabIndex = i === el ? 0 : -1; });
    rove(items[0]);
    this.on(this, 'focusin', (e) => { if (items.includes(e.target)) { rove(e.target); if (e.target.matches(':focus-visible')) { px = e.target.offsetLeft + e.target.offsetWidth / 2; amount.set(1); } } });
    this.on(this, 'focusout', (e) => { if (!this.contains(e.relatedTarget)) amount.set(0); });
    this.on(this, 'keydown', (e) => {
      const at = items.indexOf(document.activeElement), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[e.key];
      if (at < 0 || to == null) return; e.preventDefault(); items[(to + items.length) % items.length].focus();
    });
    let px = 0, box = null;
    /* everything is a transform: scale each cell, push neighbours, and keep the point under the cursor still */
    const draw = (a) => {
      const zoom = G.reduced ? 0 : this.num('zoom', 1.6) - 1, reach = items[0].offsetWidth * 2.6;
      const m = cells.map((c) => { const w = c.offsetWidth, x = c.offsetLeft, d = Math.abs(x + w / 2 - px) / reach, grow = c.localName === 'hr' || d >= 1 ? 0 : zoom * a * Math.cos(d * Math.PI / 2) ** 2; return { c, w, x, grow }; });
      const pinned = m.reduce((s, k) => s + k.w * k.grow * G.clamp((px - k.x) / k.w), 0);
      let sum = 0;
      for (const k of m) { const e = k.w * k.grow; k.dx = sum + e / 2 - pinned; sum += e; }
      for (const k of m) { k.c.style.setProperty('--_s', (1 + k.grow).toFixed(3)); k.c.style.setProperty('--_x', k.dx.toFixed(1) + 'px'); }
      this.bg.style.setProperty('--_l', -pinned.toFixed(1) + 'px'); this.bg.style.setProperty('--_r', (pinned - sum).toFixed(1) + 'px');
    };
    const amount = G.spring(draw, { stiffness: 260, damping: 28 });
    this.on(this, 'pointermove', (e) => { if (e.pointerType === 'touch') return; box ??= this.getBoundingClientRect(); px = G.clamp(e.clientX - box.left - this.clientLeft, 0, this.offsetWidth); if (amount.target !== 1) amount.set(1); else if (amount.value === 1) draw(1); });
    this.on(this, 'pointerleave', () => { box = null; amount.set(0); });
    this.off(() => amount.stop());
  }
});
