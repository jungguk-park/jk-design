import G from '@gyeol/core';
const WD = [...'일월화수목금토'], DAY = 1440, two = (n) => String(n).padStart(2, '0');
/* 10:00~21:00 -> [[600, 1260]]. An end at or before the start is after midnight */
const spans = (t) => [...t.matchAll(/(\d{1,2}):(\d{2})\s*[~∼–-]\s*(\d{1,2}):(\d{2})/g)].map(([, a, b, c, d]) => { const s = a * 60 + +b, e = c * 60 + +d; return [s, e <= s ? e + DAY : e]; });
const minus = (open, rest) => rest.reduce((o, [a, b]) => o.flatMap(([s, e]) => [[s, Math.min(e, a)], [Math.max(s, b), e]].filter(([x, y]) => y > x)), open);
const hm = (t) => (t > DAY ? '다음 날 ' : '') + `${two(Math.floor((t > DAY ? t - DAY : t) / 60))}:${two(t % 60)}`;
const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), label = (n) => { const d = new Date(n * 864e5); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WD[d.getUTCDay()]}요일`; };
G.element('gy-hours', class extends G.Element {
  static observedAttributes = ['holidays', 'now'];
  setup() {
    this.$$('[data-part]').forEach((n) => n.remove());
    /* what people read is what gets computed: the text of each dd, with breaks inside small */
    this.week = {}; this.rows = this.$$('[data-day]');
    for (const r of this.rows) {
      const dd = r.querySelector('dd'), small = [...dd.querySelectorAll('small')], main = [...dd.childNodes].filter((n) => !small.includes(n)).map((n) => n.textContent).join(' ');
      const times = minus(spans(main), spans(small.map((s) => s.textContent).join(' ')));
      for (const p of r.dataset.day.split(',')) { const [a, b = a] = p.split('-').map(Number); for (let d = a; ; d = (d + 1) % 7) { this.week[d] = { times, row: r }; if (d === b) break; } }
    }
    this.now_ = G.h('p', { class: 'gy-hours-now', 'data-part': '' }); this.prepend(this.now_);
    this.notes = G.h('ul', { class: 'gy-hours-notes', 'data-part': '' }); this.append(this.notes);
    this.on(document, 'visibilitychange', () => { if (!document.hidden) this.tick(); }); this.off(() => clearTimeout(this.t));
    this.tick();
  }
  attributeChangedCallback() { if (this._ac) this.tick(); }
  tick() { clearTimeout(this.t); this.draw(); this.t = setTimeout(() => this.tick(), 60050 - (Date.now() % 60000)); }
  draw() {
    const off = {}; for (const p of this.str('holidays').split(',')) { const m = /^\s*(\d{4}-\d\d-\d\d)\s*([\d:]+\s*[~∼–-]\s*[\d:]+)?\s*(.*?)\s*$/.exec(p); if (m) off[m[1]] = { times: spans(m[2] || ''), text: m[2], name: m[3] }; }
    /* the shop's clock, not the visitor's */
    const at = this.str('now') ? Date.parse(this.str('now') + ':00Z') : Date.now() + 324e5, today = Math.floor(at / 864e5), now = Math.floor(at / 6e4) - today * DAY;
    const of = (n) => off[iso(n)]?.times || this.week[(n + 4) % 7]?.times || [], run = []; // day 0 of the epoch was a Thursday
    for (let n = -1; n < 15; n++) for (const [a, b] of of(today + n)) { const s = a + n * DAY, e = b + n * DAY, last = run.at(-1); last && s <= last[1] ? (last[1] = Math.max(last[1], e)) : run.push([s, e]); }
    const cur = run.find(([a, b]) => a <= now && now < b), next = run.find(([a]) => a > now), here = of(today), w = this.str('word', '영업'), hol = off[iso(today)];
    const when = (t) => { const n = Math.floor(t / DAY), c = hm(((t % DAY) + DAY) % DAY); return `${n === 0 ? '' : n === 1 ? '내일 ' : n < 7 ? WD[(today + n + 4) % 7] + '요일 ' : label(today + n) + ' '}${c}`; };
    let state, head, tail = next ? `${when(next[0])}에 엽니다` : '';
    if (cur) {
      const left = cur[1] - now, rest = next && next[0] < DAY && next[0] - cur[1] <= 240;
      state = left <= 60 && !rest ? 'soon' : 'open'; head = state === 'soon' ? '곧 닫습니다' : `지금 ${w} 중`;
      tail = cur[1] > 13 * DAY ? '하루 내내 엽니다' : rest ? `${hm(cur[1])}부터 쉬는 시간` : state === 'soon' ? `${hm(cur[1])}까지, ${left}분 남음` : `${hm(cur[1])}까지`;
    } else if (next && next[0] < DAY && here.some(([, b]) => b <= now)) { state = 'break'; head = '쉬는 시간'; tail = `${hm(next[0])}에 다시 엽니다`; }
    else if (next && next[0] < DAY) { state = 'before'; head = `아직 ${w} 전`; tail = `오늘 ${hm(next[0])}에 엽니다`; }
    else { state = 'closed'; head = here.length ? `오늘 ${w} 끝` : `오늘은 쉽니다${hol?.name ? ` (${hol.name})` : ''}`; }
    this.now_.replaceChildren(G.h('strong', {}, head), tail && G.h('span', {}, tail));
    this.rows.forEach((r) => (r === this.week[(today + 4) % 7]?.row ? r.setAttribute('aria-current', 'date') : r.removeAttribute('aria-current')));
    /* an exceptional day must not leave its usual hours as the loudest line */
    const row = this.week[(today + 4) % 7]?.row; this.rows.forEach((r) => { r.toggleAttribute('data-holiday', !!hol && r === row); r.querySelector('dd > [data-part]')?.remove(); });
    if (hol && row) row.querySelector('dd').append(G.h('b', { 'data-part': '' }, hol.text ? `오늘은 ${hol.text.replace(/\s/g, '')}` : '오늘 휴무'));
    const soon = Object.keys(off).sort().filter((d) => d >= iso(today) && d <= iso(today + 14)); this.notes.hidden = !soon.length;
    this.notes.replaceChildren(...soon.map((d) => G.h('li', {}, G.h('time', { datetime: d }, label(Date.parse(d) / 864e5)), `${off[d].name ? ' ' + off[d].name : ''}: `, off[d].text ? `${off[d].text.replace(/\s/g, '')}만 엽니다` : '쉽니다')));
    this.open = !!cur; if (this.getAttribute('state') !== state) { this.setAttribute('state', state); this.emit('gy-state', { state, open: !!cur }); }
  }
});
