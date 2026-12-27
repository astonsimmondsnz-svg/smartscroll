import type { Kind, Post } from './types.ts';
import { TOPIC_IDS, topicsOf, type Topic } from './topics.ts';

export interface Reaction { id: string; v: 1 | -1; t: number; topic: Topic; tags: string[] }
export interface Taste { picks: Topic[]; /** Narrow topics chosen at sign-up. */ subs?: string[]; /** The person's own sliders, 0 to 2. */ mix: Partial<Record<Topic, number>>; topics: Partial<Record<Topic, number>>; tags: Record<string, number> }
/** How much of the Feed tab each kind of post should be. The Reels tab is only videos. */
export const SHARE: Record<Kind, number> = { video: 0.38, card: 0.36, news: 0.15, past: 0.06, demo: 0.03, picture: 0.02 };
export const REELS: Record<Kind, number> = { video: 1, card: 0, news: 0, past: 0, demo: 0, picture: 0 };
/** One in five posts comes from outside the favourites, so the feed can't shrink to one subject. */
export const EXPLORE = 0.2;
const DAY = 864e5, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Likes and dislikes, oldest first, turned into scores. Older ones slowly count for less. */
export function tasteFrom(picks: Topic[], mix: Taste['mix'], reactions: Reaction[], subs: string[] = []): Taste {
  const topics: Taste['topics'] = {}, tags: Taste['tags'] = {};
  for (const r of reactions) {
    for (const k in topics) topics[k as Topic]! *= 0.985;
    for (const k in tags) tags[k] *= 0.985;
    const all = topicsOf(r), each = r.v / Math.sqrt(all.length); // a post about two things says a bit less about each
    for (const t of all) topics[t] = (topics[t] ?? 0) + each;
    for (const g of r.tags) tags[g] = (tags[g] ?? 0) + r.v;
  }
  for (const g of subs) tags[g] = (tags[g] ?? 0) + 2; // picked by name, so it counts like two likes that don't fade
  return { picks, subs, mix, topics, tags };
}
/** Where a topic starts: the person's own slider if they moved it, else by whether they picked it. */
export const baseWeight = (t: Pick<Taste, 'picks' | 'mix'>, id: Topic) => t.mix[id] ?? (t.picks.includes(id) || !t.picks.length ? 1 : 0.22);
/** One like moves a topic by about a tenth, so it takes several to really change the feed. */
export const topicWeight = (t: Taste, id: Topic) => baseWeight(t, id) * Math.exp(0.1 * clamp(t.topics[id] ?? 0, -12, 14));
const tagWeight = (t: Taste, tags: string[]) => (tags.length ? Math.exp(0.4 * clamp(tags.reduce((s, g) => s + (t.tags[g] ?? 0), 0) / Math.sqrt(tags.length), -6, 5)) : 1);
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
  if (p.kind === 'video') w *= (1 + 1.5 * Math.exp(-age / 14));
  if (p.kind === 'card' && p.date) w *= 0.4 + 2.6 * Math.exp(-age / 10); // posts from the app's own accounts are about news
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
type Subject = Pick<Post, 'topic' | 'tags' | 'title'>;
export interface Echo { like: Subject; in: number }
const PLAIN = new Set('about above after again against because been being before behind between could does doing down during every first from have here inside into just like made make making many more most much never next only other over really should some such than that their them then there these they thing things this those through today under until very want were what when where which while will with without would your youre actually biggest world worlds people years science video work works ever'.split(' '));
const wordsOf = (t: string) => new Set(t.toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !PLAIN.has(w)));
/** How alike two posts are: shared subjects, and the same names in the title ("Mercury"). */
export function closeness(a: Subject, b: Subject) {
  const w = wordsOf(b.title); let same = 0; for (const x of wordsOf(a.title)) if (w.has(x)) same++;
  return a.tags.filter((g) => b.tags.includes(g)).length + 1.5 * Math.min(same, 2);
}
export class Feed {
  recent: Post[] = [];
  private why: Picked['why'][] = [];
  private echoes: Echo[] = [];
  private lists = new Map<string, Post[]>();
  private pool: Post[]; private seen: Map<string, number>; private rng: () => number; private share: Record<Kind, number>; private shelved: Topic[] = [];
  /** Two feeds given the same `seen` never show the same post twice between them. */
  constructor(pool: Post[], seen: Map<string, number>, rng: () => number = Math.random, share = SHARE) { this.pool = pool; this.seen = seen; this.rng = rng; this.share = share; this.setPool(pool); }
  setPool(pool: Post[]) {
    this.pool = pool = pool.filter((p) => this.share[p.kind] > 0); this.lists.clear();
    for (const p of pool) { for (const t of topicsOf(p)) { const k = t + p.kind, l = this.lists.get(k); if (l) l.push(p); else this.lists.set(k, [p]); } }
  }
  /** Unseen posts on a topic. Never ones whose main topic is turned down to zero, even if they touch on this one. */
  private fresh = (t: Topic, k: Kind, taste: Taste) => (this.lists.get(t + k) ?? []).filter((p) => this.open(p, taste));
  private open = (p: Post, taste: Taste) => !this.seen.has(p.id) && baseWeight(taste, p.topic) > 0;

  /** A like brings one more post like it a few posts later. A dislike cancels any that were coming. */
  react(v: 1 | -1, p: Subject) {
    if (v === 1) { if (this.echoes.length < 4) this.echoes.push({ like: { topic: p.topic, tags: p.tags, title: p.title }, in: 2 + Math.floor(this.rng() * 5) }); }
    else this.echoes = this.echoes.filter((e) => e.like.topic !== p.topic && !e.like.tags.some((g) => p.tags.includes(g)));
  }

