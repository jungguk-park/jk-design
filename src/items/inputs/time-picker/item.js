import G from '@gyeol/core';
import { clean, commit, mirror, note, onReset } from '../_lib/native.js';
import { popup } from '../_lib/pop.js';
const two = (n) => String(n).padStart(2, '0'), toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; }, toStr = (n) => `${two((n / 60) | 0)}:${two(n % 60)}`;
const words = (n) => `${n < 720 ? '오전' : '오후'} ${((n / 60) | 0) % 12 || 12}:${two(n % 60)}`;
/* 15:30, 1530, 오후 3:30, 오후 3시 반, 3시(업무 시간이면 오후) */
const parse = (t) => {
  if (/^\s*정오\s*$/.test(t)) return 720; if (/^\s*자정\s*$/.test(t)) return 0;
  const g = t.match(/\d+/g); if (!g) return null;
  let [h, m] = g.length > 1 ? g.map(Number) : g[0].length > 2 ? [+g[0].slice(0, -2), +g[0].slice(-2)] : [+g[0], /반/.test(t) ? 30 : 0];
  if (/오후|pm|저녁|밤/i.test(t) && h < 12) h += 12; else if (/오전|am|새벽|아침/i.test(t) && h === 12) h = 0; else if (h >= 1 && h <= 6 && g.length < 2 && g[0].length < 3 && !/오전|am|새벽|아침/i.test(t)) h += 12;
  return h < 24 && m < 60 ? h * 60 + m : null;
};
G.element('gy-time-picker', class extends G.Element {
  setup() {
    const native = this.$(':scope > input'); clean(this);
    const step = Math.max(1, Math.round((+native.step || 600) / 60)), lo = native.min ? toMin(native.min) : 0, hi = native.max ? toMin(native.max) : 1439;
    const input = G.h('input', { type: 'text', autocomplete: 'off', inputmode: G.touch ? 'none' : null, placeholder: native.placeholder || '오전 10:00' });
    const btn = G.h('button', { type: 'button', 'aria-label': '시간 목록 열기', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', html: G.svg('clock') });
    const box = G.h('div', { class: 'gy-time-picker-box', 'data-part': '' }, input, btn);
    const col = (label, list) => G.h('div', { role: 'listbox', 'aria-label': label }, list.map(([v, t]) => G.h('button', { type: 'button', role: 'option', tabindex: -1, value: v }, t)));
    const cols = [col('오전 오후', [[0, '오전'], [1, '오후']]), col('시', [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => [h % 12, h + '시'])), col('분', Array.from({ length: Math.ceil(60 / step) }, (_, i) => [i * step, two(i * step) + '분']))];
    const now = G.h('button', { type: 'button' }, '지금'), ok = G.h('button', { type: 'button' }, '정하기');
    const panel = G.h('div', { class: 'gy-time-picker-panel', popover: 'manual', role: 'dialog', 'aria-label': '시간 고르기', 'data-part': '' }, G.h('div', { class: 'gy-time-picker-cols' }, cols), G.h('div', { class: 'gy-time-picker-foot' }, now, ok));
    this.append(box, panel); mirror(this, native, input); const tell = note(this);

    const draw = this._draw = () => { input.value = native.value ? words(toMin(native.value)) : ''; };
    const snap = (n) => { n = Math.round(n / step) * step; const a = Math.ceil(lo / step) * step, b = Math.floor(hi / step) * step; return G.clamp(n, a, b); };
    let at = 0;
    const set = (n) => { at = n; tell(''); if (commit(native, toStr(n))) this.emit('gy-change', { value: toStr(n) }); draw(); if (pop.open) mark(); };
    const parts = () => [at < 720 ? 0 : 1, ((at / 60) | 0) % 12, at % 60];
    const fits = (c, v) => { const p = parts(); p[c] = v; const from = c === 0 ? v * 720 : (p[0] * 12 + p[1]) * 60 + (c === 2 ? v : 0), to = from + [719, 59, 0][c]; return to >= lo && from <= hi; };
    const mark = (center) => cols.forEach((c, i) => {
      const p = parts()[i], near = i === 2 ? Math.floor(p / step) * step : p;
      for (const b of c.children) { const on = +b.value === near; b.setAttribute('aria-selected', on && native.value !== ''); b.tabIndex = on ? 0 : -1; fits(i, +b.value) ? b.removeAttribute('aria-disabled') : b.setAttribute('aria-disabled', 'true'); if (on && center) c.scrollTop = b.offsetTop - (c.clientHeight - b.offsetHeight) / 2; }
    });
    const pick = (i, b, focus) => { if (b.hasAttribute('aria-disabled')) return; const p = parts(); p[i] = +b.value; set(snap((p[0] * 12 + p[1]) * 60 + p[2])); if (focus) b.focus(); };
    const pop = popup(this, box, panel, { onHide: (key) => { btn.setAttribute('aria-expanded', 'false'); if (key) opener.focus(); } });
    let opener = btn;
    const open = (from, focus) => { if (input.disabled || native.readOnly) return; opener = from; if (!pop.open) { const d = new Date(); at = native.value ? toMin(native.value) : snap(d.getHours() * 60 + d.getMinutes()); pop.show(); btn.setAttribute('aria-expanded', 'true'); mark(true); } if (focus) cols[native.value ? 1 : 0].querySelector('[tabindex="0"]').focus(); };
    const typed = () => {
      tell('');
      const t = input.value.trim(); if (t === (native.value ? words(toMin(native.value)) : '')) return; if (!t) { if (commit(native, '')) this.emit('gy-change', { value: '' }); return; }
      const n = parse(t); if (n == null || n < lo || n > hi) { draw(); tell(n == null ? '시간으로 읽을 수 없습니다. 오후 3:30처럼 적어 주세요' : `${words(lo)}부터 ${words(hi)} 사이로 적어 주세요`); return; }
      set(snap(n));
    };
    draw();
    this.on(btn, 'click', () => (pop.open ? pop.hide() : open(btn, true)));
    this.on(input, 'click', () => open(input, false)); this.on(input, 'focus', () => { if (!G.touch) input.select(); });
    this.on(input, 'blur', () => typed()); this.on(input, 'input', () => tell(''));
    this.on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); open(input, true); }
      else if (e.key === 'Enter' && (pop.open || input.value !== (native.value ? words(toMin(native.value)) : ''))) { e.preventDefault(); typed(); pop.hide(); }
    });
    cols.forEach((c, i) => {
      this.on(c, 'click', (e) => { const b = e.target.closest('button'); b && pick(i, b, true); });
      this.on(c, 'keydown', (e) => {
        const list = [...c.children].filter((b) => !b.hasAttribute('aria-disabled')), k = list.indexOf(e.target);
        const to = { ArrowDown: list[(k + 1) % list.length], ArrowUp: list[(k - 1 + list.length) % list.length], Home: list[0], End: list.at(-1) }[e.key];
        if (to) { e.preventDefault(); pick(i, to, true); to.scrollIntoView({ block: 'nearest' }); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); cols[i + (e.key === 'ArrowRight' ? 1 : -1)]?.querySelector('[tabindex="0"]')?.focus(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (native.value === '') set(at); pop.hide(); opener.focus(); }
      });
    });
    this.on(now, 'click', () => { const d = new Date(); set(snap(d.getHours() * 60 + d.getMinutes())); mark(true); });
    this.on(ok, 'click', () => { set(at); pop.hide(); opener.focus(); });
    onReset(this, native, draw);
  }
  get value() { return this.$(':scope > input').value; }
  set value(v) { this.$(':scope > input').value = v; this._draw?.(); }
});
