/**
 * Choosing new videos by hand.
 *   npm run pick                 makes pictures of the waiting videos in .cache/pick (three moments of each, numbered) and lists them
 *   npm run pick -- 0-3,7,12     puts those numbers in the feed, and leaves out the rest of that list for good
 *   npm run pick -- none         leaves them all out
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
process.chdir(join(import.meta.dirname, '..'));
const read = (f, or) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { if (or && e.code === 'ENOENT') return or; throw e; } };
const lines = (d) => '{\n' + Object.entries(d).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
const DIR = '.cache/pick', LIST = DIR + '/list.json', PICKED = 'content/picked.json', LABELS = 'content/labels.json', want = process.argv[2];
if (want) {
  const list = read(LIST), yes = new Set(), picked = read(PICKED), labels = read(LABELS);
  if (want !== 'none') for (const part of want.split(',')) {
    const [a, b = a] = part.split('-').map(Number);
    if (!(a >= 0 && b >= a && b < list.length)) throw new Error(`"${part}" isn't in the list of ${list.length}. Nothing was changed.`);
    for (let i = a; i <= b; i++) yes.add(i);
  }
  list.forEach((v, i) => { if (yes.has(i)) { picked[v.id] = `${v.channel.trim()} | ${v.title}`; if (labels[v.id] === 'x') delete labels[v.id]; } else { labels[v.id] = 'x'; delete picked[v.id]; } });
  writeFileSync(PICKED, lines(picked)); writeFileSync(LABELS, lines(labels)); rmSync(LIST);
  console.log(`${yes.size} chosen, ${list.length - yes.size} left out. Now run: ONLY=videos npm run feed. Then commit and push, so the phone gets them too`);
} else {
  const list = Object.entries(read('.cache/waiting.json', {})).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.topic.localeCompare(b.topic) || a.channel.localeCompare(b.channel));
  if (!list.length) { console.log('No new videos are waiting.'); process.exit(); }
  rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true }); writeFileSync(LIST, JSON.stringify(list));
  const { chromium } = await import('playwright'), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1560, height: 800 } }), PER = 49;
  for (let at = 0; at < list.length; at += PER) {
    const cells = list.slice(at, at + PER).map((v, i) => `<div><p>${at + i} ${v.channel.slice(0, 20)}</p><div class=r>${[1, 2, 3].map((n) => `<img src="https://i.ytimg.com/vi/${v.id}/hq${n}.jpg">`).join('')}</div></div>`).join('');
    await page.setContent(`<style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(7,1fr);gap:5px 6px;font:bold 11px sans-serif}p{margin:0;white-space:nowrap;overflow:hidden}.r{display:flex;gap:1px}img{width:72px;height:122px;object-fit:cover}</style>${cells}`, { waitUntil: 'load', timeout: 60000 });
    await page.screenshot({ path: `${DIR}/${String(at / PER).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 75, fullPage: true });
  }
  await browser.close();
  list.forEach((v, i) => console.log(`${i} ${v.channel.trim()} | ${v.title}`)); console.log(`\nPictures: ${DIR}`);
}
