/** npm run check:cards: every card has a working source, a fact to remember, and pictures that exist. */
import { CARDS } from '../content/cards/all.ts';
import { PALETTE } from '../src/lib/cards.ts';
const UA = { 'user-agent': 'SmartScrollFeed/0.1 (personal feed reader)' }, bad = [], ids = new Set();
for (const c of CARDS) {
  if (ids.has(c.id)) bad.push(`${c.id}: the id is used twice`); ids.add(c.id);
  if (!PALETTE[c.topic]) bad.push(`${c.id}: unknown topic`); if (!c.learned || c.learned.length < 20) bad.push(`${c.id}: no fact to remember`);
  if (c.visual.type === 'guess' && !c.visual.options[c.visual.answer]) bad.push(`${c.id}: the answer isn't one of the options`);
}
const wiki = new Map(), other = [];
for (const c of CARDS) { const m = /^https:\/\/en\.wikipedia\.org\/wiki\/([^#?]+)/.exec(c.source.url); if (m) { const t = decodeURIComponent(m[1]).replaceAll('_', ' '); wiki.set(t, [...(wiki.get(t) ?? []), c.id]); } else other.push([c.id, c.source.url]); }
const titles = [...wiki.keys()];
for (let i = 0; i < titles.length; i += 50) { // fifty pages per request, so Wikipedia isn't hammered
  const u = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageprops', titles: titles.slice(i, i + 50).join('|') });
  let r; for (let n = 0; n < 4 && !r?.ok; n++) { if (n) await new Promise((w) => setTimeout(w, 3000 * n)); r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(10e3) }).catch(() => undefined); }
  if (!r) { console.error("Couldn’t reach Wikipedia. Check the connection and try again."); process.exit(2); } if (!r.ok) { console.error(`Wikipedia answered ${r.status}. Try again in a minute.`); process.exit(2); }
  const q = (await r.json()).query, back = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((x) => [x.to, x.from])), first = (t) => { let x = t; for (let n = 0; n < 4 && !wiki.has(x) && back.has(x); n++) x = back.get(x); return x; };
  for (const p of q.pages) if (p.missing || p.invalid || p.pageprops?.disambiguation !== undefined) bad.push(`${wiki.get(first(p.title))?.join() ?? p.title}: “${p.title}” is ${p.missing ? 'missing' : 'only a list of meanings'}`);
}
const pics = CARDS.flatMap((c) => (c.visual.type === 'story' ? c.visual.panels.flatMap((p) => (p.image ? [[c.id, p.image]] : [])) : c.visual.type === 'compare' ? [[c.id, c.visual.a.image], [c.id, c.visual.b.image]] : []));
const urls = [...new Map([...other, ...pics].map((x) => [x[1], x])).values()];
for (const [id, u] of urls) { let s = 0; for (let n = 0; n < 3; n++) { s = await fetch(u, { method: 'HEAD', headers: UA, signal: AbortSignal.timeout(10e3) }).then((r) => r.status, () => 0); if (s !== 429) break; await new Promise((r) => setTimeout(r, 4000)); } if (s !== 200) bad.push(`${id}: ${s || 'no answer'} from ${u}`); await new Promise((r) => setTimeout(r, 350)); }
console.log(`${CARDS.length} cards, ${titles.length} Wikipedia pages, ${urls.length} other links and pictures`); console.log(bad.length ? 'PROBLEMS\n  ' + bad.join('\n  ') : 'All good'); process.exitCode = bad.length ? 1 : 0;
