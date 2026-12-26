/**
 * The check-ins. Everything lives in one small saved record, so refreshing the page or opening a second tab can't dodge the stop.
 * free -> stop (one button) -> ask (the deeper question) -> free again, or done.
 */
import { DEEP, HARD, SOFT, pickMessage } from './messages';
export type Phase = 'free' | 'stop' | 'ask' | 'done';
export interface Outcome { t: number; msg: string; ask?: string; left: boolean }
export interface CheckIn {
  phase: Phase; /** Time used since the last hard stop. */ active: number; /** Time used this visit. */ visit: number; visitStart: number; last: number;
  /** Posts until the next soft card. */ softIn: number; msg?: string; ask?: string; askedAt?: number; recent: string[]; pending?: { msg: string; t: number }; log: Outcome[];
}
/** Away this long and it counts as having left. */
export const AWAY = 10 * 60e3;
/** The buttons on the second screen wait this long. */
export const PAUSE = 3000;
const softGap = (rng: () => number) => 15 + Math.floor(rng() * 11);
export const fresh = (now: number, from?: CheckIn, rng = Math.random): CheckIn => ({ phase: 'free', active: 0, visit: 0, visitStart: now, last: now, softIn: softGap(rng), recent: from?.recent ?? [], log: from?.log ?? [] });
const note = (s: CheckIn, o: Outcome): Outcome[] => [...s.log, o].slice(-400);
const shown = (s: CheckIn, id: string) => [...s.recent, id].slice(-20);

/** Called about once a second, and once when the app opens. */
export function tick(s: CheckIn, now: number, visible: boolean, limit: number, rng = Math.random): CheckIn {
  const gap = now - s.last;
  if (gap >= AWAY || gap < -60e3) {
    // Leaving during a stop, or within two minutes of a soft card, means that message worked.
    let log = s.log;
    if (s.phase === 'stop' || s.phase === 'ask') log = note(s, { t: s.last, msg: s.msg!, ask: s.ask, left: true });
    else if (s.pending) log = note(s, { ...s.pending, left: s.last - s.pending.t < 120e3 });
    return fresh(now, { ...s, log }, rng);
  }
  if (!visible) return s;
  if (s.phase !== 'free') return s; // the clock stands still, so ten minutes on these screens counts as a break
  const add = Math.min(Math.max(gap, 0), 5000);
  const n: CheckIn = { ...s, last: now, active: s.active + add, visit: s.visit + add };
  if (n.pending && now - n.pending.t >= 120e3) { n.log = note(n, { ...n.pending, left: false }); n.pending = undefined; }
  if (n.active >= limit) { const m = pickMessage(HARD, s.recent, rng); return { ...n, phase: 'stop', msg: m.id, ask: undefined, recent: shown(n, m.id) }; }
  return n;
}
/** A post went past. Says whether the next thing in the feed should be a soft card. */
export function passPost(s: CheckIn, rng = Math.random): [CheckIn, string | null] {
  if (s.softIn > 1) return [{ ...s, softIn: s.softIn - 1 }, null];
  const m = pickMessage(SOFT, s.recent, rng);
  return [{ ...s, softIn: softGap(rng), recent: shown(s, m.id) }, m.id];
}
export const sawSoft = (s: CheckIn, msg: string, now: number): CheckIn => ({ ...s, pending: { msg, t: now } });
export function carryOn(s: CheckIn, now: number, rng = Math.random): CheckIn {
  if (s.phase !== 'stop') return s;
  const m = pickMessage(DEEP, s.recent, rng);
  return { ...s, phase: 'ask', ask: m.id, askedAt: now, last: now, recent: shown(s, m.id) };
}
export function keepGoing(s: CheckIn, now: number): CheckIn {
  if (s.phase !== 'ask' || now - (s.askedAt ?? now) < PAUSE - 100) return s;
  return { ...s, phase: 'free', active: 0, last: now, log: note(s, { t: now, msg: s.msg!, ask: s.ask, left: false }), msg: undefined, ask: undefined };
}
export function finish(s: CheckIn, now: number): CheckIn {
  if (s.phase === 'done') return s;
  const log = s.phase === 'free' ? (s.pending ? note(s, { ...s.pending, left: true }) : s.log) : note(s, { t: now, msg: s.msg!, ask: s.ask, left: true });
  return { ...s, phase: 'done', last: now, log, pending: undefined };
}
/** Coming back after "I'm done" keeps the time already used, so it isn't a way round the stop. */
export const comeBack = (s: CheckIn, now: number, limit: number): CheckIn => (s.phase === 'done' ? { ...s, phase: 'free', last: now, active: Math.min(s.active, limit * 0.66), msg: undefined, ask: undefined } : s);
