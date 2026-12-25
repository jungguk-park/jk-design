import G from '@gyeol/core';
const VIEW = { saving: ['loader-circle', '저장하는 중'], saved: ['check', '저장됨'], failed: ['circle-alert', '저장하지 못했습니다'] };
G.element('gy-save-state', class extends G.Element {
  static observedAttributes = ['state', 'saved-at'];
  setup() {
    if (!this.view) {
      this.idle = this.textContent.trim(); this.replaceChildren();
      this.view = G.h('span', { class: 'gy-save-view' }); this.status = G.h('span', { class: 'gy-sr', role: 'status' });
      this.retry = G.h('button', { type: 'button', hidden: true, onclick: () => this.emit('gy-retry') }, '다시 시도');
      this.append(this.view, this.retry, this.status);
    }
    const t = setInterval(() => this.tick(), 20000); this.off(() => clearInterval(t));
    this.draw();
  }
  attributeChangedCallback(_, a, b) { if (this.view && this._ac && a !== b) this.draw(); }
  get state() { return this.str('state', 'idle'); }
  set state(s) { this.setAttribute('state', s); }
  draw() {
    const v = VIEW[this.state];
    if (this.state === 'saved') this.at = new Date(/^\d+$/.test(this.str('saved-at')) ? this.num('saved-at') : this.str('saved-at') || Date.now());
    this.word = G.h('span', null, v ? v[1] : this.idle);
    this.view.replaceChildren(...(v ? [G.h('i', { 'aria-hidden': 'true', html: G.svg(v[0]) })] : []), this.word);
    this.view.toggleAttribute('aria-hidden', false); if (v) this.view.setAttribute('aria-hidden', 'true');
    this.status.textContent = v && this.state !== 'saving' ? v[1] : '';
    this.retry.hidden = this.state !== 'failed'; this.tick();
  }
  tick() {
    if (this.state !== 'saved') return;
    const m = Math.floor((Date.now() - this.at) / 60000);
    this.word.textContent = m < 1 ? '방금 저장됨' : m < 60 ? `${m}분 전 저장됨` : `${this.at.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })} 저장됨`;
  }
  async track(work) {
    const id = this.job = {}; this.state = 'saving';
    const wait = new Promise((r) => setTimeout(r, 400)), set = (s) => { if (this.job === id) { this.removeAttribute('saved-at'); this.state = s; } };
    try { const v = await work; await wait; set('saved'); return v; } catch (e) { await wait; set('failed'); throw e; }
  }
});
