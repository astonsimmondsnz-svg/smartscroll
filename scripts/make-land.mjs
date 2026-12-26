/** Turns the public domain Natural Earth coastline into a small list of outlines: [lon, lat, lon, lat, ...]. Run once. */
import { readFileSync, writeFileSync } from 'node:fs'; import { feature } from 'topojson-client';
const w = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json', 'utf8')), g = feature(w, w.objects.land), out = [];
for (const f of g.features ?? [g]) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) out.push(poly[0].flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
writeFileSync('src/lib/land.json', JSON.stringify(out)); console.log(out.length, 'outlines', JSON.stringify(out).length, 'bytes');
