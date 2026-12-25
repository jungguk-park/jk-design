import G from '@gyeol/core';
import pop from '../_pop.js';
G.element('gy-hotspot', class extends G.Element {
  setup() {
    this.$$('.gy-hotspot-dot').forEach((d) => d.remove());
    /* dots are placed on the picture alone, so notes shown below it (print) do not shift them */
    let pic = this.$('.gy-hotspot-pic'); if (!pic) { const img = this.firstElementChild; if (!img) return; this.prepend(pic = G.h('div', { class: 'gy-hotspot-pic' })); pic.append(img); }
    this.$$(':scope > [data-x]').forEach((p, i) => {
      const title = p.dataset.title || '';
      if (title && !p.querySelector('.gy-hotspot-title')) p.prepend(G.h('strong', { class: 'gy-hotspot-title' }, title));
      p.classList.add('gy-hotspot-panel');
      const dot = G.h('button', { type: 'button', class: 'gy-hotspot-dot', 'aria-label': `${i + 1}. ${title || '설명 보기'}`, style: { '--_x': p.dataset.x + '%', '--_y': p.dataset.y + '%' } }, String(i + 1));
      pic.append(dot); this.on(p, 'toggle', (e) => dot.toggleAttribute('data-on', e.newState === 'open')); pop(G, this, dot, p, { gap: 4 });
    });
  }
});
