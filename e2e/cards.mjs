/** A picture of every card, and a check that nothing is cut off. node e2e/cards.mjs <folder> <width> <height> [topic] */
import { check, finish, open } from './kit.mjs'; import { CARDS } from '../content/cards/all.ts';
const [, , dir, w = '390', h = '844', only] = process.argv, url = process.env.URL0 ?? 'http://localhost:5180/', all = CARDS.filter((c) => !only || c.topic === only || only.split(',').includes(c.id.slice(2))), N = 7, bad = [];
await Promise.all(Array.from({ length: N }, async (_, n) => {
  const mine = all.filter((_, i) => i % N === n); if (!mine.length) return; const k = await open(dir, { size: [+w, +h], settings: { picks: [], mix: {}, started: true }, init: () => localStorage.setItem('ss:check', JSON.stringify({ phase: 'free', active: 0, visit: 0, visitStart: Date.now(), last: Date.now(), softIn: 9999, recent: [], log: [] })) }), p = k.page;
  await p.goto(url + '#see=' + mine.map((c) => c.id).join()); await p.locator('.viewer').waitFor();
  for (let i = 0; i < mine.length; i++) {
    const c = mine[i], cur = p.locator('.viewer .slide:not([inert]) .card').last(); await p.waitForFunction((i) => document.querySelector('.viewer .feed').dataset.at === String(i), i); await p.waitForTimeout(c.visual.type === 'scene' ? 1700 : 1300);
    const t = String(all.indexOf(c)).padStart(3, '0') + '-' + c.topic + '-' + c.id.slice(2);
    if (c.visual.type === 'guess' && dir.endsWith('open')) { await cur.locator('.options button').nth(c.visual.answer).tap(); await p.waitForTimeout(420); } if (c.visual.type === 'myth') { if (dir.endsWith('open')) { await cur.locator('.pair button').first().tap(); await p.waitForTimeout(420); } }
    const over = () => cur.evaluate((el) => { const out = [], r = el.getBoundingClientRect(), v = el.querySelector('.visual'); if (el.scrollHeight > el.clientHeight + 2) out.push(`card +${el.scrollHeight - el.clientHeight}`); for (const x of [v, v.firstElementChild, el.querySelector('.panel')]) if (x && x.scrollHeight > x.clientHeight + 3 && !['svg', 'CANVAS'].includes(x.tagName)) out.push(`${x.className} +${x.scrollHeight - x.clientHeight}`); for (const x of el.querySelectorAll('h2,p,li,.num,button')) { const b = x.getBoundingClientRect(); if (b.width && (b.right > r.right - 6 || b.left < r.left + 6)) out.push(`${x.tagName}.${x.className} too wide`); } const cv = el.querySelector('canvas'); if (cv && cv.clientHeight < 190) out.push(`canvas only ${cv.clientHeight}`); return out; });
    let o = await over(); await k.shot(t); if (c.visual.type === 'story') for (let j = 1; j < c.visual.panels.length; j++) { await cur.locator('.next').tap(); await p.waitForTimeout(120); o = [...o, ...(await over()).map((x) => `panel ${j + 1}: ${x}`)]; }
    if (o.length) bad.push(`${c.id} ${[...new Set(o)].join('; ')}`); if (i < mine.length - 1) await p.keyboard.press('ArrowDown');
  }
  check(`group ${n + 1} no errors`, !k.errors.length, k.errors.slice(0, 2).join('|')); await k.b.close();
}));
check(`${all.length} cards fit at ${w}x${h}`, !bad.length, '\n  ' + bad.sort().join('\n  ')); finish(); process.exit();
