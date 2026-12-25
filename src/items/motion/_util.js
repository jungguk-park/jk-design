/* Shared by motion and text items. Bundled into each item; not an item itself. */
import G from '@gyeol/core';

export const token = (el, n) => getComputedStyle(el).getPropertyValue('--gy-' + n).trim();

/* critical.css hides an entrance item until its script is ready, and shows it anyway after 2.5s.
   Returns true when that already happened, so the item must not hide it again. */
export const claim = (el) => {
  const late = el.getAnimations().some((a) => a.animationName === 'gy-show' && a.playState === 'finished');
  el.classList.add('gy-ready');
  return late;
};

/* fires when a meaningful part of el is visible, however tall or low on the page it is */
export const onSeen = (el, cb, both) => {
  const io = new IntersectionObserver((es) => {
    const e = es[es.length - 1], on = e.isIntersecting && (e.intersectionRatio >= 0.15 || e.intersectionRect.height > innerHeight * 0.15);
    if (on || (both && !e.isIntersecting)) cb(on);
    if (on && !both) io.disconnect();
  }, { threshold: [0, 0.002, 0.005, 0.01, 0.02, 0.05, 0.15] });
  io.observe(el);
  return () => io.disconnect();
};

/* paper has neither time nor scroll. While printing an item steps aside, which leaves its finished look.
   again: scroll and loop effects come back afterwards, entrances stay done */
export const paper = (mount, again) => (el, o) => {
  let off = mount(el, o);
  const before = () => { if (off) off(); off = null; }, after = () => { if (again && !off) off = mount(el, o); };
  addEventListener('beforeprint', before); addEventListener('afterprint', after);
  return () => { removeEventListener('beforeprint', before); removeEventListener('afterprint', after); before(); };
};

/* for ranges computed from the page length: builds again when the page or the window changes size */
export const refit = (make) => {
  const size = () => `${innerHeight}/${document.documentElement.scrollHeight}`; let off = make(), was = size();
  const check = () => { const now = size(); if (now !== was) { was = now; off(); off = make(); } }, ro = new ResizeObserver(check);
  ro.observe(document.body); addEventListener('resize', check);
  return () => { ro.disconnect(); removeEventListener('resize', check); off(); };
};

/* position of el in a named view range, unclamped */
const at = {
  cover: (r, h) => (h - r.top) / (h + r.height),
  entry: (r, h) => (h - r.top) / Math.min(h, r.height),
  contain: (r, h) => (r.height > h ? -r.top / (r.height - h) : (h - r.top - r.height) / (h - r.height || 1)),
};
export const progress = (el, [name, a = 0, b = 1], cb) => G.onScroll(() => { const r = el.getBoundingClientRect(); cb(G.clamp((at[name](r, innerHeight) - a) / (b - a)), r); });

/* the largest cover progress el can reach before the page ends */
export const reach = (el) => { const r = el.getBoundingClientRect(), h = innerHeight; return (h - r.top + document.documentElement.scrollHeight - h - scrollY) / (h + r.height); };

/* ties keyframes to scroll: off the main thread with ViewTimeline, otherwise by hand */
export const scrub = (el, frames, range, { subject = el, easing = 'linear' } = {}) => {
  const [name, a = 0, b = 1] = range, tl = window.ViewTimeline && new ViewTimeline({ subject, inset: '0px' }); // auto would shift by the page's scroll-padding
  if (tl && tl.source === document.scrollingElement) {
    const an = el.animate(frames, { timeline: tl, rangeStart: `${name} ${a * 100}%`, rangeEnd: `${name} ${b * 100}%`, fill: 'both', easing });
    return () => an.cancel();
  }
  const an = el.animate(frames, { duration: 1000, fill: 'both', easing }); an.pause();
  const off = progress(subject, range, (p) => { an.currentTime = p * 1000; });
  return () => { off(); an.cancel(); };
};

/* runs a loop only while visible and while motion is allowed */
export const whileVisible = (el, start, stop) => {
  let seen = false, on = false;
  const sync = () => { const want = seen && !G.reduced; if (want !== on) { on = want; want ? start() : stop(); } };
  const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); });
  io.observe(el); document.addEventListener('gy:theme', sync);
  return () => { io.disconnect(); document.removeEventListener('gy:theme', sync); if (on) stop(); };
};
