import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { cleanBackup, cleanLog, cleanSettings } from './backup';
import { fresh, tick, type CheckIn } from './checkin';
import { Feed, REELS, tasteFrom, type Reaction, type Taste } from './rank';
import type { Topic } from './topics';
import type { Kind, Post } from './types';
import { CARDS } from '../../content/cards';
import { fullTitle } from './cards';
import { messageById } from './messages';

export interface Seen { id: string; t: number; title: string; topic: Topic; kind: Kind; learned?: string }
export interface Saved { id: string; t: number; post: Post }
export interface Day { day: string; ms: number; posts: number; topics: Partial<Record<Topic, number>> }
class DB extends Dexie {
  seen!: Table<Seen, string>; saved!: Table<Saved, string>; reactions!: Table<Reaction, string>; days!: Table<Day, string>;
  constructor() { super('smartscroll'); this.version(1).stores({ seen: 'id, t', saved: 'id, t', reactions: 'id, t', days: 'day' }); }
}
export const db = new DB();
export interface Settings { picks: Topic[]; mix: Partial<Record<Topic, number>>; /** Narrow topics picked at sign-up. */ subs: string[]; sound: boolean; calm: boolean; minutes: 10 | 15 | 20; started: boolean }
const DEFAULTS: Settings = { picks: [], mix: {}, subs: [], sound: false, calm: false, minutes: 15, started: false };
interface State { ready: boolean; offline: boolean; updated?: string; posts: Post[]; seen: Map<string, number>; saved: Map<string, Saved>; reactions: Map<string, Reaction>; days: Map<string, Day>; settings: Settings; check: CheckIn; visitSeen: Seen[]; toast?: { text: string; undo?: () => void; n: number } }

const load = <T,>(k: string, or: T): T => { try { const v = localStorage.getItem('ss:' + k); return v ? { ...or, ...JSON.parse(v) } : or; } catch { return or; } };
let blocked = false; // storage full or switched off: what's in memory then counts for the rest of the visit
const keep = (k: string, v: unknown) => { try { localStorage.setItem('ss:' + k, JSON.stringify(v)); blocked = false; } catch { blocked = true; } };
const loadSettings = (or: Settings) => cleanSettings(load<unknown>('settings', or), or);
function loadCheck(or: CheckIn): CheckIn { const c = load('check', or), n = (x: unknown) => typeof x === 'number' && Number.isFinite(x); return ['free', 'stop', 'ask', 'done'].includes(c.phase) && [c.active, c.visit, c.visitStart, c.last, c.softIn].every(n) && Array.isArray(c.recent) && Array.isArray(c.log) && (c.phase !== 'stop' || messageById(c.msg)) && (c.phase !== 'ask' || messageById(c.ask)) ? c : or; }
let state: State = { ready: false, offline: false, posts: [], seen: new Map(), saved: new Map(), reactions: new Map(), days: new Map(), settings: loadSettings(DEFAULTS), check: loadCheck(fresh(Date.now())), visitSeen: [] };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => pick(state));
export const limit = () => state.settings.minutes * 60e3;

/** The Feed tab and the Reels tab pick separately, but share what's been used, so nothing turns up in both. */
export let feed: Feed, reels: Feed;
let used = new Map<string, number>();
const setPools = () => { feed?.setPool(pool()); reels?.setPool(pool()); };
let taste: Taste | null = null;
export const getTaste = () => (taste ??= tasteFrom(state.settings.picks, state.settings.mix, [...state.reactions.values()].sort((a, b) => a.t - b.t), state.settings.subs));

