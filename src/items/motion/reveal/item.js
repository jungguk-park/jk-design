import G from '@gyeol/core';
import { params } from './item.json';
import { claim, onSeen, paper, token } from '../_util.js';
const SIDE = { bottom: [0, 1], top: [0, -1], left: [-1, 0], right: [1, 0] };
const CLIP = { bottom: '100% 0 0 0', top: '0 0 100% 0', left: '0 100% 0 0', right: '0 0 0 100%' };
const frames = (el, o) => {
  const side = o.from === 'auto' ? (o.variant === 'slide' ? 'left' : 'bottom') : o.from;
  const [x, y] = o.variant === 'slide' ? SIDE[side] : SIDE.bottom;
  let d = o.distance;
  if (x > 0) d = Math.min(d, Math.max(0, document.documentElement.clientWidth - el.getBoundingClientRect().right)); // never widen the page
  const move = { opacity: [0, 1], translate: [`${x * d}px ${y * d}px`, '0px 0px'] };
  return {
    rise: move, slide: move, none: { opacity: [0, 1] },
    scale: { opacity: [0, 1], scale: ['0.93', '1'] },
    blur: { opacity: [0, 1], filter: ['blur(16px)', 'blur(0px)'], translate: [`0px ${d / 2}px`, '0px 0px'] },
    clip: { clipPath: [`inset(${CLIP[side]})`, 'inset(0 0 0 0)'] },
  }[o.variant];
};
G.behavior('reveal', {
  params,
  mount: paper((el, o) => {
    if (claim(el) || G.reduced) return;
    const list = o.stagger ? [...el.children] : [el], clip = o.variant === 'clip', easing = token(el, clip ? 'ease-inout' : 'ease');
    const anims = list.flatMap((c, i) => {
      const t = { duration: o.duration, delay: o.delay + Math.min(i, 14) * o.stagger, easing, fill: 'backwards' };
      const media = clip && (c.matches('img,video') ? null : c.querySelector('img,video'));
      return [c.animate(frames(c, o), t), media && media.animate({ scale: ['1.22', '1'] }, { ...t, duration: o.duration * 1.35, easing: token(el, 'ease') })].filter(Boolean);
    });
    // a clipped element never counts as visible, so clip waits behind opacity instead of its first frame
    const hold = clip ? list.map((c) => c.animate({ opacity: [0, 0] }, { duration: 1, fill: 'both' })) : [];
    const rest = () => { anims.forEach((a) => { if (clip) a.cancel(); else { a.pause(); a.currentTime = 0; } }); hold.forEach((a) => a.play()); };
    rest();
    const off = onSeen(el, (on) => { if (!on) return rest(); hold.forEach((a) => a.cancel()); anims.forEach((a) => a.play()); }, !o.once);
    return () => { off(); [...anims, ...hold].forEach((a) => a.cancel()); };
  }),
});