  next(taste: Taste, now = Date.now()): Picked | null {
    const { rng, recent, share } = this, md = localMD(now), kinds = Object.keys(SHARE) as Kind[];
    const has = new Map<Topic, Kind[]>();
    for (const t of TOPIC_IDS) { const k = kinds.filter((x) => (this.lists.get(t + x) ?? []).some((p) => this.open(p, taste))); if (k.length && topicWeight(taste, t) > 0) has.set(t, k); }
    if (!has.size) return this.again(taste);
    const tail = recent.slice(-2).map((p) => p.topic), stuck = tail.length === 2 && tail[0] === tail[1] ? tail[0] : null;
    let open = [...has.keys()].filter((t) => t !== stuck); if (!open.length) open = [...has.keys()];
    const fav = favourites(taste), favOpen = open.filter((t) => fav.includes(t)), others = open.filter((t) => !fav.includes(t) && (taste.topics[t] ?? 0) > -3); // clearly disliked topics are not explored

    let topic: Topic | undefined, like: Subject | undefined, why: Picked['why'] = 'favourite';
    for (const e of this.echoes) e.in--;
    const due = this.echoes.findIndex((e) => e.in <= 0 && open.includes(e.like.topic));
    const since = [...this.why].reverse().findIndex((w) => w === 'explore'), gap = since < 0 ? this.why.length : since;
    // Variety goes first. Otherwise someone who likes everything would only get more of the same.
    if (others.length && (gap >= 6 || (gap >= 2 && rng() < 0.36))) { topic = draw(others, (t) => Math.sqrt(topicWeight(taste, t)), rng); why = 'explore'; }
    else if (due >= 0) { const [e] = this.echoes.splice(due, 1); topic = e.like.topic; like = e.like; why = 'liked'; }
    topic ??= draw(favOpen.length ? favOpen : open, (t) => topicWeight(taste, t) * (tail.includes(t) && fav.length > 2 ? 0.45 : 1), rng) ?? open[0];

    // Kinds that have come up less than they should are more likely now.
    const win = recent.slice(-20), run = recent.slice(-3).map((p) => p.kind), three = run.length === 3 && run.every((k) => k === run[0]) ? run[0] : null;
    let ks = has.get(topic)!.filter((k) => k !== three); if (!ks.length) ks = has.get(topic)!;
    if (!recent.length && ks.includes('video')) ks = ['video']; // open on something to look at
    const kind = draw(ks, (k) => { const got = win.length ? win.filter((p) => p.kind === k).length / win.length : 0; return share[k] * clamp(1 + (4 * (share[k] - got)) / share[k], 0.05, 5) * (run.at(-1) === k ? 0.3 : 1); }, rng) ?? ks[0];
    let list = this.fresh(topic, kind, taste);
    const prefer = (ok: (p: Post) => boolean) => { const l = list.filter(ok); if (l.length) list = l; };
    if (like) {
      const near = [...new Set<Kind>(['video', 'card', kind])].filter((k) => k !== three).flatMap((k) => this.fresh(topic!, k, taste)).filter((p) => !maker(p) || !recent.slice(-5).some((r) => maker(r) === maker(p))).map((p) => [p, closeness(like!, p)] as const), top = Math.max(0, ...near.map(([, c]) => c));
      if (top > 0) list = near.filter(([, c]) => c >= Math.max(1, top * 0.6)).map(([p]) => p);
    }
    prefer((p) => p.topic !== stuck);
    if (why === 'explore') prefer((p) => !topicsOf(p).some((t) => fav.includes(t))); // really something else
    else if (why === 'favourite') prefer((p) => (taste.topics[p.topic] ?? 0) > -3);
    const post = draw(list, (p) => appeal(p, taste, recent, now, md), rng) ?? list[0];
    return this.take({ post, why });
  }
  /** A row of recent videos on one favourite topic, each from someone different. Null when there aren't enough. */
  shelf(taste: Taste, now = Date.now(), want = 6): { topic: Topic; picks: Picked[] } | null {
    const fav = favourites(taste), last = this.shelved.slice(-Math.min(4, Math.ceil(fav.length / 2)));
    let open = fav.length > 1 ? fav.filter((t) => !last.includes(t)) : fav;
    let rest = fav.filter((t) => !open.includes(t)); // had a row lately: only when the others have nothing new
    while (open.length || rest.length) {
      if (!open.length) { open = rest; rest = []; }
      const topic = draw(open, (t) => topicWeight(taste, t), this.rng) ?? open[0], who = new Set<string>(); open = open.filter((t) => t !== topic);
      const l = this.fresh(topic, 'video', taste).filter((p) => p.topic === topic && p.date && now - Date.parse(p.date) < 60 * DAY).sort((a, b) => b.date!.localeCompare(a.date!)).filter((p) => !who.has(maker(p)) && who.add(maker(p))).slice(0, want);
      if (l.length < 3) continue;
      this.shelved.push(topic);
      return { topic, picks: l.map((post) => { const was = this.seen.get(post.id); this.seen.set(post.id, now); return { post, was, why: 'favourite' as const }; }) };
    }
    return null;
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
      if (p.why === 'liked' && this.echoes.length < 4) this.echoes.push({ like: p.post, in: 2 });
    }
  }
  private take(p: Picked) { p.was = this.seen.get(p.post.id); this.seen.set(p.post.id, Date.now()); this.recent.push(p.post); if (this.recent.length > 40) this.recent.shift(); this.why.push(p.why); if (this.why.length > 40) this.why.shift(); return p; }
}
export const localMD = (t: number) => { const d = new Date(t); return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
