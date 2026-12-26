import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { passPost, sawSoft } from '../lib/checkin';
import { PALETTE } from '../lib/cards';
import { messageById } from '../lib/messages';
import { checkOnline, feed as ranker, get, getTaste, markSeen, react, save, setCheck, setSettings, share, toast, unreact, useStore } from '../lib/store';
import { localMD, topicWeight, type Picked } from '../lib/rank';
import { TOPICS, subjectOf, topicsOf, TOPIC_IDS } from '../lib/topics';
import type { Post } from '../lib/types';
import { Card } from '../posts/Card';
import { Demo, News, Past, Picture } from '../posts/Media';
import { Video } from '../posts/Video';
import { Icon } from './icons';

type Item = { key: string; post: Post; pick?: Picked } | { key: string; soft: string };
const AHEAD = 7, desktop = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const GLIDE = 300;

/** With no list it is the endless feed. With a list (a topic, a search, saved posts) it shows those. */
export function Feed({ list, from = 0, on, onEnd }: { list?: Post[]; from?: number; on: boolean; onEnd?: () => void }) {
  const box = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), mouse = useRef(desktop()).current, n = useRef(0), far = useRef(from), ready = useStore((s) => s.ready);
  const make = useCallback((count: number): Item[] => { const out: Item[] = []; for (let i = 0; i < count; i++) { const p = ranker.next(getTaste()); if (!p) break; out.push({ key: 'k' + n.current++, post: p.post, pick: p }); } return out; }, []);
  const [items, setItems] = useState<Item[]>(() => (list ? list.map((post, i) => ({ key: 'l' + i, post })) : ready ? make(AHEAD + 1) : []));
  const [at, setAt] = useState(from), [still, setStill] = useState(from), atRef = useRef(from), itemsRef = useRef(items), busy = useRef(false), timer = useRef(0), nextSoft = useRef<string | null>(null), [tick, bump] = useState(0);
  itemsRef.current = items; atRef.current = at;
  const height = () => box.current?.getBoundingClientRect().height || 1; // not clientHeight: that rounds, and the error grows with every post

