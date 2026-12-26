import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { fresh, tick, type CheckIn } from './checkin';
import { Feed, tasteFrom, type Reaction, type Taste } from './rank';
import { TOPIC_IDS, type Topic } from './topics';
import type { Kind, Post } from './types';
import { CARDS } from '../../content/cards';
import { fullTitle } from './cards';

export interface Seen { id: string; t: number; title: string; topic: Topic; kind: Kind; learned?: string }
export interface Saved { id: string; t: number; post: Post }
export interface Day { day: string; ms: number; posts: number; topics: Partial<Record<Topic, number>> }
class DB extends Dexie {
  seen!: Table<Seen, string>; saved!: Table<Saved, string>; reactions!: Table<Reaction, string>; days!: Table<Day, string>;
  constructor() { super('smartscroll'); this.version(1).stores({ seen: 'id, t', saved: 'id, t', reactions: 'id, t', days: 'day' }); }
}
export const db = new DB();
export interface Settings { picks: Topic[]; mix: Partial<Record<Topic, number>>; sound: boolean; theme: 'dark' | 'light' | 'auto'; calm: boolean; minutes: 10 | 15 | 20; started: boolean }
const DEFAULTS: Settings = { picks: [], mix: {}, sound: false, theme: 'dark', calm: false, minutes: 15, started: false };
interface State { ready: boolean; offline: boolean; updated?: string; posts: Post[]; seen: Map<string, number>; saved: Map<string, Saved>; reactions: Map<string, Reaction>; days: Map<string, Day>; settings: Settings; check: CheckIn; visitSeen: Seen[]; toast?: { text: string; undo?: () => void; n: number } }

const load = <T,>(k: string, or: T): T => { try { const v = localStorage.getItem('ss:' + k); return v ? { ...or, ...JSON.parse(v) } : or; } catch { return or; } };
const keep = (k: string, v: unknown) => { try { localStorage.setItem('ss:' + k, JSON.stringify(v)); } catch { /* storage full or blocked: carry on for this visit */ } };
let state: State = { ready: false, offline: false, posts: [], seen: new Map(), saved: new Map(), reactions: new Map(), days: new Map(), settings: load('settings', DEFAULTS), check: load('check', fresh(Date.now())), visitSeen: [] };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => pick(state));
export const limit = () => state.settings.minutes * 60e3;

export let feed: Feed;
let taste: Taste | null = null;
export const getTaste = () => (taste ??= tasteFrom(state.settings.picks, state.settings.mix, [...state.reactions.values()].sort((a, b) => a.t - b.t)));
const live = () => new Map(state.seen);

