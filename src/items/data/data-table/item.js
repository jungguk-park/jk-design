import G from '@gyeol/core';
const { h } = G;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = (s) => s.replace(/[가-힣]/g, (c) => CHO[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]);
const cmp = new Intl.Collator('ko', { numeric: true }).compare;
const nf = new Intl.NumberFormat('ko-KR');
const raw = (td) => (td ? (td.dataset.value ?? td.textContent.trim()) : '');
const num = (s) => { const v = parseFloat(String(s).replace(/−/g, '-').replace(/[^\d.eE+-]/g, '')); return Number.isNaN(v) ? null : v; };
const put = (td, c) => { if (c && typeof c === 'object') { c.value == null ? delete td.dataset.value : (td.dataset.value = c.value); td.innerHTML = c.html ?? G.esc(c.value); } else { delete td.dataset.value; td.textContent = c ?? ''; } };
const FOCUS = 'a[href], button, input, select';

G.element('gy-data-table', class extends G.Element {
  setup() {
    const t = (this.table = this.$('table')); if (!t) return;
    this.body = t.tBodies[0] || t.createTBody();
    this.rows = [...this.body.rows]; this.view = this.rows; this.picked = new Set();
    this.page = 0; this.size = this.num('page-size', 10); this.q = ''; this.facets = {}; this.order = { i: -1, dir: 'none' }; this.hidden_ = new Set();
    this.label = this.str('label', '표'); this.uid = G.id(this, 'gy-dt');
    this.ths = [...t.tHead.rows[0].cells];
    this.wrap = h('div', { class: 'gy-data-table-scroll', tabindex: 0, role: 'region', 'aria-label': this.label });
    t.before(this.wrap); this.wrap.append(t);
    this.live = h('span', { class: 'gy-data-table-live', role: 'status' });
    this.buildHead(); this.buildBar(); this.buildFoot();
    this.on(this.body, 'click', (e) => { const b = e.target.closest('input[data-pick]'); if (b) this.pick(b, e.shiftKey); });
    /* edge cue: mark the sides where columns are still out of view */
    const edge = () => { const w = this.wrap, x = w.scrollLeft, m = w.scrollWidth - w.clientWidth; w.toggleAttribute('data-more-start', x > 1); w.toggleAttribute('data-more-end', x < m - 1); };
    this.on(this.wrap, 'scroll', edge, { passive: true }); const ro = new ResizeObserver(edge); ro.observe(this.wrap); ro.observe(t); this.off(() => ro.disconnect());
    this.apply();
  }
  teardown() {
    if (!this.table) return;
    this.rows.forEach((r) => { r.querySelector(':scope > [data-gen]')?.remove(); r.removeAttribute('data-picked'); });
    this.body.replaceChildren(...this.rows);
    if (this.bulk) { this.bulk.hidden = false; this.append(this.bulk); }
    this.ths.forEach((th, i) => { th.replaceChildren(...this.thNodes[i]); th.removeAttribute('aria-sort'); th.style.width = ''; });
    this.wrap.replaceWith(this.table); this.table.removeAttribute('style');
    this.$$('[data-gen]').forEach((n) => n.remove());
    this.bar.remove(); this.foot.remove();
  }
  type(i) { return this.ths[i].dataset.type || 'text'; }
  col(tr, i) { return tr.cells[i + (tr.querySelector(':scope > [data-gen]') ? 1 : 0)]; }

  /* ---- header ---- */
  buildHead() {
    this.thNodes = this.ths.map((th) => [...th.childNodes]);
    this.ths.forEach((th, i) => {
      th.scope = 'col'; if (this.type(i) === 'number') th.dataset.num = '';
      if (!th.hasAttribute('data-no-sort')) {
        const b = h('button', { type: 'button', class: 'gy-data-table-sort', onclick: () => { const d = this.order.i === i ? this.order.dir : 'none', first = this.type(i) === 'text' ? 'ascending' : 'descending', other = first === 'ascending' ? 'descending' : 'ascending'; this.sort(i, d === 'none' ? first : d === first ? other : 'none'); } });
        b.append(...this.thNodes[i], h('i', { 'aria-hidden': 'true' })); th.append(b); th.setAttribute('aria-sort', 'none');
      }
      if (this.bool('resizable')) th.append(this.handle(th, i));
    });
    if (this.bool('selectable')) {
      this.all = h('input', { type: 'checkbox', 'aria-label': '이 쪽의 행 모두 선택', onchange: () => { this.shown.forEach((r) => (this.all.checked ? this.picked.add(r) : this.picked.delete(r))); this.paintPicks(true); } });
      this.table.tHead.rows[0].prepend(h('th', { 'data-gen': '', scope: 'col', class: 'gy-data-table-pick' }, h('label', {}, this.all)));
    }
  }
  handle(th, i) {
    const name = th.textContent.trim();
    const el = h('span', { class: 'gy-data-table-grip', role: 'separator', tabindex: 0, 'aria-orientation': 'vertical', 'aria-label': `${name} 열 너비`, 'aria-valuemin': 64, 'aria-valuemax': 800, 'aria-valuenow': 160 });
    const freeze = () => { if (this.table.style.tableLayout) return; const w = [...this.table.tHead.rows[0].cells].map((c) => c.offsetWidth || 160); [...this.table.tHead.rows[0].cells].forEach((c, k) => (c.style.width = w[k] + 'px')); this.table.style.minWidth = '0'; this.table.style.tableLayout = 'fixed'; this.fit(); };
    const set = (w) => { w = G.clamp(Math.round(w), 64, 800); th.style.width = w + 'px'; this.fit(); el.setAttribute('aria-valuenow', w); };
    let x0, w0;
    this.on(el, 'pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); freeze(); x0 = e.clientX; w0 = parseFloat(th.style.width); el.dataset.active = ''; });
    this.on(el, 'pointermove', (e) => { if ('active' in el.dataset) set(w0 + e.clientX - x0); });
    this.on(el, 'lostpointercapture', () => delete el.dataset.active);
    this.on(el, 'keydown', (e) => { const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key]; if (d) { e.preventDefault(); freeze(); set(parseFloat(th.style.width) + d); } });
    this.on(el, 'focus', () => el.setAttribute('aria-valuenow', th.offsetWidth));
    return el;
  }
  /* once a column was resized the table is as wide as its visible columns */
  fit() { if (this.table.style.tableLayout) this.table.style.width = [...this.table.tHead.rows[0].cells].reduce((a, c) => a + (c.hidden ? 0 : parseFloat(c.style.width)), 0) + 'px'; }

  /* ---- search, facets, column menu, bulk ---- */
  buildBar() {
    this.search = h('input', { type: 'search', placeholder: '검색', 'aria-label': `${this.label} 검색`, autocomplete: 'off', oninput: () => { clearTimeout(this.tm); this.tm = setTimeout(() => { this.q = this.search.value.trim().toLowerCase(); this.page = 0; this.apply(); }, 90); } });
    this.off(() => clearTimeout(this.tm));
    this.selects = this.ths.map((th, i) => th.hasAttribute('data-filter') && h('select', { 'aria-label': `${this.thNodes[i].map((n) => n.textContent).join('').trim()} 고르기`, onchange: (e) => { this.facets[i] = e.target.value; this.page = 0; this.apply(); } }));
    this.bar = h('div', { class: 'gy-data-table-bar', 'data-gen': '' },
      h('span', { class: 'gy-data-table-search', html: G.svg('search') }, this.search), this.selects.filter(Boolean), h('span', { class: 'gy-data-table-gap' }));
    this.fillFacets();
    if (this.bool('columns')) {
      const id = this.uid + '-cols';
      const menu = h('div', { id, popover: 'auto', class: 'gy-data-table-menu', role: 'group', 'aria-label': '보이는 열' }, this.ths.map((th, i) => h('label', {}, h('input', { type: 'checkbox', checked: true, disabled: i === 0, onchange: (e) => { e.target.checked ? this.hidden_.delete(i) : this.hidden_.add(i); this.paintCols(); } }), this.thNodes[i].map((n) => n.textContent).join('').trim())));
      const btn = h('button', { type: 'button', class: 'gy-data-table-btn', popovertarget: id }, '열', h('span', { html: G.svg('chevron-down') }));
      this.on(menu, 'toggle', (e) => { if (e.newState !== 'open') return; const r = btn.getBoundingClientRect(), m = menu.getBoundingClientRect(); menu.style.left = G.clamp(r.right - m.width, 8, innerWidth - m.width - 8) + 'px'; menu.style.top = (r.bottom + 6 + m.height > innerHeight ? Math.max(8, r.top - m.height - 6) : r.bottom + 6) + 'px'; });
      this.on(document, 'scroll', (e) => { if (!menu.contains(e.target) && menu.matches(':popover-open')) menu.hidePopover(); }, { capture: true, passive: true });
      this.bar.append(btn, menu);
    }
    if (this.bool('export')) this.bar.append(h('button', { type: 'button', class: 'gy-data-table-btn', onclick: () => this.download() }, 'CSV 내려받기'));
    if (this.bool('selectable')) {
      this.bulk = this.$('[data-bulk]');
      this.count = h('strong');
      this.more = h('button', { type: 'button', class: 'gy-data-table-btn', 'data-quiet': '', onclick: () => { this.view.forEach((r) => this.picked.add(r)); this.paintPicks(true); this.bulkBar.lastChild.focus(); } });
      this.bulkBar = h('div', { class: 'gy-data-table-bulk', role: 'group', 'aria-label': '선택한 행 처리', hidden: true }, this.count, this.more, this.bulk, h('button', { type: 'button', class: 'gy-data-table-btn', 'data-quiet': '', onclick: () => { this.clearSelection(); this.all.focus(); } }, '선택 해제'));
      this.bar.append(this.bulkBar);
    }
    this.wrap.before(this.bar);
  }
  fillFacets() {
    this.selects.forEach((s, i) => { if (!s) return; const vs = new Map(this.rows.map((r) => [raw(this.col(r, i)), this.col(r, i)?.textContent.trim()]).sort((a, b) => cmp(a[1], b[1]))); if (!vs.has(this.facets[i])) delete this.facets[i]; const name = this.thNodes[i].map((n) => n.textContent).join('').trim(); s.replaceChildren(new Option(`${name}: 전체`, ''), ...[...vs].filter(([v]) => v !== '').map(([v, t]) => new Option(t || v, v))); s.value = this.facets[i] || ''; });
  }
  buildFoot() {
    this.pages = h('div', { class: 'gy-data-table-pages' });
    this.foot = h('div', { class: 'gy-data-table-foot', 'data-gen': '' }, this.live, h('nav', { 'aria-label': `${this.label} 쪽 이동` }, this.pages));
    this.wrap.after(this.foot);
  }

  /* ---- data pipeline: filter -> sort -> page ---- */
  apply() {
    const { q, facets, order: { i, dir } } = this, isCho = q && /^[ㄱ-ㅎ\s]+$/.test(q);
    const fk = Object.keys(facets).filter((k) => facets[k]);
    let v = this.rows.filter((r) => {
      if (fk.some((k) => raw(this.col(r, +k)) !== facets[k])) return false;
      if (!q) return true;
      const s = (r._s ??= [...r.cells].filter((c) => !c.dataset.gen && !c.hasAttribute('data-gen')).map((c) => c.textContent.trim()).join('\u0001').toLowerCase());
      return isCho ? (r._c ??= cho(s)).includes(q) : s.includes(q);
    });
    if (dir !== 'none') {
      const f = dir === 'ascending' ? 1 : -1, isNum = this.type(i) === 'number';
      /* blanks stay last in both directions */
      v = v.map((r) => { const x = raw(this.col(r, i)); return [isNum ? num(x) : x || null, r]; }).sort(([a], [b]) => (a === null || b === null ? (a === null) - (b === null) : (isNum ? a - b : cmp(a, b)) * f)).map((x) => x[1]);
    }
    this.view = v; this.paint();
  }
  paint() {
    const at = this.at || this.where(); this.at = null;
    const n = this.view.length, size = this.size || n || 1, last = Math.max(0, Math.ceil(n / size) - 1);
    this.page = G.clamp(this.page, 0, last);
    const a = this.page * size; this.shown = this.view.slice(a, a + size);
    for (const r of this.shown) {
      if (this.all && !r.querySelector(':scope > [data-gen]')) r.prepend(h('td', { 'data-gen': '', class: 'gy-data-table-pick' }, h('label', {}, h('input', { type: 'checkbox', 'data-pick': '', 'aria-label': `${r.cells[0].textContent.trim()} 선택` }))));
      if (!r._n) { r._n = 1; this.ths.forEach((_, i) => { if (this.type(i) === 'number') this.col(r, i)?.setAttribute('data-num', ''); }); }
    }
    this.body.replaceChildren(...(n ? this.shown : [h('tr', { class: 'gy-data-table-empty' }, h('td', { colspan: 99 }, this.rows.length ? h('span', {}, '조건에 맞는 행이 없습니다. ', h('button', { type: 'button', class: 'gy-data-table-btn', onclick: () => this.reset() }, '조건 지우기')) : '아직 자료가 없습니다.'))]));
    this.live.textContent = !n ? '0건' : n === this.rows.length ? !last ? `${nf.format(n)}건` : `${nf.format(n)}건 중 ${nf.format(a + 1)}~${nf.format(a + this.shown.length)}` : `전체 ${nf.format(this.rows.length)}건에서 ${nf.format(n)}건 찾음`;
    this.paintPages(last); this.paintCols(); this.paintPicks(); this.refocus(at);
    this.emit('gy-view', { total: n, page: this.page + 1 });
  }
  /* redrawing must not drop the keyboard focus inside a row */
  where() { const a = document.activeElement, r = a && a.closest('tr'); return r && r.parentElement === this.body ? { a, r, k: [...r.querySelectorAll(FOCUS)].indexOf(a) } : null; }
  refocus(at) {
    if (!at || document.activeElement === at.a) return;
    const r = this.shown.includes(at.r) ? at.r : at.r.dataset.id && this.shown.find((x) => x.dataset.id === at.r.dataset.id);
    ((r && r.querySelectorAll(FOCUS)[at.k]) || this.wrap).focus({ preventScroll: true });
  }
  paintPages(last) {
    this.pages.parentElement.hidden = last === 0; if (!last) return;
    const p = this.page, focus = this.pages.contains(document.activeElement) && document.activeElement.dataset.k;
    const want = [...new Set([0, p - 1, p, p + 1, last])].filter((x) => x >= 0 && x <= last);
    const go = (k, to, label, body, dis) => h('button', { type: 'button', 'data-k': k, 'aria-label': label, disabled: dis, 'aria-current': k === String(p) ? 'page' : null, onclick: () => { this.page = to; this.paint(); } }, body);
    const out = [go('prev', p - 1, '이전 쪽', h('span', { html: G.svg('chevron-left') }), p === 0)];
    want.forEach((x, i) => { if (i && x - want[i - 1] > 1) out.push(h('span', { 'aria-hidden': 'true' }, '…')); out.push(go(String(x), x, `${x + 1}쪽`, nf.format(x + 1))); });
    out.push(go('next', p + 1, '다음 쪽', h('span', { html: G.svg('chevron-right') }), p === last));
    this.pages.replaceChildren(...out);
    if (focus) (this.pages.querySelector(`[data-k="${focus}"]:not(:disabled)`) || this.pages.querySelector('[aria-current]')).focus();
  }
  paintCols() {
    this.ths.forEach((th, i) => { th.hidden = this.hidden_.has(i); });
    for (const r of this.shown) this.ths.forEach((_, i) => { const c = this.col(r, i); if (c) c.hidden = this.hidden_.has(i); });
    this.fit();
  }
  paintPicks(user) {
    if (!this.all) return;
    let on = 0;
    for (const r of this.shown) { const p = this.picked.has(r); if (p) on++; r.toggleAttribute('data-picked', p); r.querySelector('input[data-pick]').checked = p; }
    this.all.checked = on > 0 && on === this.shown.length; this.all.indeterminate = on > 0 && on < this.shown.length;
    this.bulkBar.hidden = !this.picked.size; this.count.textContent = `${nf.format(this.picked.size)}건 선택`;
    this.more.hidden = !this.all.checked || this.shown.length === this.view.length || this.view.every((r) => this.picked.has(r)); this.more.textContent = `${nf.format(this.view.length)}건 모두 선택`;
    if (user) this.emit('gy-select', { rows: this.selected });
  }
  pick(box, shift) {
    const r = box.closest('tr'), i = this.shown.indexOf(r), last = this.shown.indexOf(this.lastPick), from = shift && last >= 0 ? last : i;
    for (let k = Math.min(i, from); k <= Math.max(i, from) && k < this.shown.length; k++) box.checked ? this.picked.add(this.shown[k]) : this.picked.delete(this.shown[k]);
    this.lastPick = r; this.paintPicks(true);
  }

  /* ---- public ---- */
  get selected() { return this.rows.filter((r) => this.picked.has(r)); }
  clearSelection() { this.picked.clear(); this.paintPicks(true); }
  removeRows(trs) { const s = new Set(trs); this.rows = this.rows.filter((r) => !s.has(r)); trs.forEach((r) => this.picked.delete(r)); this.fillFacets(); this.apply(); this.paintPicks(true); }
  clear() { this.q = this.search.value = ''; this.facets = {}; this.selects.forEach((s) => s && (s.value = '')); this.page = 0; this.apply(); }
  reset() { this.clear(); this.search.focus(); }
  sort(i, dir) {
    this.order = { i, dir }; this.page = 0;
    this.ths.forEach((th, k) => th.hasAttribute('aria-sort') && th.setAttribute('aria-sort', k === i ? dir : 'none'));
    this.apply(); this.emit('gy-sort', { index: i, dir });
  }
  load(rows, { keep = false } = {}) {
    const had = this.picked.size, ids = new Set(keep ? [...this.picked].map((r) => r.dataset.id).filter(Boolean) : []);
    this.at = this.where();
    this.rows = rows.map((r) => { const tr = document.createElement('tr'); if (r.id != null) tr.dataset.id = r.id; for (const c of r.cells || r) put(tr.insertCell(), c); return tr; });
    this.picked = new Set(this.rows.filter((r) => ids.has(r.dataset.id))); if (!keep) this.page = 0; this.fillFacets(); this.apply();
    if (had !== this.picked.size) this.emit('gy-select', { rows: this.selected });
  }
  row(id) { return this.rows.find((r) => r.dataset.id === String(id)); }
  updateRow(row, cells) {
    const tr = row instanceof Element ? row : this.row(row); if (!tr) return;
    this.at = this.where(); cells.forEach((c, i) => c !== undefined && put(this.col(tr, i), c));
    delete tr._s; delete tr._c; tr.querySelector('input[data-pick]')?.setAttribute('aria-label', `${this.col(tr, 0).textContent.trim()} 선택`);
    this.fillFacets(); this.apply(); return tr;
  }
  /* turn to the page that holds the row, dropping a search or filter that hides it */
  reveal(row) {
    const tr = row instanceof Element ? row : this.row(row); if (!tr) return null;
    if (!this.view.includes(tr)) this.clear();
    this.page = this.size ? Math.floor(this.view.indexOf(tr) / this.size) : 0; this.paint();
    this.$('tr[data-reveal]')?.removeAttribute('data-reveal'); void tr.offsetWidth; tr.setAttribute('data-reveal', '');
    tr.scrollIntoView({ block: 'nearest', behavior: G.reduced ? 'auto' : 'smooth' }); return tr;
  }
  go(page) { this.page = page - 1; this.paint(); }
  toCSV() {
    const cell = (s) => { s = String(s); if (/^[=+\-@\t]/.test(s) && !/^[+-]?[\d.,]+$/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const idx = this.ths.map((_, i) => i).filter((i) => !this.hidden_.has(i));
    return [idx.map((i) => cell(this.thNodes[i].map((n) => n.textContent).join('').trim())), ...this.view.map((r) => idx.map((i) => cell(raw(this.col(r, i)))))].map((r) => r.join(',')).join('\r\n');
  }
  download() {
    const url = URL.createObjectURL(new Blob(['\ufeff' + this.toCSV()], { type: 'text/csv;charset=utf-8' }));
    h('a', { href: url, download: `${this.label}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});
