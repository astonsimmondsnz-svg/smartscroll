import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { passPost, sawSoft } from '../lib/checkin';
import { messageById } from '../lib/messages';
import { localMD, topicWeight, type Picked } from '../lib/rank';
import { checkOnline, feed as ranker, get, getTaste, markSeen, react, save, setCheck, toast, unreact, useStore } from '../lib/store';
import { TOPICS, TOPIC_IDS, subjectOf, type Topic } from '../lib/topics';
import type { Post, VideoPost } from '../lib/types';
import { Inline } from '../posts/Inline';
import type { Vote } from './Acts';
import { glowPost, glowTopic } from './Glow';
import { Still } from './Still';

type Item = { key: string; post: Post; pick: Picked } | { key: string; soft: string } | { key: string; shelf: { topic: Topic; picks: Picked[] } };
const AHEAD = 8, SHELF_EVERY = 9;
type Watch = (l: Post[], i: number) => void;

/** The Feed tab: an ordinary scrolling page where several posts show at once. */
export function Home({ here, on, watch }: { /** Its tab is open, though something may cover it. */ here: boolean; on: boolean; watch: Watch }) {
  const box = useRef<HTMLDivElement>(null), rows = useRef<HTMLDivElement>(null), n = useRef(0), sinceShelf = useRef(4), ready = useStore((s) => s.ready);
  const make = useCallback((count: number): Item[] => {
    const out: Item[] = [];
    while (out.length < count) {
      if (++sinceShelf.current > SHELF_EVERY && !get().offline) { sinceShelf.current = 0; const shelf = ranker.shelf(getTaste()); if (shelf) { out.push({ key: 'r' + n.current++, shelf }); continue; } }
      const pick = ranker.next(getTaste()); if (!pick) break; out.push({ key: 'k' + n.current++, post: pick.post, pick });
    }
    return out;
  }, []);
  const [items, setItems] = useState<Item[]>(() => (ready ? make(AHEAD + 4) : [])), [mid, setMid] = useState(0), [seen, setSeen] = useState('0,1'), list = useRef(items), range = useRef<[number, number]>([0, 1]), midRef = useRef(0);
  const [play, setPlay] = useState(''), playRef = useRef(''), settle = useRef(0);
  list.current = items;
  const put = useCallback((l: Item[]) => { list.current = l; setItems(l); }, []);

  /** Works out which posts are on screen and which one is in the middle. Looks only near the last place, however long the page gets. */
  const sense = useCallback(() => {
    const b = box.current, r = rows.current; if (!b || !r?.children.length) return; const view = b.getBoundingClientRect(), at = view.top + view.height * 0.42, kids = r.children;
    let i = Math.min(midRef.current, kids.length - 1); const rect = (j: number) => kids[j].getBoundingClientRect();
    while (i < kids.length - 1 && rect(i).bottom + 7 < at) i++; while (i > 0 && rect(i).top - 7 > at) i--;
    let a = i, z = i; const shows = (j: number) => { const q = rect(j), v = Math.min(q.bottom, view.bottom) - Math.max(q.top, view.top); return v > Math.min(q.height * 0.45, view.height * 0.4); };
    while (a > 0 && shows(a - 1)) a--; while (z < kids.length - 1 && shows(z + 1)) z++;
    range.current = [a, z]; midRef.current = i; setMid(i); setSeen(`${a},${z}`);
    // The video to play: one nearly all on screen, and it goes on until it is mostly gone. The tab bar covers the bottom.
    const end = Math.min(view.bottom, document.querySelector('nav')?.getBoundingClientRect().top ?? view.bottom); let best = '', most = 0;
    for (let j = Math.max(0, a - 1); j <= Math.min(z + 1, kids.length - 1); j++) {
      const v = kids[j].querySelector('.vid'), key = list.current[j]?.key; if (!v || !key) continue;
      const q = v.getBoundingClientRect(), part = (Math.min(q.bottom, end) - Math.max(q.top, view.top)) / Math.min(q.height, end - view.top);
      if (part >= (key === playRef.current ? 0.45 : 0.8) && part > most) { most = part; best = key; }
    }
    if (best === playRef.current) return; playRef.current = best; clearTimeout(settle.current); setPlay('');
    if (best) settle.current = window.setTimeout(() => setPlay(best), 160); // not for one that is only flying past
  }, []);
  useEffect(() => { // at most ten times a second while scrolling, and once more when it stops
    const b = box.current!; let t = 0, last = 0; const f = () => { const now = performance.now(); clearTimeout(t); if (now - last > 100) { last = now; sense(); } t = window.setTimeout(sense, 110); };
    b.addEventListener('scroll', f, { passive: true }); const ro = new ResizeObserver(f); ro.observe(b); ro.observe(rows.current!); return () => { b.removeEventListener('scroll', f); ro.disconnect(); clearTimeout(t); };
  }, [sense]);

  /** The first place that is safely below the screen, so nothing moves under your thumb. */
  const below = () => { const b = box.current!.getBoundingClientRect(), k = rows.current!.children; let i = range.current[1] + 1; while (i < k.length && k[i].getBoundingClientRect().top < b.bottom + 30) i++; return i; };
  useEffect(() => { if (items.length - range.current[1] <= AHEAD) { const more = make(AHEAD); if (more.length) put([...list.current, ...more]); } }, [seen, items, make, put]);
  const far = useRef(0);
  useEffect(() => { // soft check-in cards
    for (; far.current < mid; far.current++) { const it = list.current[far.current]; if (!it || 'soft' in it) continue; const [c, soft] = passPost(get().check); setCheck(c); if (soft) { const i = below(), l = list.current; put([...l.slice(0, i), { key: 's' + n.current++, soft }, ...l.slice(i)]); } }
  }, [mid, put]);
  const cur = items[mid];
  useEffect(() => { if (!on || !cur) return; if ('post' in cur) glowPost(cur.post); else if ('shelf' in cur) glowPost(cur.shelf.picks[0].post); }, [cur?.key, on]); // eslint-disable-line
  const since = useRef(new Map<string, number>()), told = useRef(new Set<string>());
  useEffect(() => { // a post counts once it has been on screen for a moment
    if (!on) { since.current.clear(); return; }
    const t = setInterval(() => { const [a, z] = range.current, now = Date.now(), here = list.current.slice(a, z + 1); for (const k of since.current.keys()) if (!here.some((x) => x.key === k)) since.current.delete(k); for (const x of here) { const s = since.current.get(x.key); if (!s) since.current.set(x.key, now); else if (now - s > 1200 && !told.current.has(x.key)) { told.current.add(x.key); if ('post' in x) markSeen(x.post); else if ('soft' in x) setCheck(sawSoft(get().check, x.soft, now)); } } }, 400);
    return () => clearInterval(t);
  }, [on]);

  /** Picks everything below the screen again. Those posts were never shown, so they go back in the pile. */
  const refill = useCallback((first?: () => void) => {
    const l = list.current, cut = l.length ? below() : 0; ranker.giveBack(l.slice(cut).flatMap((x) => ('post' in x ? [x.pick] : 'shelf' in x ? x.shelf.picks : []))); first?.();
    const softs = l.slice(cut).filter((x) => 'soft' in x); put([...l.slice(0, cut), ...softs, ...make(AHEAD)]);
  }, [make, put]);
  const offline = useStore((s) => s.offline), wish = useStore((s) => s.settings), want = JSON.stringify([wish.picks, wish.subs, wish.mix, offline]), applied = useRef(want);
  useEffect(() => { if (!(on || offline) || applied.current === want) return; applied.current = want; refill(); }, [want, on, offline, refill]);
  const vote = useCallback<Vote>((p, v) => {
    let now = 0; refill(() => { now = react(p, v); });
    if (v === 1) { if (now) toast(`More like this: ${subjectOf(p)}`); } else if (now) toast(`Less like this: ${subjectOf(p)}`, () => { unreact(p.id); toast('Undone'); });
  }, [refill]);
  const gone = useCallback((key: string) => { put(list.current.filter((x) => x.key !== key)); void checkOnline(); }, [put]);
  useEffect(() => {
    if (!on) return; const key = (e: KeyboardEvent) => { const it = list.current[midRef.current], k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || !it || !('post' in it) || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return; if (k === 'l') vote(it.post, 1); else if (k === 'x') vote(it.post, -1); else if (k === 's') save(it.post); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [on, vote]);
  useEffect(() => { if (on && !items.length) glowTopic('space'); }, [on, items.length]);
  // Players are heavy, so only three: the one playing or in the middle, and the nearest video either side. Covered by a full-screen video, only the one you left. On another tab, none.
  const near = useMemo(() => {
    if (!here) return new Set<string>(); if (!on) return new Set([play]);
    const out = new Set<string>(), vid = (i: number) => { const x = items[i]; return !!x && 'post' in x && x.post.kind === 'video'; }, p = items.findIndex((x) => x.key === play), c = p < 0 ? mid : p;
    if (vid(c)) out.add(items[c].key); for (let i = c + 1; i <= c + 5; i++) if (vid(i)) { out.add(items[i].key); break; } for (let i = c - 1; i >= c - 3; i--) if (vid(i)) { out.add(items[i].key); break; }
    return out;
  }, [items, mid, play, here, on]);
  const [a, z] = seen.split(',').map(Number), today = localMD(Date.now());
  return <div ref={box} className="home" tabIndex={-1} aria-label="Posts">
    <header className="top"><h1>SmartScroll</h1></header>
    <div ref={rows}>{items.map((it, i) => <Row key={it.key} it={it} active={on && i >= a && i <= z} playing={on && it.key === play} near={near.has(it.key)} today={today} onVote={vote} onGone={gone} watch={watch} />)}</div>
    {!items.length && <p className="empty">{TOPIC_IDS.every((t) => topicWeight(getTaste(), t) <= 0) ? 'Every topic is turned down to zero. Turn one up under You, in Your mix.' : 'Nothing to show right now.'}</p>}
  </div>;
}
const Row = memo(function Row({ it, active, playing, near, today, onVote, onGone, watch }: { it: Item; active: boolean; playing: boolean; near: boolean; today: string; onVote: Vote; onGone: (key: string) => void; watch: Watch }) {
  if ('soft' in it) { const m = messageById(it.soft)!; return <aside className="hpost softpost"><h2>{m.big}</h2><p>{m.small}</p></aside>; }
  if ('shelf' in it) { const { topic, picks } = it.shelf, posts = picks.map((p) => p.post as VideoPost); return <section className="hpost shelfpost" aria-label={`New in ${TOPICS[topic].name}`}><h2>New in {TOPICS[topic].name}</h2><Shelf posts={posts} onOpen={(i) => watch(posts, i)} /></section>; }
  return <Inline post={it.post} note={it.pick.repeat ? 'You’ve seen this' : it.pick.why === 'explore' ? 'Not your usual' : ''} today={today} active={active} playing={playing} near={near} onVote={onVote} onGone={() => onGone(it.key)} onWatch={() => watch([it.post], 0)} />;
});
/** Videos side by side. */
export const Shelf = ({ posts, onOpen }: { posts: VideoPost[]; onOpen: (i: number) => void }) => <div className="shelf">{posts.map((p, i) => <button key={p.id} onClick={() => onOpen(i)}><i><Still yt={p.yt} lazy /></i><span>{p.title}</span></button>)}</div>;
