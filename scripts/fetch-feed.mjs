/**
 * Collects new posts into public/feed/feed.json. Free sources only, no accounts.
 * Every run adds to what is already there, so the pile grows. A source that is down is skipped and its old posts stay.
 * Optional: put YOUTUBE_API_KEY=... in .env to look for new videos. Without it, the chosen ones come from content/videos.json.
 */
import { XMLParser } from 'fast-xml-parser';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SUBTOPICS, tagsFor, topicFor } from '../src/lib/topics.ts';
import { apod, cleanTitle, cut, decode, isDull, isJunk, isGrim, isForeign, paperText, plain, teaches, tidy, wanted } from './text.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'public/feed/feed.json'), STATE = join(root, '.cache/state.json'), WAITING = join(root, '.cache/waiting.json');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));
const KEY = process.env.YOUTUBE_API_KEY;
const UA = 'SmartScrollFeed/0.1 (personal feed reader)';
const DAY = 864e5; let now = Date.now(), answered = 0; // both set again for every collection
const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: { enabled: true, maxTotalExpansions: 1e6 }, htmlEntities: false });
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const str = (x) => (x == null ? '' : typeof x === 'object' ? String(x['#text'] ?? '') : String(x));
const iso = (d) => { const t = new Date(d); return isNaN(t) ? undefined : t.toISOString(); };

async function get(url, { as = 'text', tries = 2, ms = 12000, method = 'GET' } = {}) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { method, headers: { 'user-agent': UA, 'accept-language': 'en' }, signal: AbortSignal.timeout(ms) });
      if (r.ok) answered++; if (r.ok) return as === 'head' ? r.headers : await r[as]();
      const e = Object.assign(new Error(`${r.status} from ${new URL(url).host}`), { status: r.status });
      if (r.status < 500 && r.status !== 429) throw Object.assign(e, { final: true });
      throw e;
    } catch (e) {
      if (e.final || i >= tries - 1) throw e;
      await new Promise((s) => setTimeout(s, 800 * (i + 1)));
    }
  }
}
/** Wikipedia asks for few requests at a time, so everything to it goes through one slow queue. */
let line = Promise.resolve(), wait = 220;
async function wiki(url) {
  const turn = line.then(() => new Promise((s) => setTimeout(s, wait)));
  line = turn; await turn;
  try { return await get(url, { as: 'json', tries: 1 }); } catch (e) { if (e.status === 429) wait = Math.min(wait * 1.6, 3000); throw e; } finally { wait = Math.max(220, wait * 0.96); }
}
const VISUAL = ['image-video-ai', 'robotics'];
/** Rules can get stricter later, so they are applied to old posts too. */
const keepable = (p) => wanted(p) && !/^APOD: /.test(p.title) && (p.kind === 'demo' ? p.tags.some((t) => VISUAL.includes(t)) : p.kind === 'video' ? !isJunk(p.title) : p.kind === 'past' ? !isDull(p.title, p.year) && !/\.mw-/.test(p.title) : true);

/** Runs a job over a list, a few at a time. A failed item gives null. */
async function pool(list, n, job) {
  const out = Array(list.length).fill(null); let i = 0, failed = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; try { out[k] = await job(list[k]); } catch (e) { failed++; if (process.env.DEBUG) console.error(e.message); } } }));
  return Object.assign(out, { failed });
}

const readJson = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));
/** Labels made by watching over the list by hand: "x" leaves a video out, otherwise its narrow topics, main one first. They beat the automatic ones. */
const labelled = (tags) => { const l = tags.split(',').filter((g) => SUBTOPICS[g]); return { topic: SUBTOPICS[l[0]][0], tags: l }; };
/** Every video in the pile goes through the current channel list and labels, so a change there also cleans up old posts. */
function recheck(have) {
  const labels = readJson('content/labels.json'), picked = readJson('content/picked.json'), by = new Map(readJson('content/channels.json').map((c) => [c.name, c]));
  for (const [id, p] of have) if (p.kind === 'video') {
    const l = labels[p.yt], c = by.get(p.channel);
    if (l === 'x' || !c || !picked[p.yt]) have.delete(id);
    else { const { pop, ...q } = p; have.set(id, { ...q, ...(l && labelled(l)) }); }
  }
}
/**
 * Videos are chosen by hand: only ones listed in content/picked.json get in. New ones that look possible are put in .cache/waiting.json, for "npm run pick".
 * In channels.json, "closed" channels never add to the waiting list. View and like counts are not used: YouTube's rules don't allow it.
 */