/** With no internet only the drawn cards work, so the feed uses just those. */
const pool = () => (state.offline ? CARDS.filter((c) => c.visual.type !== 'story') : state.posts);
function setOffline(offline: boolean) { if (offline === state.offline) return; set({ offline }); setPools(); }
const reach = () => fetch('https://www.youtube.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000) }).then(() => true, () => false);
/** The browser often says it's online when it isn't, so this asks. */
let asking: Promise<void> | null = null;
export const checkOnline = () => (asking ??= (async () => setOffline(!navigator.onLine || !(await reach())))().finally(() => { asking = null; }));
async function loadFeed(): Promise<boolean> {
  try {
    const r = await fetch('./feed/feed.json', { cache: 'no-cache' }); if (!r.ok) throw 0;
    const d = (await r.json()) as { updated: string; posts: Post[] };
    if (d.updated !== state.updated) { set({ posts: [...CARDS, ...d.posts], updated: d.updated }); setPools(); }
    return !r.headers.has('x-saved');
  } catch { if (!state.posts.length) set({ posts: CARDS }); return false; }
}
export async function start() {
  try {
    const [seen, saved, reactions, days] = await Promise.all([db.seen.toArray(), db.saved.toArray(), db.reactions.toArray(), db.days.toArray()]);
    set({ seen: new Map(seen.map((s) => [s.id, s.t])), saved: new Map(saved.map((s) => [s.id, s])), reactions: new Map(reactions.map((r) => [r.id, r])), days: new Map(days.map((d) => [d.day, d])), visitSeen: seen.filter((s) => s.t >= state.check.visitStart).sort((a, b) => a.t - b.t) });
  } catch { /* private window without storage: the app still works for this visit */ }
  const net = checkOnline(); await loadFeed(); await Promise.race([net, new Promise((r) => setTimeout(r, 1500))]);
  used = new Map(state.seen); feed = new Feed(pool(), used); reels = new Feed(pool(), used, Math.random, REELS);
  set({ ready: true });
  addEventListener('online', () => { void checkOnline(); void loadFeed(); }); addEventListener('offline', () => setOffline(true));
  setInterval(() => { if (state.offline && document.visibilityState === 'visible') void checkOnline(); }, 15e3);
  // A Short is three minutes at most, so five minutes without a touch means nobody is there and the clock pauses.
  let touched = Date.now(); for (const e of ['pointerdown', 'pointermove', 'touchmove', 'keydown', 'wheel', 'blur', 'focus']) addEventListener(e, () => { touched = Date.now(); }, { passive: true });
  const beat = () => {
    const on = document.visibilityState === 'visible' && state.settings.started && Date.now() - touched < 5 * 60e3;
    // Read what is saved first, so two open tabs share one clock.
    const was = blocked ? state.check : loadCheck(state.check), now = Date.now(), n = tick(was, now, on, limit());
    if (n !== was || was.phase !== state.check.phase) { if (n.visitStart !== was.visitStart) set({ visitSeen: [] }); setCheck(n); }
    const add = n.visit - was.visit; if (add > 0) addDay({ ms: add });
  };
  beat(); setInterval(beat, 1000); document.addEventListener('visibilitychange', beat);
  setInterval(loadFeed, 30 * 60e3);
  addEventListener('storage', (e) => { if (e.key === 'ss:settings') { taste = null; set({ settings: loadSettings(state.settings) }); } }); // changed in another tab
}
export const setCheck = (c: CheckIn) => { keep('check', c); set({ check: c }); };
export function setSettings(p: Partial<Settings>) { const settings = { ...(blocked ? state.settings : loadSettings(state.settings)), ...p }; keep('settings', settings); taste = null; set({ settings }); }

export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
type Add = { ms?: number; topic?: Topic };
let dayTimer = 0, waiting: [string, Add][] = [];
const plus = (d: Day | undefined, day: string, a: Add): Day => { const x = d ?? { day, ms: 0, posts: 0, topics: {} }; return { ...x, ms: x.ms + (a.ms ?? 0), posts: x.posts + (a.topic ? 1 : 0), topics: a.topic ? { ...x.topics, [a.topic]: (x.topics[a.topic] ?? 0) + 1 } : x.topics }; };
/** Adds to what is stored instead of overwriting it, so two open tabs both count. */
function addDay(a: Add) {
  const day = dayKey(); state.days.set(day, plus(state.days.get(day), day, a)); waiting.push([day, a]); // not worth redrawing for
  if (!dayTimer) dayTimer = window.setTimeout(saveDays, 4000);
}
function saveDays() {
  dayTimer = 0; const l = waiting; waiting = [];
  db.transaction('rw', db.days, async () => { for (const day of new Set(l.map(([k]) => k))) { const d = l.filter(([k]) => k === day).reduce((x, [, a]) => plus(x, day, a), await db.days.get(day)); await db.days.put(d!); state.days.set(day, d!); } }).then(() => { for (const [day, a] of waiting) state.days.set(day, plus(state.days.get(day), day, a)); }).catch(() => {});
}
addEventListener('pagehide', () => { if (waiting.length) { clearTimeout(dayTimer); saveDays(); } });
/** Called once a post has been on screen long enough to count. */
export function markSeen(p: Post) {
  const s: Seen = { id: p.id, t: Date.now(), title: fullTitle(p), topic: p.topic, kind: p.kind, ...(p.kind === 'card' && { learned: p.learned }) };
  if (!state.visitSeen.some((x) => x.id === p.id)) { addDay({ topic: p.topic }); state.visitSeen = [...state.visitSeen, s]; }
  state.seen.set(p.id, s.t); used.set(p.id, s.t); db.seen.put(s).catch(() => {});
}
let toastN = 0;
export function toast(text: string, undo?: () => void) { const n = ++toastN; set({ toast: { text, undo, n } }); setTimeout(() => state.toast?.n === n && set({ toast: undefined }), undo ? 4500 : 2200); }

let asked = false;
/** Asks the browser not to clear likes and saves when the phone runs low on space. */
const guard = () => { if (asked) return; asked = true; navigator.storage?.persist?.().catch(() => {}); };
/** Takes a like or dislike back. Safe to call twice. */
export function unreact(id: string) { if (!state.reactions.has(id)) return; const m = new Map(state.reactions); m.delete(id); db.reactions.delete(id).catch(() => {}); taste = null; set({ reactions: m }); }
export function react(p: Post, v: 1 | -1) {
  guard();
  const m = new Map(state.reactions), had = m.get(p.id);
  if (had?.v === v) { m.delete(p.id); db.reactions.delete(p.id).catch(() => {}); }
  else { const r: Reaction = { id: p.id, v, t: Date.now(), topic: p.topic, tags: p.tags }; m.set(p.id, r); db.reactions.put(r).catch(() => {}); feed.react(v, p); reels.react(v, p); }
  taste = null; set({ reactions: m }); return m.get(p.id)?.v ?? 0;
}
export function save(p: Post) {
  guard();
  const m = new Map(state.saved);
  if (m.has(p.id)) { const s = m.get(p.id)!; m.delete(p.id); db.saved.delete(p.id).catch(() => {}); toast('Removed from Saved', () => { const x = new Map(state.saved); x.set(p.id, s); db.saved.put(s).catch(() => {}); set({ saved: x, toast: undefined }); }); }
  else { const s = { id: p.id, t: Date.now(), post: p }; m.set(p.id, s); db.saved.put(s).catch(() => toast('Couldn’t save that, your browser storage is full')); toast('Saved'); }
  set({ saved: m });
}
export async function share(p: Post) {
  const url = p.source.url, title = fullTitle(p), data = { title, text: title, url };
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share(data); else { await navigator.clipboard.writeText(`${title}\n${url}`); toast('Link copied'); } } catch (e) { if ((e as Error).name !== 'AbortError') toast('Couldn’t copy the link'); }
}

