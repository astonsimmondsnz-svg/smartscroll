import type { Scene } from './types';
const { sin, cos, min, max, PI, abs, sqrt, floor, random, asin, hypot } = Math, TAU = PI * 2;
const doppler: Scene = {
  slider: { min: 0, max: 1.4, start: 0.5, step: 0.05, label: 'Speed', show: (v) => (v === 0 ? 'Parked' : `${v.toFixed(2)} × sound`) },
  draw(k) { const { c, w, h, C, v, s, dt } = k, V = 70; s.x ??= w * 0.2; s.r ??= []; s.e = (s.e ?? 0) + dt; s.x += v * V * dt; if (s.x > w + 30) { s.x = -30; s.r = []; } if (v === 0) s.x += (w / 2 - s.x) * dt * 2; if (s.e > 0.32) { s.e = 0; s.r.push([s.x, 0]); } c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); for (const q of s.r) { q[1] += V * dt; c.beginPath(); c.arc(q[0], h / 2, q[1], 0, TAU); c.strokeStyle = C.alt; c.globalAlpha = max(0.08, 1 - q[1] / w); c.lineWidth = 2.5; c.stroke(); } c.globalAlpha = 1; s.r = s.r.filter((q: number[]) => q[1] < w * 1.2); c.restore(); k.dot(s.x, h / 2, 11, C.pop); },
  live: (_, v) => (v === 0 ? 'Same pitch everywhere' : v < 0.97 ? 'Waves bunch up in front: higher pitch. Stretched behind: lower.' : v < 1.03 ? 'It keeps pace with its own sound, and the waves pile up' : 'It outruns its own sound, and the waves pile into a sonic boom'),
};
const slits: Scene = {
  slider: { min: 16, max: 90, start: 44, step: 1, label: 'Gap between the slits', show: (v) => (v < 35 ? 'Narrow' : v < 65 ? 'Medium' : 'Wide') },
  draw(k) { // two point sources, summed waves
    const { c, w, h, C, v, t, s } = k, g = 4, W = floor(w / g), H = floor(h / g), X = w * 0.22, L = 17; s.o ??= document.createElement('canvas'); const o = s.o as HTMLCanvasElement; if (o.width !== W || o.height !== H) { o.width = W; o.height = H; } const q = o.getContext('2d')!, im = q.createImageData(W, H), a = [21, 64, 224], y1 = h / 2 - v / 2, y2 = h / 2 + v / 2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i * g, y = j * g; let z: number; if (x < X) z = cos(((x - X) / L) * TAU - t * 6) * 0.9; else { const d1 = hypot(x - X, y - y1), d2 = hypot(x - X, y - y2); z = (cos((d1 / L) * TAU - t * 6) + cos((d2 / L) * TAU - t * 6)) * 0.62; } const n = (j * W + i) * 4; im.data[n] = a[0]; im.data[n + 1] = a[1]; im.data[n + 2] = a[2]; im.data[n + 3] = max(0, z) * 200; } q.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(o, 0, 0, w - 26, h);
    c.fillStyle = C.ink; for (const [a0, a1] of [[0, y1 - 5], [y1 + 5, y2 - 5], [y2 + 5, h]]) c.fillRect(X - 3, a0, 6, a1 - a0); for (let y = 0; y < h; y += 2) { const d1 = hypot(w - 26 - X, y - y1), d2 = hypot(w - 26 - X, y - y2), I = cos(((d1 - d2) / L) * PI) ** 2; c.globalAlpha = I; c.fillStyle = C.pop; c.fillRect(w - 22, y, 22, 2); } c.globalAlpha = 1; },
};
const refract: Scene = {
  slider: { min: 0, max: 80, start: 30, step: 1, label: 'Angle inside the water', show: (v) => `${v}°` },
  draw(k) { const { c, w, h, C, v } = k, y = h * 0.42, x = w / 2, a = (v * PI) / 180, n = 1.33, S = n * sin(a), L = h; c.fillStyle = C.alt; c.globalAlpha = 0.25; c.fillRect(0, y, w, h - y); c.globalAlpha = 1; k.line(0, y, w, y, C.alt, 3); k.line(x, 10, x, h - 10, C.ink, 1, [3, 6]); k.line(x - sin(a) * L, y + cos(a) * L, x, y, C.pop, 6); if (S < 1) { const b = asin(S), Rs = ((n * cos(a) - cos(b)) / (n * cos(a) + cos(b))) ** 2; k.line(x, y, x + sin(b) * L, y - cos(b) * L, C.pop, 6 * sqrt(1 - Rs)); c.globalAlpha = 0.25 + Rs; k.line(x, y, x + sin(a) * L, y + cos(a) * L, C.pop, 2); c.globalAlpha = 1; } else k.line(x, y, x + sin(a) * L, y + cos(a) * L, C.pop, 6); k.text('Air', 12, y - 16, { align: 'left' }); k.text('Water', 12, h - 14, { align: 'left' }); },
  live: (_, v) => { const S = 1.33 * sin((v * PI) / 180); return S < 1 ? `Light bends to ${Math.round((asin(S) * 180) / PI)}° as it leaves` : 'Past 49°, none gets out. It all bounces back.'; },
};
const pendulums: Scene = {
  draw(k) { const { c, w, h, C, t } = k, n = 15, T = t % 60; c.save(); for (let i = 0; i < n; i++) { const f = (24 + i) / 60, L = h * 0.32 + (h * 0.55 * (n - i)) / n, x0 = w / 2, a = 0.5 * cos(T * f * TAU), x = x0 + sin(a) * L * 0.72, y = 12 + cos(a) * L; c.globalAlpha = 0.25; k.line(x0, 12, x, y, C.ink, 1); c.globalAlpha = 1; k.dot(x, y, 9, [C.pop, C.alt, C.ink][i % 3]); } c.restore(); k.line(w * 0.3, 12, w * 0.7, 12, C.ink, 5); },
  live: () => 'They line up again every 60 seconds',
};
const gas: Scene = {
  slider: { min: 100, max: 1200, start: 293, step: 1, label: 'Temperature', show: (v) => `${Math.round(v - 273)} °C` },
  draw(k) { const { c, w, h, C, v, s, dt } = k, m = 6, S = sqrt(v / 293) * 95; s.p ??= Array.from({ length: 70 }, () => { const a = random() * TAU, q = 0.4 + random() * 1.1; return [m + random() * (w - 2 * m), m + random() * (h - 2 * m), cos(a) * q, sin(a) * q]; }); s.hit ??= []; for (const q of s.p) { q[0] += q[2] * S * dt; q[1] += q[3] * S * dt; for (const [i, L] of [[0, w], [1, h]] as const) if (q[i] < m || q[i] > L - m) { q[i] = min(L - m, max(m, q[i])); q[i + 2] *= -1; s.hit.push([q[0], q[1], 0]); } const e = hypot(q[2], q[3]) * sqrt(v / 293); k.dot(q[0], q[1], 5, e > 1.5 ? C.pop : e > 0.8 ? C.ink : C.alt); } for (const q of s.hit) { q[2] += dt * 2; c.globalAlpha = max(0, 1 - q[2]); k.dot(q[0], q[1], 7 + q[2] * 9, C.soft); } c.globalAlpha = 1; s.hit = s.hit.filter((q: number[]) => q[2] < 1).slice(-60); c.strokeStyle = C.ink; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); },
  live: (_, v) => `Air molecules at this heat move at about ${(Math.round(sqrt((3 * 8.314 * v) / 0.029) / 10) * 10).toLocaleString()} m/s`,
};
const decay: Scene = {
  button: 'Start again',
  draw(k) { const { w, h, C, s, p, dt } = k, n = 16, H = 4, S = min(w / n, (h * 0.62) / n), x0 = (w - S * n) / 2; if (s.n !== p.taps) { s.n = p.taps; s.a = Array(n * n).fill(1); s.T = 0; s.g = [[0, 1]]; } if (s.T < H * 5) { s.T += dt; const q = 1 - 2 ** (-dt / H); for (let i = 0; i < n * n; i++) if (s.a[i] && random() < q) s.a[i] = 0; s.left = s.a.reduce((a: number, b: number) => a + b, 0); s.g.push([s.T, s.left / 256]); } s.a.forEach((a: number, i: number) => k.dot(x0 + ((i % n) + 0.5) * S, (floor(i / n) + 0.5) * S, S * 0.36, a ? C.pop : C.soft)); const y0 = h * 0.7, y1 = h - 20; for (let i = 1; i <= 5; i++) { const x = (i / 5) * (w - 10); k.line(x, y0, x, y1, C.soft, 1.5); k.text(String(i), x, h - 7, { size: 12 }); } k.path(s.g.map(([t, f]: number[]) => [(t / (H * 5)) * (w - 10), y1 - f * (y1 - y0)]), C.ink, 3); },
  live: (s) => `${s.left ?? 256} of 256 atoms left after ${((s.T ?? 0) / 4).toFixed(1)} half-lives`,
};
const string: Scene = {
  slider: { min: 1, max: 8, start: 1, step: 1, label: 'Harmonic', show: (v) => `${v}` },
  draw(k) { const { w, h, C, v, t } = k, y = h * 0.45, A = min(h * 0.28, 90) / sqrt(v), f = (q: number) => Array.from({ length: 121 }, (_, i) => [10 + (i / 120) * (w - 20), y + sin((i / 120) * v * PI) * A * q]); k.c.globalAlpha = 0.25; k.path(f(1), C.ink, 2); k.path(f(-1), C.ink, 2); k.c.globalAlpha = 1; k.path(f(cos(t * 2.4 * v)), C.pop, 5); for (let i = 0; i <= v; i++) k.dot(10 + (i / v) * (w - 20), y, 7, C.alt); },
  live: (_, v) => { const n = ['A', 'A, one octave up', 'E', 'A, two octaves up', 'C sharp', 'E', 'a flat G', 'A, three octaves up'][v - 1]; return `${110 * v} Hz: ${n}`; },
};
const noise: Scene = {
  slider: { min: 0, max: 180, start: 0, step: 1, label: 'Shift the second sound', show: (v) => `${v}°` },
  draw(k) { const { w, h, C, v, t } = k, a = (v * PI) / 180, A = h * 0.075, wv = (y: number, f: (x: number) => number, col: string, W: number) => k.path(Array.from({ length: 140 }, (_, i) => [(i / 139) * w, y - f((i / 139) * 5 * PI + t * 3) * A]), col, W); k.text('Outside noise', 0, 12, { align: 'left', size: 13 }); wv(h * 0.18, sin, C.ink, 3); k.text('Your headphones', 0, h * 0.33, { align: 'left', size: 13 }); wv(h * 0.47, (x) => sin(x + a), C.alt, 3); k.text('What you hear', 0, h * 0.62, { align: 'left', size: 13 }); wv(h * 0.83, (x) => (sin(x) + sin(x + a)) * 0.95, C.pop, 5); },
  live: (_, v) => { const A = 2 * abs(cos((v * PI) / 360)); return A < 0.02 ? 'Silence: the two cancel out' : A > 1 ? `${A.toFixed(1)} times as big` : `Down to ${Math.round(A * 100)}%`; },
};
export default { doppler, slits, refract, pendulums, gas, decay, string, noise } as Record<string, Scene>;
