import { expect, it } from 'vitest';
import { AWAY, PAUSE, carryOn, comeBack, finish, fresh, keepGoing, passPost, sawSoft, tick } from '../src/lib/checkin';
import { DEEP, HARD, SOFT } from '../src/lib/messages';
const MIN = 60e3, LIMIT = 15 * MIN;
const use = (s = fresh(0), ms: number, from = s.last) => { for (let t = from + 1000; t <= from + ms; t += 1000) s = tick(s, t, true, LIMIT); return s; };
it('stops after 15 minutes of use, not before', () => { expect(use(undefined, 14.9 * MIN).phase).toBe('free'); expect(use(undefined, 15 * MIN).phase).toBe('stop'); });
it('does not count time in the background', () => { let s = use(undefined, 5 * MIN); for (let t = s.last; t < s.last + 9 * MIN; t += 1000) s = tick(s, t, false, LIMIT); expect(s.active).toBe(5 * MIN); s = tick(s, s.last + 9 * MIN, true, LIMIT); expect(s.active).toBeLessThanOrEqual(5 * MIN + 5000); });
it('a refresh keeps the stop', () => { const s = use(undefined, 15 * MIN), back = tick(JSON.parse(JSON.stringify(s)), s.last + 3000, true, LIMIT); expect(back.phase).toBe('stop'); expect(back.msg).toBe(s.msg); });
it('needs both screens and the pause to carry on', () => {
  const s = use(undefined, 15 * MIN), t = s.last; expect(keepGoing(s, t + 9e9).phase).toBe('stop');
  const a = carryOn(s, t); expect(a.phase).toBe('ask'); expect(keepGoing(a, t + 500).phase).toBe('ask');
  const f = keepGoing(a, t + PAUSE); expect(f.phase).toBe('free'); expect(f.active).toBe(0); expect(f.log.at(-1)).toMatchObject({ msg: s.msg, ask: a.ask, left: false });
  expect(use(f, 15 * MIN).phase).toBe('stop');
});
it('leaving during a stop is recorded and starts fresh later', () => { const s = use(undefined, 15 * MIN), n = tick(s, s.last + AWAY, true, LIMIT); expect(n.phase).toBe('free'); expect(n.log.at(-1)!.left).toBe(true); });
it('done, then straight back, does not reset the clock', () => { const s = finish(carryOn(use(undefined, 15 * MIN), 15 * MIN), 15 * MIN + 4000); expect(s.phase).toBe('done'); expect(s.log.at(-1)!.left).toBe(true); expect(comeBack(s, s.last + 5000, LIMIT).active).toBeGreaterThan(9 * MIN); });
it('soft cards come every 15 to 25 posts with changing words', () => {
  let s = fresh(0), n = 0; const gaps: number[] = [], ids: string[] = [];
  for (let i = 0; i < 3000; i++) { n++; const [x, m] = passPost(s); s = x; if (m) { gaps.push(n); ids.push(m); n = 0; } }
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(15); expect(Math.max(...gaps)).toBeLessThanOrEqual(25);
  for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]); expect(new Set(ids).size).toBe(SOFT.length);
});
it('notes whether a soft card worked', () => { let s = sawSoft(use(undefined, 2 * MIN), 's1', 2 * MIN); expect(tick(s, s.last + AWAY, true, LIMIT).log.at(-1)).toMatchObject({ msg: 's1', left: true }); s = use(s, 3 * MIN); expect(s.log.at(-1)).toMatchObject({ msg: 's1', left: false }); });
it('has about 30 messages with their own ids', () => { const all = [...SOFT, ...HARD, ...DEEP]; expect(all.length).toBeGreaterThanOrEqual(30); expect(new Set(all.map((m) => m.id)).size).toBe(all.length); });
it('ten minutes away with the stop showing counts as a break', () => { let s = use(undefined, 15 * MIN); const t = s.last; for (let i = 1; i < 700; i++) s = tick(s, t + i * 1000, true, LIMIT); expect(s.phase).toBe('free'); expect(s.log.at(-1)!.left).toBe(true); });
