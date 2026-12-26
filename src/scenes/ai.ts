import type { Scene } from './types';
const { sin, min, max, exp, abs, floor, round, random, hypot, sqrt } = Math;
const gauss = () => sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(6.283 * random());
const wrap = (words: string[], c: CanvasRenderingContext2D, w: number, size: number, gap: number, line: number) => { c.font = `600 ${size}px "Schibsted Grotesk Variable", sans-serif`; let x = 0, y = 0; return words.map((t) => { const m = c.measureText(t).width; if (x + m > w && x) { x = 0; y += line; } const r = { t, x, y, m }; x += m + gap; return r; }); };
const attention: Scene = {
  touch: 'Tap a word to see where it looks',
  draw(k) { // hand-set weights that show the idea, not a real model's numbers (said on the card)
    const { c, w, h, C, s, p } = k, words = 'The dog didn’t cross the road because it was too tired'.split(' '), b = wrap(words, c, w - 12, min(24, w / 15), 12, min(76, h / 4.2)), H = max(...b.map((q) => q.y)), oy = (h - H) / 2, W: Record<number, [number, number][]> = { 7: [[1, 0.75], [10, 0.3], [5, 0.12]], 10: [[1, 0.6], [7, 0.45], [9, 0.3]], 3: [[1, 0.5], [5, 0.6], [2, 0.5]], 1: [[0, 0.4], [10, 0.4]], 5: [[4, 0.4], [3, 0.6]], 2: [[3, 0.7], [1, 0.3]], 8: [[7, 0.6], [10, 0.4]], 9: [[10, 0.8]], 6: [[3, 0.4], [10, 0.4]], 0: [[1, 0.8]], 4: [[5, 0.8]] };
    s.i ??= 7; if (p.taps !== s.n) { s.n = p.taps; const hit = b.findIndex((q) => p.x > q.x && p.x < q.x + q.m + 12 && abs(p.y - oy - q.y) < 26); if (hit >= 0) { s.i = hit; s.g = 0; } } s.g = min(1, (s.g ?? 0) + k.dt * 2); const A = b[s.i];
    for (const [j, q] of W[s.i]) { const B = b[j], x0 = A.x + 6 + A.m / 2, x1 = B.x + 6 + B.m / 2, y0 = oy + A.y - 16, y1 = oy + B.y - 16, top = min(y0, y1) - 20 - abs(x1 - x0) * 0.12; c.beginPath(); c.moveTo(x0, y0); const n = 24; for (let i = 1; i <= n * s.g; i++) { const u = i / n; c.lineTo((1 - u) ** 2 * x0 + 2 * u * (1 - u) * ((x0 + x1) / 2) + u * u * x1, (1 - u) ** 2 * y0 + 2 * u * (1 - u) * top + u * u * y1); } c.strokeStyle = C.pop; c.lineWidth = 1 + q * 9; c.lineCap = 'round'; c.stroke(); }
    b.forEach((q, i) => { const on = W[s.i].find(([j]) => j === i); if (i === s.i || on) { c.fillStyle = i === s.i ? C.ink : C.pop; c.globalAlpha = i === s.i ? 1 : 0.35 + on![1] * 0.65; c.beginPath(); c.roundRect(q.x, oy + q.y - 17, q.m + 12, 34, 8); c.fill(); c.globalAlpha = 1; } k.text(q.t, q.x + 6, oy + q.y, { size: min(24, w / 15), align: 'left', color: i === s.i ? C.bg : on && on[1] > 0.4 ? '#fff' : C.ink }); });
  },
};
const diffusion: Scene = {
  slider: { min: 0, max: 100, start: 0, step: 1, label: 'Noise removed', show: (v) => `${v}%` },
  draw(k) {
    const { c, w, h, C, s, v } = k, n = 44, S = floor(min(w, h) / n), x0 = (w - S * n) / 2, y0 = (h - S * n) / 2; s.z ??= Array.from({ length: n * n }, gauss);
    s.img ??= Array.from({ length: n * n }, (_, i) => { const x = (i % n) / n, y = floor(i / n) / n, d = hypot(x - 0.7, y - 0.28), hill = 0.62 + 0.1 * sin(x * 7) + 0.03 * sin(x * 19), front = 0.8 + 0.06 * sin(x * 5 + 2); return y > front ? 0.05 : y > hill ? 0.3 : d < 0.12 ? 1 : 0.55 + (0.62 - y) * 0.35; });
    const a = v / 100, sig = sqrt(1 - a * a); for (let i = 0; i < n * n; i++) { const q = 0.5 + (s.img[i] - 0.5) * a + s.z[i] * 0.33 * sig, l = min(1, max(0, q)); c.fillStyle = l > 0.93 && a > 0.6 ? C.alt : `color-mix(in srgb, ${C.pop} ${round((1 - l) * 100)}%, #fff)`; c.fillRect(x0 + (i % n) * S, y0 + floor(i / n) * S, S + 0.5, S + 0.5); }
  }, live: (_, v) => (v < 15 ? 'Pure static' : v < 45 ? 'Rough shapes start to show' : v < 80 ? 'Hills and a sun' : 'A finished picture'),
};
const F = (x: number) => 0.55 + 0.32 * sin(x * 7.5 + 0.6) * (1 - x * 0.35) + 0.9 * (x - 0.62) ** 2, dF = (x: number) => (F(x + 1e-4) - F(x - 1e-4)) / 2e-4;
const descent: Scene = {
  slider: { min: 0.002, max: 0.12, start: 0.012, step: 0.002, label: 'Step size', show: (v) => (v < 0.006 ? 'Tiny' : v < 0.035 ? 'Good' : v < 0.075 ? 'Big' : 'Way too big') }, button: 'Drop the ball',
  draw(k) {
    const { w, h, C, s, v, p, dt } = k, X = (x: number) => 10 + x * (w - 20), Y = (y: number) => 10 + (1.35 - y) * (h - 20) * 0.75; if (s.n !== p.taps || s.v !== v) { s.n = p.taps; s.v = v; s.x = 0.06 + random() * 0.1; s.tr = [s.x]; s.wait = 0; }
    k.path(Array.from({ length: 101 }, (_, i) => [X(i / 100), Y(F(i / 100))]), C.ink, 4); s.wait += dt; if (s.wait > 0.28 && s.tr.length < 60) { s.wait = 0; s.x = min(1, max(0, s.x - v * dF(s.x))); s.tr.push(s.x); }
    s.tr.forEach((x: number, i: number) => { if (i) k.line(X(s.tr[i - 1]), Y(F(s.tr[i - 1])) - 9, X(x), Y(F(x)) - 9, C.pop, 1.5); }); k.c.globalAlpha = 0.4; for (const x of s.tr.slice(0, -1)) k.dot(X(x), Y(F(x)) - 9, 4, C.pop); k.c.globalAlpha = 1; k.dot(X(s.x), Y(F(s.x)) - 11, 11, C.alt); k.text('More wrong', 4, 14, { size: 13, align: 'left' }); k.text('Less wrong', 4, h - 10, { size: 13, align: 'left' });
  }, live: (s) => { const d = s.tr ? abs(dF(s.x)) : 9; return `Step ${(s.tr?.length ?? 1) - 1}: ${d < 0.05 ? 'it settled in a valley' : 'still moving'}`; },
};
const NEXT: [string, number][] = [['mat', 3.4], ['sofa', 2.6], ['floor', 2.3], ['roof', 1.5], ['keyboard', 0.9], ['moon', -0.9]];
const temperature: Scene = {
  slider: { min: 0.1, max: 2.5, start: 0.8, step: 0.05, label: 'Temperature', show: (v) => v.toFixed(2) }, button: 'Pick the next word',
  draw(k) {
    const { c, w, h, C, v, s, p } = k, z = NEXT.map(([, l]) => exp(l / v)), Z = z.reduce((a, b) => a + b), P = z.map((x) => x / Z); if (s.n === undefined) s.n = p.taps; if (p.taps !== s.n) { s.n = p.taps; let r = random(); s.i = P.findIndex((q) => (r -= q) <= 0); }
    k.text(`The cat sat on the ${s.i >= 0 ? NEXT[s.i][0] : '…'}`, w / 2, 20, { size: min(24, w / 15), weight: 700 }); const top = 56, row = (h - top) / 6; s.P ??= P; NEXT.forEach(([t], i) => { s.P[i] += (P[i] - s.P[i]) * min(1, k.dt * 10); const y = top + i * row, L = (w - 160) * s.P[i]; c.fillStyle = i === s.i ? C.alt : C.pop; c.beginPath(); c.roundRect(92, y + row * 0.2, max(3, L), row * 0.6, 4); c.fill(); k.text(t, 84, y + row / 2, { align: 'right', size: 15 }); k.text(`${s.P[i] < 0.01 ? '<1' : round(s.P[i] * 100)}%`, 100 + L, y + row / 2, { align: 'left', size: 14 }); });
  }, live: (_, v) => (v < 0.4 ? 'Safe: nearly always the same word' : v < 1.2 ? 'Balanced' : 'Wild: unlikely words get a real chance'),
};
const PTS = [[0.05, 0.3], [0.17, 0.42], [0.3, 0.37], [0.42, 0.58], [0.55, 0.5], [0.67, 0.72], [0.8, 0.66], [0.94, 0.84]];
function fit(d: number) { const n = d + 1, A = Array.from({ length: n }, () => Array(n + 1).fill(0)); const T = (x: number, i: number) => Math.cos(i * Math.acos(min(1, max(-1, 2 * x - 1)))); for (const [x, y] of PTS) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += T(x, i) * T(x, j); A[i][n] += T(x, i) * y; } for (let i = 0; i < n; i++) { let m = i; for (let r = i + 1; r < n; r++) if (abs(A[r][i]) > abs(A[m][i])) m = r; [A[i], A[m]] = [A[m], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let j = i; j <= n; j++) A[r][j] -= f * A[i][j]; } } return (x: number) => A.reduce((q, r, i) => q + (r[n] / r[i]) * T(x, i), 0); }
const overfit: Scene = {
  slider: { min: 1, max: 7, start: 1, step: 1, label: 'How bendy the line can be', show: (v) => `${v}` },
  draw(k) { const { w, h, C, v, s } = k, X = (x: number) => 14 + x * (w - 28), Y = (y: number) => h - 14 - y * (h - 28); if (s.v !== v) { s.v = v; s.f = fit(v); s.e = PTS.reduce((q, [x, y]) => q + abs(s.f(x) - y), 0) / 8; } k.c.save(); k.c.beginPath(); k.c.rect(0, 0, w, h); k.c.clip(); k.path(Array.from({ length: 160 }, (_, i) => [X(i / 159), Y(s.f(i / 159))]), C.pop, 4); k.c.restore(); for (const [x, y] of PTS) k.dot(X(x), Y(y), 7, C.ink); const nx = 0.12, ny = 0.35; k.dot(X(nx), Y(ny), 8, C.alt); k.line(X(nx), Y(ny), X(nx), Y(s.f(nx)), C.alt, 2, [3, 4]); k.text('new point', X(nx) + 13, Y(ny) + 16, { size: 13, align: 'left' }); s.n = abs(s.f(nx) - ny); },
  live: (s) => `Misses the dots it learned from by ${(100 * (s.e ?? 0)).toFixed(1)}, the new one by ${(100 * (s.n ?? 0)).toFixed(1)}`,
};
const bits: Scene = {
  touch: 'Tap the switches',
  draw(k) { const { c, w, h, C, s, p } = k, n = 8, g = w / n; s.b ??= [0, 1, 0, 0, 0, 0, 0, 1]; if (s.n === undefined) s.n = p.taps; if (p.taps !== s.n) { s.n = p.taps; const i = floor(p.x / g); if (i >= 0 && i < n) s.b[i] ^= 1; } const y = h * 0.62, N = s.b.reduce((a: number, b: number) => a * 2 + b, 0); s.N = N; k.text(String(N), w / 2, h * 0.24, { size: min(110, h * 0.32), weight: 800 }); s.b.forEach((b: number, i: number) => { const x = i * g + 4, W = g - 8, H = min(86, h * 0.26); c.fillStyle = b ? C.pop : C.soft; c.beginPath(); c.roundRect(x, y - H / 2, W, H, 8); c.fill(); k.dot(x + W / 2, y + (b ? -1 : 1) * (H / 2 - W / 2), W / 2 - 4, b ? '#fff' : C.ink); k.text(String(b), x + W / 2, y + H / 2 + 16, { size: 16, weight: 700 }); k.text(String(2 ** (7 - i)), x + W / 2, y + H / 2 + 36, { size: 12 }); }); },
  live: (s) => { const N = s.N ?? 65; return N >= 33 && N <= 126 ? `As text, ${N} is the character ${String.fromCharCode(N)}` : `${N} out of a possible 255`; },
};
const kmeans: Scene = {
  button: 'New dots',
  draw(k) { const { w, h, C, s, p, dt } = k, cols = [C.pop, C.alt, C.ink]; if (s.n !== p.taps) { s.n = p.taps; const m = [[0.25, 0.3], [0.72, 0.28], [0.5, 0.75]]; s.d = Array.from({ length: 120 }, (_, i) => [min(0.97, max(0.03, m[i % 3][0] + gauss() * 0.09)), min(0.97, max(0.03, m[i % 3][1] + gauss() * 0.09)), -1]); s.c = Array.from({ length: 3 }, () => [0.35 + random() * 0.3, 0.35 + random() * 0.3]); s.c = s.c.map((q: number[]) => [q[0], q[1], q[0], q[1]]); s.w = 0; s.i = 0; }
    s.w += dt; if (s.w > 0.9 && s.i < 14) { s.w = 0; if (s.i++ % 2 === 0) for (const d of s.d) d[2] = [0, 1, 2].sort((a, b) => hypot(d[0] - s.c[a][2], d[1] - s.c[a][3]) - hypot(d[0] - s.c[b][2], d[1] - s.c[b][3]))[0]; else s.c.forEach((q: number[], j: number) => { const m = s.d.filter((d: number[]) => d[2] === j); if (m.length) { q[2] = m.reduce((a: number, d: number[]) => a + d[0], 0) / m.length; q[3] = m.reduce((a: number, d: number[]) => a + d[1], 0) / m.length; } }); }
    for (const [x, y, g] of s.d) k.dot(x * w, y * h, 5, g < 0 ? C.soft : cols[g]); s.c.forEach((q: number[], j: number) => { q[0] += (q[2] - q[0]) * dt * 5; q[1] += (q[3] - q[1]) * dt * 5; k.dot(q[0] * w, q[1] * h, 15, C.bg); k.dot(q[0] * w, q[1] * h, 11, cols[j]); }); },
  live: (s) => (s.i >= 14 ? 'Done: three groups, and nobody told it what they were' : s.i % 2 ? 'Move each marker to the middle of its dots' : 'Give each dot to the nearest marker'),
};
export default { attention, diffusion, descent, temperature, overfit, bits, kmeans } as Record<string, Scene>;
