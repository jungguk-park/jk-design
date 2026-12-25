import G from '@gyeol/core';
const { h } = G, DAY = 864e5, pad = (n) => String(n).padStart(2, '0');
/* dates are day numbers in UTC, so time zones and DST never shift them */
const parse = (s) => { const [y, m, d = 1] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
const D = (n) => new Date(n * DAY), iso = (n) => D(n).toISOString().slice(0, 10), dow = (n) => D(n).getUTCDay();
const today = () => { const t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / DAY; };
const WD = '일월화수목금토', LANES = 3;

G.element('gy-calendar', class extends G.Element {
  setup() {
    this.$$('[data-gen]').forEach((n) => n.remove());
    this.src = this.$('ul') || this.appendChild(h('ul')); this.ws = this.num('week-start', 0);
    this.sel ??= this.hasAttribute('date') ? parse(this.str('date')) : today();
    const m = D(this.hasAttribute('month') ? parse(this.str('month')) : this.sel); this.y ??= m.getUTCFullYear(); this.m ??= m.getUTCMonth();
    this.cur = this.sel;
    const nav = (d, label, icon) => h('button', { type: 'button', 'aria-label': label, onclick: () => this.shift(d), html: G.svg(icon) });
    this.head = h('strong', { 'aria-live': 'polite' });
    this.grid = h('div', { role: 'grid', class: 'gy-calendar-grid', 'aria-label': this.str('label', '달력') });
    this.day = h('div', { class: 'gy-calendar-day', role: 'region', 'aria-label': '고른 날의 일정' });
    this.append(h('div', { class: 'gy-calendar-ui', 'data-gen': '' },
      h('div', { class: 'gy-calendar-bar' }, this.head, h('button', { type: 'button', class: 'gy-calendar-today', onclick: () => { this.pick(today()); } }, '오늘'), nav(-1, '이전 달', 'chevron-left'), nav(1, '다음 달', 'chevron-right')),
      this.grid, this.day));
    this.on(this.grid, 'click', (e) => { const c = e.target.closest('[data-d]'); if (c) this.pick(+c.dataset.d, true); });
    this.on(this.grid, 'keydown', (e) => this.key(e));
    this.refresh();
  }
  refresh() {
    this.ev = [...this.src.children].map((li) => { const a = parse(li.dataset.date); return { li, a, b: li.dataset.end ? parse(li.dataset.end) : a, t: li.dataset.time || '', hol: 'holiday' in li.dataset, name: li.textContent.trim() }; })
      .sort((p, q) => p.a - q.a || (q.b - q.a) - (p.b - p.a) || (p.t < q.t ? -1 : p.t > q.t ? 1 : 0));
    this.draw(); this.agenda();
  }
  on_(n) { return this.ev.filter((e) => e.a <= n && n <= e.b); }
  draw() {
    const first = Date.UTC(this.y, this.m, 1) / DAY, last = Date.UTC(this.y, this.m + 1, 0) / DAY, start = first - ((dow(first) - this.ws + 7) % 7), now = today();
    if (this.cur < first || this.cur > last) this.cur = this.sel >= first && this.sel <= last ? this.sel : first;
    this.head.textContent = `${this.y}년 ${this.m + 1}월`;
    const rows = [h('div', { role: 'row', class: 'gy-calendar-week' }, [...Array(7)].map((_, i) => { const w = (i + this.ws) % 7; return h('span', { role: 'columnheader', 'data-w': w, 'aria-label': WD[w] + '요일' }, WD[w]); }))];
    for (let w = start; w <= last; w += 7) {
      const used = [...Array(7)].map(() => []), chips = [...Array(7)].map(() => []);
      for (const e of this.ev) {
        if (e.hol || e.b < w || e.a > w + 6) continue;
        const a = Math.max(e.a, w) - w, b = Math.min(e.b, w + 6) - w; let lane = 0; while (used.slice(a, b + 1).some((u) => u[lane])) lane++;
        for (let i = a; i <= b; i++) used[i][lane] = 1;
        if (lane < LANES) chips[a].push(h('span', { class: 'gy-calendar-ev', 'data-color': e.li.dataset.color, 'data-long': e.b > e.a, 'data-from': e.a < w, 'data-to': e.b > w + 6, style: { 'grid-row': String(lane + 1), '--n': b - a + 1 } }, e.t && h('time', {}, e.t), e.name));
      }
      rows.push(h('div', { role: 'row', class: 'gy-calendar-week' }, used.map((u, i) => {
        const n = w + i, d = D(n), evs = this.on_(n), hol = evs.find((e) => e.hol), list = evs.filter((e) => !e.hol), more = u.slice(LANES).filter(Boolean).length;
        return h('div', {
          role: 'gridcell', 'data-d': n, 'data-w': dow(n), 'data-out': d.getUTCMonth() !== this.m, 'data-hol': !!hol, tabindex: n === this.cur ? 0 : -1, 'aria-selected': String(n === this.sel), 'aria-current': n === now ? 'date' : null,
          'aria-label': `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WD[dow(n)]}요일${hol ? ', ' + hol.name : ''}${list.length ? `, 일정 ${list.length}건: ${list.map((e) => e.name).join(', ')}` : ''}`,
        }, h('div', { class: 'gy-calendar-num' }, h('b', {}, d.getUTCDate()), hol && h('small', {}, hol.name), more > 0 && h('em', {}, `+${more}`)),
        h('div', { class: 'gy-calendar-evs' }, chips[i]),
        h('div', { class: 'gy-calendar-dots' }, list.slice(0, 4).map((e) => h('i', { 'data-color': e.li.dataset.color }))));
      })));
    }
    this.grid.replaceChildren(...rows);
  }
  agenda() {
    const d = D(this.sel), evs = this.on_(this.sel);
    this.day.replaceChildren(h('h4', {}, `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WD[d.getUTCDay()]}요일`),
      evs.length ? h('ul', {}, evs.map((e) => { const li = h('li', { 'data-color': e.li.dataset.color, 'data-hol': e.hol }, h('span', {}, ...[...e.li.childNodes].map((n) => n.cloneNode(true))), h('time', {}, e.hol ? '공휴일' : e.b > e.a ? `${iso(e.a).slice(5).replace('-', '.')}~${iso(e.b).slice(5).replace('-', '.')}` : e.t || '하루 종일')); return li; })) : h('p', {}, '일정이 없습니다.'));
  }
  pick(n, focus) {
    this.sel = this.cur = n; const d = D(n), moved = d.getUTCMonth() !== this.m || d.getUTCFullYear() !== this.y;
    this.y = d.getUTCFullYear(); this.m = d.getUTCMonth(); this.draw(); this.agenda(); if (focus) this.focusCur();
    if (moved) this.emit('gy-month', { month: iso(n).slice(0, 7) });
    this.emit('gy-select', { date: iso(n), items: this.on_(n).map((e) => e.li) });
  }
  focusCur() { this.grid.querySelector('[tabindex="0"]').focus(); }
  shift(d) { const x = new Date(Date.UTC(this.y, this.m + d, 1)); this.go(x.toISOString().slice(0, 7)); }
  go(ym) { const x = D(parse(ym)); this.y = x.getUTCFullYear(); this.m = x.getUTCMonth(); this.draw(); this.emit('gy-month', { month: iso(parse(ym)).slice(0, 7) }); }
  key(e) {
    const c = this.cur, i = (dow(c) - this.ws + 7) % 7;
    const step = (k) => { const d = D(c), end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k + 1, 0)).getUTCDate(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, Math.min(d.getUTCDate(), end)) / DAY; };
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return this.pick(c, true); }
    const to = { ArrowLeft: c - 1, ArrowRight: c + 1, ArrowUp: c - 7, ArrowDown: c + 7, Home: c - i, End: c - i + 6, PageUp: step(-1), PageDown: step(1) }[e.key];
    if (to == null) return; e.preventDefault(); this.cur = to;
    const d = D(to); if (d.getUTCMonth() !== this.m || d.getUTCFullYear() !== this.y) this.go(iso(to));
    else this.grid.querySelectorAll('[data-d]').forEach((x) => (x.tabIndex = +x.dataset.d === to ? 0 : -1));
    this.focusCur();
  }
});
