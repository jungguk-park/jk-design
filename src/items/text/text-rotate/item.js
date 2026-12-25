import G from '@gyeol/core';
import { params } from './item.json';
import { token, whileVisible } from '../../motion/_util.js';
import { options } from '../_split.js';
const MOVE = {
  roll: [{ transform: 'translateY(105%)' }, { transform: 'translateY(-105%)' }],
  flip: [{ transform: 'perspective(6em) translateY(48%) rotateX(-88deg)', opacity: 0 }, { transform: 'perspective(6em) translateY(-48%) rotateX(88deg)', opacity: 0 }],
  blur: [{ filter: 'blur(0.22em)', opacity: 0, transform: 'translateY(0.12em)' }, { filter: 'blur(0.22em)', opacity: 0, transform: 'translateY(-0.12em)' }],
};
G.element('gy-text-rotate', class extends G.Element {
  setup() {
    const words = this._words ??= [...this.children].map((c) => c.cloneNode(true)); if (words.length < 2) return;
    const o = options(this, params), slot = G.h('span', { class: 'gy-text-rotate-slot', 'aria-hidden': 'true' }, words);
    this.replaceChildren(G.h('span', { class: 'gy-sr' }, words.map((w) => w.textContent.trim()).join(', ')), slot);
    let now = 0, timer = 0, held = false, live = false, left = o.rounds ? o.rounds * words.length : Infinity;
    words.forEach((w, i) => w.classList.toggle('is-on', !i));
    const width = () => { slot.style.width = words[now].offsetWidth + 'px'; };
    const next = () => {
      const a = words[now], b = words[(now = (now + 1) % words.length)]; left--;
      const [from, to] = MOVE[o.effect], rest = { transform: 'none', opacity: 1, filter: 'blur(0px)' }, t = { duration: 640, easing: token(this, 'ease') };
      const pickd = (k) => Object.fromEntries(Object.keys(k).map((n) => [n, rest[n]]));
      a.classList.add('is-off'); a.classList.remove('is-on'); b.classList.add('is-on'); b.classList.remove('is-off'); width();
      a.animate([pickd(to), to], { ...t, easing: token(this, 'ease-inout'), duration: 460 }).finished.finally(() => a.classList.remove('is-off')); b.animate([from, ...('opacity' in from ? [{ opacity: 1, offset: 0.3 }] : []), pickd(from)], { ...t, delay: 90, fill: 'backwards' });
    };
    const plan = () => { clearTimeout(timer); if (live && !held && left > 0) timer = setTimeout(() => { next(); plan(); }, o.interval); };
    this.on(this, 'pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; plan(); } }).on(this, 'pointerleave', () => { held = false; plan(); });
    const ro = new ResizeObserver(width); words.forEach((w) => ro.observe(w)); this.off(() => ro.disconnect());
    this.off(whileVisible(this, () => { live = true; plan(); }, () => { live = false; plan(); })); this.off(() => clearTimeout(timer));
  }
});
