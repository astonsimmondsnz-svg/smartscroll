import type { Scene } from './types';
const { sin, cos, min, max, PI, floor, random, round, exp } = Math, TAU = PI * 2;
const reaction: Scene = {
  touch: 'Tap to start, then tap when it turns green',
  draw(k) { const { c, w, h, C, s, p } = k, now = performance.now(); if (s.n === undefined) { s.n = p.taps; s.st = 'idle'; s.r = []; } if (p.taps !== s.n) { s.n = p.taps; if (s.st === 'wait') s.st = 'early'; else if (s.st === 'go') { s.ms = round(now - s.at); s.r = [...s.r, s.ms].slice(-5); s.st = 'done'; } else { s.st = 'wait'; s.at = now + 1200 + random() * 2600; } } if (s.st === 'wait' && now >= s.at) { s.st = 'go'; s.at = now; } c.fillStyle = s.st === 'go' ? '#12a150' : s.st === 'wait' ? C.pop : C.alt; c.beginPath(); c.roundRect(0, 0, w, h, 18); c.fill(); const [a, b] = ({ idle: ['Tap to start', ''], wait: ['Wait…', 'Tap when it turns green'], go: ['Tap!', ''], early: ['Too soon', 'Tap to try again'], done: [`${s.ms} ms`, 'Tap to go again'] } as Record<string, string[]>)[s.st]; k.text(a, w / 2, h / 2 - 8, { size: 44, weight: 800, color: '#fff' }); k.text(b, w / 2, h / 2 + 34, { size: 16, color: '#fff' }); },
  live: (s) => (s.r?.length > 1 ? `Best ${Math.min(...s.r)} ms, average ${round(s.r.reduce((a: number, b: number) => a + b, 0) / s.r.length)} ms` : 'Most people get 200 to 300 ms'),
};
const COL: [string, string][] = [['RED', '#d5102b'], ['BLUE', '#1d3fd8'], ['GREEN', '#0b7a3b'], ['PURPLE', '#7b1fa2']];
const stroop: Scene = {
  button: 'New words',
  draw(k) { const { w, h, s, p } = k; if (s.n !== p.taps) { s.n = p.taps; const mk = (same: boolean) => { let last = -1; return Array.from({ length: 6 }, () => { let a = floor(random() * 4); if (a === last) a = (a + 1) % 4; last = a; return [a, same ? a : (a + 1 + floor(random() * 3)) % 4]; }); }; s.a = mk(true); s.b = mk(false); } const col = (l: number[][], x: number) => l.forEach(([a, b], i) => k.text(COL[a][0], x, 52 + i * ((h - 60) / 6) + 8, { size: min(30, h / 11), weight: 800, color: COL[b][1] })); k.text('Easy', w * 0.25, 14, { size: 15 }); k.text('Hard', w * 0.75, 14, { size: 15 }); col(s.a, w * 0.25); col(s.b, w * 0.75); },
};
const muller: Scene = {
  slider: { min: 0, max: 1, start: 0, step: 0.01, label: 'Take the arrows away', show: () => '' },
  draw(k) { const { w, h, C, v } = k, L = w * 0.56, x0 = (w - L) / 2, x1 = x0 + L, a = 30 * (1 - v), row = (y: number, d: number, col: string) => { k.line(x0, y, x1, y, C.ink, 5); for (const q of [-1, 1]) { k.line(x0, y, x0 + d * a, y + q * a, col, 5); k.line(x1, y, x1 - d * a, y + q * a, col, 5); } }; row(h * 0.32, 1, C.pop); row(h * 0.68, -1, C.alt); k.c.globalAlpha = v; k.line(x0, h * 0.2, x0, h * 0.8, C.ink, 1.5, [4, 5]); k.line(x1, h * 0.2, x1, h * 0.8, C.ink, 1.5, [4, 5]); k.c.globalAlpha = 1; },
  live: (_, v) => (v > 0.95 ? 'Exactly the same length' : 'Which line is longer?'),
};
const contrast: Scene = {
  slider: { min: 0, max: 1, start: 0, step: 0.01, label: 'Join the two squares', show: () => '' },
  draw(k) { const { c, w, h, v } = k, g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#111'); g.addColorStop(1, '#f2f2f2'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); const S = min(w * 0.2, h * 0.3), y = h / 2 - S / 2, a = w * 0.13, b = w * 0.87 - S; c.fillStyle = '#808080'; c.fillRect(a, y, S, S); c.fillRect(b, y, S, S); c.fillRect(a + S - 1, y + S * 0.3, (b - a - S + 2) * v, S * 0.4); },
  live: (_, v) => (v > 0.95 ? 'One single shade of grey, all the way across' : 'Which grey square is lighter?'),
};
const blindspot: Scene = {
  slider: { min: 0, max: 1, start: 0.5, step: 0.01, label: 'Move the dot', show: () => '' },
  draw(k) { const { w, h, C, v } = k, x = w * (0.45 + v * 0.48), y = h * 0.5; for (let i = 0; i < 9; i++) k.line(w * 0.3, h * 0.14 + i * h * 0.09, w, h * 0.14 + i * h * 0.09, C.soft, 3); k.line(18, y, 42, y, C.ink, 6); k.line(30, y - 12, 30, y + 12, C.ink, 6); k.dot(x, y, 13, C.pop); },
  live: () => 'Close your left eye. Stare at the cross. Move the dot, or your phone, until it vanishes.',
};
const neuron: Scene = {
  slider: { min: 0, max: 1, start: 0.35, step: 0.01, label: 'Strength of the signal', show: (v) => (v < 0.3 ? 'Weak' : v < 0.7 ? 'Medium' : 'Strong') },
  draw(k) { // leaky integrate-and-fire
    const { c, w, h, C, v, s, dt } = k; s.V ??= 0; s.f ??= []; s.g ??= []; s.sp ??= []; s.T = (s.T ?? 0) + dt; for (let i = 0; i < 4; i++) { const q = dt / 4; s.V += (v * 3.1 - s.V) * q * 2.4; if (s.V >= 1) { s.V = 0; s.f.push(0); s.pk = 1; s.sp.push(s.T); } } s.sp = s.sp.filter((x: number) => s.T - x < 5); s.pk = max(0, (s.pk ?? 0) - dt * 9); s.g.push(s.pk > 0.3 ? 2.1 : s.V); if (s.g.length > w / 1.6) s.g.shift(); const y = h * 0.26, x0 = w * 0.2; for (let i = 0; i < 7; i++) { const a = PI * 0.6 + (i / 6) * PI * 0.8; k.line(x0, y, x0 + cos(a) * 52, y + sin(a) * 52, C.alt, 5); k.dot(x0 + cos(a) * 52, y + sin(a) * 52, 5, C.alt); } k.line(x0, y, w - 40, y, C.alt, 9); for (let i = 0; i < 5; i++) k.line(x0 + 44 + (i * (w - 100 - x0)) / 5, y, x0 + 26 + ((i + 1) * (w - 100 - x0)) / 5, y, C.soft, 18); for (const a of [-0.6, 0, 0.6]) { k.line(w - 40, y, w - 12, y + a * 40, C.alt, 5); k.dot(w - 12, y + a * 40, 6, C.alt); } k.dot(x0, y, 24, C.alt); k.dot(x0, y, 24 * min(1, s.V), C.pop); s.f = s.f.map((f: number) => f + dt * 1.8).filter((f: number) => f < 1); for (const f of s.f) k.dot(x0 + f * (w - 16 - x0), y, 10, C.pop); const y1 = h - 10, H = h * 0.4, Y = (q: number) => y1 - (q / 2.2) * H; k.line(0, Y(1), w, Y(1), C.pop, 1.5, [4, 5]); k.text('Threshold', w, Y(1) - 10, { align: 'right', size: 12 }); k.path(s.g.map((q: number, i: number) => [i * 1.6, Y(q)]), C.ink, 3); void c; },
  live: (s, v) => (v * 3.1 <= 1.02 ? 'Below the threshold: nothing at all' : `${((s.sp?.length ?? 0) / Math.min(5, Math.max(1, s.T ?? 1))).toFixed(1)} spikes a second. A stronger signal means more spikes, not bigger ones.`),
};
const forget: Scene = {
  slider: { min: 0, max: 5, start: 0, step: 1, label: 'Times you review it', show: (v) => `${v}` },
  draw(k) { // a simple model of the spacing effect, labelled as a sketch on the card
    const { w, h, C, v, s, t } = k, D = 30, x0 = 38, X = (d: number) => x0 + (d / D) * (w - x0 - 8), Y = (q: number) => h - 26 - q * (h - 48), at = [1, 3, 7, 14, 22].slice(0, v), run = (rs: number[]) => { let S = 1.3, last = 0, i = 0; const L: number[][] = []; for (let d = 0; d <= D; d += 0.1) { if (i < rs.length && d >= rs[i]) { L.push([X(d), Y(exp(-(d - last) / S))]); S *= 2.3; last = d; i++; } L.push([X(d), Y(exp(-(d - last) / S))]); } s.end = exp(-(D - last) / S); return L; }; for (const q of [0, 0.5, 1]) { k.line(x0, Y(q), w, Y(q), C.soft, 1.5); k.text(`${q * 100}%`, x0 - 6, Y(q), { align: 'right', size: 12 }); } k.text('Today', x0, h - 9, { align: 'left', size: 12 }); k.text('30 days', w, h - 9, { align: 'right', size: 12 }); k.c.globalAlpha = 0.35; k.path(run([]), C.ink, 3); k.c.globalAlpha = 1; k.path(run(at), C.pop, 5); for (const d of at) k.dot(X(d), Y(1), 6 + sin(t * 3), C.alt); void TAU; },
  live: (_, v) => (v ? 'Each review slows the forgetting' : 'Read it once, and most of it fades within days'),
};
export default { reaction, stroop, muller, contrast, blindspot, neuron, forget } as Record<string, Scene>;
