import G from '@gyeol/core';
G.element('gy-reorder-list', class extends G.Element {
  setup() {
    this.list = this.$('ul, ol'); if (!this.list) return;
    this.live ||= G.h('span', { class: 'gy-sr', role: 'status' }); if (!this.live.isConnected) this.append(this.live);
    this.dress();
    const mo = new MutationObserver(() => this.dress()); mo.observe(this.list, { childList: true }); this.off(() => mo.disconnect());
    this.on(this.list, 'click', (e) => {
      const b = e.target.closest('.gy-reorder-list-tools > button'); if (!b || this.moved) return; const li = b.closest('li');
      if (b.classList.contains('step')) { this.move(li, this.items.indexOf(li) + +b.dataset.d); (b.disabled ? li.querySelector('.grip') : b).focus(); }
      else this.pick(b.getAttribute('aria-expanded') === 'true' ? null : li);
    });
    this.on(this.list, 'keydown', (e) => {
      const g = e.target.closest('.grip'); if (!g) return; const li = g.closest('li'), i = this.items.indexOf(li);
      const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: this.items.length - 1 }[e.key];
      if (to == null) { if (e.key === 'Escape') this.pick(null); return; }
      e.preventDefault(); this.move(li, to); g.focus();
    });
    this.on(this.list, 'pointerdown', (e) => { const g = e.target.closest('.grip'); if (g && !e.button) this.drag(g, e); });
  }
  get items() { return [...this.list.children]; }
  get order() { return this.items.map((li) => li.dataset.id); }
  name(li) { return li.dataset.label || li.firstElementChild.textContent.trim().replace(/\s+/g, ' ').slice(0, 30); }
  dress() {
    const all = this.items;
    all.forEach((li, i) => {
      let t = li.querySelector(':scope > .gy-reorder-list-tools');
      if (!t) {
        const n = this.name(li), step = (d, l, ic) => G.h('button', { type: 'button', class: 'step', 'data-d': d, 'aria-label': `${n} ${l}`, html: G.svg(ic) });
        t = G.h('span', { class: 'gy-reorder-list-tools' }, step(-1, '위로', 'arrow-up'), step(1, '아래로', 'arrow-down'), G.h('button', { type: 'button', class: 'grip', 'aria-expanded': 'false', 'aria-label': `${n} 순서 바꾸기`, html: G.svg('grip-vertical') }));
        li.append(t);
      }
      t.children[0].disabled = i === 0; t.children[1].disabled = i === all.length - 1;
    });
  }
  pick(li) { this.items.forEach((x) => { const t = x.querySelector('.gy-reorder-list-tools'), o = x === li; t.toggleAttribute('data-open', o); t.querySelector('.grip').setAttribute('aria-expanded', o); }); }
  /* put li at index and slide everything from where it was */
  move(li, to, slide = true) {
    const all = this.items, from = all.indexOf(li); to = G.clamp(to, 0, all.length - 1); if (from === to) return;
    const before = slide && !G.reduced ? new Map(all.map((x) => [x, x.offsetTop])) : null;
    this.list.insertBefore(li, to > from ? all[to].nextSibling : all[to]); this.dress();
    if (before) this.items.forEach((x) => { const d = before.get(x) - x.offsetTop; if (d) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.22,0.8,0.24,1)' }); });
    this.live.textContent = `${this.name(li)}, ${all.length}개 중 ${to + 1}번째`;
    this.emit('gy-change', { from, to, order: this.order });
  }
  drag(grip, e) {
    const li = grip.closest('li'), all = this.items, from = all.indexOf(li), tops = all.map((x) => x.offsetTop), hs = all.map((x) => x.offsetHeight), h = hs[from];
    let s = this.parentElement; while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight)) s = s.parentElement; s ||= document.scrollingElement;
    const root = s === document.scrollingElement, s0 = s.scrollTop, y0 = e.clientY; let y = y0, to = from, raf = 0, on = false;
    this.moved = false; grip.setPointerCapture(e.pointerId);
    const draw = () => {
      raf = 0; const r = root ? { top: 0, bottom: innerHeight } : s.getBoundingClientRect(), edge = y < r.top + 56 ? -8 : y > r.bottom - 56 ? 8 : 0, was = s.scrollTop; if (edge) s.scrollTop += edge;
      const d = G.clamp(y - y0 + s.scrollTop - s0, -tops[from] - 12, tops.at(-1) + hs.at(-1) - tops[from] - h + 12), mid = tops[from] + d;
      to = from; all.forEach((x, i) => { if (i < from && mid < tops[i] + hs[i] / 2) to = Math.min(to, i); if (i > from && mid + h > tops[i] + hs[i] / 2) to = Math.max(to, i); });
      all.forEach((x, i) => { if (x !== li) x.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; });
      li.style.transform = `translateY(${d}px)`;
      if (s.scrollTop !== was) raf = requestAnimationFrame(draw);
    };
    const ac = new AbortController(), o = { signal: ac.signal };
    grip.addEventListener('pointermove', (m) => {
      y = m.clientY; if (!on) { if (Math.abs(y - y0) < 5) return; on = this.moved = true; this.pick(null); this.dataset.dragging = ''; li.toggleAttribute('data-lifted', true); }
      raf ||= requestAnimationFrame(draw);
    }, o);
    const end = async (cancel) => {
      ac.abort(); cancelAnimationFrame(raf); if (!on) return; if (cancel) to = from;
      if (cancel) all.forEach((x) => x !== li && (x.style.transform = ''));
      this.dataset.dragging = 'drop';
      const land = to > from ? tops[to] + hs[to] - h - tops[from] : tops[to] - tops[from];
      li.style.transform = `translateY(${land}px)`;
      if (!G.reduced) await new Promise((r) => setTimeout(r, 230));
      delete this.dataset.dragging; li.removeAttribute('data-lifted'); all.forEach((x) => (x.style.transform = ''));
      this.move(li, to, false); setTimeout(() => (this.moved = false));
    };
    grip.addEventListener('pointerup', () => end(false), o); grip.addEventListener('pointercancel', () => end(true), o);
  }
});
