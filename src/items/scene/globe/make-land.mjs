/* Run by hand when the dot count changes: node src/items/scene/globe/make-land.mjs
   Tests N Fibonacci points against world-atlas land-110m and stores one bit per point (about 2 KB). */
import fs from 'node:fs'; import { geoContains } from 'd3-geo'; import { feature } from 'topojson-client';
const t = JSON.parse(fs.readFileSync(new URL('../../../../node_modules/world-atlas/land-110m.json', import.meta.url))), land = feature(t, t.objects.land);
const N = 16000, bits = new Uint8Array(N / 8), GA = Math.PI * (3 - Math.sqrt(5)); let on = 0;
for (let i = 0; i < N; i++) { const lat = Math.asin(1 - 2 * (i + 0.5) / N) * 180 / Math.PI, lng = ((i * GA * 180 / Math.PI) % 360 + 540) % 360 - 180; if (lat > -62 && geoContains(land, [lng, lat])) { bits[i >> 3] |= 1 << (i & 7); on++; } }
fs.writeFileSync(new URL('land.js', import.meta.url), `/* made by make-land.mjs from Natural Earth land 110m (public domain): ${on} of ${N} points are land */\nexport const N = ${N};\nexport const LAND = '${Buffer.from(bits).toString('base64')}';\n`);
console.log(on);
