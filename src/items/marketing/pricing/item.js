import G from '@gyeol/core';
const won = (n) => Math.round(n).toLocaleString('ko-KR');
G.element('gy-pricing', class extends G.Element {
  static observedAttributes = ['period'];
  setup() {
    if (!this.$('.gy-pricing-switch')) {
      const name = G.id(this, 'gy-pricing') + '-period';
      const opt = (v, label, note) => G.h('label', null, G.h('input', { type: 'radio', name, value: v }), G.h('span', null, label, note && G.h('small', null, note)));
      this.$('.gy-pricing-head').append(G.h('fieldset', { class: 'gy-pricing-switch' }, G.h('legend', { class: 'gy-sr' }, '결제 주기'), opt('month', this.str('month-label', '월간')), opt('year', this.str('year-label', '연간'), this.str('year-note'))));
      this.append(this.say = G.h('p', { class: 'gy-sr', role: 'status' }));
    }
    this.say ||= this.$('[role="status"]');
    this.on(this.$('.gy-pricing-switch'), 'change', (e) => {
      this.setAttribute('period', e.target.value);
      this.say.textContent = e.target.nextElementSibling.firstChild.textContent + ' 요금을 보여 줍니다';
      this.emit('gy-change', { period: e.target.value });
    });
    this.show(this.period, false);
    this.off(() => this.tween && this.tween.cancel());
  }
  get period() { return this.str('period') === 'year' ? 'year' : 'month'; }
  attributeChangedCallback() { if (this.hasAttribute('ready')) this.show(this.period, true); }
  show(p, move) {
    this.$(`.gy-pricing-switch [value="${p}"]`).checked = true;
    const nums = [];
    for (const el of this.$$('[data-month][data-year]')) {
      const to = el.dataset[p];
      if (/^\d+$/.test(to)) nums.push([el, +el.textContent.replace(/\D/g, ''), +to]); else el.textContent = to;
    }
    for (const a of this.$$('a[data-month-href][data-year-href]')) a.href = a.dataset[p + 'Href'];
    this.tween && this.tween.cancel();
    if (!move) { for (const [el, , to] of nums) el.textContent = won(to); return; }
    this.tween = G.tween(520, (t) => { for (const [el, from, to] of nums) el.textContent = won(G.lerp(from, to, t)); });
  }
});