async function videos(have, state) {
  // Without a key, such as on GitHub, the chosen videos come from the list saved by "npm run feed" on a computer that has one.
  if (!KEY) { const l = readJson('content/videos.json'); for (const p of l) if (have.has(p.id)) have.set(p.id, p); return { failed: 0, posts: l }; }
  const channels = readJson('content/channels.json'), labels = readJson('content/labels.json'), picked = readJson('content/picked.json');
  const found = [];
  const res = await pool(channels, 8, async (c) => {
    const list = 'UUSH' + c.id.slice(2), rows = [];
    for (const { snippet: e, contentDetails: d } of (await get(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${list}&key=${KEY}`, { as: 'json' })).items) rows.push({ id: d.videoId, title: e.title, text: e.description, date: d.videoPublishedAt ?? e.publishedAt });
    // A channel's first time brings in its older ones too. After that only recent ones are new.
    const first = !state.deep[c.id]; state.deep[c.id] = 1;
    for (const r of rows) r.recent = first || now - Date.parse(r.date) < 60 * DAY;
    for (const r of rows) found.push({ ...r, c });
  });
  // Chosen ones too old for those lists, such as on a new computer, are looked up by themselves.
  const listed = new Set(found.map((v) => v.id)), by = new Map(channels.map((c) => [c.name.trim(), c])), gone = Object.keys(picked).filter((id) => !listed.has(id) && !have.has('v:' + id) && !state.blocked[id]);
  await pool(Array.from({ length: Math.ceil(gone.length / 50) }, (_, i) => gone.slice(i * 50, i * 50 + 50)), 4, async (ids) => {
    for (const { id, snippet: e } of (await get(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${ids.join(',')}&key=${KEY}`, { as: 'json' })).items) { const c = by.get(picked[id].split(' | ')[0]); if (c) found.push({ id, title: e.title, text: e.description, date: e.publishedAt, c }); }
  });
  const possible = (v) => !isJunk(v.title, v.text) && !isForeign(v.title) && teaches(cleanTitle(v.title, v.c.name), v.c.strict, v.title + ' ' + v.text);
  const seen = new Set(), unseen = found.filter((v) => v.id && !seen.has(v.id) && seen.add(v.id) && !have.has('v:' + v.id) && !state.blocked[v.id] && labels[v.id] !== 'x');
  const fresh = unseen.filter((v) => picked[v.id]);
  for (const v of unseen) if (v.recent && !picked[v.id] && !v.c.closed && possible(v) && wanted({ kind: 'video', title: v.title, text: cut(v.text, 400), tags: [] })) state.waiting[v.id] = { channel: v.c.name, title: cleanTitle(v.title, v.c.name), topic: v.c.topic, date: iso(v.date) };
  for (const id in state.waiting) if (picked[id] || labels[id] === 'x' || !channels.some((c) => c.name === state.waiting[id].channel)) delete state.waiting[id];
  for (const v of found) { const p = have.get('v:' + v.id); if (p && !labels[v.id]) { const tags = tagsFor(p.title, v.text, v.c.topic); have.set(p.id, { ...p, tags, topic: topicFor(tags, v.c.topic, !!v.c.mixed) }); } }
  // YouTube says here whether a video may be played on other sites.
  const ok = await pool(fresh, 6, async (v) => {
    try { await get(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/shorts/${v.id}`, { as: 'json' }); return true; }
    catch (e) { if ([400, 401, 403, 404].includes(e.status)) state.blocked[v.id] = 1; throw e; }
  });
  return { failed: res.failed, posts: fresh.filter((_, i) => ok[i]).map(({ id, title, text, date, c }) => {
    const t = cleanTitle(title, c.name), auto = tagsFor(title, text, c.topic), { topic, tags } = labels[id] ? labelled(labels[id]) : { tags: auto, topic: topicFor(auto, c.topic, !!c.mixed) };
    return { id: 'v:' + id, kind: 'video', yt: id, title: t, topic, tags, channel: c.name, ...(c.promo && { promo: true }), source: { name: c.name, url: `https://www.youtube.com/shorts/${id}` }, date: iso(date) };
  }).filter((p) => p.title.length > 7) };
}

async function demos(have) {
  const first = ![...have.keys()].some((k) => k.startsWith('d:'));
  const days = Array.from({ length: first ? 60 : 5 }, (_, i) => new Date(now - i * DAY).toISOString().slice(0, 10));
  const res = await pool(days, 5, (d) => get(`https://huggingface.co/api/daily_papers?date=${d}`, { as: 'json' }));
  const papers = new Map(res.flat().filter(Boolean).map((x) => [x.paper.id, x]));
  const picked = [...papers.values()].filter((x) => x.paper.upvotes >= 8 && !have.has('d:' + x.paper.id)).flatMap((x) => {
    const m = (x.mediaUrls ?? x.paper.mediaUrls ?? []).filter((u) => /^https:\/\/cdn-uploads\.huggingface\.co\/.+\.(mp4|gif)$/i.test(u));
    const media = m.find((u) => /mp4$/i.test(u)) ?? m[0];
    return media ? [{ x, media }] : [];
  });
  const posts = await pool(picked, 8, async ({ x, media }) => {
    const h = await get(media, { as: 'head', method: 'HEAD' });
    if (+h.get('content-length') > 24e6) return null;
    const p = x.paper, tags = tagsFor(p.title, p.summary, 'ai'), { title, text } = paperText(p.title, p.summary);
    return { id: 'd:' + p.id, kind: 'demo', media, video: /mp4$/i.test(media), title, text, votes: p.upvotes, topic: 'ai', tags, ...(p.githubRepo && { code: p.githubRepo }), ...(p.projectPage && { page: p.projectPage }), source: { name: 'Research paper', url: `https://huggingface.co/papers/${p.id}` }, date: iso(x.publishedAt) };
  });
  return { failed: res.failed, posts: posts.filter((p) => p && p.text) };
}

const FEEDS = [
  ['Quanta Magazine', 'https://www.quantamagazine.org/feed/', 'science', 1], ['Ars Technica', 'https://feeds.arstechnica.com/arstechnica/science', 'science', 1], ['Ars Technica', 'https://arstechnica.com/ai/feed/', 'ai'],
  ['BBC', 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', 'science', 1], ['The Verge', 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', 'ai'], ['MIT Technology Review', 'https://www.technologyreview.com/topic/artificial-intelligence/feed', 'ai'],
  ['The Decoder', 'https://www.the-decoder.com/feed/', 'ai'], ['Smithsonian', 'https://www.smithsonianmag.com/rss/history/', 'history'], ['Smithsonian', 'https://www.smithsonianmag.com/rss/science-nature/', 'science', 1],
  ['Live Science', 'https://www.livescience.com/feeds/all', 'science', 1], ['Space.com', 'https://www.space.com/feeds/all', 'space'], ['NASA', 'https://www.nasa.gov/feed/', 'space'], ['Google DeepMind', 'https://deepmind.google/blog/rss.xml', 'ai', 0, 1],
  ['OpenAI', 'https://openai.com/news/rss.xml', 'ai', 0, 1], ['IEEE Spectrum', 'https://spectrum.ieee.org/feeds/feed.rss', 'engineering', 1], ['Archaeology Magazine', 'https://www.archaeology.org/feed/', 'history'], ['Atlas Obscura', 'https://www.atlasobscura.com/feeds/latest', 'world', 1],
];
const big = (u) => u.replace(/(ichef\.bbci\.co\.uk\/(?:ace|news)\/(?:standard\/)?)\d+/, '$1800').replace(/^http:/, 'https:');
async function og(url) {
  const h = (await get(url, { tries: 1, ms: 9000 })).slice(0, 4e5);
  const m = (n) => decode((h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)`, 'i')) ?? h.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${n}["']`, 'i')) ?? [])[1] ?? '');
  return { image: m('og:image'), text: m('og:description') || m('description') };
}
async function news(have) {
  const res = await pool(FEEDS, 8, async ([name, url, topic, mixed, promo]) => {
    const d = xml.parse(await get(url)), items = arr(d.rss?.channel?.item ?? d.feed?.entry ?? d['rdf:RDF']?.item);
    const out = items.slice(0, 40).map((e) => {
      const html = str(e['content:encoded']) || str(e.content) || str(e.description) || str(e.summary);
      const media = [...arr(e['media:content']), ...arr(e['media:thumbnail']), ...arr(e['media:group']?.['media:content']), ...arr(e.enclosure)].filter((m) => m['@url'] && !/audio|video/.test(m['@type'] ?? '')).sort((a, b) => (+b['@width'] || 0) - (+a['@width'] || 0));
      const link = typeof e.link === 'string' ? e.link : str(arr(e.link).find((l) => !l['@rel'] || l['@rel'] === 'alternate')?.['@href']) || str(e.guid);
      return { name, topic, mixed, promo, title: plain(str(e.title)), url: link.trim(), date: iso(str(e.pubDate) || str(e.published) || str(e['dc:date']) || str(e.updated)), text: plain(str(e.description) || str(e.summary) || html), image: media[0]?.['@url'] ?? decode((decode(html).match(/<img[^>]+src=["']([^"']+)/i) ?? [])[1] ?? '') };
    });
    return out.filter((n) => n.url && n.date && now - Date.parse(n.date) < 21 * DAY && !isJunk(n.title, '')).slice(0, 15);
  });
  // AI stories people on Hacker News voted up.
  let hn = [];
  try {
    const d = await get(`https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=200&numericFilters=points%3E180,created_at_i%3E${Math.floor((now - 10 * DAY) / 1000)}`, { as: 'json' });
    hn = d.hits.filter((h) => h.url && tagsFor(h.title, '', 'ai').some((t) => ['language-models', 'image-video-ai', 'robotics', 'ai-agents', 'ai-science'].includes(t)) && !/^(ask|tell) hn/i.test(h.title) && !/\b(sue[sd]?|lawsuit|fired|resigns?|stock|ipo)\b/i.test(h.title)).slice(0, 25).map((h) => ({ name: new URL(h.url).host.replace(/^www\./, ''), topic: 'ai', title: h.title.replace(/^Show HN: /, ''), url: h.url, date: h.created_at, text: '', image: '' }));
  } catch { /* the news feeds still count */ }
  const seen = new Set(), fresh = [...res.flat().filter(Boolean), ...hn].filter((n) => { const k = n.title.toLowerCase().slice(0, 60); return !seen.has(k) && seen.add(k) && !have.has('n:' + n.url); });
  const posts = await pool(fresh, 8, async (n) => {
    n = apod(n);
    if (!n.image || n.text.length < 50 || /space\.com|livescience|smithsonian|atlasobscura/.test(n.url) && !n.image) { const o = await og(n.url); n.image = o.image || n.image; if (n.text.length < 50) n.text = plain(o.text); }
    if (!/^https?:/.test(n.image) || n.text.length < 40 || /\.svg|pixel|1x1|feedburner/i.test(n.image)) return null;
    const tags = tagsFor(n.title, n.text, n.topic);
    return { id: 'n:' + n.url, kind: 'news', title: n.title, text: cut(n.text.replace(/^[A-Z][A-Z .,'’]{4,60}(—|–|-)\s?/, ''), 420), image: big(n.image), topic: topicFor(tags, n.topic, !!n.mixed), tags, ...(n.promo && { promo: true }), source: { name: n.name, url: n.url }, date: n.date };
  });
  return { failed: res.failed, posts: posts.filter(Boolean) };
}

const commons = (u, w = 960) => u?.replace(/\/\d+px-/, `/${w}px-`);
async function pictures(have, state) {
  const days = [];
  for (let i = 0; i < 260; i++) { const d = new Date(now - i * DAY).toISOString().slice(0, 10); if (!state.potd[d] && days.length < 60) days.push(d); }
  let failed = 0;
  const potd = await pool(days, 6, async (d) => {
    const im = (await wiki(`https://en.wikipedia.org/api/rest_v1/feed/featured/${d.replaceAll('-', '/')}`)).image; state.potd[d] = 1;
    const text = plain(im?.description?.text ?? '');
    if (!im?.thumbnail || text.length < 55 || isForeign(text) || isGrim(text) || /\.(svg|webm|ogv|gif)$/i.test(im.title)) return null;
    const name = im.title.replace(/^File:/, ''), tags = tagsFor(text, '', 'world');
    return { id: 'p:' + name, kind: 'picture', title: cut(text.split(/(?<=[a-z)]{3})[.;] /)[0], 110), text: cut(text, 420), image: commons(im.thumbnail.source), w: im.image.width, h: im.image.height, topic: topicFor(tags, 'world', true), tags, credit: [plain(im.artist?.text ?? ''), im.license?.type].filter(Boolean).join(', ').slice(0, 90), source: { name: 'Wikimedia Commons', url: im.file_page } };
  });
  failed += potd.failed;
  const Q = ['webb nebula', 'webb galaxy', 'hubble galaxy', 'hubble nebula', 'jupiter juno', 'saturn cassini', 'mars curiosity', 'mars perseverance', 'mars orbiter dunes', 'pluto new horizons', 'europa', 'enceladus', 'titan cassini', 'io volcano', 'sun solar flare', 'black hole', 'supernova remnant', 'andromeda', 'spitzer nebula', 'chandra', 'ceres dawn', 'asteroid bennu', 'mercury messenger', 'venus magellan', 'neptune voyager', 'uranus voyager', 'earth hurricane satellite', 'earth from space night lights', 'aurora space station', 'exoplanet', 'star cluster', 'dust storm mars', 'comet', 'moon crater lro', 'milky way'];
  const week = Math.floor(now / (7 * DAY));
  if (state.nasa !== week) {
    const r = await pool(Q, 5, async (q) => (await get(`https://images-api.nasa.gov/search?media_type=image&page_size=40&q=${encodeURIComponent(q)}`, { as: 'json' })).collection.items);
    failed += r.failed; if (r.failed < 5) state.nasa = week;
    const seen = new Set();
    for (const items of r) for (const it of (items ?? []).filter((i) => /^(PIA|GSFC_|carina|webb|hubble|iss0)/i.test(i.data[0].nasa_id)).slice(0, 12)) {
      const a = it.data[0], im = it.links?.find((l) => /~medium/.test(l.href)) ?? it.links?.find((l) => /~large/.test(l.href)) ?? it.links?.[0], text = plain(a.description ?? '').replace(/^(NASA release|[A-Z][a-z]+ \d+, \d{4})[\s\S]{0,40}?(?=[A-Z][a-z]+ )/, '').replace(/\b(Movie|Annotated) (is|are) available.*$/i, '');
      const title = plain(a.title).replace(/\s*\(.*?\)\s*$/, '');
      if (!im || text.length < 140 || seen.has(title) || /employee|briefing|administrator|visitor|press conference|clean ?room|engineers? (work|inspect)|artist|chart|graph|diagram|crew ?member|portrait/i.test(title + ' ' + text.slice(0, 160))) continue;
      seen.add(title);
      const tags = tagsFor(title, text, 'space');
      potd.push({ id: 'p:' + a.nasa_id, kind: 'picture', title, text: cut(text, 520), image: im.href.replace(/^http:/, 'https:').replaceAll(' ', '%20'), w: im.width, h: im.height, topic: /earth|hurricane|night lights/i.test(title) && !tags.includes('planets') ? 'world' : 'space', tags, credit: 'NASA', source: { name: 'NASA', url: `https://images.nasa.gov/details/${encodeURIComponent(a.nasa_id)}` } });
    }
  }
  return { failed, posts: potd.filter(Boolean) };
}

async function past(have, state) {
  // Today and the next three days, plus days from the rest of the year until the whole year is in.
  const all = Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(5, 10)), at = (n) => new Date(now + n * DAY).toISOString().slice(5, 10);
  const want = [...new Set([at(-1), at(0), at(1), at(2), at(3), ...[0, 1, 2].flatMap((r) => all.filter((_, i) => i % 3 === r))])].filter((d) => !state.past[d]).slice(0, 60);
  const res = await pool(want, 6, async (md) => {
    const list = (await wiki(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/${md.replace('-', '/')}`)).selected; state.past[md] = 1;
    return list.flatMap((e) => {
      const raw = plain(e.text), text = raw.replace(/\s*\([^()]*\bpictured\b[^()]*\)/gi, '').replace(/^[^:]{3,40}: (?=[A-Z])/, '');
      const words = raw.toLowerCase(), good = (p) => p.thumbnail && p.thumbnail.width >= 200 && !/\.svg|flag_of|coat_of_arms|locator|logo/i.test(p.thumbnail.source) && p.originalimage?.width >= 500;
      const pages = e.pages.filter((p) => good(p) && words.includes((p.titles?.normalized ?? '').toLowerCase().split(' (')[0].split(' ').at(-1)));
      const p = pages.find((q) => q.type === 'standard' && !/\b(country|city|capital|continent|state) (in|of)\b/i.test(q.description ?? '')) ?? pages[0];
      if (!p || isGrim(raw) || isDull(raw, e.year) || text.length < 50) return [];
      const tags = tagsFor(text, p.extract, 'history');
      const broad = topicFor(tags, 'history', true);
      return [{ id: `t:${md}:${e.year}:${p.pageid}`, kind: 'past', year: e.year, md, title: cut(text, 260), text: cut(plain(p.extract ?? ''), 330), image: commons(p.thumbnail.source.replace(/\/\d+px-/, '/330px-'), p.originalimage.width > 960 ? 960 : 500), topic: ['space', 'nature', 'maths'].includes(broad) ? broad : 'history', tags: tags.length ? tags : e.year > 1500 ? ['modern-history'] : [], credit: 'Wikimedia Commons', source: { name: 'Wikipedia', url: p.content_urls.desktop.page } }];
    }).slice(0, 7);
  });
  return { failed: res.failed, posts: res.flat().filter(Boolean) };
}

/** Saves after each source, so a slow one never holds up the rest. onSaved is told which source just finished. */
export async function collect(log = console.log, onSaved = () => {}) {
  now = Date.now(); answered = 0;
  mkdirSync(dirname(OUT), { recursive: true }); mkdirSync(dirname(STATE), { recursive: true });
  const write = (f, d) => { writeFileSync(f + '.tmp', JSON.stringify(d)); renameSync(f + '.tmp', f); };
  const read = (f, or) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return or; } };
  if (!existsSync(OUT)) { const seed = read(join(root, 'content/seed.json')); if (seed) { write(OUT, { posts: seed.posts }); write(STATE, seed.state); } }
  const old = read(OUT, { posts: [] }), state = { blocked: {}, deep: {}, potd: {}, past: {}, nasa: 0, ...(old.posts.length ? read(STATE, {}) : {}), waiting: read(WAITING, {}) };
  const have = new Map(old.posts.filter(keepable).map((p) => [p.id, tidy(p)])); recheck(have);
  const keep = { news: 21, demo: 150 };
  const list = () => [...have.values()].filter((p) => !keep[p.kind] || !p.date || Date.now() - Date.parse(p.date) < keep[p.kind] * DAY);
  const save = (done) => { const posts = list(); if (posts.length) { write(OUT, { updated: answered || !old.updated ? new Date().toISOString() : old.updated, posts }); if (done) { const { waiting, ...rest } = state; write(STATE, rest); write(WAITING, waiting); } /* only at the end: until then, what it lists as fetched isn't all saved */ } return posts.length; };
  const jobs = { videos, demos, news, pictures, past }, added = {};
  const only = process.env.ONLY?.split(','); // ONLY=videos npm run feed
  await Promise.all(Object.entries(jobs).filter(([n]) => !only || only.includes(n)).map(async ([name, job]) => {
    const t = Date.now();
    try { const { posts, failed } = await job(have, state); let n = 0; for (const p of posts) if (!have.has(p.id) && keepable(p)) { have.set(p.id, tidy(p)); n++; } added[name] = n; if (n) save(); log(`${name}: ${n} new${failed ? `, ${failed} requests failed` : ''} (${Math.round((Date.now() - t) / 1000)}s)`); }
    catch (e) { added[name] = 0; log(`${name}: skipped, ${e.message}`); }
    onSaved(name);
  }));
  log(`${save(true)} posts in the pile`);
  return added;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await collect();
  const v = JSON.parse(readFileSync(OUT, 'utf8')).posts.filter((p) => p.kind === 'video').sort((a, b) => a.id.localeCompare(b.id));
  if (KEY) writeFileSync(join(root, 'content/videos.json'), '[\n' + v.map((p) => JSON.stringify(p)).join(',\n') + '\n]\n');
}
