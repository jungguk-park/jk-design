import G from '@gyeol/core';
G.element('gy-tab-bar', class extends G.Element {
  setup() {
    this.nav = this.$('nav') || this;
    this.pill ||= G.h('i', { class: 'gy-tab-bar-pill', 'aria-hidden': 'true' });
    this.nav.append(this.pill);
    this.pill.style.setProperty('--_n', this.tabs.length);
    this.pill.style.setProperty('--_i', this.index);
    this.pill.hidden = this.index < 0;
    this.on(this.pill, 'animationend', () => this.pill.classList.remove('is-moving'));
    this.on(this, 'click', (e) => { const t = e.target.closest('a, button'); if (t && this.tabs.includes(t) && !e.metaKey && !e.ctrlKey) this.select(this.tabs.indexOf(t)); });
  }
  get tabs() { return [...this.nav.querySelectorAll('a, button')]; }
  get index() { return this.tabs.findIndex((t) => t.getAttribute('aria-current') === 'page'); }
  select(i) {
    const t = this.tabs[i]; if (!t) return;
    const again = i === this.index;
    if (!this.emit('gy-change', { index: i, value: t.dataset.value || t.getAttribute('href'), again }) || again) return;
    this.tabs.forEach((x) => x.removeAttribute('aria-current'));
    t.setAttribute('aria-current', 'page');
    this.pill.hidden = false;
    this.pill.style.setProperty('--_i', i);
    this.pill.classList.add('is-moving');
  }
});
