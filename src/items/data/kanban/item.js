import G from '@gyeol/core';
const { h } = G;
G.element('gy-kanban', class extends G.Element {
  setup() {
    this.setAttribute('role', 'group'); if (this.hasAttribute('label')) this.setAttribute('aria-label', this.str('label'));
    this.live = h('p', { class: 'gy-sr', role: 'status' }); this.append(this.live);
    this.hint = h('p', { class: 'gy-sr', id: G.id(this, 'gy-kanban') + '-hint' }, 'Space로 잡고 화살표로 옮긴 뒤 Space로 놓습니다. Esc로 취소합니다.'); this.append(this.hint);
    this.on(this, 'pointerdown', (e) => this.down(e));
    this.on(this, 'keydown', (e) => this.key(e));
    this.on(this, 'focusout', (e) => { if (this.held && !this.moving && e.target === this.held.grip) this.drop(); });
    this.refresh();
  }
  teardown() { this.held?.li.removeAttribute('data-held'); this.held = null; this.live.remove(); this.hint.remove(); this.ghost?.remove(); this.ghost = null; }
  get cols() { return this.$$(':scope > section'); }
  col(li) { return li.closest('section'); }
  title(li) { return (li.querySelector('strong, h4') || li).textContent.trim(); }
  refresh() {
    for (const li of this.$$(':scope > section > ul > li')) if (!li.hasAttribute('data-locked') && !li.querySelector('.gy-kanban-grip')) li.append(h('button', { type: 'button', class: 'gy-kanban-grip', 'aria-label': `${this.title(li)} 옮기기`, 'aria-describedby': this.hint.id, 'aria-pressed': 'false', html: G.svg('grip-vertical') }));
    this.count();
  }
  count() {
    for (const c of this.cols) {
      const n = c.querySelectorAll(':scope > ul > li').length, lim = +c.dataset.limit || 0, hd = c.querySelector('h3'); let b = hd.querySelector('.gy-kanban-count'); if (!b) hd.append((b = h('span', { class: 'gy-kanban-count' })));
      b.innerHTML = `${n}${lim ? `<span aria-hidden="true">/${lim}</span><span class="gy-sr">장, 한도 ${lim}장</span>` : '<span class="gy-sr">장</span>'}${lim && n > lim ? ' 초과' : ''}`; c.toggleAttribute('data-over', !!lim && n > lim);
    }
  }
  /* move with FLIP so neighbours glide */
  place(li, ul, before) {
    if (li.parentElement === ul && li.nextElementSibling === before) return;
    const all = this.$$(':scope > section > ul > li').filter((x) => x !== li || !this.ghost), a = all.map((x) => x.getBoundingClientRect());
    this.moving = true; ul.insertBefore(li, before); this.moving = false; this.count();
    if (G.reduced) return;
    all.map((x, i) => { const b = x.getBoundingClientRect(); return [x, a[i].left - b.left, a[i].top - b.top]; }).forEach(([x, dx, dy]) => { if (dx || dy) x.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.22,.8,.24,1)' }); });
  }
  lift(li, grip) { this.held = { li, grip, ul: li.parentElement, next: li.nextElementSibling }; li.toggleAttribute('data-held', true); grip?.setAttribute('aria-pressed', 'true'); }
  release() { const { li, grip } = this.held; li.removeAttribute('data-held'); grip?.setAttribute('aria-pressed', 'false'); this.held = null; }
  where(li) { const c = this.col(li), l = [...li.parentElement.children]; return `${c.querySelector('h3').firstChild.textContent.trim()} 열, ${l.length}장 중 ${l.indexOf(li) + 1}번째`; }
  drop() {
    const s = this.held; if (!s) return; this.release();
    const { li, ul, next } = s; if (li.parentElement === ul && li.nextElementSibling === next) { this.say(`${this.title(li)}, 제자리에 놓았습니다.`); return; }
    const ok = this.emit('gy-move', { item: li, key: li.dataset.key, from: ul.closest('section').dataset.key, to: this.col(li).dataset.key, index: [...li.parentElement.children].indexOf(li) });
    if (!ok) this.place(li, ul, next);
    this.say(ok ? `놓았습니다. ${this.where(li)}.` : '옮길 수 없어 원래 자리로 돌아갔습니다.');
  }
  cancel() { const { li, ul, next } = this.held; this.release(); this.place(li, ul, next); this.say('취소했습니다. 원래 자리로 돌아갔습니다.'); }
  say(t) { this.live.textContent = t; }

  /* ---- keyboard ---- */
  key(e) {
    const grip = e.target.closest('.gy-kanban-grip'); if (!grip) return;
    const li = grip.parentElement;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (this.held) this.drop(); else { this.lift(li, grip); this.say(`${this.title(li)}, 잡았습니다. ${this.where(li)}.`); } return; }
    if (!this.held) return;
    if (e.key === 'Escape') { e.preventDefault(); this.cancel(); grip.focus(); return; }
    const ul = li.parentElement, cols = this.cols, ci = cols.indexOf(this.col(li)), i = [...ul.children].indexOf(li);
    let to, before = null;
    if (e.key === 'ArrowUp' && i > 0) { to = ul; before = ul.children[i - 1]; }
    else if (e.key === 'ArrowDown' && i < ul.children.length - 1) { to = ul; before = ul.children[i + 2] || null; }
    else if (e.key === 'ArrowLeft' && ci > 0 || e.key === 'ArrowRight' && ci < cols.length - 1) { to = cols[ci + (e.key === 'ArrowLeft' ? -1 : 1)].querySelector('ul'); before = to.children[i] || null; }
    if (e.key.startsWith('Arrow')) e.preventDefault();
    if (!to) return;
    this.place(li, to, before); this.moving = true; grip.focus({ preventScroll: true }); this.moving = false;
    li.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: G.reduced ? 'auto' : 'smooth' }); this.say(this.where(li) + '.');
  }

  /* ---- pointer: whole card with a mouse, the grip with touch ---- */
  down(e) {
    const li = e.target.closest('gy-kanban > section > ul > li'), grip = e.target.closest('.gy-kanban-grip');
    if (!li || e.button || li.hasAttribute('data-locked') || this.held) return;
    if (!grip && (e.pointerType !== 'mouse' || e.target.closest('a, button, input, select, textarea'))) return;
    if (!grip) e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, r = li.getBoundingClientRect(), ac = new AbortController(), o = { signal: ac.signal };
    let x = x0, y = y0, raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      this.ghost.style.translate = `${x - x0}px ${y - y0}px`;
      const b = this.getBoundingClientRect(), edge = 48;
      if (x > b.right - edge) this.scrollLeft += 10; else if (x < b.left + edge) this.scrollLeft -= 10;
      if (y > innerHeight - edge) scrollBy(0, 10); else if (y < edge) scrollBy(0, -10);
      const c = this.cols.find((s) => { const q = s.getBoundingClientRect(); return x >= q.left - 8 && x <= q.right + 8; }); if (!c) return;
      const ul = c.querySelector('ul'), mid = y - y0 + r.top + r.height / 2;
      const before = [...ul.children].filter((k) => k !== li).find((k) => { const q = k.getBoundingClientRect(); return mid < q.top + q.height / 2; }) || null;
      if (performance.now() - this.t0 > 120) { const at = li.nextElementSibling, p = li.parentElement; if (at !== before || p !== ul) { this.place(li, ul, before); this.t0 = performance.now(); } }
    };
    const start = () => {
      this.lift(li, null); this.t0 = 0;
      this.ghost = li.cloneNode(true); this.ghost.removeAttribute('data-held'); this.ghost.className = 'gy-kanban-ghost'; this.ghost.setAttribute('aria-hidden', 'true'); this.ghost.popover = 'manual';
      Object.assign(this.ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      this.append(this.ghost); this.ghost.showPopover(); follow();
    };
    const end = async (ok) => {
      ac.abort(); cancelAnimationFrame(raf); if (!this.ghost) return;
      const g = this.ghost; this.ghost = null;
      const back = this.held; ok ? this.drop() : this.held && this.cancel();
      const q = li.getBoundingClientRect(); if (back) li.toggleAttribute('data-held', true);
      if (!G.reduced) await g.animate([{}, { translate: `${q.left - r.left}px ${q.top - r.top}px`, rotate: '0deg' }], { duration: 200, easing: 'cubic-bezier(.22,.8,.24,1)' }).finished.catch(() => {});
      g.remove(); li.removeAttribute('data-held');
    };
    addEventListener('pointermove', (m) => { if (m.pointerId !== e.pointerId) return; x = m.clientX; y = m.clientY; if (!this.ghost && Math.hypot(x - x0, y - y0) > 5) start(); }, o);
    addEventListener('pointerup', () => end(true), o); addEventListener('pointercancel', () => end(false), o);
    addEventListener('keydown', (k) => { if (k.key === 'Escape') { k.preventDefault(); end(false); } }, o);
    this.off(() => { ac.abort(); cancelAnimationFrame(raf); });
  }
});