/** Puts the feed at a position. With a mouse it really scrolls; on touchscreens it slides, because the browser's own snapping drops fast flicks. */
  const place = useCallback((y: number, glide = false) => {
    if (mouse) { box.current!.scrollTo({ top: y, behavior: glide ? 'smooth' : 'auto' }); return; }
    const t = track.current!; t.style.transition = glide ? `transform ${GLIDE}ms cubic-bezier(0.2, 0.8, 0.25, 1)` : 'none'; t.style.transform = `translate3d(0, ${-y}px, 0)`;
  }, [mouse]);
  useLayoutEffect(() => place(from * height()), []); // eslint-disable-line
  // Keeps enough posts ready ahead, drops ones whose picture or video failed, and slips in the soft check-in cards.
  const broken = useRef(new Set<string>());
  useEffect(() => {
    let l = itemsRef.current; const bad = l.filter((x, i) => broken.current.has(x.key) && i >= at); if (bad.length && l.length > bad.length) { l = l.filter((x) => !bad.includes(x)); bad.forEach((b) => broken.current.delete(b.key)); }
    const soft = nextSoft.current; if (soft) { nextSoft.current = null; const i = Math.min(at + 1, l.length); l = [...l.slice(0, i), { key: 's' + n.current++, soft }, ...l.slice(i)]; }
    if (!list && l.length - at <= AHEAD) l = [...l, ...make(AHEAD + 2 - (l.length - at))];
    if (l !== itemsRef.current) setItems(l);
  }, [at, tick, list, make]);

  const go = useCallback((i: number) => {
    const el = box.current; if (!el || (mouse && busy.current)) return;
    if (!list && i > itemsRef.current.length - 1) toast('No more posts. Check Your mix, under You.');
    i = Math.max(0, Math.min(itemsRef.current.length - 1, i)); const calm = get().settings.calm, ms = calm ? 60 : mouse ? 480 : GLIDE + 40;
    // With a mouse, input is held off while it slides, so one flick of a wheel or trackpad moves one post.
    busy.current = true; if (mouse) el.style.overflowY = 'hidden'; atRef.current = i; setAt(i); place(i * height(), !calm);
    clearTimeout(timer.current); timer.current = window.setTimeout(() => { if (mouse) el.style.overflowY = ''; busy.current = false; if (mouse) place(i * height()); setStill(i); }, ms);
  }, [mouse, place, list]);
  useEffect(() => {
    const el = box.current!, size = new ResizeObserver(() => place(atRef.current * height())); size.observe(el);
    if (mouse) {
      const scroll = () => { if (busy.current) return; const d = el.scrollTop - atRef.current * height(); if (Math.abs(d) > 6) go(atRef.current + Math.sign(d)); };
      el.addEventListener('scroll', scroll, { passive: true }); return () => { el.removeEventListener('scroll', scroll); size.disconnect(); };
    }
    let g: { x: number; y: number; from: number; drag: boolean; trail: [number, number][] } | null = null;
    const start = (e: TouchEvent) => { if (e.touches.length > 1) { const mid = g?.drag; g = null; if (mid) go(atRef.current); return; } const t = e.touches[0], now = new DOMMatrix(getComputedStyle(track.current!).transform).m42; g = { x: t.clientX, y: t.clientY, from: -now, drag: false, trail: [[e.timeStamp, t.clientY]] }; };
    const move = (e: TouchEvent) => {
      if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.drag) {
        if (Math.hypot(dx, dy) < 7) return;
        const inner = (e.target as HTMLElement).closest<HTMLElement>('.open'), room = inner && (dy < 0 ? inner.scrollTop + inner.clientHeight < inner.scrollHeight - 1 : inner.scrollTop > 0);
        if (Math.abs(dx) > Math.abs(dy) || room) { g = null; return; } // a slider, or long text that can still scroll
        g.drag = true; clearTimeout(timer.current);
      }
      if (e.cancelable) e.preventDefault();
      const y = g.from - dy, last = (itemsRef.current.length - 1 + (list ? 1 : 0)) * height();
      place(y < 0 ? y * 0.3 : y > last ? last + (y - last) * 0.3 : y); g.trail.push([e.timeStamp, t.clientY]); if (g.trail.length > 12) g.trail.shift();
    };
    const end = (e: TouchEvent) => {
      if (!g?.drag) { if (g && Math.abs(g.from - atRef.current * height()) > 1) go(atRef.current); g = null; return; }
      const [t1, y1] = g.trail.at(-1)!, at90 = g.trail.findIndex(([t]) => t1 - t < 90), [t0, y0] = g.trail[Math.max(0, Math.min(at90, g.trail.length - 2))], /* at least two points, or one stutter would hide a flick */ v = e.timeStamp - t1 > 90 ? 0 : (y0 - y1) / Math.max(1, t1 - t0), moved = g.y - y1, h = height();
      const step = v > 0.25 && moved > 0 ? 1 : v < -0.25 && moved < 0 ? -1 : Math.abs(moved) > h * 0.18 && Math.abs(v) < 0.25 ? Math.sign(moved) : 0;
      g = null; go(atRef.current + step);
    };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    return () => { size.disconnect(); el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
  }, [go, mouse, place, list]);

  // The number of slides is fixed far ahead. Only what is inside them changes, so nothing can shift under your finger.
  const slots = list ? items.length : Math.ceil((items.length + 40) / 400) * 400;
  const cur = items[at];
  useEffect(() => { // counts a post once it has been on screen for a moment
    if (!on || !cur) return;
    if ('soft' in cur) { setCheck(sawSoft(get().check, cur.soft, Date.now())); return; }
    const t = setTimeout(() => markSeen(cur.post), 1200); return () => clearTimeout(t);
  }, [cur?.key, on]); // eslint-disable-line
  useEffect(() => { // soft check-in cards, in every list, not only the endless one
    if (at <= far.current) return; far.current = at;
    const [c, soft] = passPost(get().check); setCheck(c);
    if (soft) { nextSoft.current = soft; bump((x) => x + 1); }
  }, [at]);

  /** Picks the posts further down again. The ones dropped were never shown, so they go back in the pile. */
  const refill = useCallback((keepNext: number, first?: () => void) => {
    const l = itemsRef.current, cutAt = atRef.current + 1 + keepNext; ranker.giveBack(l.slice(cutAt).flatMap((x) => ('post' in x && x.pick ? [x.pick] : []))); first?.();
    const kept = l.slice(0, cutAt), next = [...kept, ...make(AHEAD + 1 + atRef.current + 1 - kept.length)]; itemsRef.current = next; setItems(next);
  }, [make]);
  const offline = useStore((s) => s.offline), wish = useStore((s) => s.settings), want = JSON.stringify([wish.picks, wish.mix, offline]), applied = useRef(want);
  useEffect(() => { // the sliders moved, or the internet went or came back
    if (list || !(on || offline) || applied.current === want) return; applied.current = want; refill(0);
  }, [want, on, list, offline, refill]);

  const gone = useCallback((key: string) => { broken.current.add(key); bump((x) => x + 1); void checkOnline(); }, []);
  useEffect(() => { if (at > items.length - 1 && items.length) setAt(items.length - 1); }, [items.length, at]);
  const vote = useCallback((p: Post, v: 1 | -1) => {
    let now = 0; if (list) now = react(p, v); else refill(1, () => { now = react(p, v); });
    if (v === 1) { if (now) toast(`More like this: ${subjectOf(p)}`); } else if (now) { toast(`Less like this: ${subjectOf(p)}`, () => { unreact(p.id); toast('Undone'); }); setTimeout(() => 'post' in (itemsRef.current[atRef.current] ?? {}) && (itemsRef.current[atRef.current] as { post: Post }).post === p && go(atRef.current + 1), 500); }
  }, [list, refill, go]);

  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      const it = itemsRef.current[atRef.current], p = it && 'post' in it ? it.post : null, k = e.key.toLowerCase();
      if (k === 'arrowdown' || k === 'j' || k === 'pagedown') go(atRef.current + 1); else if (k === 'arrowup' || k === 'k' || k === 'pageup') go(atRef.current - 1);
      else if (k === 'm') setSettings({ sound: !get().settings.sound }); else if (p && k === 'l') vote(p, 1); else if (p && k === 'x') vote(p, -1); else if (p && k === 's') save(p); else return;
      e.preventDefault();
    };
    // Clicking a video gives it the keyboard; take it back so the arrow keys keep working.
    const blur = () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') { (document.activeElement as HTMLElement).blur(); window.focus(); } }, 50);
    addEventListener('keydown', key); addEventListener('blur', blur); return () => { removeEventListener('keydown', key); removeEventListener('blur', blur); };
  }, [on, go, vote]);

  const today = localMD(Date.now());
  return (
    <div className="feedwrap">
      <div ref={box} className={'feed' + (mouse ? '' : ' touch')} data-at={at} tabIndex={-1} aria-label="Posts"><div ref={track} className="track">
        {Array.from({ length: slots }, (_, i) => { const it = items[i], near = Math.abs(i - at) <= (i > at ? 2 : 1); return <section key={i} className="slide" aria-hidden={i !== still && i !== at} inert={i !== still && i !== at}>{near && it && ('soft' in it ? <Soft key={it.key} id={it.soft} /> : <Slide key={it.key} post={it.post} repeat={it.pick?.repeat} outside={it.pick?.why === 'explore'} today={today} active={on && i === at} onVote={vote} onGone={() => gone(it.key)} />)}</section>; })}
        {!list && !items.length && ready && <section className="slide endlist"><p>{TOPIC_IDS.every((t) => topicWeight(getTaste(), t) <= 0) ? 'Every topic is turned down to zero. Turn one up under You, in Your mix.' : 'Nothing to show right now.'}</p></section>}
        {!!list && <section className="slide endlist"><p>That’s all of these.</p>{onEnd && <button className="btn" onClick={onEnd}>Back</button>}</section>}
      </div></div>
      <div className="arrows"><button aria-label="Previous post" disabled={at === 0} onClick={() => go(at - 1)}><Icon name="up" /></button><button aria-label="Next post" onClick={() => go(at + 1)}><Icon name="down" /></button></div>
    </div>
  );
}
function Soft({ id }: { id: string }) { const m = messageById(id)!; return <div className="soft"><h2>{m.big}</h2><p>{m.small}</p></div>; }

