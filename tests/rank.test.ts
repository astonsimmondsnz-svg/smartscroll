import { describe, expect, it } from 'vitest';
import { closeness, Feed, REELS, SHARE, tasteFrom, topicWeight, type Reaction } from '../src/lib/rank';
import { TOPIC_IDS, topicsOf, type Topic } from '../src/lib/topics';
import type { Kind, Post } from '../src/lib/types';

const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const tagsOf: Partial<Record<Topic, string[]>> = { history: ['ancient-rome', 'medieval', 'ancient-egypt'], space: ['planets', 'black-holes'] };
function pile(each = 60): Post[] {
  const kinds: Kind[] = ['video', 'card', 'news', 'picture', 'past', 'demo'], out: Post[] = [];
  for (const topic of TOPIC_IDS) for (const kind of kinds) { if (kind === 'demo' && topic !== 'ai') continue; for (let i = 0; i < each; i++) out.push({ id: `${topic}:${kind}:${i}`, kind, topic, tags: [tagsOf[topic]?.[i % tagsOf[topic]!.length] ?? topic + (i % 4)], title: 'x', text: '', channel: 'c' + (i % 9), source: { name: 's' + (i % 9), url: '' }, date: new Date().toISOString(), votes: 20, md: '01-01', visual: { type: ['guess', 'scale', 'scene'][i % 3] } } as unknown as Post); }
  return out;
}
const run = (f: Feed, n: number, picks: Topic[], reactions: Reaction[] = []) => Array.from({ length: n }, () => f.next(tasteFrom(picks, {}, reactions))!);
const share = (l: { post: Post }[], t: Topic) => l.filter((p) => p.post.topic === t).length / l.length;
const like = (topic: Topic, tags: string[], v: 1 | -1 = 1): Reaction => ({ id: 'x', v, t: 0, topic, tags });

