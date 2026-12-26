import type { Kind, Post } from './types.ts';
import { TOPIC_IDS, type Topic } from './topics.ts';

export interface Reaction { id: string; v: 1 | -1; t: number; topic: Topic; tags: string[] }
export interface Taste { picks: Topic[]; /** The person's own sliders, 0 to 2. */ mix: Partial<Record<Topic, number>>; topics: Partial<Record<Topic, number>>; tags: Record<string, number> }
/** How much of the feed each kind of post should be. */
export const SHARE: Record<Kind, number> = { video: 0.45, card: 0.25, demo: 0.1, news: 0.1, picture: 0.06, past: 0.04 };
/** One in five posts comes from outside the favourites, so the feed can't shrink to one subject. */
export const EXPLORE = 0.2;
const DAY = 864e5, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Likes and dislikes, oldest first, turned into scores. Older ones slowly count for less. */
export function tasteFrom(picks: Topic[], mix: Taste['mix'], reactions: Reaction[]): Taste {
  const topics: Taste['topics'] = {}, tags: Taste['tags'] = {};
  for (const r of reactions) {
    for (const k in topics) topics[k as Topic]! *= 0.985;
    for (const k in tags) tags[k] *= 0.985;
    topics[r.topic] = (topics[r.topic] ?? 0) + r.v;
    for (const g of r.tags) tags[g] = (tags[g] ?? 0) + r.v;
  }
  return { picks, mix, topics, tags };
}
/** Where a topic starts: the person's own slider if they moved it, else by whether they picked it. */
export const baseWeight = (t: Pick<Taste, 'picks' | 'mix'>, id: Topic) => t.mix[id] ?? (t.picks.includes(id) || !t.picks.length ? 1 : 0.22);
/** One like moves a topic by about a tenth, so it takes several to really change the feed. */
export const topicWeight = (t: Taste, id: Topic) => baseWeight(t, id) * Math.exp(0.1 * clamp(t.topics[id] ?? 0, -12, 14));
const tagWeight = (t: Taste, tags: string[]) => (tags.length ? Math.exp(0.22 * clamp(tags.reduce((s, g) => s + (t.tags[g] ?? 0), 0) / Math.sqrt(tags.length), -8, 8)) : 1);
export function favourites(t: Taste): Topic[] {
  const w = TOPIC_IDS.map((id) => [id, topicWeight(t, id)] as const), top = Math.max(...w.map(([, x]) => x));
  return top <= 0 ? [] : w.filter(([, x]) => x >= top * 0.5).map(([id]) => id);
}
function draw<T>(items: T[], weight: (x: T) => number, rng: () => number): T | undefined {
  let best: T | undefined, top = -1;
  for (const x of items) { const w = weight(x); if (w <= 0) continue; const k = Math.pow(rng(), 1 / w); if (k > top) { top = k; best = x; } }
  return best;
}
const maker = (p: Post) => (p.kind === 'video' ? p.channel : p.kind === 'news' ? p.source.name : '');
function appeal(p: Post, taste: Taste, recent: Post[], now: number, md: string) {
  const age = p.date ? Math.max(0, now - Date.parse(p.date)) / DAY : 30;
  let w = tagWeight(taste, p.tags);
  if (p.kind === 'news') w *= 0.05 + Math.exp(-age / 2.5);
  if (p.kind === 'video') w *= 1 + 1.5 * Math.exp(-age / 14);
  if (p.kind === 'demo') w *= (0.4 + Math.min(p.votes, 150) / 75) * (0.5 + Math.exp(-age / 21)) * (p.video ? 1.6 : 1);
  if (p.kind === 'past') w *= p.md === md ? 60 : 1;
  if ('promo' in p && p.promo) w *= 0.35;
  const m = maker(p);
  if (m && recent.slice(-7).some((r) => maker(r) === m)) w *= 0.004;
  const last = recent.slice(-5).flatMap((r) => r.tags);
  if (p.tags.some((g) => last.includes(g))) w *= 0.45;
  if (p.kind === 'card' && recent.slice(-6).some((r) => r.kind === 'card' && r.visual.type === p.visual.type)) w *= 0.25;
  return w;
}

export interface Picked { post: Post; repeat?: boolean; /** When it was last seen, for repeats. */ was?: number; why: 'favourite' | 'explore' | 'liked' }
export interface Echo { topic: Topic; tag?: string; in: number }
export class Feed {
  recent: Post[] = [];
  private why: Picked['why'][] = [];
  private echoes: Echo[] = [];
  private lists = new Map<string, Post[]>();
  private pool: Post[]; private seen: Map<string, number>; private rng: () => number;
  constructor(pool: Post[], seen: Map<string, number>, rng: () => number = Math.random) { this.pool = pool; this.seen = seen; this.rng = rng; this.setPool(pool); }
  setPool(pool: Post[]) {
    this.pool = pool; this.lists.clear();
    for (const p of pool) { const k = p.topic + p.kind, l = this.lists.get(k); if (l) l.push(p); else this.lists.set(k, [p]); }
  }
  private fresh = (t: Topic, k: Kind) => (this.lists.get(t + k) ?? []).filter((p) => !this.seen.has(p.id));

