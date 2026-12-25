import G from '@gyeol/core';
import { clean, commit, mirror, onReset, speaker } from '../_lib/native.js';
import { popup } from '../_lib/pop.js';
import { find } from '../_lib/hangul.js';
const MAX = 100; // rows drawn at once
G.element('gy-combobox', class extends G.Element {
  setup() {
    const select = this.$('select'); clean(this);
    const id = G.id(this, 'gy-cb');
    const input = G.h('input', { type: 'text', role: 'combobox', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: this.str('placeholder', '이름이나 초성으로 찾기'), 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id + '-list' });
    const x = G.h('button', { type: 'button', tabindex: -1, 'aria-label': '고른 값 지우기', html: G.svg('x') }), arrow = G.h('button', { type: 'button', tabindex: -1, 'aria-label': '목록 펼치기', html: G.svg('chevron-down') });
    const box = G.h('div', { class: 'gy-combobox-box', 'data-part': '' }, input, x, arrow);
    const list = G.h('ul', { class: 'gy-combobox-list', role: 'listbox', id: id + '-list', 'aria-label': '찾은 항목' });
    const panel = G.h('div', { class: 'gy-combobox-panel', popover: 'manual', 'data-part': '' }, list);
    this.append(box, panel); const say = speaker(this); mirror(this, select, input);

    let rows = [], active = -1, typed = false, timer = 0, ac = null;
    this.off(() => { clearTimeout(timer); ac && ac.abort(); });
    const current = () => select.value === '' ? null : select.selectedOptions[0];
    const reset = this._draw = () => { typed = false; input.value = current()?.label ?? ''; x.hidden = !current() || select.required || input.disabled; };
    const local = (q) => [...select.options].filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label, hint: o.dataset.hint, disabled: o.disabled, group: o.parentNode.label, at: find(q, o.label), key: q && find(q, o.dataset.keywords || '') })).filter((r) => !q || r.at || r.key)
      .sort((a, b) => a.group || b.group || !q ? 0 : (a.at ? +(a.at[0] > 0) : 2) - (b.at ? +(b.at[0] > 0) : 2));
    const note = (t) => { rows = []; mark(-1); list.replaceChildren(G.h('li', { class: 'gy-combobox-note', role: 'presentation' }, t)); };
    const mark = (i, scroll = true) => {
      active = i; const li = [...list.querySelectorAll('[role=option]')];
      li.forEach((l, k) => l.toggleAttribute('data-active', k === i));
      if (i < 0) return input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-activedescendant', li[i].id);
      if (scroll) { const l = li[i], top = l.offsetTop - list.offsetTop; if (top < list.scrollTop) list.scrollTop = i ? top - 4 : 0; else if (top + l.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + l.offsetHeight - list.clientHeight + 4; }
    };
    const fill = (found, q) => {
      if (!found.length) { note(this.str('empty', '맞는 항목이 없습니다. 다른 말로 찾아보세요.')); say('맞는 항목이 없습니다'); return pop.place(); }
      rows = found.slice(0, MAX); let group; const out = [];
      rows.forEach((r, i) => {
        if (r.group && r.group !== group) out.push(G.h('li', { class: 'gy-combobox-group', role: 'presentation' }, group = r.group));
        const [a, b] = (q && (r.at || find(q, r.label))) || [0, 0], on = r.value === select.value, L = [...r.label];
        out.push(G.h('li', { role: 'option', id: `${id}-${i}`, 'aria-selected': String(on), 'aria-disabled': r.disabled ? 'true' : null, 'data-i': i }, G.h('span', {}, L.slice(0, a).join(''), b > a && G.h('mark', {}, L.slice(a, b).join('')), L.slice(b).join('')), r.hint && G.h('small', {}, r.hint), on && G.h('span', { style: 'flex:none', html: G.svg('check') })));
      });
      if (found.length > MAX) out.push(G.h('li', { class: 'gy-combobox-note', role: 'presentation' }, `${(found.length - MAX).toLocaleString('ko-KR')}개가 더 있습니다. 더 적으면 좁혀집니다.`));
      list.replaceChildren(...out); pop.place();
      const sel = rows.findIndex((r) => r.value === select.value); mark(sel >= 0 && !q ? sel : q ? rows.findIndex((r) => !r.disabled) : -1);
      if (q) say(`${found.length}개 찾음`);
    };
    const search = () => {
      const q = typed ? input.value.trim() : ''; clearTimeout(timer); ac && ac.abort();
      if (!this.source) return fill(local(q), q);
      ac = new AbortController(); const { signal } = ac; this.toggleAttribute('data-busy', true); if (!rows.length) note('찾는 중입니다');
      timer = setTimeout(async () => {
        try { const r = await this.source(q, signal); if (!signal.aborted) fill(r.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)), q); }
        catch { if (!signal.aborted) { note('목록을 불러오지 못했습니다. 잠시 뒤 다시 적어 주세요.'); say('목록을 불러오지 못했습니다'); } }
        if (!signal.aborted) this.toggleAttribute('data-busy', false);
      }, q ? 180 : 0);
    };
    const pop = popup(this, box, panel, { match: true, onHide: () => { input.setAttribute('aria-expanded', 'false'); mark(-1, false); clearTimeout(timer); ac && ac.abort(); this.toggleAttribute('data-busy', false); if (typed && input.value.trim() === '' && !select.required) set(''); reset(); } });
    const open = () => { if (input.disabled || pop.open) return; pop.show(); input.setAttribute('aria-expanded', 'true'); search(); };
    const set = (v) => { if (commit(select, v)) this.emit('gy-change', { value: v, label: current()?.label ?? '' }); };
    const pick = (i) => {
      const r = rows[i]; if (!r || r.disabled) return;
      if (![...select.options].some((o) => o.value === r.value)) select.append(new Option(r.label, r.value)); // came from source()
      typed = false; set(r.value); pop.hide(); input.setSelectionRange(input.value.length, input.value.length);
    };
    const step = (n) => { if (!rows.length) return; let i = active; for (let k = 0; k < rows.length; k++) { i = i < 0 && n < 0 ? rows.length - 1 : (i + n + rows.length) % rows.length; if (!rows[i].disabled) return mark(i); } };
    reset();
    this.on(input, 'focus', () => input.select());
    this.on(input, 'click', open);
    this.on(input, 'input', () => { typed = true; open(); search(); });
    this.on(input, 'blur', () => setTimeout(() => { if (!this.contains(document.activeElement)) pop.hide(); }));
    this.on(input, 'keydown', (e) => {
      if (e.isComposing) return; // the IME still owns this key
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (e.altKey && e.key === 'ArrowUp') pop.hide(); else if (!pop.open) open(); else step(e.key === 'ArrowDown' ? 1 : -1); }
      else if (pop.open && e.key === 'PageDown') { e.preventDefault(); mark(Math.min(rows.length - 1, active + 8)); }
      else if (pop.open && e.key === 'PageUp') { e.preventDefault(); mark(Math.max(0, active - 8)); }
      else if (e.key === 'Enter' && pop.open) { e.preventDefault(); active >= 0 ? pick(active) : pop.hide(); }
      else if (e.key === 'Tab' && pop.open && active >= 0 && typed) pick(active);
      else if (e.key === 'Escape' && !x.hidden) { set(''); reset(); }
    });
    this.on(panel, 'mousedown', (e) => e.preventDefault()); // focus stays in the text box
    this.on(list, 'click', (e) => { const l = e.target.closest('[data-i]'); l && pick(+l.dataset.i); });
    this.on(list, 'pointermove', (e) => { const l = e.target.closest('[data-i]'); if (l && +l.dataset.i !== active && !rows[l.dataset.i].disabled) mark(+l.dataset.i, false); });
    this.on(arrow, 'mousedown', (e) => e.preventDefault()); this.on(x, 'mousedown', (e) => e.preventDefault());
    this.on(arrow, 'click', () => { if (pop.open) return pop.hide(); input.focus(); open(); });
    this.on(x, 'click', () => { set(''); reset(); input.focus(); });
    onReset(this, select, reset);
  }
  get value() { return this.$('select').value; }
  set value(v) { this.$('select').value = v; this._draw?.(); }
});