export async function backup() {
  const [seen, saved, reactions, days] = await Promise.all([db.seen.toArray(), db.saved.toArray(), db.reactions.toArray(), db.days.toArray()]);
  const blob = new Blob([JSON.stringify({ app: 'smartscroll', v: 1, settings: state.settings, check: { log: state.check.log }, seen, saved, reactions, days })], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `smartscroll-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function restore(file: File) {
  const d = cleanBackup(JSON.parse(await file.text()), CARDS, DEFAULTS); // checked in full before anything here is touched
  await db.transaction('rw', db.seen, db.saved, db.reactions, db.days, async () => { await Promise.all([db.seen.clear(), db.saved.clear(), db.reactions.clear(), db.days.clear()]); await Promise.all([db.seen.bulkPut(d.seen), db.saved.bulkPut(d.saved), db.reactions.bulkPut(d.reactions), db.days.bulkPut(d.days)]); });
  waiting = []; const old = new Set(state.check.log.map((o) => o.t)); setCheck({ ...state.check, log: cleanLog([...d.log.filter((o) => !old.has(o.t)), ...state.check.log].sort((x, y) => x.t - y.t)) });
  setSettings(d.settings); location.reload();
}
export async function wipe() { waiting = []; await Promise.all([db.seen.clear(), db.saved.clear(), db.reactions.clear(), db.days.clear()]); setSettings(DEFAULTS); location.reload(); }