  /** A like brings one more post like it a few posts later. A dislike cancels any that were coming. */
  react(v: 1 | -1, topic: Topic, tags: string[]) {
    if (v === 1) { if (this.echoes.length < 4) this.echoes.push({ topic, tag: tags[0], in: 2 + Math.floor(this.rng() * 5) }); }
    else this.echoes = this.echoes.filter((e) => e.topic !== topic);
  }

  next(taste: Taste, now = Date.now()): Picked | null {
    const { rng, recent } = this, md = localMD(now), kinds = Object.keys(SHARE) as Kind[];
    const has = new Map<Topic, Kind[]>();
    for (const t of TOPIC_IDS) { const k = kinds.filter((x) => (this.lists.get(t + x) ?? []).some((p) => !this.seen.has(p.id))); if (k.length && topicWeight(taste, t) > 0) has.set(t, k); }
    if (!has.size) return this.again(taste);
    const tail = recent.slice(-2).map((p) => p.topic), stuck = tail.length === 2 && tail[0] === tail[1] ? tail[0] : null;
    let open = [...has.keys()].filter((t) => t !== stuck); if (!open.length) open = [...has.keys()];
    const fav = favourites(taste), favOpen = open.filter((t) => fav.includes(t)), others = open.filter((t) => !fav.includes(t) && (taste.topics[t] ?? 0) > -3); // clearly disliked topics are not explored

    let topic: Topic | undefined, tag: string | undefined, why: Picked['why'] = 'favourite';
    for (const e of this.echoes) e.in--;
    const due = this.echoes.findIndex((e) => e.in <= 0 && open.includes(e.topic));
    const since = [...this.why].reverse().findIndex((w) => w === 'explore'), gap = since < 0 ? this.why.length : since;
    // Variety goes first. Otherwise someone who likes everything would only get more of the same.
    if (others.length && (gap >= 6 || (gap >= 2 && rng() < 0.36))) { topic = draw(others, (t) => Math.sqrt(topicWeight(taste, t)), rng); why = 'explore'; }
    else if (due >= 0) { const [e] = this.echoes.splice(due, 1); topic = e.topic; tag = e.tag; why = 'liked'; }
    topic ??= draw(favOpen.length ? favOpen : open, (t) => topicWeight(taste, t) * (tail.includes(t) && fav.length > 2 ? 0.45 : 1), rng) ?? open[0];

    // Kinds that have come up less than they should are more likely now.
    const win = recent.slice(-20), run = recent.slice(-3).map((p) => p.kind), three = run.length === 3 && run.every((k) => k === run[0]) ? run[0] : null;
    let ks = has.get(topic)!.filter((k) => k !== three); if (!ks.length) ks = has.get(topic)!;
    const kind = draw(ks, (k) => { const got = win.length ? win.filter((p) => p.kind === k).length / win.length : 0; return SHARE[k] * clamp(1 + (4 * (SHARE[k] - got)) / SHARE[k], 0.05, 5) * (run.at(-1) === k && k !== 'video' ? 0.3 : 1); }, rng) ?? ks[0];
    let list = this.fresh(topic, kind);
    if (tag) { const same = kinds.flatMap((k) => this.fresh(topic!, k)).filter((p) => p.tags.includes(tag!)); if (same.length) list = same; }
    const post = draw(list, (p) => appeal(p, taste, recent, now, md), rng) ?? list[0];
    return this.take({ post, why });
  }
  /** Everything has been seen: bring back what was seen longest ago. */
  private again(taste: Taste): Picked | null {
    const old = this.pool.filter((p) => topicWeight(taste, p.topic) > 0 && p.kind !== 'news').sort((a, b) => (this.seen.get(a.id) ?? 0) - (this.seen.get(b.id) ?? 0)).slice(0, 60);
    const post = draw(old, (p) => tagWeight(taste, p.tags), this.rng);
    return post ? this.take({ post, why: 'favourite', repeat: true }) : null;
  }
  /** Puts back posts that were lined up but never shown, latest last, so they can come up again. */
  giveBack(l: Picked[]) {
    for (const p of [...l].reverse()) {
      if (p.was === undefined) this.seen.delete(p.post.id); else this.seen.set(p.post.id, p.was);
      const i = this.recent.lastIndexOf(p.post); if (i >= 0) { this.recent.splice(i, 1); this.why.splice(i, 1); }
      if (p.why === 'liked' && this.echoes.length < 4) this.echoes.push({ topic: p.post.topic, tag: p.post.tags[0], in: 2 });
    }
  }
  private take(p: Picked) { p.was = this.seen.get(p.post.id); this.seen.set(p.post.id, Date.now()); this.recent.push(p.post); if (this.recent.length > 40) this.recent.shift(); this.why.push(p.why); if (this.why.length > 40) this.why.shift(); return p; }
}
export const localMD = (t: number) => { const d = new Date(t); return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
