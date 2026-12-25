import G from '@gyeol/core';
import { params } from './item.json';
import { whileVisible } from '../../motion/_util.js';
import { options } from '../_split.js';
const NS = 'http://www.w3.org/2000/svg', svg = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const n in a) e.setAttribute(n, a[n]); e.append(...k); return e; };
let uid = 0;
G.element('gy-text-path', class extends G.Element {
  static observedAttributes = ['curve', 'bend', 'spin'];
  setup() { this._text ??= this.textContent.replace(/\s+/g, ' ').trim(); this.draw(); let dead = false; this.off(() => { dead = true; }); document.fonts.ready.then(() => { if (!dead) this.draw(); }); const ro = new ResizeObserver(() => { if (this.clientWidth !== this._w) this.draw(); }); ro.observe(this); this.off(() => ro.disconnect()); }
  attributeChangedCallback() { if (this._ac) this.draw(); }
  teardown() { if (this._loop) this._loop(); this._loop = null; }
  draw() {
    const o = options(this, params), cs = getComputedStyle(this), fs = parseFloat(cs.fontSize), id = this._id ||= 'gy-tp' + uid++, W = this._w = this.clientWidth || 320;
    if (this._loop) { this._loop(); this._loop = null; }
    let d, box, extra = {}, ring = null;
    if (o.curve === 'circle') {
      const r = W / 2 - fs * 1.02, c = W / 2; d = `M${c} ${c + r}A${r} ${r} 0 1 1 ${c} ${c - r}A${r} ${r} 0 1 1 ${c} ${c + r}`; box = [0, 0, W, W];
      extra = { textLength: 2 * Math.PI * r * 0.985, lengthAdjust: 'spacing' };
    } else {
      const h = W * 0.25 * o.bend, pad = fs * 1.15;
      // an arc is a true circle segment, a wave two of them
      const seg = (x0, x1, s) => { const c = (x1 - x0) / 2, R = (c * c + s * s) / (2 * Math.abs(s) || 1e-6); return Math.abs(s) < 1 ? `L${x1} 0` : `A${R} ${R} 0 0 ${s > 0 ? 1 : 0} ${x1} 0`; };
      d = o.curve === 'arc' ? `M0 0${seg(0, W, h)}` : `M0 0${seg(0, W / 2, h * 0.55)}${seg(W / 2, W, -h * 0.55)}`;
      const up = o.curve === 'arc' ? Math.max(0, h) : Math.abs(h * 0.55), down = o.curve === 'arc' ? Math.max(0, -h) : Math.abs(h * 0.55); box = [0, -up - pad, W, up + down + pad + fs * 0.45];
    }
    const tp = svg('textPath', { href: '#' + id, ...(o.curve === 'circle' ? {} : { startOffset: '50%', 'text-anchor': 'middle' }), ...extra }, this._text), text = svg('text', { fill: 'currentColor', ...extra }, tp), s = svg('svg', { viewBox: box.join(' '), 'aria-hidden': 'true' }, svg('path', { id, d, fill: 'none' }), text);
    this.replaceChildren(G.h('span', { class: 'gy-sr' }, this._text), s);
    // too long for its curve: shrink instead of cutting letters off
    if (o.curve !== 'circle') { const len = s.firstChild.getTotalLength(), need = text.getComputedTextLength(); if (need > len * 0.97) text.style.fontSize = (fs * len * 0.97) / need + 'px'; }
    else if (o.spin) {
      const a = s.animate({ rotate: ['0deg', `${Math.sign(o.spin) * 360}deg`] }, { duration: Math.abs(o.spin) * 1000, iterations: Infinity }); a.pause();
      const enter = () => a.pause(), leave = () => { if (!G.reduced) a.play(); }; this.addEventListener('pointerenter', enter); this.addEventListener('pointerleave', leave);
      const off = whileVisible(this, () => a.play(), () => a.pause()); this._loop = () => { off(); a.cancel(); this.removeEventListener('pointerenter', enter); this.removeEventListener('pointerleave', leave); };
    }
  }
});
