import G from '@gyeol/core';
const h = G.h, norm = (s) => s.toLowerCase().replace(/\s+/g, '').normalize('NFC');
const tag = (ok, text) => h('span', { class: 'gy-quiz-tag', html: G.svg(ok ? 'check' : 'x') + G.esc(text) });
G.element('gy-quiz', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove()); this._ui = [];
    if (this.str('label')) { this.setAttribute('role', 'group'); this.setAttribute('aria-label', this.str('label')); }
    this._sets = this.$$(':scope > fieldset');
    /* an option with inline markup is still one piece of text */
    this.$$('label').forEach((l) => { const rest = [...l.childNodes].filter((n) => n.localName !== 'input' && (n.nodeType === 1 || n.textContent.trim())); if (rest.length > 1 || (rest[0]?.nodeType === 1 && rest[0].localName !== 'span')) { const b = h('span'); rest[0].before(b); b.append(...rest); } });
    this._q = this._sets.map((set, index) => {
      const text = set.querySelector('input[type="text"]'), inputs = [...set.querySelectorAll('input')];
      const out = h('div', { class: 'gy-quiz-result', 'aria-live': 'polite' }), go = h('button', { type: 'button', class: 'gy-quiz-btn', disabled: true }, '정답 확인'), next = h('button', { type: 'button', class: 'gy-quiz-btn', hidden: true }, '다음 문제');
      if (text) { if (!text.getAttribute('aria-label')) text.setAttribute('aria-label', '답'); text.autocomplete = 'off'; }
      const explain = set.querySelector('[data-explain]'); (explain || set.lastElementChild).before(out); if (!explain) set.append(out);
      set.append(go, next); this._ui.push(out, go, next);
      const q = { set, text, inputs, out, go, next, index };
      this.on(set, 'input', () => { go.disabled = !(text ? text.value.trim() : inputs.some((i) => i.checked)); });
      this.on(go, 'click', () => this.check(q));
      this.on(next, 'click', () => this.page(index + 1, true));
      this.on(set, 'keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.localName === 'input') { e.preventDefault(); if (!go.disabled && !set.hasAttribute('data-done')) this.check(q); } });
      return q;
    });
    this._score = h('div', { class: 'gy-quiz-score', tabindex: '-1', hidden: true }); this.append(this._score); this._ui.push(this._score);
    if (this.bool('paged')) { this._bar = h('div', { class: 'gy-quiz-bar' }, h('div', { 'aria-hidden': 'true' }, this._q.map(() => h('i'))), h('span')); this.prepend(this._bar); this._ui.push(this._bar); }
    this.reset();
  }
  reset() {
    this._res = [];
    for (const q of this._q) {
      q.set.removeAttribute('data-done'); q.out.replaceChildren(); q.go.disabled = true; q.go.hidden = false; q.next.hidden = true;
      for (const i of q.inputs) { i.disabled = false; i.readOnly = false; if (i === q.text) i.value = ''; else i.checked = false; }
      q.set.querySelectorAll('[data-mark]').forEach((l) => { l.removeAttribute('data-mark'); l.querySelector('.gy-quiz-tag')?.remove(); });
    }
    this._score.hidden = true; this._bar?.querySelectorAll('i').forEach((i) => i.removeAttribute('data-ok'));
    if (this._bar) this.page(0);
  }
  page(n, focus) {
    this._sets.forEach((s, k) => { s.toggleAttribute('data-off', k !== n); });
    if (n < this._sets.length) { this._bar.lastChild.textContent = `${n + 1} / ${this._sets.length}`; [...this._bar.firstChild.children].forEach((i, k) => i.toggleAttribute('data-now', k === n)); }
    if (focus) this._q[n].inputs[0].focus();
  }
  check(q) {
    const mark = (el, ok, text) => { el.dataset.mark = ok ? 'right' : 'wrong'; if (text) el.append(tag(ok, text)); };
    let ok, extra = '';
    if (q.text) {
      const all = q.text.dataset.answer.split('|'); ok = all.some((a) => norm(a) === norm(q.text.value));
      q.text.readOnly = true; mark(q.text, ok); if (!ok) extra = `정답은 ${all[0].trim()}입니다.`;
    } else {
      ok = q.inputs.every((i) => i.checked === i.hasAttribute('data-correct'));
      for (const i of q.inputs) { const right = i.hasAttribute('data-correct'), l = i.closest('label'); if (right) mark(l, true, i.checked ? '맞음' : '정답'); else if (i.checked) mark(l, false, '고른 답'); }
      const had = document.activeElement; q.inputs.forEach((i) => { i.disabled = true; }); if (q.set.contains(had)) this._moved = true;
    }
    q.set.toggleAttribute('data-done', true); q.go.hidden = true;
    q.out.dataset.ok = ok; q.out.replaceChildren(tag(ok, ok ? '맞았습니다' : '다시 볼 문제입니다'), ...(extra ? [h('p', null, extra)] : []));
    this._res[q.index] = ok; this._bar?.querySelectorAll('i')[q.index].setAttribute('data-ok', ok);
    this.emit('gy-answer', { index: q.index, correct: ok });
    const total = this._q.length;
    if (this._res.filter((x) => x !== undefined).length === total) {
      const score = this._res.filter(Boolean).length;
      this._score.replaceChildren(h('div', null, h('strong', null, `${total}문제 중 ${score}개 맞음`), h('p', null, score === total ? '모두 이해했습니다.' : '틀린 문제의 해설을 읽고 다시 풀어 보세요.')), h('button', { type: 'button', class: 'gy-quiz-btn', 'data-quiet': '', onclick: () => { this.reset(); (this._q[0].inputs[0]).focus(); } }, '처음부터 다시'));
      this._score.hidden = false; this._score.focus({ preventScroll: true }); this.emit('gy-complete', { score, total });
    } else if (this._bar) { q.next.hidden = false; q.next.focus(); }
    else { q.out.tabIndex = -1; q.out.style.outline = 'none'; q.out.focus({ preventScroll: true }); }
  }
});
