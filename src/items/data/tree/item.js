import G from '@gyeol/core';
const { h } = G;
G.element('gy-tree', class extends G.Element {
  setup() {
    this.root = this.$('ul'); if (!this.root) return;
    this.check = this.bool('checkable');
    this.root.setAttribute('role', 'tree'); this.root.setAttribute('aria-label', this.str('label'));
    this.$$('li').forEach((li) => this.wire(li));
    if (this.check) this.sync();
    const sel = this.$('li[aria-selected="true"]') || this.$('li[data-selected]'); if (sel) sel.setAttribute('aria-selected', 'true');
    this.focusable(sel && this.visible.includes(sel) ? sel : this.items[0]);
    this.on(this, 'click', (e) => {
      const li = e.target.closest('li'); if (!li || !e.target.closest('.gy-tree-row')) return;
      this.focusable(li, true);
      if (e.target.closest('.gy-tree-twist')) return this.expand(li);
      if (this.check) return this.toggleCheck(li);
      this.select(li); if (this.sub(li) && !li.querySelector(':scope > .gy-tree-row a')) this.expand(li);
    });
    this.on(this, 'keydown', (e) => this.key(e));
  }
  wire(li) {
    li.setAttribute('role', 'treeitem'); li.tabIndex = -1;
    const sub = this.sub(li);
    if (!li.querySelector(':scope > .gy-tree-row')) {
      const row = h('div', { class: 'gy-tree-row' }), kids = [...li.childNodes].filter((n) => n !== sub);
      row.append(h('span', { class: 'gy-tree-twist', 'aria-hidden': 'true', html: sub ? G.svg('chevron-right') : '' }));
      if (this.check) row.append(h('span', { class: 'gy-tree-box', 'aria-hidden': 'true' }));
      kids.forEach((n) => (n.nodeType === 3 ? n.data.trim() && row.append(h('span', { class: 'gy-tree-label' }, n.data.trim())) : row.append(n)));
      if (li.dataset.note) row.append(h('span', { class: 'gy-tree-note' }, li.dataset.note));
      li.prepend(row); [...li.childNodes].forEach((n) => n.nodeType === 3 && n.remove());
      row.querySelectorAll('a').forEach((a) => (a.tabIndex = -1));
    }
    let d = 0; for (let p = li.parentElement.closest('li'); p && this.contains(p); p = p.parentElement.closest('li')) d++;
    li.style.setProperty('--_d', d);
    li.setAttribute('aria-labelledby', G.id(li.firstElementChild, 'gy-tree-row'));
    if (sub) { sub.setAttribute('role', 'group'); const o = li.hasAttribute('aria-expanded') ? li.getAttribute('aria-expanded') === 'true' : li.hasAttribute('data-open'), tw = li.querySelector(':scope > .gy-tree-row > .gy-tree-twist'); if (!tw.firstChild) tw.innerHTML = G.svg('chevron-right'); li.setAttribute('aria-expanded', o); sub.hidden = !o; }
    else li.removeAttribute('aria-expanded');
    if (this.check && !li.hasAttribute('aria-checked')) li.setAttribute('aria-checked', String(li.hasAttribute('data-checked')));
  }
  refresh() { this.items.forEach((li) => { const t = li.tabIndex; this.wire(li); li.tabIndex = t; }); if (this.check) this.sync(); if (!this.$('li[tabindex="0"]')) this.focusable(this.items[0]); }
  sub(li) { return li.querySelector(':scope > ul'); }
  up(li) { const p = li.parentElement.closest('li'); return p && this.contains(p) ? p : null; }
  get items() { return this.$$('li'); }
  get visible() { return this.items.filter((li) => !li.parentElement.closest('ul[hidden]')); }
  focusable(li, focus) { if (!li) return; this.$$('li[tabindex="0"]').forEach((x) => (x.tabIndex = -1)); li.tabIndex = 0; if (focus) li.focus({ preventScroll: false }); }
  expand(li, open = li.getAttribute('aria-expanded') !== 'true') {
    const sub = this.sub(li); if (!sub || open === (li.getAttribute('aria-expanded') === 'true')) return;
    li.setAttribute('aria-expanded', open); sub.hidden = !open;
    if (!open && sub.contains(document.activeElement)) this.focusable(li, true);
    this.emit('gy-toggle', { item: li, open });
  }
  expandAll(open = true) { this.items.forEach((li) => this.expand(li, open)); }
  select(li) {
    this.$$('[aria-selected="true"]').forEach((x) => x.setAttribute('aria-selected', 'false'));
    li.setAttribute('aria-selected', 'true'); this.emit('gy-select', { item: li, value: li.dataset.value ?? li.firstElementChild.textContent.trim() });
  }
  toggleCheck(li) {
    const on = li.getAttribute('aria-checked') !== 'true';
    [li, ...li.querySelectorAll('li')].forEach((x) => x.setAttribute('aria-checked', on));
    this.sync(); this.emit('gy-check', { values: this.checked });
  }
  /* parents reflect their children: all, none or mixed */
  sync() { this.items.reverse().forEach((li) => { const s = this.sub(li); if (!s || !s.children.length) return; const st = [...s.children].map((c) => c.getAttribute('aria-checked')); li.setAttribute('aria-checked', st.every((x) => x === 'true') ? 'true' : st.every((x) => x === 'false') ? 'false' : 'mixed'); }); }
  get checked() { return this.items.filter((li) => !this.sub(li) && li.getAttribute('aria-checked') === 'true').map((li) => li.dataset.value ?? li.firstElementChild.textContent.trim()); }
  key(e) {
    const li = document.activeElement.closest('li'); if (!li || e.ctrlKey || e.metaKey || e.altKey) return;
    const v = this.visible, i = v.indexOf(li), go = (x) => x && this.focusable(x, true), open = li.getAttribute('aria-expanded');
    const act = {
      ArrowDown: () => go(v[i + 1]), ArrowUp: () => go(v[i - 1]), Home: () => go(v[0]), End: () => go(v[v.length - 1]),
      ArrowRight: () => (open === 'false' ? this.expand(li, true) : open === 'true' && go(this.sub(li).children[0])),
      ArrowLeft: () => (open === 'true' ? this.expand(li, false) : go(this.up(li))),
      Enter: () => { const a = li.querySelector(':scope > .gy-tree-row a'); if (a) a.click(); else if (this.check) this.toggleCheck(li); else { this.select(li); this.expand(li); } },
      ' ': () => (this.check ? this.toggleCheck(li) : this.select(li)),
      '*': () => [...li.parentElement.children].forEach((x) => this.expand(x, true)),
    }[e.key];
    if (act) { e.preventDefault(); return act(); }
    if (e.key.length !== 1 || e.isComposing) return;
    clearTimeout(this.tt); this.typed = (this.typed || '') + e.key.toLowerCase(); this.tt = setTimeout(() => (this.typed = ''), 600);
    const from = this.typed.length > 1 ? i : i + 1;
    go([...v.slice(from), ...v.slice(0, from)].find((x) => x.firstElementChild.textContent.trim().toLowerCase().startsWith(this.typed)));
  }
  teardown() { clearTimeout(this.tt); }
});