function Slide({ post, repeat, outside, today, active, onVote, onGone }: { post: Post; repeat?: boolean; outside?: boolean; today: string; active: boolean; onVote: (p: Post, v: 1 | -1) => void; onGone: () => void }) {
  const pal = PALETTE[post.topic], card = post.kind === 'card';
  const style = { '--c-bg': pal.bg, '--c-ink': pal.ink, '--c-pop': pal.pop, '--c-alt': pal.alt, '--c-soft': pal.soft } as CSSProperties;
  return (
    <div className={`post k-${post.kind}`} style={style}>
      <div className="stage">
        {post.kind === 'video' ? <Video post={post} active={active} onGone={onGone} /> : post.kind === 'demo' ? <Demo post={post} active={active} onGone={onGone} /> : post.kind === 'news' ? <News post={post} onGone={onGone} /> : post.kind === 'picture' ? <Picture post={post} onGone={onGone} /> : post.kind === 'past' ? <Past post={post} today={post.md === today} onGone={onGone} /> : <Card post={post} active={active} />}
      </div>
      {post.kind === 'video' && <div className="caption"><h2>{post.title}</h2><p>{post.channel}{post.promo ? ' (their own post)' : ''}</p></div>}
      <Dock post={post} onVote={onVote} note={repeat ? 'You’ve seen this' : outside ? 'Not your usual' : ''} onCard={card} />
    </div>
  );
}
function Dock({ post, onVote, note, onCard }: { post: Post; onVote: (p: Post, v: 1 | -1) => void; note: string; onCard: boolean }) {
  const v = useStore((s) => s.reactions.get(post.id)?.v), saved = useStore((s) => s.saved.has(post.id)), sound = useStore((s) => s.settings.sound), [pop, setPop] = useState(0);
  return (
    <div className={'dock' + (onCard ? ' oncard' : '') + (post.kind === 'video' && !sound ? ' tight' : '')}>
      <button className={v === 1 ? 'lit' : ''} aria-pressed={v === 1} aria-label="Like: show more of this" onClick={() => { if (v !== 1) setPop(pop + 1); onVote(post, 1); }}><span key={pop} className={pop ? 'pop' : ''}><Icon name="like" fill={v === 1} /></span></button>
      <button className={v === -1 ? 'lit' : ''} aria-pressed={v === -1} aria-label="Less like this" onClick={() => onVote(post, -1)}><Icon name="less" /></button>
      <button className={saved ? 'lit' : ''} aria-pressed={saved} aria-label="Save" onClick={() => save(post)}><Icon name="saved" fill={saved} /></button>
      <button aria-label="Share" onClick={() => share(post)}><Icon name="share" /></button>
      <span className="note">{note || topicsOf(post).slice(0, 2).map((t) => TOPICS[t].name).join(' · ')}</span>
      {post.kind === 'video' && <button aria-label={sound ? 'Turn sound off' : 'Turn sound on'} aria-pressed={sound} className={sound ? '' : 'soundoff'} onClick={() => setSettings({ sound: !sound })}><Icon name={sound ? 'sound' : 'mute'} />{!sound && <b>Sound</b>}</button>}
      <a aria-label={`Open the source: ${post.source.name}`} title={post.source.name} href={post.source.url} target="_blank" rel="noreferrer"><Icon name="link" /></a>
    </div>
  );
}
