/* Nested {name, children, value} or flat rows (name, parent, value) -> d3 hierarchy */
import { hierarchy } from 'd3-hierarchy';
import { attr, num } from './_kit.js';
export const tree = (c, solo) => {
  let d = c.data;
  if (Array.isArray(d)) {
    const k = [...new Set(d.flatMap(Object.keys))], nk = attr(c, 'name', k[0]), pk = attr(c, 'parent', k[1]), vk = attr(c, 'value') || k.find((q) => d.some((r) => typeof r[q] === 'number')), at = new Map(), tops = [];
    d.forEach((r) => at.set(String(r[nk]), { name: String(r[nk]), value: num(r[vk]), row: r, children: [] }));
    d.forEach((r) => { const me = at.get(String(r[nk])), up = at.get(String(r[pk] ?? '')); (up && up !== me ? up.children : tops).push(me); });
    d = tops.length === 1 ? tops[0] : { name: attr(c, 'root', '전체'), children: tops };
  }
  /* a lone item is still one part of a whole */
  if (!solo && !(d.children && d.children.length)) d = { name: attr(c, 'root', '전체'), children: [d] };
  const kids = (n) => (n.children && n.children.length ? n.children : null);
  return hierarchy(d, kids).sum((n) => (kids(n) ? 0 : Math.max(0, n.value || 0)));
};
/* walk down by names, stopping where the path no longer exists */
export const walk = (root, path) => { let n = root; for (const p of path || []) { const k = (n.children || []).find((x) => x.data.name === p); if (!k) break; n = k; } return n; };
export const pathOf = (n) => n.ancestors().reverse().map((x) => x.data.name);
/* index of the top-level branch, so a branch keeps its colour while zooming */
export const branch = (root, n) => { const p = n.ancestors().reverse(); return p.length > 1 ? root.children.indexOf(p[1]) : 0; };
