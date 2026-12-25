import G from '@gyeol/core';
const NAME = { d: '일', h: '시간', m: '분', s: '초' };
G.element('gy-countdown', class extends G.Element {
  setup() {
    this.units = this.str('units', 'dhms').split('');
    this.view ||= this.$('.gy-countdown-units') || this.build();
    this.next = this.target();
    this.on(document, 'visibilitychange', () => { clearTimeout(this.t); if (!document.hidden) this.tick(); });
    this.off(() => clearTimeout(this.t));
    this.tick();
  }
  build() {
    const inline = this.str('data-layout') === 'inline', tag = inline ? 'span' : 'div';
    if (inline) this.textContent = '';
    this.append(G.h('span', { class: 'gy-sr', role: 'timer' }));
    const v = G.h(tag, { class: 'gy-countdown-units', 'aria-hidden': 'true' }, this.units.map((u) => G.h('span', { class: 'gy-countdown-unit', 'data-u': u }, G.h('span', { class: 'gy-countdown-num' }), G.h('span', { class: 'gy-countdown-name' }, NAME[u]))));
    this.append(v);
    return v;
  }
  target() {
    const to = this.str('to'), hm = /^(\d{1,2}):(\d{2})$/.exec(to);
    if (!hm) return Date.parse(to);
    const d = new Date(); d.setHours(+hm[1], +hm[2], 0, 0);
    if (d <= Date.now()) d.setDate(d.getDate() + 1);
    return +d;
  }
  tick() {
    let left = Math.max(0, Math.ceil((this.next - Date.now()) / 1000));
    if (!left) {
      this.emit('gy-end', { at: this.next });
      if (this.str('to').includes('-')) { this.draw(0); this.toggleAttribute('done', true); return; }
      this.next = this.target(); left = Math.ceil((this.next - Date.now()) / 1000);
    }
    this.draw(left);
    this.t = setTimeout(() => this.tick(), ((this.next - Date.now()) % 1000) + 8);
  }
  draw(left) {
    const parts = {}; let rest = left;
    for (const [u, n] of [['d', 86400], ['h', 3600], ['m', 60], ['s', 1]]) if (this.units.includes(u)) { parts[u] = Math.floor(rest / n); rest -= parts[u] * n; }
    for (const u of this.units) this.roll(this.view.querySelector(`[data-u="${u}"] > .gy-countdown-num`), String(parts[u]).padStart(u === 'd' ? 1 : 2, '0'));
    const say = this.units.filter((u) => u !== 's' && parts[u]).map((u) => parts[u] + NAME[u]).join(' ') || '1분 미만', t = this.$('[role="timer"]');
    if (t.textContent !== say + ' 남음') t.textContent = say + ' 남음';
  }
  roll(box, text) {
    if (box.children.length !== text.length) { box.replaceChildren(...[...text].map((c) => G.h('span', { class: 'gy-countdown-digit' }, G.h('span', null, c)))); return; }
    [...text].forEach((c, i) => {
      const cell = box.children[i], old = cell.lastElementChild; if (old.textContent === c) return;
      const now = G.h('span', null, c);
      if (G.reduced) { cell.replaceChildren(now); return; }
      const o = { duration: 460, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)' };
      cell.replaceChildren(old, now);
      old.animate({ translate: ['0 0', '0 -100%'] }, o); now.animate({ translate: ['0 100%', '0 0'] }, o).finished.then(() => old.remove(), () => {});
    });
  }
});
