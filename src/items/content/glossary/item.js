import G from '@gyeol/core';
import pop from '../_pop.js';
G.element('gy-glossary', class extends G.Element {
  setup() {
    let btn = this.$('.gy-glossary-term'), panel = this.$('.gy-glossary-panel');
    if (!btn) {
      const word = this.textContent.trim(), dt = document.getElementById(this.str('for')), dd = dt && dt.nextElementSibling;
      btn = G.h('button', { type: 'button', class: 'gy-glossary-term' }); btn.append(...this.childNodes);
      panel = G.h('span', { class: 'gy-glossary-panel', role: 'note' }, G.h('strong', null, dt ? dt.textContent : word));
      panel.append(...(dd ? [...dd.childNodes].map((n) => n.cloneNode(true)) : [this.str('def')]));
      if (dt) panel.append(G.h('a', { href: '#' + dt.id }, '용어집에서 보기'));
      this.append(btn, panel);
    }
    pop(G, this, btn, panel, { hover: true });
    this.on(panel, 'click', (e) => { if (e.target.closest('a')) panel.hidePopover(); });
  }
});
