import type { Kit, Scene } from './types';
const TAU = Math.PI * 2, { sin, cos, min, max, PI, abs, sqrt, atan2, hypot } = Math;
const stars = (k: Kit, n = 70) => { k.s.stars ??= Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random() * 1.2 + 0.3]); for (const [x, y, r] of k.s.stars) { k.c.globalAlpha = 0.25 + 0.4 * (r / 1.5); k.dot(x * k.w, y * k.h, r, k.C.ink); } k.c.globalAlpha = 1; };
/** A ball lit from one side. a: direction the light comes from. */
const lit = (k: Kit, x: number, y: number, r: number, day: string, night: string, a: number) => { const { c } = k; k.dot(x, y, r, night); c.beginPath(); c.arc(x, y, r, a - PI / 2, a + PI / 2); c.closePath(); c.fillStyle = day; c.fill(); };

/** Newton's cannon. Real gravity, units chosen so speed 1 is a circular orbit. */
const cannon: Scene = {
  slider: { min: 0.6, max: 1.5, start: 0.8, step: 0.01, label: 'Launch speed', show: (v) => `${(v * 7.9).toFixed(1)} km/s` },
  draw(k) {
    const { c, w, h, C, v, s } = k; stars(k); const R = min(w, h) * 0.2, cx = w / 2, cy = h / 2 + R * 0.2, S = R; k.dot(cx, cy, R, C.alt); k.text('Earth', cx, cy, { size: 14, color: C.bg });
    if (s.v !== v || s.wait > 1.3) { s.v = v; s.x = 0; s.y = -1.12; s.vx = v / sqrt(1.12); s.vy = 0; s.trail = []; s.end = ''; s.wait = 0; s.a = 0; }
    k.path([[cx - 7, cy - R], [cx, cy - R * 1.12], [cx + 7, cy - R]], C.ink, 3);
    if (!s.end) for (let i = 0; i < 12; i++) { const q = 0.0035, d = hypot(s.x, s.y) ** 3; s.vx -= (s.x / d) * q; s.vy -= (s.y / d) * q; const a0 = atan2(s.y, s.x); s.x += s.vx * q; s.y += s.vy * q; let da = atan2(s.y, s.x) - a0; if (da > PI) da -= TAU; if (da < -PI) da += TAU; s.a += da; const r = hypot(s.x, s.y); if (r < 1) { s.end = 'It falls back down'; break; } if (r > 6) { s.end = v >= 1.414 ? 'It escapes and never comes back' : 'It goes a very long way out, then comes back'; break; } }
    else s.wait += k.dt;
    s.trail.push([cx + s.x * S, cy + s.y * S]); if (s.trail.length > 700) s.trail.shift(); k.path(s.trail, C.pop, 2.5); const [x, y] = s.trail.at(-1); k.dot(x, y, 6, C.ink); c.globalAlpha = 1;
    s.say = s.end || (abs(s.a) > TAU ? 'It keeps missing the ground. That’s an orbit.' : 'Falling…');
  }, live: (s) => s.say ?? '',
};
/** South of the equator the Moon is seen the other way up. */
const SOUTH = /Auckland|Chatham|Australia|Antarctica|Johannesburg|Harare|Sao_Paulo|Buenos_Aires|Santiago|Montevideo|Lima|Fiji/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);
const phases: Scene = {
  slider: { min: 0, max: 29.5, start: 6, step: 0.1, label: 'Day of the month', show: (v) => String(Math.floor(v) + 1) },
  draw(k) {
    const { c, w, h, C, v } = k, a = (v / 29.53) * TAU, r = min(w * 0.3, h * 0.25), cx = w / 2, cy = r + 12; stars(k);
    c.save(); if (SOUTH) { c.translate(cx, cy); c.rotate(PI); c.translate(-cx, -cy); } k.dot(cx, cy, r, C.soft); c.fillStyle = C.ink; c.beginPath(); // the lit part: half a disc plus or minus an ellipse
    const wax = a < PI, f = cos(a); c.arc(cx, cy, r, -PI / 2, PI / 2, !wax); c.ellipse(cx, cy, r * abs(f), r, 0, PI / 2, -PI / 2, wax ? f > 0 : f < 0); c.fill();
    for (const [x, y, q] of [[-0.3, -0.35, 0.2], [0.25, 0.2, 0.26], [0.35, -0.4, 0.1], [-0.35, 0.35, 0.13]]) { c.globalAlpha = 0.1; k.dot(cx + x * r, cy + y * r, q * r, C.bg); } c.globalAlpha = 1; c.restore();
    const oy = h - min(h * 0.2, 80), or = min(w * 0.2, h * 0.17); k.line(10, oy, 10, oy, C.pop, 26); k.text('Sun', 36, oy, { size: 13, align: 'left' }); for (const d of [-26, 0, 26]) k.line(70, oy + d, w / 2 - or - 22, oy + d, C.pop, 1.5, [2, 7]);
    c.beginPath(); c.arc(w / 2, oy, or, 0, TAU); c.strokeStyle = C.soft; c.lineWidth = 1.5; c.stroke(); lit(k, w / 2, oy, 11, C.alt, C.soft, PI); const mx = w / 2 - cos(a) * or, my = oy + sin(a) * or; lit(k, mx, my, 7, C.ink, C.soft, PI); k.line(w / 2, oy, mx, my, C.ink, 1, [3, 4]);
  }, live: (_, v) => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.floor(((v / 29.53) * 8 + 0.5) % 8)],
};
const seasons: Scene = {
  slider: { min: 0, max: 365, start: 172, step: 1, label: 'Day of the year', show: (v) => new Date(2025, 0, 1 + v).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }) },
  draw(k) {
    const { c, w, h, C, v } = k; stars(k); const r = min(w * 0.26, h * 0.33), cx = w * 0.6, cy = h / 2, tilt = (23.44 * PI) / 180, d = tilt * cos(((v - 172) / 365.25) * TAU); // how far the north pole leans to the Sun, on the left
    c.fillStyle = C.pop; c.beginPath(); c.arc(-r * 0.7, cy, r * 1.35, 0, TAU); c.fill(); for (let y = -2; y <= 2; y++) k.line(r * 0.85, cy + y * r * 0.42, cx - sqrt(max(0, 1 - (y * 0.42) ** 2)) * r - 8, cy + y * r * 0.42, C.pop, 1.5, [3, 7]);
    lit(k, cx, cy, r, C.alt, C.soft, PI); c.save(); c.translate(cx, cy); c.rotate(-d); k.line(0, -r * 1.25, 0, r * 1.25, C.ink, 2.5); k.line(-r, 0, r, 0, C.ink, 1.5); for (const l of [23.44, -23.44]) { const y = -sin((l * PI) / 180) * r, x = cos((l * PI) / 180) * r; k.line(-x, y, x, y, C.ink, 1, [3, 5]); } c.restore(); k.text('N', cx - sin(d) * r * 1.38, cy - cos(d) * r * 1.38, { size: 15 });
  }, live: (_, v) => { const s = cos(((v - 172) / 365.25) * TAU); return s > 0.75 ? 'Northern summer, southern winter' : s < -0.75 ? 'Southern summer, northern winter' : s > 0.25 ? 'The north is getting more sun' : s < -0.25 ? 'The south is getting more sun' : 'Both halves get about the same amount of sun'; },
};
const transit: Scene = {
  slider: { min: 0.05, max: 0.4, start: 0.15, step: 0.01, label: 'Size of planet', show: (v) => `${Math.round(v * 100)}% as wide as its star` },
  draw(k) {
    const { w, h, C, v, t } = k; stars(k); const R = min(w * 0.22, h * 0.24), cy = h * 0.3, x = ((t * 0.22) % 1) * 2 - 0.5, px = x * w, dim = (X: number) => { const d = abs(X * w - w / 2) / R; return d >= 1 + v ? 0 : d <= 1 - v ? v * v : v * v * ((1 + v - d) / (2 * v)); };
    k.dot(w / 2, cy, R, C.pop); k.dot(px, cy + R * 0.15, v * R, C.bg); const y0 = h * 0.68, y1 = h * 0.92; k.text('Brightness', 4, y0 - 20, { size: 13, align: 'left' }); k.line(0, y1 + 8, w, y1 + 8, C.soft, 1.5); const pts = []; for (let i = 0; i <= 100; i++) { const X = i / 100; if (X > x) break; pts.push([X * w, y0 + (dim(X) / 0.16) * (y1 - y0)]); } k.path(pts, C.ink, 3); if (pts.length) k.dot(...(pts.at(-1) as [number, number]), 5, C.alt);
  }, live: (_, v) => `The star dims by ${(v * v * 100).toFixed(1)}%`,
};
const lens: Scene = {
  touch: 'Drag the black hole across the stars',
  draw(k) { // point-mass lens: each star appears at two places, set by the lens equation
    const { c, w, h, C, s, p, t } = k; s.f ??= Array.from({ length: 240 }, () => [Math.random() * 1.4 - 0.2, Math.random() * 1.4 - 0.2, Math.random() * 1.5 + 0.5, Math.random()]); if (p.down) { s.x = p.x; s.y = p.y; s.held = 1; } const x = s.held ? s.x : w / 2 + cos(t * 0.5) * w * 0.25, y = s.held ? s.y : h / 2 + sin(t * 0.8) * h * 0.15, E = min(w, h) * 0.2;
    for (const [a, b, r, q] of s.f) { const dx = a * w - x, dy = b * h - y, d = hypot(dx, dy) || 1, col = q > 0.8 ? C.pop : q > 0.6 ? C.alt : C.ink; for (const g of [1, -1]) { const m = (d + g * sqrt(d * d + 4 * E * E)) / 2, u = d / E, mag = min(5, (u * u + 2) / (2 * u * sqrt(u * u + 4)) + g / 2); if (mag < 0.05) continue; const X = x + (dx / d) * m, Y = y + (dy / d) * m; c.save(); c.translate(X, Y); c.rotate(atan2(dy, dx)); c.scale(1, min(7, max(1, abs(m) / max(d, 6)))); c.globalAlpha = min(1, 0.35 + mag * 0.3); k.dot(0, 0, r, col); c.restore(); } } c.globalAlpha = 1; k.dot(x, y, E * 0.5, '#000');
  },
};
const lightlag: Scene = {
  draw(k) { // true distances and true speed, Earth to Moon
    const { w, h, C, t } = k; stars(k); const y = h * 0.5, x0 = 34, x1 = w - 22, L = x1 - x0, T = 1.282, f = (t % (2 * T + 1)) / T, r = (L * 6371) / 384400; k.dot(x0, y, max(3, r), C.alt); k.dot(x1, y, max(1.5, r * 0.273), C.ink); k.text('Earth', x0, y + 26, { size: 14 }); k.text('Moon', x1 - 4, y + 26, { size: 14 }); k.line(x0, y, x1, y, C.soft, 1, [2, 6]);
    if (f < 2) { const g = f < 1 ? f : 2 - f, dir = f < 1 ? -1 : 1, x = x0 + g * L; k.line(x, y, min(x1, max(x0, x + dir * 30)), y, C.pop, 4); k.dot(x, y, 5, C.pop); } k.text(`${min(2 * T, t % (2 * T + 1)).toFixed(1)} s`, w / 2, h * 0.22, { size: 40, weight: 700 });
  },
};
const G: [string, number, string][] = [['Moon', 1.62, 'a slow float'], ['Mars', 3.71, 'over twice as high'], ['Venus', 8.87, 'nearly normal'], ['Earth', 9.81, 'home'], ['Saturn', 10.44, 'about the same'], ['Neptune', 11.15, 'a bit lower'], ['Jupiter', 24.79, 'barely off the ground']];
const jump: Scene = {
  slider: { min: 0, max: 6, start: 0, step: 1, label: 'You are on', show: (v) => G[v][0] },
  draw(k) {
    const { w, h, C, v, t } = k; stars(k); const g = G[v][1], u = 2.8, T = (2 * u) / g, q = t % (T + 0.5), H = q < T ? u * q - (g * q * q) / 2 : 0, floor = h - 26, m = (floor - 62) / 2.6, y = floor - H * m, x = w / 2; k.line(0, floor, w, floor, C.pop, 4); for (let i = 0; i <= 2; i++) { k.line(0, floor - i * m, 14, floor - i * m, C.soft, 2); k.text(i ? `${i} m` : '', 20, floor - i * m, { size: 12, align: 'left' }); }
    const top = floor - ((u * u) / (2 * g)) * m; k.line(x - 40, top, x + 40, top, C.alt, 1.5, [4, 5]); k.dot(x, y - 46, 8, C.ink); k.line(x, y - 36, x, y - 17, C.ink, 5); const a = q < T ? 1 : 0; k.line(x, y - 32, x - 12, y - 24 - a * 16, C.ink, 4); k.line(x, y - 32, x + 12, y - 24 - a * 16, C.ink, 4); k.line(x, y - 17, x - 7, y, C.ink, 4); k.line(x, y - 17, x + 7, y, C.ink, 4);
  }, live: (_, v) => `The same jump goes ${((2.8 * 2.8) / (2 * G[v][1])).toFixed(1)} m high and lasts ${((2 * 2.8) / G[v][1]).toFixed(1)} s: ${G[v][2]}`,
};
const kepler: Scene = {
  draw(k) {
    const { c, w, h, C, t } = k; stars(k); const e = 0.6, A = min(w * 0.44, h * 0.55), B = A * sqrt(1 - e * e), cx = w / 2, cy = h / 2, fx = cx + A * e, at = (M: number) => { let E = M; for (let i = 0; i < 8; i++) E -= (E - e * sin(E) - M) / (1 - e * cos(E)); return [cx + A * cos(E), cy + B * sin(E)]; }; const M = (t * 0.7) % TAU, N = 8; c.beginPath(); c.ellipse(cx, cy, A, B, 0, 0, TAU); c.strokeStyle = C.soft; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < N; i++) { const m0 = (i / N) * TAU, m1 = min(((i + 1) / N) * TAU, M); if (m1 <= m0) break; c.beginPath(); c.moveTo(fx, cy); for (let j = 0; j <= 16; j++) c.lineTo(...(at(m0 + ((m1 - m0) * j) / 16) as [number, number])); c.closePath(); c.globalAlpha = 0.55; c.fillStyle = i % 2 ? C.alt : C.soft; c.fill(); c.globalAlpha = 1; } k.dot(fx, cy, 13, C.pop); k.dot(...(at(M) as [number, number]), 7, C.ink);
  },
};
const retro: Scene = {
  draw(k) { // circular orbits at true relative sizes and periods
    const { w, h, C, t, s } = k; stars(k); const cx = w / 2, cy = h * 0.63, R = min(w * 0.38, h * 0.32), a = t * 0.9 - 1.2, E = [cos(a) * R * 0.656, sin(a) * R * 0.656], M = [cos(a / 1.881 - 0.3) * R, sin(a / 1.881 - 0.3) * R]; for (const r of [0.656, 1]) { k.c.beginPath(); k.c.arc(cx, cy, R * r, 0, TAU); k.c.strokeStyle = C.soft; k.c.lineWidth = 1.5; k.c.stroke(); } const g = atan2(M[1] - E[1], M[0] - E[0]); k.line(cx + E[0], cy + E[1], cx + E[0] + cos(g) * w, cy + E[1] + sin(g) * w, C.pop, 1.5, [3, 6]); k.dot(cx, cy, 10, C.pop); k.dot(cx + E[0], cy + E[1], 7, C.alt); k.dot(cx + M[0], cy + M[1], 6, '#ff6a3d'); k.text('Earth', cx + E[0], cy + E[1] + 17, { size: 12 }); k.text('Mars', cx + M[0], cy + M[1] + 16, { size: 12 });
    s.g ??= g; let d = g - s.g; if (d > PI) d -= TAU; if (d < -PI) d += TAU; s.g = g; s.rate = d; s.sky = (s.sky ?? 0) + d; const y = 34; s.tr ??= []; s.tr.push(s.sky); if (s.tr.length > 420) s.tr.shift(); const X = (q: number) => w * 0.82 - (s.sky - q) * w * 0.32; k.text('Where Mars appears among the stars', w / 2, 10, { size: 13 }); for (let i = 1; i < s.tr.length; i++) { const x = X(s.tr[i]); if (x > 0) k.line(X(s.tr[i - 1]), y + 10 - (i - s.tr.length) * -0.02, x, y + 10, s.tr[i] < s.tr[i - 1] ? C.pop : C.soft, 5); } k.dot(X(s.sky), y + 10, 7, '#ff6a3d');
  }, live: (s) => ((s.rate ?? 0) < 0 ? 'Mars looks like it’s going backwards' : 'Mars drifts forwards'),
};
export default { cannon, phases, seasons, transit, lens, lightlag, jump, kepler, retro } as Record<string, Scene>;
