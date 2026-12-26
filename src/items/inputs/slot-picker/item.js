import G from '@gyeol/core';
/* "2026-12-26T10:00" compares as a string. Shops here run on Korean time wherever the visitor is */
const kst = () => new Date(Date.now() + 324e5).toISOString().slice(0, 16), D = (s) => new Date(s + 'T00:00Z'), WD = [...'일월화수목금토'];
const long = (s) => { const d = D(s); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WD[d.getUTCDay()]}요일`; };
const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`; };
G.element('gy-slot-picker', class extends G.Element {
  setup() {
    if (Object.hasOwn(this, 'days')) { const d = this.days; delete this.days; this.days = d; } // given before this file arrived
    this.on(this, 'change', (e) => {
      if (e.target.closest('.gy-slot-picker-days')) this.show(e.target.value, true);
      else { this.mark(); this.tell(); }
    });
    /* a required slot may sit on a day that is not showing: turn to it, or the browser cannot point at it.
       Every radio of the group reports; the first gets the focus, the rest are answered here so the browser does not log them */
    this.on(this, 'invalid', (e) => { if (this._told) { e.preventDefault(); return; } this._told = true; setTimeout(() => (this._told = false)); const s = e.target.closest('[data-date]'); if (s?.hidden) this.show(s.dataset.date); }, { capture: true });
    this.on(document, 'reset', (e) => { if (e.target === this.closest('form')) setTimeout(() => this.mark()); });
    const t = setInterval(() => this.paint(), 60000); this.off(() => clearInterval(t));
    this.on(document, 'visibilitychange', () => { if (!document.hidden) this.paint(); });
    this.build();
  }
  build() {
    this.$$('[data-part]').forEach((n) => n.remove());
    this.sets = this.$$('[data-date]'); if (!this.sets.length) return;
    const key = G.id(this, 'gy-slot') + '-day'; let month = '';
    /* form="" with an unknown id keeps the day buttons out of the submitted data */
    this.cells = this.sets.map((s) => {
      const d = D(s.dataset.date), m = d.getUTCMonth() + 1, first = m !== month; month = m;
      return G.h('label', { 'data-day': d.getUTCDay() }, G.h('input', { type: 'radio', name: key, value: s.dataset.date, form: key + '-none', 'aria-label': long(s.dataset.date) }), G.h('span', { 'aria-hidden': 'true' }, WD[d.getUTCDay()]), G.h('b', { 'aria-hidden': 'true' }, first && G.h('i', {}, `${m}월`), String(d.getUTCDate())), G.h('small'));
    });
    this.row = G.h('div', { class: 'gy-slot-picker-days', role: 'radiogroup', 'aria-label': '날짜', 'data-part': '' }, this.cells); this.sets[0].before(this.row);
    for (const s of this.sets) {
      const l = [...s.querySelectorAll('label')], pm = l.findIndex((x) => x.querySelector('input').value.slice(11, 13) >= '12');
      if (pm > 0) { l[0].before(G.h('span', { class: 'gy-slot-picker-half', 'data-part': '' }, '오전')); l[pm].before(G.h('span', { class: 'gy-slot-picker-half', 'data-part': '' }, '오후')); }
    }
    this.out = G.h('p', { class: 'gy-slot-picker-out', role: 'status', 'data-part': '' }); this.append(this.out);
    this.at = null; this.paint();
  }
  /* past and full slots cannot be chosen, and say why */
  paint() {
    if (!this.sets?.length) return; const now = this.str('now') || kst(); let lost = false;
    this.sets.forEach((s, i) => {
      let left = 0;
      for (const l of s.querySelectorAll('label')) {
        const x = l.querySelector('input'), past = x.value <= now, note = l.querySelector('small');
        if (past && !l.hasAttribute('data-past')) { l.setAttribute('data-past', ''); if (x.checked) { x.checked = false; lost = true; } x.disabled = true; note ? (note.textContent = '지남') : l.append(G.h('small', {}, '지남')); }
        else if (x.disabled && !note) l.append(G.h('small', {}, '마감'));
        if (!x.disabled) left++;
      }
      const c = this.cells[i], state = s.hasAttribute('data-closed') ? '휴무' : !left ? (s.dataset.date < now.slice(0, 10) ? '지남' : '마감') : left <= 2 ? `${left}개 남음` : '';
      c.firstChild.disabled = !left; c.lastChild.textContent = state; if (s.dataset.closed) c.title = s.dataset.closed;
    });
    if (!this.at) { const on = this.input?.closest('[data-date]') || this.sets.find((s) => s.querySelector('input:enabled')) || this.sets[0]; this.show(on.dataset.date); }
    this.mark(); if (lost) this.tell();
  }
  show(date, user) {
    this.at = date; this.sets.forEach((s, i) => { const on = s.dataset.date === date, c = this.cells[i]; s.hidden = !on; c.firstChild.checked = on; if (on && user) c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: G.reduced ? 'auto' : 'smooth' }); });
    if (user) this.emit('gy-day', { date });
  }
  mark() {
    const v = this.value, [d, t] = v.split('T'); this.out.textContent = v ? `고른 시간: ${long(d)} ${clock(t)}${this._title ? ', ' + this._title : ''}` : '';
    this.cells.forEach((c) => c.toggleAttribute('data-picked', c.firstChild.value === d));
  }
  tell() { const v = this.value, [date = '', time = ''] = v.split('T'); this.emit('gy-change', { value: v, date, time, title: this._title }); }
  get input() { return this.$('[data-date] input:checked'); }
  get _title() { return this.input?.parentElement.querySelector('strong')?.textContent || ''; }
  get value() { return this.input?.value || ''; }
  set value(v) { const x = this.$$('[data-date] input').find((i) => i.value === v && !i.disabled); if (x) { x.checked = true; this.show(v.slice(0, 10)); } else if (this.input) this.input.checked = false; this.mark(); }
  /* [{date, closed: '정기 휴무', times: [{time: '10:00', title: '물레 입문', left: 3, full: true}]}] */
  set days(list) {
    const was = this.value, at = this.at, name = this.str('name', 'slot');
    this.sets?.forEach((s) => s.remove()); this.$$('[data-date]').forEach((s) => s.remove());
    this.append(...list.map((d) => G.h('fieldset', { 'data-date': d.date, 'data-closed': d.closed }, G.h('legend', {}, long(d.date)), d.closed ? G.h('p', {}, d.closed) : (d.times || []).map((t) => G.h('label', {}, G.h('input', { type: 'radio', name, value: `${d.date}T${t.time}`, disabled: !!t.full, required: this.bool('required') }), G.h('time', {}, t.time), t.title && G.h('strong', {}, t.title), t.full ? G.h('small', {}, '마감') : t.left != null && G.h('small', {}, `${t.left}자리`))))));
    if (!this._ac) return; this.build();
    if (was) this.value = was; if (!this.value && list.some((d) => d.date === at)) this.show(at); if (was !== this.value) this.tell();
  }
});