/** With no internet only the drawn cards work, so the feed uses just those. */
const pool = () => (state.offline ? CARDS.filter((c) => c.visual.type !== 'story') : state.posts);
function setOffline(offline: boolean) { if (offline === state.offline) return; set({ offline }); feed?.setPool(pool()); }
const reach = () => fetch('https://www.youtube.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000) }).then(() => true, () => false);
/** The browser often says it's online when it isn't, so this asks. */
async function checkOnline() { setOffline(!navigator.onLine || !(await reach())); }
async function loadFeed(): Promise<boolean> {
  try {
    const r = await fetch('./feed/feed.json', { cache: 'no-cache' }); if (!r.ok) throw 0;
    const d = (await r.json()) as { updated: string; posts: Post[] };
    if (d.updated !== state.updated) { set({ posts: [...CARDS, ...d.posts], updated: d.updated }); feed?.setPool(pool()); }
    return !r.headers.has('x-saved');
  } catch { if (!state.posts.length) set({ posts: CARDS }); return false; }
}
export async function start() {
  try {
    const [seen, saved, reactions, days] = await Promise.all([db.seen.toArray(), db.saved.toArray(), db.reactions.toArray(), db.days.toArray()]);
    set({ seen: new Map(seen.map((s) => [s.id, s.t])), saved: new Map(saved.map((s) => [s.id, s])), reactions: new Map(reactions.map((r) => [r.id, r])), days: new Map(days.map((d) => [d.day, d])), visitSeen: seen.filter((s) => s.t >= state.check.visitStart).sort((a, b) => a.t - b.t) });
  } catch { /* private window without storage: the app still works for this visit */ }
  if (!(await loadFeed()) || !navigator.onLine) await checkOnline();
  feed = new Feed(pool(), live());
  set({ ready: true });
  addEventListener('online', () => { void checkOnline(); void loadFeed(); }); addEventListener('offline', () => setOffline(true));
  setInterval(() => { if (state.offline && document.visibilityState === 'visible') void checkOnline(); }, 15e3);
  const beat = () => {
    const on = document.visibilityState === 'visible' && state.settings.started;
    // Read what is saved first, so two open tabs share one clock.
    const was = load('check', state.check), now = Date.now(), n = tick(was, now, on, limit());
    if (n !== was || was.phase !== state.check.phase) { if (n.visitStart !== was.visitStart) set({ visitSeen: [] }); setCheck(n); }
    const add = n.visit - was.visit; if (add > 0) addDay((d) => ({ ...d, ms: d.ms + add }));
  };
  beat(); setInterval(beat, 1000); document.addEventListener('visibilitychange', beat);
  setInterval(loadFeed, 30 * 60e3);
}
export const setCheck = (c: CheckIn) => { keep('check', c); set({ check: c }); };
export function setSettings(p: Partial<Settings>) { const settings = { ...state.settings, ...p }; keep('settings', settings); taste = null; set({ settings }); }

export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let dayTimer = 0;
function addDay(f: (d: Day) => Day) {
  const day = dayKey(), d = f(state.days.get(day) ?? { day, ms: 0, posts: 0, topics: {} });
  state.days.set(day, d); // not worth redrawing for
  if (!dayTimer) dayTimer = window.setTimeout(() => { dayTimer = 0; db.days.put(state.days.get(day)!).catch(() => {}); }, 4000);
}
/** Called once a post has been on screen long enough to count. */
export function markSeen(p: Post) {
  const s: Seen = { id: p.id, t: Date.now(), title: fullTitle(p), topic: p.topic, kind: p.kind, ...(p.kind === 'card' && { learned: p.learned }) };
  if (!state.visitSeen.some((x) => x.id === p.id)) { addDay((d) => ({ ...d, posts: d.posts + 1, topics: { ...d.topics, [p.topic]: (d.topics[p.topic] ?? 0) + 1 } })); state.visitSeen = [...state.visitSeen, s]; }
  state.seen.set(p.id, s.t); db.seen.put(s).catch(() => {});
}
let toastN = 0;
export function toast(text: string, undo?: () => void) { const n = ++toastN; set({ toast: { text, undo, n } }); setTimeout(() => state.toast?.n === n && set({ toast: undefined }), undo ? 4500 : 2200); }

export function react(p: Post, v: 1 | -1) {
  const m = new Map(state.reactions), had = m.get(p.id);
  if (had?.v === v) { m.delete(p.id); db.reactions.delete(p.id).catch(() => {}); }
  else { const r: Reaction = { id: p.id, v, t: Date.now(), topic: p.topic, tags: p.tags }; m.set(p.id, r); db.reactions.put(r).catch(() => {}); feed.react(v, p.topic, p.tags); }
  taste = null; set({ reactions: m }); return m.get(p.id)?.v ?? 0;
}
export function save(p: Post) {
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
  const d = JSON.parse(await file.text());
  if (d.app !== 'smartscroll' || !Array.isArray(d.saved) || !Array.isArray(d.reactions) || !Array.isArray(d.seen) || !Array.isArray(d.days)) throw new Error('That isn’t a SmartScroll backup');
  if (d.saved.some((s: Saved) => !/^https:/.test(s.post?.source?.url ?? ''))) throw new Error('That backup has links that aren’t safe to open');
  const picks = (d.settings?.picks ?? []).filter((t: Topic) => TOPIC_IDS.includes(t));
  await db.transaction('rw', db.seen, db.saved, db.reactions, db.days, async () => { await Promise.all([db.seen.clear(), db.saved.clear(), db.reactions.clear(), db.days.clear()]); await Promise.all([db.seen.bulkPut(d.seen), db.saved.bulkPut(d.saved), db.reactions.bulkPut(d.reactions), db.days.bulkPut(d.days)]); });
  setSettings({ ...d.settings, picks, started: true }); location.reload();
}
/** Clears likes, saves and history. The check-in clock is kept, or this would be a way round it. */
export async function wipe() { await Promise.all([db.seen.clear(), db.saved.clear(), db.reactions.clear(), db.days.clear()]); setSettings(DEFAULTS); location.reload(); }
