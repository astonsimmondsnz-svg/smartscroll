/** Checks a backup, or anything else saved earlier, before the app trusts it. Rows that don't make sense are left out. */
import type { Outcome } from './checkin';
import type { Reaction } from './rank';
import type { Day, Saved, Seen, Settings } from './store';
import { SUBTOPICS, TOPIC_IDS, type Topic } from './topics';
import type { CardPost, Kind, Post } from './types';

const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x), txt = (x: unknown): x is string => typeof x === 'string' && x.length > 0, num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const topic = (x: unknown): x is Topic => TOPIC_IDS.includes(x as Topic), web = (x: unknown) => txt(x) && /^https:\/\//.test(x), tags = (x: unknown): x is string[] => Array.isArray(x) && x.every((t) => typeof t === 'string');
const KINDS: Kind[] = ['video', 'card', 'demo', 'news', 'picture', 'past'], rows = (x: unknown) => (Array.isArray(x) ? x.filter(obj) : []);

export function cleanSettings(x: unknown, or: Settings): Settings {
  if (!obj(x)) return or; const mix: Settings['mix'] = {};
  if (obj(x.mix)) for (const t of TOPIC_IDS) { const v = x.mix[t]; if (num(v)) mix[t] = Math.min(2, Math.max(0, v)); }
  const yes = (k: 'sound' | 'calm' | 'started') => (typeof x[k] === 'boolean' ? (x[k] as boolean) : or[k]);
  return { picks: Array.isArray(x.picks) ? [...new Set(x.picks.filter(topic))] : or.picks, mix, subs: Array.isArray(x.subs) ? [...new Set(x.subs.filter((s) => typeof s === 'string' && s in SUBTOPICS))] : or.subs, sound: yes('sound'), calm: yes('calm'), started: yes('started'), minutes: ([10, 15, 20] as const).find((m) => m === x.minutes) ?? or.minutes };
}
export const cleanLog = (x: unknown): Outcome[] => rows(x).filter((o) => num(o.t) && txt(o.msg) && typeof o.left === 'boolean' && (o.ask === undefined || txt(o.ask))).slice(-400) as unknown as Outcome[];

function cleanPost(p: unknown, cards: Map<string, CardPost>): Post | null {
  if (!obj(p) || !txt(p.id)) return null;
  if (p.kind === 'card') return cards.get(p.id) ?? null; // the app's own copy, never the file's
  if (!KINDS.includes(p.kind as Kind) || !txt(p.title) || !topic(p.topic) || !tags(p.tags) || !obj(p.source) || !web(p.source.url) || !txt(p.source.name)) return null;
  if (p.kind === 'video') return /^[\w-]{6,20}$/.test(String(p.yt)) && txt(p.channel) ? (p as unknown as Post) : null;
  if (typeof p.text !== 'string' || !web(p.kind === 'demo' ? p.media : p.image) || (p.kind === 'past' && (!num(p.year) || !txt(p.md))) || (p.page !== undefined && !web(p.page)) || (p.code !== undefined && !web(p.code))) return null;
  return p as unknown as Post;
}
export function cleanBackup(d: unknown, cards: CardPost[], or: Settings) {
  if (!obj(d) || d.app !== 'smartscroll' || ![d.seen, d.saved, d.reactions, d.days].every(Array.isArray)) throw new Error('That isn’t a SmartScroll backup');
  const own = new Map(cards.map((c) => [c.id, c]));
  return {
    settings: { ...cleanSettings(d.settings, or), started: true }, log: obj(d.check) ? cleanLog(d.check.log) : [],
    seen: rows(d.seen).filter((s) => txt(s.id) && num(s.t) && txt(s.title) && topic(s.topic) && KINDS.includes(s.kind as Kind) && (s.learned === undefined || txt(s.learned))) as unknown as Seen[],
    saved: rows(d.saved).flatMap((s): Saved[] => { const post = cleanPost(s.post, own); return post && num(s.t) ? [{ id: post.id, t: s.t, post }] : []; }),
    reactions: rows(d.reactions).filter((r) => txt(r.id) && (r.v === 1 || r.v === -1) && num(r.t) && topic(r.topic) && tags(r.tags)) as unknown as Reaction[],
    days: rows(d.days).flatMap((x): Day[] => (txt(x.day) && /^\d{4}-\d\d-\d\d$/.test(x.day) && num(x.ms) && num(x.posts) ? [{ day: x.day, ms: Math.max(0, x.ms), posts: Math.max(0, x.posts), topics: obj(x.topics) ? Object.fromEntries(Object.entries(x.topics).filter(([k, v]) => topic(k) && num(v))) : {} }] : [])),
  };
}
