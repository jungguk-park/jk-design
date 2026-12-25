import G from '@gyeol/core';
const ICON = { live: '', stale: 'clock', offline: 'circle-alert' };
const ago = (s) => (s < 60 ? `${s}초` : s < 3600 ? `${Math.floor(s / 60)}분` : s < 86400 ? `${Math.floor(s / 3600)}시간` : `${Math.floor(s / 86400)}일`);
G.element('gy-freshness', class extends G.Element {
  static observedAttributes = ['at', 'every', 'stale', 'offline'];
  setup() {
    this.mark = G.h('i', { 'aria-hidden': 'true' }); this.word = G.h('span'); this.say = G.h('span', { class: 'gy-sr', role: 'status' });
    this.retry = G.h('button', { type: 'button', hidden: true, onclick: () => this.emit('gy-retry') }, '다시 연결');
    this.replaceChildren(this.mark, this.word, this.retry, this.say); this.was = null;
    if (!this.hasAttribute('at')) this.setAttribute('at', Date.now());
    this.on(window, 'online', () => this.draw()); this.on(window, 'offline', () => this.draw());
    /* no ticking while nobody looks; right again the moment the tab returns */
    const run = () => { clearInterval(this.t); if (!document.hidden) { this.t = setInterval(() => this.draw(), 1000); this.draw(); } };
    this.on(document, 'visibilitychange', run); this.off(() => clearInterval(this.t)); run();
  }
  attributeChangedCallback(n, a, b) { if (this._ac && this.word && a !== b) this.draw(n === 'at'); }
  /* call when new data arrived */
  update(at = Date.now()) { this.removeAttribute('offline'); this.setAttribute('at', at instanceof Date ? +at : at); }
  get state() { return this.getAttribute('state'); }
  draw(fresh) {
    const at = this.str('at'), t = /^\d+$/.test(at) ? +at : Date.parse(at), s = Math.max(0, Math.floor((Date.now() - t) / 1000)), every = this.num('every');
    const state = this.bool('offline') || !navigator.onLine ? 'offline' : s >= this.num('stale', every ? Math.max(every * 3, 10) : 60) ? 'stale' : 'live', old = s < 3 ? '방금' : `${ago(s)} 전`;
    this.word.textContent = state === 'live' ? `${old} 갱신` : state === 'stale' ? `갱신이 늦습니다. ${old} 자료` : `연결이 끊겼습니다. ${old} 자료`;
    this.title = new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });
    if (fresh && state === 'live' && !G.reduced) this.mark.animate({ boxShadow: ['0 0 0 0 color-mix(in oklab, var(--gy-success) 55%, transparent)', '0 0 0 0.5rem transparent'] }, { duration: 700, easing: 'ease-out' });
    if (state === this.was) return;
    /* only a change of state is spoken, never the seconds */
    if (this.was) this.say.textContent = state === 'live' ? '다시 갱신되고 있습니다' : this.word.textContent;
    this.was = state; this.setAttribute('state', state); this.mark.innerHTML = ICON[state] && G.svg(ICON[state]); this.retry.hidden = state !== 'offline'; this.emit('gy-state', { state });
  }
});
