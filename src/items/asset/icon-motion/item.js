import G from '@gyeol/core';
/* Each icon is drawn once with named parts; item.css moves the parts between the two states.
   d() marks a stroke that is drawn or erased (pathLength 1). */
const p = (d, c = '', x = '') => `<path d="${d}"${c ? ` class="${c}"` : ''}${x}/>`;
const d = (s, c) => p(s, c, ' pathLength="1"');
const g = (c, ...k) => `<g class="${c}">${k.join('')}</g>`;
const c = (x, y, r, k = '') => `<circle cx="${x}" cy="${y}" r="${r}"${k ? ` class="${k}"` : ''}/>`;
const ICONS = {
  menu: p('M4 7H20', 'a') + p('M4 12H20', 'b') + p('M4 17H20', 'c'),
  plus: p('M12 5V19', 'a') + p('M5 12H19', 'b'),
  play: p('M7 5L12.5 8.5V15.5L7 19Z', 'a f') + p('M12.5 8.5L18 12V12L12.5 15.5Z', 'b f'),
  chevron: p('M6 9L12 15L18 9', 'a'),
  arrow: g('a', d('M5 12H19', 'b'), p('M13 6L19 12L13 18')),
  check: c(12, 12, 9, 'ring') + d('M7.5 12.5L10.8 15.7L16.7 8.8', 'dr'),
  heart: p('M12 20C6.5 16 3.5 12.8 3.5 9.2A4.7 4.7 0 0 1 12 6.6A4.7 4.7 0 0 1 20.5 9.2C20.5 12.8 17.5 16 12 20Z', 'a f') + g('spark', p('M12 1V2.5'), p('M21.5 4L20.5 5'), p('M2.5 4L3.5 5'), p('M23 13H21.8'), p('M1 13H2.2')),
  star: p('M12 3.5L14.6 8.9L20.5 9.7L16.2 13.8L17.3 19.7L12 16.8L6.7 19.7L7.8 13.8L3.5 9.7L9.4 8.9Z', 'a f') + g('spark', p('M12 .8V.9'), p('M22.5 7V7.1'), p('M1.5 7V7.1'), p('M19.5 22V22.1'), p('M4.5 22V22.1')),
  bookmark: p('M6 4H18V20L12 15.5L6 20Z', 'a f'),
  bell: g('a', p('M6 16V10.5A6 6 0 0 1 18 10.5V16L19.5 18H4.5Z')) + p('M10 20.8Q12 22 14 20.8', 'b') + c(18, 6, 2.6, 'dot f0'),
  download: g('a', p('M12 4V14'), p('M8 10.5L12 14.5L16 10.5')) + d('M8.5 9.5L11.3 12.3L16 6.5', 'dr') + p('M4 16V19A1.5 1.5 0 0 0 5.5 20.5H18.5A1.5 1.5 0 0 0 20 19V16'),
  upload: g('a', p('M12 14.5V4.5'), p('M8 8L12 4L16 8')) + d('M8.5 9.5L11.3 12.3L16 6.5', 'dr') + p('M4 16V19A1.5 1.5 0 0 0 5.5 20.5H18.5A1.5 1.5 0 0 0 20 19V16'),
  theme: `<mask id="ID"><rect width="24" height="24" fill="#fff"/><circle cx="17" cy="7" r="6.5" class="bite" fill="#000" stroke="none"/></mask>` + `<g mask="url(#ID)"><circle cx="12" cy="12" r="5" class="disc f0"/></g>` + g('rays', ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = Math.cos(i * Math.PI / 4), y = Math.sin(i * Math.PI / 4), f = (r) => `${(12 + x * r).toFixed(2)} ${(12 + y * r).toFixed(2)}`; return p(`M${f(8)}L${f(9.6)}`); })),
  loading: d('M12 3A9 9 0 1 1 11.99 3', 'arc') + d('M7.5 12.5L10.8 15.7L16.7 8.8', 'dr'),
  search: g('a', c(10.5, 10.5, 6.5), p('M15.5 15.5L20.5 20.5')) + g('x', p('M6 6L18 18'), p('M18 6L6 18')),
  lock: p('M8 11V7.5A4 4 0 0 1 16 7.5V11', 'a') + p('M5.5 11H18.5V20H5.5Z', 'b') + p('M12 14.5V16.5'),
  eye: g('a', p('M2.5 12Q7 5.5 12 5.5T21.5 12Q17 18.5 12 18.5T2.5 12Z'), c(12, 12, 3)) + d('M4 4L20 20', 'dr'),
  volume: p('M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5Z') + d('M15 9.5Q16.5 12 15 14.5', 'w1') + d('M17.8 7Q20.8 12 17.8 17', 'w2') + d('M15.5 9.5L20.5 14.5', 'x1') + d('M20.5 9.5L15.5 14.5', 'x2'),
  copy: p('M9 9H19.5V19.5H9Z', 'a') + p('M5.5 15H4.5V4.5H15V5.5', 'b') + d('M11.5 14.3L13.5 16.3L17 12', 'dr'),
  trash: g('lid', p('M4 6.5H20'), p('M9 6.5V4H15V6.5')) + p('M6 6.5L7 20H17L18 6.5') + g('in', p('M10 10.5V16.5'), p('M14 10.5V16.5')),
  refresh: g('a', p('M19.5 12A7.5 7.5 0 1 1 17 6.4'), p('M17.5 2.5V6.8H13.2')),
  send: g('a', p('M20.5 3.5L3.5 10L10.5 13.5L14 20.5Z'), p('M20.5 3.5L10.5 13.5')),
  mail: p('M3.5 9V19H20.5V9', 'b') + p('M3.5 9L12 14.5L20.5 9', 'flap') + g('sheet', p('M7 11.2V4H17V11.2'), p('M10 7.5H14')),
  expand: p('M14.5 4H20V9.5', 'a') + p('M9.5 20H4V14.5', 'b') + p('M20 4L14 10', 'a') + p('M4 20L10 14', 'b'),
  filter: p('M4 7H20') + p('M4 12H20') + p('M4 17H20') + c(9, 7, 2.2, 'k1 bg') + c(15, 12, 2.2, 'k2 bg') + c(8, 17, 2.2, 'k3 bg'),
  clock: c(12, 12, 9) + p('M12 12V8', 'hh') + p('M12 12V6.5', 'mm'),
  mic: p('M12 3.5A2.8 2.8 0 0 1 14.8 6.3V11A2.8 2.8 0 0 1 9.2 11V6.3A2.8 2.8 0 0 1 12 3.5Z', 'cap f') + p('M5.5 11.5A6.5 6.5 0 0 0 18.5 11.5M12 18V21') + g('waves', p('M3 8.5V13'), p('M21 8.5V13')),
  thumb: g('a', p('M8 11L11.5 4Q14.5 4.2 14 7.2L13.4 10H18Q20.3 10.3 20 12.6L18.8 18Q18.2 20 16 20H8Z', 'f'), p('M4 11H8V20H4Z')),
};
/* icons whose second state is a passing gesture, not a place to stay */
const ONCE = new Set(['bell', 'refresh', 'send', 'clock']);
let uid = 0;
G.element('gy-icon-motion', class extends G.Element {
  static observedAttributes = ['name'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() {
    this.draw();
    const btn = this.closest('button, a, summary, label') || this, on = this.str('trigger', btn === this ? 'none' : 'state');
    /* follow the control: aria-pressed, aria-expanded or a checkbox decide the state */
    if (on === 'state' && btn !== this) {
      const box = btn.querySelector('input[type="checkbox"]'), host = btn.localName === 'summary' ? btn.parentElement : btn;
      const read = () => { const v = box ? box.checked : host.localName === 'details' ? host.open : (btn.getAttribute('aria-pressed') ?? btn.getAttribute('aria-expanded')); const on = v === true || v === 'true'; if (v != null) this.toggleAttribute('active', btn?.dataset.gySfx === 'switch' ? !on : on); /* a sound switch: pressed means sound on, active means muted */ };
      const mo = new MutationObserver(read); mo.observe(host, { attributes: true, attributeFilter: ['aria-pressed', 'aria-expanded', 'open'] }); this.off(() => mo.disconnect());
      if (box) this.on(box, 'change', read);
      read();
      if (ONCE.has(this.str('name'))) this.on(btn, 'click', () => this.play());
    }
    if (on === 'hover') { this.on(btn, 'pointerenter', () => this.once ? this.play() : this.toggleAttribute('active', true)); this.on(btn, 'pointerleave', () => { if (!this.once) this.removeAttribute('active'); }); this.on(btn, 'focus', () => this.play()); }
    if (on === 'loop') { let t; const run = () => { if (this._see) this.play(); t = setTimeout(run, 2600); }; this.off(G.inView(this, (v) => (this._see = v), { both: true })); if (!G.reduced) t = setTimeout(run, 600); this.off(() => clearTimeout(t)); }
  }
  get once() { return ONCE.has(this.str('name')); }
  draw() {
    const n = this.str('name'); if (!ICONS[n]) { console.warn(`Gyeol: unknown gy-icon-motion "${n}"`); return; }
    const body = ICONS[n].replaceAll('ID', 'gy-im-' + ++uid);
    this.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    if (this.hasAttribute('aria-label')) this.setAttribute('role', 'img'); else this.setAttribute('aria-hidden', 'true');
  }
  /* run the gesture once: one-shot icons animate, two-state icons go and come back */
  play() {
    if (G.reduced) return;
    clearTimeout(this._t); this.classList.remove('is-play'); void this.offsetWidth; this.classList.add('is-play');
    if (!this.once) this.toggleAttribute('active', true);
    this._t = setTimeout(() => { this.classList.remove('is-play'); if (!this.once) this.removeAttribute('active'); }, 1300);
  }
  toggle(v) { this.toggleAttribute('active', v); }
  teardown() { clearTimeout(this._t); }
});
