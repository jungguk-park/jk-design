import G from '@gyeol/core';
import { clean, commit, mirror, note, onReset, speaker } from '../_lib/native.js';
import { popup } from '../_lib/pop.js';
/* dates travel as "2026-12-25": they compare as strings and carry no time zone */
const WD = [...'일월화수목금토'], two = (n) => String(n).padStart(2, '0');
const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const S = (d) => `${String(d.getFullYear()).padStart(4, '0')}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return S(d); };
const addMonths = (s, n) => { const d = D(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return S(d); };
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const dots = (s) => s.split('-').map((n) => +n + '.').join(' '), day = (s) => `${dots(s)} (${WD[D(s).getDay()]})`;
const long = (s) => { const d = D(s); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`; };
const today = () => S(new Date());
/* 20261225, 261225, 12/25, 2026. 12. 25., 12월 25일, 오늘, 내일, 모레.
   Without a year: the year nearest to now that lies between lo and hi */
const parse = (t, lo, hi) => {
  t = t.trim(); const w = { 어제: -1, 오늘: 0, 내일: 1, 모레: 2, 글피: 3 }[t]; if (w != null) return addDays(today(), w);
  const g = t.match(/\d+/g) || [], one = g.length === 1 && g[0], now = new Date(); let y, m, d;
  if (one && one.length === 8) [y, m, d] = [one.slice(0, 4), one.slice(4, 6), one.slice(6)];
  else if (one && one.length === 6) [y, m, d] = [one.slice(0, 2), one.slice(2, 4), one.slice(4)];
  else if (one && one.length === 4) [m, d] = [one.slice(0, 2), one.slice(2)];
  else if (g.length === 3) [y, m, d] = g; else if (g.length === 2) [m, d] = g; else return null;
  const make = (y) => { const r = new Date(y, m - 1, +d); return r.getMonth() === m - 1 && r.getDate() === +d ? S(r) : null; };
  if (y != null) return make(+y < 100 ? 2000 + +y : +y);
  const years = [0, 1, -1].map((n) => now.getFullYear() + n); for (const s of [lo, hi]) if (s) years.push(+s.slice(0, 4));
  const all = years.map(make).filter(Boolean); return all.find((s) => !(lo && s < lo) && !(hi && s > hi)) || all[0] || null;
};
G.element('gy-date-picker', class extends G.Element {
  setup() {
    const natives = this.$$(':scope > input'), range = natives.length > 1, short = range ? dots : day; // two dates side by side leave no room for the weekday
    clean(this);
    const min = natives[0].min, max = natives[0].max, holiday = {};
    for (const part of this.str('holidays').split(',')) { const m = part.trim().match(/^(\S+)\s*(.*)$/); if (m) holiday[m[1]] = m[2] || '휴일'; }
    const offDays = this.str('disabled-days').split(',').filter(Boolean).map(Number), offDates = new Set(this.str('disabled-dates').split(',').map((s) => s.trim()));
    const off = (s) => (min && s < min) || (max && s > max) || offDays.includes(D(s).getDay()) || offDates.has(s) || !!this.isDisabled?.(s);
    const start = this.num('week-start', 0), near = () => { const t = today(); return min && t < min ? min : max && t > max ? max : t; };

    const inputs = natives.map((n) => G.h('input', { type: 'text', autocomplete: 'off', inputmode: G.touch ? 'none' : 'numeric', placeholder: n.placeholder || (range ? '' : '예: ' + dots(near())) }));
    if (range) { inputs[0].placeholder = natives[0].placeholder || '시작일'; inputs[1].placeholder = natives[1].placeholder || '종료일'; }
    const cal = G.h('button', { type: 'button', 'aria-label': '달력 열기', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', html: G.svg('calendar') });
    const box = G.h('div', { class: 'gy-date-picker-box', 'data-part': '' }, range ? [inputs[0], G.h('span', { 'aria-hidden': 'true' }, '–'), inputs[1]] : inputs, cal);
    const nav = (icon, label, n) => G.h('button', { type: 'button', 'aria-label': label, html: G.svg(icon), onclick: () => turn(n) });
    const prev = nav('chevron-left', '이전 달', -1), next = nav('chevron-right', '다음 달', 1), ySel = G.h('select', { 'aria-label': '연도' }), mSel = G.h('select', { 'aria-label': '월' });
    const y0 = min ? D(min).getFullYear() : new Date().getFullYear() - 100, y1 = max ? D(max).getFullYear() : new Date().getFullYear() + 10;
    for (let y = y0; y <= y1; y++) ySel.append(new Option(y + '년', y)); for (let m = 1; m <= 12; m++) mSel.append(new Option(m + '월', m));
    const months = G.h('div', { class: 'gy-date-picker-months' }), info = G.h('span', { role: 'status' }), now = G.h('button', { type: 'button', 'aria-label': '오늘로 이동' }, '오늘');
    const panel = G.h('div', { class: 'gy-date-picker-panel', popover: 'manual', role: 'dialog', 'aria-label': range ? '기간 고르기' : '날짜 고르기', 'data-part': '' }, G.h('div', { class: 'gy-date-picker-head' }, prev, ySel, mSel, next), months, G.h('div', { class: 'gy-date-picker-foot' }, info, now));
    this.append(box, panel); natives.forEach((n, i) => mirror(this, n, inputs[i])); const say = speaker(this), tell = note(this);

    let vals, view, cur, hover = null, shown = 1, warn = '';
    const read = () => { vals = natives.map((n) => n.value || null); };
    const write = this._draw = () => { read(); inputs.forEach((i, k) => (i.value = vals[k] ? short(vals[k]) : '')); };
    const picking = () => range && vals[0] && !vals[1];
    const save = () => { let hit = false; tell(''); natives.forEach((n, i) => { hit = commit(n, vals[i] || '') || hit; }); write(); if (hit) this.emit('gy-change', range ? { start: vals[0] || '', end: vals[1] || '', days: vals[1] ? diff(...vals) + 1 : 0 } : { value: vals[0] || '' }); };
    const span = (a, b) => { const n = diff(a, b); return this.str('count') === 'nights' ? (n ? `${n}박 ${n + 1}일` : '당일') : `${n + 1}일`; };
    const status = () => {
      if (warn) return warn;
      if (!range) return vals[0] ? long(vals[0]) + (holiday[vals[0]] ? ` · ${holiday[vals[0]]}` : '') : '날짜를 골라 주세요';
      if (picking()) return hover && hover >= vals[0] ? span(vals[0], hover) : '끝나는 날을 골라 주세요';
      return vals[1] ? span(...vals) : '시작하는 날을 골라 주세요';
    };
    /* only attributes change here, so moving the pointer over days stays cheap */
    const mark = () => {
      const [a, b] = range ? [vals[0], vals[1] || (hover && hover > vals[0] ? hover : vals[0])] : [vals[0], vals[0]];
      for (const btn of months.querySelectorAll('td > button')) {
        const s = btn.dataset.date, on = a && (s === a || s === vals[1] || (!range && s === a)), td = btn.parentNode;
        btn.toggleAttribute('data-on', !!on); btn.tabIndex = s === cur ? 0 : -1; td.setAttribute('aria-selected', !!on || !!(range && a && s > a && s < b));
        if (range && a && s >= a && s <= b) td.dataset.in = a === b ? 'one' : s === a ? 'start' : s === b ? 'end' : 'mid'; else delete td.dataset.in;
      }
      inputs.forEach((i, k) => i.toggleAttribute('data-next', range && pop.open && (picking() ? k === 1 : k === 0)));
      info.textContent = status();
    };
    const month = (first) => {
      const y = D(first).getFullYear(), m = D(first).getMonth(), n = new Date(y, m + 1, 0).getDate(), lead = (D(first).getDay() - start + 7) % 7, t = today(), rows = [];
      for (let i = 0; i < Math.ceil((lead + n) / 7); i++) rows.push(G.h('tr', {}, Array.from({ length: 7 }, (_, k) => {
        const d = i * 7 + k - lead + 1; if (d < 1 || d > n) return G.h('td');
        const s = `${first.slice(0, 8)}${two(d)}`, dow = (k + start) % 7, no = off(s);
        return G.h('td', { role: 'gridcell' }, G.h('button', { type: 'button', tabindex: -1, 'data-date': s, 'data-day': holiday[s] ? 0 : dow, 'data-today': s === t, 'aria-current': s === t ? 'date' : null, 'aria-disabled': no ? 'true' : null, title: holiday[s], 'aria-label': `${long(s)}${s === t ? ', 오늘' : ''}${holiday[s] ? ', ' + holiday[s] : ''}${no ? ', 고를 수 없음' : ''}` }, String(d)));
      })));
      return G.h('table', { role: 'grid', 'aria-label': `${y}년 ${m + 1}월` }, G.h('caption', { 'aria-hidden': 'true' }, `${y}년 ${m + 1}월`), G.h('thead', {}, G.h('tr', {}, WD.map((_, k) => { const w = (k + start) % 7; return G.h('th', { scope: 'col', 'data-day': w, abbr: WD[w] + '요일' }, WD[w]); }))), G.h('tbody', {}, rows));
    };
    const render = () => {
      shown = range && document.documentElement.clientWidth >= 700 ? 2 : 1;
      months.replaceChildren(...Array.from({ length: shown }, (_, i) => month(addMonths(view, i))));
      ySel.value = +view.slice(0, 4); mSel.value = +view.slice(5, 7);
      now.hidden = near() !== today(); // nothing to go to when today cannot be shown
      prev.disabled = !!min && view <= min.slice(0, 7) + '-01'; next.disabled = !!max && addMonths(view, shown) > max;
      mark(); pop.place();
    };
    const look = (s) => { const first = s.slice(0, 8) + '01'; if (!view || first < view || first >= addMonths(view, shown)) view = first; };
    const goto = (s, focus = true) => { if (min && s < min) cur = min; else if (max && s > max) cur = max; else cur = s; const was = view; look(cur); was !== view || !months.firstChild ? render() : mark(); if (focus) months.querySelector(`[data-date="${cur}"]`)?.focus(); };
    const turn = (n) => { cur = addMonths(cur, n); if (min && cur < min) cur = min; if (max && cur > max) cur = max; view = addMonths(view, n); render(); say(`${ySel.value}년 ${mSel.value}월`); };
    const pop = popup(this, box, panel, { onHide: (key) => { cal.setAttribute('aria-expanded', 'false'); hover = null; warn = ''; write(); inputs.forEach((i) => i.removeAttribute('data-next')); if (key) (opener || cal).focus(); } });
    let opener = null;
    const open = (from, focus) => { if (inputs[0].disabled || natives[0].readOnly) return; opener = from; if (!pop.open) { read(); const at = (range && from === inputs[1] && vals[1]) || vals[0] || near(); view = null; cur = at; look(cur); pop.show(); cal.setAttribute('aria-expanded', 'true'); render(); } if (focus) goto(cur); };
    const pick = (s) => {
      warn = ''; if (off(s)) return; cur = s;
      if (!range) { vals = [s]; save(); pop.hide(); (opener || cal).focus(); return; }
      if (!picking()) vals = [s, null];
      else {
        const [a, b] = s < vals[0] ? [s, vals[0]] : [vals[0], s]; let gap = false; for (let d = a; d < b; d = addDays(d, 1)) if (off(d)) { gap = true; break; }
        if (gap) { vals = [s, null]; warn = '고를 수 없는 날이 끼어 있어 이날부터 다시 고릅니다'; } else { vals = [a, b]; save(); say(`${long(a)}부터 ${long(b)}까지, ${span(a, b)}`); pop.hide(); (opener || cal).focus(); return; }
      }
      hover = null; inputs[0].value = short(vals[0]); inputs[1].value = ''; mark();
    };
    const read1 = (i, t) => parse(t, (i && vals[0]) || min, max); // an end date follows its start
    const typed = (i) => {
      const t = inputs[i].value.trim(); read(); if (t === (vals[i] ? short(vals[i]) : '')) return;
      const s = t && read1(i, t); tell('');
      if (t && (!s || off(s))) { write(); tell(s && ((min && s < min) || (max && s > max)) ? `${min ? dots(min) + '부터 ' : ''}${max ? dots(max) + '까지 ' : ''}고를 수 있습니다` : s ? `${day(s)}은 고를 수 없는 날입니다` : `날짜로 읽을 수 없습니다. ${dots(near())}처럼 적어 주세요`); return; }
      vals[i] = s || null; if (range && vals[0] && vals[1] && vals[0] > vals[1]) vals = i ? [s, s] : [s, null];
      save(); if (s && pop.open) goto(s, false);
    };
    write();
    this.on(cal, 'click', () => (pop.open ? pop.hide() : open(cal, true)));
    inputs.forEach((inp, i) => {
      this.on(inp, 'click', () => { if (!pop.open) open(inp, false); });
      this.on(inp, 'focus', () => { if (!G.touch) inp.select(); });
      this.on(inp, 'input', () => { tell(''); const s = read1(i, inp.value); if (s && pop.open && s >= '1900') goto(s, false); });
      this.on(inp, 'blur', (e) => { if (!(range && picking() && panel.contains(e.relatedTarget))) typed(i); });
      this.on(inp, 'keydown', (e) => {
        if (e.isComposing) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); open(inp, true); }
        else if (e.key === 'Enter' && (pop.open || inp.value !== (natives[i].value ? short(natives[i].value) : ''))) { e.preventDefault(); typed(i); pop.hide(); }
        else if (e.key === 'Tab' && pop.open && !e.shiftKey && i === inputs.length - 1) { e.preventDefault(); goto(cur); }
      });
    });
    this.on(ySel, 'change', () => turn((ySel.value - +view.slice(0, 4)) * 12)); this.on(mSel, 'change', () => turn(mSel.value - +view.slice(5, 7)));
    this.on(now, 'click', () => goto(today()));
    this.on(months, 'click', (e) => { const b = e.target.closest('[data-date]'); if (b) pick(b.dataset.date); });
    this.on(months, 'pointerover', (e) => { const b = e.target.closest('[data-date]'); if (b && picking() && hover !== b.dataset.date) { hover = b.dataset.date; mark(); } });
    this.on(months, 'keydown', (e) => {
      const wd = (D(cur).getDay() - start + 7) % 7;
      const to = { ArrowLeft: () => addDays(cur, -1), ArrowRight: () => addDays(cur, 1), ArrowUp: () => addDays(cur, -7), ArrowDown: () => addDays(cur, 7), Home: () => addDays(cur, -wd), End: () => addDays(cur, 6 - wd), PageUp: () => addMonths(cur, e.shiftKey ? -12 : -1), PageDown: () => addMonths(cur, e.shiftKey ? 12 : 1) }[e.key];
      if (!to) return; e.preventDefault(); if (picking()) hover = to(); goto(to());
    });
    /* Tab stays inside the open calendar */
    this.on(panel, 'keydown', (e) => {
      if (e.key !== 'Tab') return; const f = [...panel.querySelectorAll('button:enabled:not([tabindex="-1"]), select')], i = f.indexOf(document.activeElement);
      if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } else if (e.shiftKey && i === 0) { e.preventDefault(); f.at(-1).focus(); }
    });
    onReset(this, natives[0], write);
  }
  get value() { const v = this.$$(':scope > input').map((i) => i.value); return v.length > 1 ? v : v[0]; }
  set value(v) { this.$$(':scope > input').forEach((n, i) => (n.value = [].concat(v)[i] || '')); this._draw?.(); }
});
