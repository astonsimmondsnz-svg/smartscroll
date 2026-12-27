import { useEffect, useState } from 'react';
import { PALETTE } from '../lib/cards';
import { SMALL, isStub, still } from '../lib/youtube';
import type { Topic } from '../lib/topics';
import type { Post } from '../lib/types';

/** The light behind the whole app: a picture, or a topic's colour. It fades from one to the next. */
type Light = { key: string; yt?: string; src?: string; color?: string };
let now: Light = { key: 'start', color: PALETTE.space.glow }; const subs = new Set<(l: Light) => void>();
const shine = (l: Light) => { if (l.key === now.key) return; now = l; subs.forEach((f) => f(l)); };
export const glowTopic = (t: Topic) => shine({ key: t, color: PALETTE[t].glow });
export const glowVideo = (yt: string) => shine({ key: yt, yt });
export function glowPost(p: Post) { if (p.kind === 'video') glowVideo(p.yt); else if ('image' in p) shine({ key: p.image, src: p.image }); else glowTopic(p.topic); }

const fallback = (i: HTMLImageElement, yt: string) => { const b = still(yt, SMALL[1]); if (i.src !== b) i.src = b; };
/** The picture is blurred at an eighth of its size and then enlarged, which looks the same and is far less work for a phone. */
export function Glow({ drain }: { drain: boolean }) {
  const [l, setL] = useState<(Light & { n: number; on: boolean })[]>([{ ...now, n: 0, on: true }]);
  useEffect(() => { const f = (x: Light) => setL((o) => [...o.filter((y) => y.on).slice(-1), { ...x, n: (o.at(-1)?.n ?? 0) + 1, on: !!x.color }]); subs.add(f); if (now.key !== 'start') f(now); return () => { subs.delete(f); }; }, []);
  const lit = (n: number) => setL((o) => o.map((x) => (x.n === n ? { ...x, on: true } : x))), top = l.findLast((x) => x.on)?.n;
  return <div className={'glow' + (drain ? ' drain' : '')} aria-hidden="true">{l.map((x) => x.color ? <i key={x.n} className={x.n === top ? 'on' : ''} style={{ '--g': x.color } as React.CSSProperties} /> : <img key={x.n} className={x.n === top ? 'on' : ''} alt="" src={x.yt ? still(x.yt, SMALL[0]) : x.src} referrerPolicy="no-referrer" onLoad={(e) => { if (x.yt && isStub(e.currentTarget)) fallback(e.currentTarget, x.yt); else lit(x.n); }} onError={(e) => x.yt && fallback(e.currentTarget, x.yt)} />)}</div>;
}