describe('feed', () => {
  it('never repeats while there is something new, then marks repeats', () => {
    const f = new Feed(pile(4), new Map(), rng(1)), total = pile(4).length, l = run(f, total + 5, []);
    expect(new Set(l.slice(0, total).map((p) => p.post.id)).size).toBe(total);
    expect(l.slice(0, total).some((p) => p.repeat)).toBe(false); expect(l.slice(total).every((p) => p.repeat)).toBe(true);
  });
  it('keeps about 1 in 5 posts outside the favourites', () => {
    for (const s of [1, 2, 3, 4]) { const l = run(new Feed(pile(), new Map(), rng(s)), 400, ['history', 'space']), out = l.filter((p) => !['history', 'space'].includes(p.post.topic)).length / 400; expect(out).toBeGreaterThan(0.15); expect(out).toBeLessThan(0.27); }
  });
  it('keeps that variety even for someone who likes every post', () => {
    const f = new Feed(pile(), new Map(), rng(4)), re: Reaction[] = []; let out = 0;
    for (let i = 0; i < 400; i++) { const x = f.next(tasteFrom(['science'], {}, re))!; if (x.why === 'explore') out++; re.push(like(x.post.topic, x.post.tags)); f.react(1, x.post); }
    expect(out / 400).toBeGreaterThan(0.17); expect(out / 400).toBeLessThan(0.28);
  });
  it('gives back posts that were lined up but never shown', () => {
    const f = new Feed(pile(1), new Map(), rng(5)), t = tasteFrom([], {}, []), total = pile(1).length, shown = new Set<string>();
    for (let i = 0; i < total; i++) { const l = Array.from({ length: 6 }, () => f.next(t)!); f.giveBack(l.slice(1)); expect(l[0].repeat, String(i)).toBeFalsy(); expect(shown.has(l[0].post.id)).toBe(false); shown.add(l[0].post.id); }
    expect(shown.size).toBe(total); expect(f.next(t)!.repeat).toBe(true);
  });
  it('moving a slider down never raises a topic', () => {
    const w = (mix: Partial<Record<Topic, number>>) => topicWeight(tasteFrom(['history'], mix, []), 'space');
    expect(w({ space: 0.2 })).toBeLessThan(w({})); expect(w({ space: 0.1 })).toBeLessThan(w({ space: 0.2 })); expect(new Feed(pile(2), new Map(), rng(1)).next(tasteFrom([], Object.fromEntries(TOPIC_IDS.map((x) => [x, 0])), []))).toBeNull();
  });
  it('mixes kinds close to the plan and never runs four in a row', () => {
    const l = run(new Feed(pile(200), new Map(), rng(5)), 600, []), k = (x: Kind) => l.filter((p) => p.post.kind === x).length / 600;
    for (const [kind, want] of Object.entries(SHARE)) expect(Math.abs(k(kind as Kind) - want), kind).toBeLessThan(0.06);
    for (let i = 3; i < 600; i++) expect(new Set(l.slice(i - 3, i + 1).map((p) => p.post.kind)).size).toBeGreaterThan(1);
    for (let i = 2; i < 600; i++) expect(new Set(l.slice(i - 2, i + 1).map((p) => p.post.topic)).size).toBeGreaterThan(1);
  });
  it('one space like gives a history fan about one more space post, not a new feed', () => {
    let before = 0, after = 0, near = 0;
    for (let s = 1; s <= 40; s++) {
      before += share(run(new Feed(pile(), new Map(), rng(s)), 40, ['history', 'nature']), 'space');
      const f = new Feed(pile(), new Map(), rng(s)); f.react(1, { topic: 'space', tags: ['planets'], title: 'x' });
      const l = run(f, 40, ['history', 'nature'], [like('space', ['planets'])]); after += share(l, 'space'); near += l.slice(0, 8).filter((p) => p.why === 'liked' && p.post.topic === 'space').length;
    }
    expect(near / 40).toBeGreaterThan(0.95); // it arrives soon
    const extra = ((after - before) / 40) * 40; expect(extra).toBeGreaterThan(0.4); expect(extra).toBeLessThan(2.2);
  });
  it('many likes do shift the feed, and dislikes push it down', () => {
    const none = tasteFrom(['history'], {}, []), many = tasteFrom(['history'], {}, Array(12).fill(like('space', ['planets'])));
    expect(topicWeight(many, 'space')).toBeGreaterThan(topicWeight(none, 'space') * 2.5);
    const hate = tasteFrom([], {}, Array(8).fill(like('maths', ['maths0'], -1)));
    const l = Array.from({ length: 300 }, ((f) => () => f.next(hate)!)(new Feed(pile(), new Map(), rng(9)))); expect(share(l, 'maths')).toBeLessThan(0.08);
  });
  it('a topic turned down to zero never shows', () => {
    const f = new Feed(pile(), new Map(), rng(3)), t = tasteFrom([], { mind: 0 }, []); for (let i = 0; i < 300; i++) expect(f.next(t)!.post.topic).not.toBe('mind');
  });
  it('likes inside a topic favour the narrower subject', () => {
    const l = run(new Feed(pile(), new Map(), rng(8)), 200, ['history'], Array(6).fill(like('history', ['ancient-rome']))).filter((p) => p.post.topic === 'history');
    const rome = l.filter((p) => p.post.tags[0] === 'ancient-rome').length, med = l.filter((p) => p.post.tags[0] === 'medieval').length; expect(rome).toBeGreaterThan(med);
  });
  it('liking the Mercury video brings space and Mercury, not just engineering', () => {
    const v = (id: string, topic: Topic, tags: string[], title: string) => ({ ...pile(1)[0], id, kind: 'video', topic, tags, title, channel: id }) as unknown as Post;
    const mercury = v('m', 'space', ['planets', 'spacecraft', 'rockets'], 'We’re About to Reach Mercury'), other = v('m2', 'space', ['planets'], 'Mercury has magnetic tornadoes');
    expect(closeness(mercury, other)).toBeGreaterThan(closeness(mercury, v('x', 'space', ['planets'], 'Rings of Saturn'))); expect(closeness(mercury, v('y', 'engineering', ['flight'], 'How planes brake'))).toBe(0);
    let hit = 0; for (let s = 1; s <= 20; s++) { const f = new Feed([...pile(20), other], new Map(), rng(s)); f.react(1, mercury); if (run(f, 12, []).some((p) => p.post.id === 'm2')) hit++; }
    expect(hit).toBeGreaterThan(14);
  });
  it('a post about two topics turns up for fans of either', () => {
    const both = { ...pile(1)[0], id: 'both', kind: 'video', topic: 'space', tags: ['planets', 'machines'], channel: 'z' } as unknown as Post;
    expect(topicsOf(both)).toEqual(['space', 'engineering']);
    const t = tasteFrom([], {}, [like('space', ['planets', 'machines'])]); expect(t.topics.space).toBeCloseTo(0.707, 2); expect(t.topics.engineering).toBeCloseTo(0.707, 2);
  });
  it('Reels is only videos, and shares nothing with Feed', () => {
    const seen = new Map<string, number>(), a = new Feed(pile(40), seen, rng(3)), b = new Feed(pile(40), seen, rng(4), REELS), t = tasteFrom([], {}, []), ids: string[] = [];
    for (let i = 0; i < 150; i++) { ids.push(a.next(t)!.post.id); const v = b.next(t)!.post; expect(v.kind).toBe('video'); ids.push(v.id); }
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('subjects picked at sign-up come up more', () => {
    const n = (subs: string[]) => { let c = 0; for (let s = 1; s <= 8; s++) { const f = new Feed(pile(60), new Map(), rng(s)); for (let i = 0; i < 60; i++) if (f.next(tasteFrom(['nature'], {}, [], subs))!.post.tags.includes('nature1')) c++; } return c; };
    expect(n(['nature1'])).toBeGreaterThan(n([]) * 1.25);
  });
  it('a "New in" row is recent videos on one favourite topic, from different people, and can be given back', () => {
    const seen = new Map<string, number>(), f = new Feed(pile(30), seen, rng(6)), t = tasteFrom(['space', 'history'], {}, []), r = f.shelf(t)!;
    expect(['space', 'history']).toContain(r.topic); expect(r.picks.length).toBeGreaterThanOrEqual(4); expect(new Set(r.picks.map((p) => (p.post as { channel: string }).channel)).size).toBe(r.picks.length);
    expect(f.shelf(t)!.topic).not.toBe(r.topic); expect(f.shelf(t)!.topic).toBe(r.topic); f.giveBack(r.picks); expect(r.picks.some((p) => seen.has(p.post.id))).toBe(false);
  });
  it('a topic at zero never sneaks in through a post that touches on another one', () => {
    const l = [...pile(20).filter((p) => p.topic === 'ai' && p.kind === 'video'), ...pile(20).filter((p) => p.topic === 'space').map((p) => ({ ...p, tags: ['robotics'] }) as Post)], f = new Feed(l, new Map(), rng(2)), t = tasteFrom([], Object.fromEntries(TOPIC_IDS.map((x) => [x, x === 'ai' ? 1 : 0])), []);
    for (let i = 0; i < 20; i++) expect(f.next(t)!.post.topic).toBe('ai');
  });
});
