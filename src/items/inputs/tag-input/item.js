import G from '@gyeol/core';
import { clean, commit, mirror, onReset, speaker } from '../_lib/native.js';
const split = (s) => s.split(/[,，\n\t]/).map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
G.element('gy-tag-input', class extends G.Element {
  setup() {
    const native = this.$(':scope > input'), max = this.num('max', Infinity); clean(this);
    const hint = native.placeholder || '적고 Enter';
    const input = G.h('input', { type: 'text', autocomplete: 'off', enterkeyhint: 'enter' }), end = G.h('li', {}, input);
    const box = G.h('ul', { class: 'gy-tag-input-box', 'data-part': '' }, end); this.append(box);
    const count = max < Infinity && G.h('span', { class: 'gy-tag-input-count', 'data-part': '' }); count && this.append(count);
    mirror(this, native, input); const say = speaker(this);
    let tags = [];
    const chip = (t) => G.h('li', { 'data-tag': t }, G.h('span', {}, t), G.h('button', { type: 'button', tabindex: -1, 'aria-label': `${t} 지우기`, html: G.svg('x') }));
    const after = () => { input.placeholder = tags.length ? '' : hint; if (count) count.textContent = `${tags.length} / ${max}개`; };
    const save = () => { after(); if (commit(native, tags.join(', '))) this.emit('gy-change', { value: [...tags] }); };
    const draw = this._draw = () => { tags = [...new Set(split(native.value))]; box.replaceChildren(...tags.map(chip), end); after(); };
    const add = (list) => {
      for (const t of list) {
        const twin = [...box.children].find((l) => l.dataset.tag?.toLowerCase() === t.toLowerCase());
        if (twin) { twin.toggleAttribute('data-bump', true); setTimeout(() => twin.toggleAttribute('data-bump', false), 350); say(`${t}은(는) 이미 있습니다`); continue; }
        if (tags.length >= max) { say(`${max}개까지만 넣을 수 있습니다`); return false; }
        tags.push(t); end.before(chip(t)); say(`${t} 추가함`);
      }
      save(); return true;
    };
    const drop = (li) => { tags.splice(tags.indexOf(li.dataset.tag), 1); say(`${li.dataset.tag} 지움`); li.remove(); save(); };
    const take = () => { const l = split(input.value); if (l.length && add(l)) input.value = ''; return l.length; };
    draw();
    this.on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter' || e.key === ',') { if (input.value.trim() || e.key === ',') { e.preventDefault(); take(); } }
      else if ((e.key === 'Backspace' || e.key === 'ArrowLeft') && !input.selectionEnd && tags.length) { e.preventDefault(); end.previousElementSibling.querySelector('button').focus(); }
    });
    this.on(input, 'input', (e) => { if (!e.isComposing && /[,，\n]/.test(input.value)) take(); });
    this.on(input, 'compositionend', () => { if (/[,，]/.test(input.value)) take(); });
    this.on(input, 'paste', (e) => { const t = e.clipboardData.getData('text'); if (split(t).length > 1) { e.preventDefault(); add(split(t)); } });
    this.on(input, 'blur', take);
    /* chips: arrows walk, Backspace and Delete remove */
    this.on(box, 'keydown', (e) => {
      const li = e.target.closest('[data-tag]'); if (!li) return;
      const prev = li.previousElementSibling, next = li.nextElementSibling, f = (l) => (l?.querySelector('button') || input).focus();
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev && f(prev); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); f(next); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); drop(li); f(e.key === 'Backspace' && prev ? prev : next); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && e.key !== ' ') input.focus();
    });
    this.on(box, 'click', (e) => { const b = e.target.closest('button'); if (b) { drop(b.parentNode); input.focus(); } else input.focus(); });
    onReset(this, native, draw);
  }
  get value() { return split(this.$(':scope > input').value); }
  set value(v) { this.$(':scope > input').value = v.join(', '); this._draw?.(); }
});
