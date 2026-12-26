import G from '@gyeol/core';
import pop from '../_pop.js';
const dirty = new Set();
const number = (root) => {
  if (!dirty.size) queueMicrotask(() => { dirty.forEach(list); dirty.clear(); });
  dirty.add(root);
};
const list = (root) => {
  const notes = [...root.querySelectorAll('gy-footnote[ready]')];
  let box = root.querySelector('.gy-footnotes');
  if (!box) root.append(box = G.h('section', { class: 'gy-footnotes' }));
  box.setAttribute('aria-label', '각주');
  box.replaceChildren(...(notes.length ? [G.h('ol', null, notes.map((n, i) => {
    const ref = n.$('.gy-footnote-ref'), li = G.h('li', { id: G.id(ref, 'fnref') + '-note' });
    ref.textContent = i + 1; ref.setAttribute('aria-label', `각주 ${i + 1}`);
    li.append(...[...n.$('.gy-footnote-note').childNodes].map((c) => c.cloneNode(true)), '\u00a0', G.h('a', { href: '#' + ref.id, 'aria-label': `각주 ${i + 1}의 본문으로`, html: '\u00a0'.repeat(5) + G.svg('arrow-up') }));
    return li;
  }))] : []));
};
G.element('gy-footnote', class extends G.Element {
  setup() {
    let ref = this.$('.gy-footnote-ref'), note = this.$('.gy-footnote-note');
    if (!ref) {
      note = G.h('span', { class: 'gy-footnote-note' }); note.append(...this.childNodes);
      this.append(ref = G.h('button', { type: 'button', class: 'gy-footnote-ref' }), note);
      /* take the word before the number inside (nowrap), so the number never starts a line alone */
      const t = this.previousSibling, m = t && t.nodeType === 3 && /\S+$/.exec(t.data);
      if (m && m[0].length < 16) this.prepend(m.index ? t.splitText(m.index) : t);
    }
    pop(G, this, ref, note);
    number(this._root = this.closest('article, main') || document.body);
  }
  teardown() { number(this._root); }
});
