import type { Scene } from './types';
const { sin, cos, min, max, PI, sqrt, floor, random, hypot, round } = Math, TAU = PI * 2;
const poly = (c: CanvasRenderingContext2D, pts: number[][], col: string) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = col; c.fill(); };
const pythagoras: Scene = {
  slider: { min: 0.15, max: 0.5, start: 0.36, step: 0.01, label: 'Shape of the triangle', show: () => '' }, button: 'Rearrange',
  draw(k) { // the four-triangles proof: same square, same triangles, so the gaps are equal
    const { c, w, h, C, v, s, p, dt } = k, S = min(w - 20, h - 40), x = (w - S) / 2, y = 6, a = S * v, b = S - a, on = p.taps % 2; s.f = min(1, max(0, (s.f ?? 0) + (on ? dt : -dt) * 1.4)); const f = s.f * s.f * (3 - 2 * s.f);
    c.fillStyle = f > 0.5 ? C.alt : C.pop; c.fillRect(x, y, S, S); // each triangle only slides and turns: corner x, corner y, angle, before and after
    for (const [x0, y0, a0, x1, y1, a1] of [[0, 0, 0, 0, 0, 0], [S, 0, 1, a, b, 2], [S, S, 2, S, b, 1], [0, S, -1, a, S, -1]]) { const X = x + x0 + (x1 - x0) * f, Y = y + y0 + (y1 - y0) * f, q = ((a0 + (a1 - a0) * f) * PI) / 2, T = [[X, Y], [X + a * cos(q), Y + a * sin(q)], [X - b * sin(q), Y + b * cos(q)]]; poly(c, T, C.ink); k.path(T, C.bg, 1.5, true); }
    if (f < 0.05) k.text('c²', x + S / 2, y + S / 2, { size: S * 0.13, color: '#fff', weight: 800 }); if (f > 0.95) { k.text('b²', x + a + b / 2, y + b / 2, { size: S * 0.13, color: '#fff', weight: 800 }); k.text('a²', x + a / 2, y + b + a / 2, { size: S * 0.1, color: '#fff', weight: 800 }); } s.on = on; },
  live: (s) => (s.on ? 'The gaps are now a² and b²' : 'The gap in the middle is c², the long side squared'),
};
const galton: Scene = {
  draw(k) { const { w, h, C, s, dt } = k, R = 11, gx = min(w / (R + 2), (h * 0.55) / R), top = 14, bx = w / 2, floorY = h - 4; s.b ??= []; s.n ??= Array(R + 1).fill(0); s.e = (s.e ?? 0) + dt; if (s.e > 0.07 && s.b.length < 60) { s.e = 0; s.b.push({ r: 0, k: 0, f: 0 }); } const tot = s.n.reduce((a: number, b: number) => a + b, 0); if (tot > 420) s.n = s.n.map((q: number) => q * 0.5); for (let r = 0; r < R; r++) for (let i = 0; i <= r; i++) k.dot(bx + (i - r / 2) * gx, top + (r + 1) * gx * 0.82, 3, C.ink); const y0 = top + (R + 1) * gx * 0.82, H = floorY - y0, m = max(40, ...s.n); s.n.forEach((q: number, i: number) => { const L = (q / m) * H * 0.95; k.c.fillStyle = C.alt; k.c.fillRect(bx + (i - R / 2) * gx - gx * 0.42, floorY - L, gx * 0.84, L); }); for (const q of s.b) { q.f += dt * 7; if (q.f >= 1) { q.f = 0; q.r++; q.d = random() < 0.5 ? 0 : 1; q.k += q.d; if (q.r > R) { q.k -= q.d; s.n[q.k]++; q.dead = 1; } } if (q.dead) continue; const px = (r: number, j: number) => bx + (j - r / 2) * gx, x1 = px(q.r, q.k), x0 = q.r ? px(q.r - 1, q.k - (q.d ?? 0)) : bx; k.dot(x0 + (x1 - x0) * q.f, top + (q.r + q.f * q.f) * gx * 0.82 - 5, 4.5, C.pop); } s.b = s.b.filter((q: { dead?: number }) => !q.dead); },
};
const monty: Scene = {
  touch: 'Pick a door',
  draw(k) { const { c, w, h, C, s, p } = k, W = min(100, w / 3.5), H = min(W * 1.65, h * 0.55), g = (w - 3 * W) / 4, y = 8; const go = () => Object.assign(s, { st: 'pick', car: floor(random() * 3), me: -1, open: -1 }); if (!s.st) { go(); s.sw = [0, 0]; s.ke = [0, 0]; s.n = p.taps; } if (p.taps !== s.n) { s.n = p.taps; const i = [0, 1, 2].find((j) => p.x > g + j * (W + g) && p.x < g + j * (W + g) + W && p.y < y + H + 10); if (s.st === 'end') go(); else if (i !== undefined) { if (s.st === 'pick') { s.me = i; const o = [0, 1, 2].filter((j) => j !== i && j !== s.car); s.open = o[floor(random() * o.length)]; s.st = 'choose'; } else if (i !== s.open) { const r = i === s.me ? s.ke : s.sw; r[1]++; s.win = i === s.car; if (s.win) r[0]++; s.me = i; s.st = 'end'; } } }
    for (let i = 0; i < 3; i++) { const x = g + i * (W + g), o = s.st === 'end' || s.open === i; c.fillStyle = o ? C.soft : i === s.me ? C.pop : C.ink; c.beginPath(); c.roundRect(x, y, W, H, [8, 8, 0, 0]); c.fill(); if (o) k.text(i === s.car ? 'CAR' : 'goat', x + W / 2, y + H / 2, { size: i === s.car ? 24 : 18, weight: 800, color: i === s.car ? C.pop : C.ink }); else { k.text(String(i + 1), x + W / 2, y + H / 2, { size: 40, weight: 800, color: '#fff' }); k.dot(x + W - 13, y + H / 2, 4, '#fff'); } if (i === s.me) k.text('yours', x + W / 2, y + H + 16, { size: 14 }); }
    const Y = y + H + 48, row = (t: string, r: number[], j: number) => { const q = r[1] ? r[0] / r[1] : 0; k.text(t, 0, Y + j * 32, { align: 'left', size: 15 }); c.fillStyle = C.soft; c.fillRect(96, Y + j * 32 - 9, w - 176, 18); c.fillStyle = j ? C.ink : C.alt; c.fillRect(96, Y + j * 32 - 9, (w - 176) * q, 18); k.text(`${r[0]} of ${r[1]}`, w, Y + j * 32, { align: 'right', size: 14 }); }; if (Y + 40 < h) { row('Switched', s.sw, 0); row('Stayed', s.ke, 1); } },
  live: (s) => (s.st === 'choose' ? `Door ${s.open + 1} has a goat. Tap your door to stay, or the other to switch.` : s.st === 'end' ? `${s.win ? 'You won the car!' : 'A goat.'} Tap to play again.` : ''),
};
const fourier: Scene = {
  slider: { min: 1, max: 40, start: 3, step: 1, label: 'Circles added', show: (v) => `${v}` },
  draw(k) { const { c, w, h, C, v, t, s } = k, R = min(w * 0.14, h * 0.2), cx = w * 0.24, cy = h / 2; let x = cx, y = cy; for (let i = 0; i < v; i++) { const n = 2 * i + 1, r = (R * 4) / (PI * n); c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = C.alt; c.globalAlpha = 0.45; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1; const a = n * t * 1.6, X = x + cos(a) * r, Y = y + sin(a) * r; k.line(x, y, X, Y, C.ink, 1.5); x = X; y = Y; } s.v !== v && ((s.v = v), (s.g = [])); s.g.unshift(y); const x0 = w * 0.5; if (s.g.length > (w - x0) / 1.1) s.g.pop(); k.line(x, y, x0, y, C.pop, 1, [3, 4]); k.path(s.g.map((q: number, i: number) => [x0 + i * 1.1, q]), C.pop, 3); k.dot(x, y, 5, C.pop); },
};
const ulam: Scene = {
  draw(k) { const { c, w, h, C, s } = k, n = 101, S = min(w, h) / n; if (!s.p) { const N = n * n; s.p = new Uint8Array(N + 1).fill(1); s.p[0] = s.p[1] = 0; for (let i = 2; i * i <= N; i++) if (s.p[i]) for (let j = i * i; j <= N; j += i) s.p[j] = 0; } s.i = min(n * n, (s.i ?? 0) + k.dt * 1600); let x = 0, y = 0, dx = 1, dy = 0, run = 1, left = 1, turn = 0; const cx = w / 2, cy = h / 2; for (let i = 1; i <= s.i; i++) { if (s.p[i]) { c.fillStyle = i % 4 === 1 ? C.pop : C.alt; c.fillRect(cx + x * S, cy + y * S, S * 0.95, S * 0.95); } x += dx; y += dy; if (--left === 0) { [dx, dy] = [dy, -dx]; if (++turn % 2 === 0) run++; left = run; } } },
};
const chaosgame: Scene = {
  button: 'Start again',
  draw(k) { const { c, w, h, C, s, p } = k, S = min(w, h * 1.12) - 12, H = (S * sqrt(3)) / 2, x0 = (w - S) / 2, y0 = (h - H) / 2, V = [[x0 + S / 2, y0], [x0, y0 + H], [x0 + S, y0 + H]]; if (s.n !== p.taps || s.w !== w) { s.n = p.taps; s.w = w; s.d = []; s.x = w / 2; s.y = h / 2; s.r = 6; } s.r = min(160, s.r * 1.015); if (s.d.length < 14000) for (let i = 0; i < s.r / 4; i++) { const j = floor(random() * 3); s.x = (s.x + V[j][0]) / 2; s.y = (s.y + V[j][1]) / 2; s.d.push([s.x, s.y, j]); } const cols = [C.pop, C.alt, C.ink]; for (let j = 0; j < 3; j++) { c.fillStyle = cols[j]; for (const q of s.d) if (q[2] === j) c.fillRect(q[0], q[1], 1.7, 1.7); } for (const q of V) k.dot(q[0], q[1], 5, C.ink); },
  live: (s) => `${(s.d?.length ?? 0).toLocaleString()} random dots`,
};
const doublependulum: Scene = {
  button: 'Drop them again',
  draw(k) { // two double pendulums, started 0.001 radians apart, solved with RK4
    const { w, h, C, s, p } = k, L = min(w * 0.23, h * 0.22), g = 9.8, ox = w / 2, oy = h * 0.42; if (s.n !== p.taps) { s.n = p.taps; const a = 2 + random() * 0.6; s.q = [[a, a + 0.3, 0, 0], [a + 0.001, a + 0.3, 0, 0]]; s.tr = [[], []]; }
    const f = ([a, b, u, v]: number[]) => { const d = a - b, D = 3 - cos(2 * d); return [u, v, (-3 * g * sin(a) - g * sin(a - 2 * b) - 2 * sin(d) * (v * v + u * u * cos(d))) / D, (2 * sin(d) * (2 * u * u + 2 * g * cos(a) + v * v * cos(d))) / D]; }, add = (a: number[], b: number[], m: number) => a.map((x, i) => x + b[i] * m); const H = 0.004, N = max(1, round(k.dt / H)); for (let j = 0; j < 2; j++) { for (let i = 0; i < N; i++) { const y = s.q[j], a = f(y), b = f(add(y, a, H / 2)), c = f(add(y, b, H / 2)), d = f(add(y, c, H)); s.q[j] = y.map((x: number, m: number) => x + (H / 6) * (a[m] + 2 * b[m] + 2 * c[m] + d[m])); } }
    s.q.forEach(([a, b]: number[], j: number) => { const x = ox + sin(a) * L, y = oy + cos(a) * L, X = x + sin(b) * L, Y = y + cos(b) * L, col = j ? C.pop : C.alt; s.tr[j].push([X, Y]); if (s.tr[j].length > 130) s.tr[j].shift(); k.c.globalAlpha = 0.45; k.path(s.tr[j], col, 2); k.c.globalAlpha = 1; k.path([[ox, oy], [x, y], [X, Y]], C.ink, 3); k.dot(x, y, 7, col); k.dot(X, Y, 10, col); s['e' + j] = [X, Y]; }); s.gap = hypot(s.e0[0] - s.e1[0], s.e0[1] - s.e1[1]) / L; },
  live: (s) => ((s.gap ?? 0) < 0.15 ? 'Moving together, for now' : 'Same start, almost. Completely different paths.'),
};
const darts: Scene = {
  button: 'Start again',
  draw(k) { const { c, w, h, C, s, p } = k, S = min(w, h) - 8, x = (w - S) / 2, y = (h - S) / 2; if (s.n !== p.taps) { s.n = p.taps; s.d = []; s.in = 0; s.t = 0; } if (s.t < 12000) for (let i = 0; i < 1 + s.t / 60 && i < 60; i++) { const a = random(), b = random(), q = hypot(a - 0.5, b - 0.5) < 0.5; s.t++; if (q) s.in++; s.d.push([a, b, q]); } c.fillStyle = C.soft; c.fillRect(x, y, S, S); k.dot(x + S / 2, y + S / 2, S / 2, '#fff'); for (const [a, b, q] of s.d) { c.fillStyle = q ? C.pop : C.alt; c.fillRect(x + a * S - 1, y + b * S - 1, 2.2, 2.2); } },
  live: (s) => `4 × ${(s.in ?? 0).toLocaleString()} ÷ ${(s.t ?? 0).toLocaleString()} = ${s.t ? ((4 * s.in) / s.t).toFixed(3) : '…'}`,
};
const pBirth = (n: number) => { let q = 1; for (let i = 0; i < n; i++) q *= (365 - i) / 365; return 1 - q; };
const birthdays: Scene = {
  slider: { min: 2, max: 70, start: 10, step: 1, label: 'People in the room', show: (v) => `${v}` },
  draw(k) { const { w, h, C, v } = k, x0 = 34, y1 = h - 24, X = (n: number) => x0 + ((n - 2) / 68) * (w - x0 - 12), Y = (q: number) => y1 - q * (y1 - 12); for (const q of [0, 0.5, 1]) { k.line(x0, Y(q), w, Y(q), C.soft, 1.5); k.text(`${q * 100}%`, x0 - 5, Y(q), { align: 'right', size: 12 }); } for (const n of [2, 23, 50, 70]) k.text(String(n), X(n), h - 9, { size: 12 }); const L = Array.from({ length: 69 }, (_, i) => [X(i + 2), Y(pBirth(i + 2))]); k.c.globalAlpha = 0.3; k.path(L, C.ink, 3); k.c.globalAlpha = 1; k.path(L.slice(0, v - 1), C.alt, 5); k.dot(X(v), Y(pBirth(v)), 9, C.pop); },
  live: (_, v) => `${(pBirth(v) * 100).toFixed(pBirth(v) > 0.99 ? 1 : 0)}% chance that two share a birthday`,
};
/** $100 at the end of every month, growing 7% a year. */
const saved = (y: number) => (100 * (1.07 ** y - 1)) / (1.07 ** (1 / 12) - 1);
const compound: Scene = {
  slider: { min: 0, max: 40, start: 20, step: 1, label: 'Years', show: (v) => `${v}` },
  draw(k) { const { c, w, h, C, v } = k, F = saved, m = F(40), y1 = h - 22, g = w / 41; for (let y = 1; y <= 40; y++) { const a = (F(y) / m) * (y1 - 8), b = ((1200 * y) / m) * (y1 - 8), on = y <= v; c.globalAlpha = on ? 1 : 0.18; c.fillStyle = C.pop; c.fillRect(y * g + 1, y1 - a, g - 2, a - b); c.fillStyle = C.ink; c.fillRect(y * g + 1, y1 - b, g - 2, b); } c.globalAlpha = 1; k.dot(8, 14, 5, C.pop); k.text('Growth', 18, 14, { align: 'left', size: 14 }); k.dot(8, 36, 5, C.ink); k.text('What you put in', 18, 36, { align: 'left', size: 14 }); k.text('40 years', w, h - 8, { align: 'right', size: 12 }); },
  live: (_, v) => `Put in $${(1200 * v).toLocaleString()}, have $${round(saved(v)).toLocaleString()}`,
};
const life: Scene = {
  touch: 'Drag to draw living cells',
  draw(k) { const { c, w, h, C, s, p, dt } = k, S = 9, W = floor(w / S), H = floor(h / S); if (s.W !== W || s.H !== H) { s.W = W; s.H = H; s.g = Uint8Array.from({ length: W * H }, () => (random() < 0.22 ? 1 : 0)); s.a = 0; } if (p.down) { const x = floor(p.x / S), y = floor(p.y / S); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) s.g[(y + b) * W + x + a] = 1; } s.a += dt; if (s.a > 0.11 && !p.down) { s.a = 0; const n = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let q = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) q += s.g[((y + j + H) % H) * W + ((x + i + W) % W)]; n[y * W + x] = q === 3 || (q === 2 && s.g[y * W + x]) ? 1 : 0; } s.g = n; } c.fillStyle = C.alt; for (let i = 0; i < W * H; i++) if (s.g[i]) c.fillRect((i % W) * S, floor(i / W) * S, S - 1.5, S - 1.5); },
};
export default { pythagoras, galton, monty, fourier, ulam, chaosgame, doublependulum, darts, birthdays, compound, life } as Record<string, Scene>;
