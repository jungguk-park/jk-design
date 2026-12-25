import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { geoArea, geoCentroid, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import atlas from 'world-atlas/countries-110m.json';
import { cols, enter, ground, num, place, ramp, size } from '../_kit.js';
import { params } from './item.json';
/* ISO numeric -> alpha-2; the browser supplies the Korean names */
const ISO = Object.fromEntries('242FJ834TZ732EH124CA840US398KZ860UZ598PG360ID032AR152CL180CD706SO404KE729SD148TD332HT214DO643RU044BS238FK578NO304GL260TF626TL710ZA426LS484MX858UY076BR068BO604PE170CO591PA188CR558NI340HN222SV320GT084BZ862VE328GY740SR250FR218EC630PR388JM192CU716ZW072BW516NA686SN466ML478MR204BJ562NE566NG120CM768TG288GH384CI324GN624GW430LR694SL854BF140CF178CG266GA226GQ894ZM454MW508MZ748SZ024AO108BI376IL422LB450MG275PS270GM788TN012DZ400JO784AE634QA414KW368IQ512OM548VU116KH764TH418LA104MM704VN408KP410KR496MN356IN050BD064BT524NP586PK004AF762TJ417KG795TM364IR760SY051AM752SE112BY804UA616PL040AT348HU498MD642RO440LT428LV233EE276DE100BG300GR792TR008AL191HR756CH442LU056BE528NL620PT724ES372IE540NC090SB554NZ036AU144LK156CN158TW380IT208DK826GB352IS031AZ268GE608PH458MY096BN705SI246FI703SK203CZ232ER392JP600PY887YE682SA196CY504MA818EG434LY231ET262DJ800UG646RW070BA807MK688RS499ME780TT728SS'.match(/\d{3}[A-Z]{2}/g).map((t) => [t.slice(0, 3), t.slice(3)]));
const ALIAS = { 한국: 'KR', 남한: 'KR', 터키: 'TR', 체코: 'CZ', 호주: 'AU', UAE: 'AE', 아랍에미리트: 'AE', 미합중국: 'US', 사우디: 'SA', 남아공: 'ZA', 인도네시아: 'ID' }, NAMES = new Intl.DisplayNames(['ko'], { type: 'region' }), flat = (t) => String(t).replace(/[\s·]/g, '');
const REGION = { asia: [62, -10, 150, 54], europe: [-12, 35, 42, 70], northamerica: [-165, 10, -55, 72], southamerica: [-84, -55, -34, 13], africa: [-19, -35, 52, 37], oceania: [110, -48, 180, 0] };
let shapes, border;
G.chart('world-map', {
  params, height: 300,
  render(c) {
    ground(c);
    shapes ||= feature(atlas, atlas.objects.countries).features.filter((f) => f.id !== '010').map((f) => { const a2 = ISO[f.id], name = a2 ? NAMES.of(a2) : f.properties.name; return Object.assign(f, { a2, name, key: [a2, flat(name), flat(f.properties.name)] }); }); border ||= mesh(atlas, atlas.objects.countries, (a, b) => a !== b);
    const { x, y } = cols(c), P = c.params, find = (t) => { const q = ALIAS[t] || flat(t); return shapes.find((f) => f.key.includes(q)); }, val = new Map(), row = []; c.data.forEach((d) => { const f = find(d[x]), v = num(d[y[0]]); if (f && v != null) { val.set(f, v); row.push({ f, v, name: String(d[x]) }); } else if (!f) console.warn(`world-map: "${d[x]}" 나라를 찾지 못했습니다`); });
    const reg = REGION[P.region], W = c.W, H = Math.round(reg ? Math.min(W * (c.narrow ? 0.95 : 0.6), 560) : W * 0.49); size(c, W, H); c.svg.style.overflow = 'hidden';
    const pr = geoNaturalEarth1().rotate([reg ? -(reg[0] + reg[2]) / 2 : -P.center, 0]), box = reg ? { type: 'MultiPoint', coordinates: d3.range(9).flatMap((i) => [[reg[0] + (reg[2] - reg[0]) * i / 8, reg[1]], [reg[0] + (reg[2] - reg[0]) * i / 8, reg[3]], [reg[0], reg[1] + (reg[3] - reg[1]) * i / 8], [reg[2], reg[1] + (reg[3] - reg[1]) * i / 8]]) } : { type: 'FeatureCollection', features: shapes }; pr.fitExtent([[2, 2], [W - 2, H - 2]], box); const path = geoPath(pr).digits(1);
    const vs = row.map((r) => r.v), hi = d3.max(vs), lo = Math.min(0, d3.min(vs)), bub = P.mode === 'bubble', sc = { linear: d3.scaleLinear, sqrt: d3.scaleSqrt }[P.scale]([lo, hi], [0.08, 1]), land = 'color-mix(in oklab, var(--gy-text) 11%, var(--ground))', col = (f) => (!bub && val.has(f) ? c.seq(sc(val.get(f))) : land);
    if (!bub) ramp(c, c.val(lo), c.val(hi));
    const base = s('g'); c.svg.append(base); shapes.forEach((f) => { const d = path(f); if (!d) return; const p = s('path', { d, fill: col(f) }); base.append(p); if (!bub && val.has(f)) { p.style.cssText = 'stroke-linejoin:round'; c.inspect(p, () => [f.name, [{ color: col(f), label: y[0], value: val.get(f) }]]); c.fade(p, 100 + (sc(val.get(f))) * 500); } });
    base.append(s('path', { d: path(border), fill: 'none', stroke: 'var(--ground)', 'stroke-width': c.narrow ? 0.5 : 0.9, 'stroke-linejoin': 'round', 'pointer-events': 'none' }));
    /* the largest polygon decides where a label or bubble goes (France is not in Guiana) */
    const at = (f) => pr(geoCentroid(f.geometry.type === 'MultiPolygon' ? { type: 'Polygon', coordinates: d3.greatest(f.geometry.coordinates, (q) => geoArea({ type: 'Polygon', coordinates: q })) } : f)), R = d3.scaleSqrt([0, d3.max(vs, Math.abs) || 1], [0, c.narrow ? 20 : 34]);
    const pts = row.map((r) => { const [px, py] = at(r.f); return { ...r, x: px, y: py, r: bub ? Math.max(3, R(Math.abs(r.v))) : 3 }; }).filter((p) => p.x > 0 && p.x < W && p.y > 0 && p.y < H).sort((a, b) => b.v - a.v);
    if (bub) pts.forEach((p, i) => { const k = s('circle', { cx: p.x, cy: p.y, r: p.r, fill: c.color(0), 'fill-opacity': 0.62, stroke: c.color(0), 'stroke-width': 1.5 }), g = s('g', {}, k, s('circle', { cx: p.x, cy: p.y, r: Math.max(12, p.r), fill: 'transparent' })); c.inspect(g, () => [p.f.name, [{ color: c.color(0), label: y[0], value: p.v }]]); c.svg.append(g); enter(c, 700 + i * 40, (t) => k.setAttribute('r', p.r * t)); });
    place(c, pts.map((p, i) => ({ ...p, text: i < (c.narrow ? Math.min(4, P.labels) : P.labels) ? `${p.name} ${c.fmt(p.v)}` : '' })), [0, 0, W, H]).forEach((q) => { const t = c.text(q.x, q.y, q.p.text, { 'text-anchor': q.an, class: 'gy-ax is-strong gy-ch-halo', 'pointer-events': 'none' }); if (!bub) c.svg.append(s('circle', { cx: q.p.x, cy: q.p.y, r: 2.5, fill: 'var(--gy-text)', class: 'gy-ch-ring', style: 'stroke-width:1.5', 'pointer-events': 'none' })); c.svg.append(t); c.fade(t, 700); });
  },
});
