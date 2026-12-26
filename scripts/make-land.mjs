/** Turns the public domain Natural Earth coastline into a small list of outlines: [lon, lat, lon, lat, ...]. Run once. */
import { readFileSync, writeFileSync } from 'node:fs'; import { feature } from 'topojson-client';
const w = JSON.parse(readFileSync('node_modules/world-atlas/land-110m.json', 'utf8')), g = feature(w, w.objects.land), out = [];
for (const f of g.features ?? [g]) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
  // Land that crosses the date line is kept in one piece and drawn on both edges, or it would leave lines across the map.
  let off = 0, last = null, crossed = false; const south = poly[0].every(([, y]) => y < -59), r = poly[0].map(([x, y]) => { if (last !== null && Math.abs(x - last) > 180 && !south) { off += x < last ? 360 : -360; crossed = true; } last = x; return [x + off, y]; });
  const flat = (d) => r.flatMap(([x, y]) => [Math.round((x + d) * 10) / 10, Math.round(y * 10) / 10]); out.push(flat(0)); if (crossed) out.push(flat(r[0][0] + off > 0 || r.some(([x]) => x > 180) ? -360 : 360));
}
writeFileSync('src/lib/land.json', JSON.stringify(out)); console.log(out.length, 'outlines', JSON.stringify(out).length, 'bytes');
