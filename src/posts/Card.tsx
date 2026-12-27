import { useEffect, useRef, useState } from 'react';
import { ACCOUNTS, PALETTE, type CardVisual } from '../lib/cards';
import land from '../lib/land.json';
import { useStore } from '../lib/store';
import type { CardPost } from '../lib/types';
import { SCENES } from '../scenes';
import { Host } from '../scenes/Host';
import { ago } from './Media';
import { Icon } from '../ui/icons';
type V<T extends CardVisual['type']> = Extract<CardVisual, { type: T }>;

export function Card({ post, active }: { post: CardPost; active: boolean }) {
  const v = post.visual, plain = v.type === 'text', [open, setOpen] = useState(false), hides = v.type === 'guess' || v.type === 'myth';
  if (v.type === 'post') return <article className="card v-post"><header className="who"><i><Icon name="you" size={24} fill /></i><p><b>{ACCOUNTS[post.topic]}</b><small>Written by AI{post.date && ` · ${ago(post.date)}`}</small></p></header><h2>{post.title}</h2><p className="text">{post.text}</p></article>;
  return (
    <article className={`card v-${v.type}${v.type === 'stat' && /^[a-z]/.test(post.title) ? ' after' : ''}`}>
      {v.type === 'myth' && <p className="tag">Myth or fact?</p>}
      <h2 className={post.title.length > (plain ? 130 : 70) ? 'long' : ''}>{v.type === 'myth' ? `“${post.title}”` : post.title}</h2>
      {!plain && <div className="visual">
        {v.type === 'guess' && <Guess v={v} onDone={() => setOpen(true)} />}
        {v.type === 'myth' && <Myth v={v} open={open} onOpen={() => setOpen(true)} />}
        {v.type === 'scale' && <Scale v={v} active={active} />}
        {v.type === 'timeline' && <Timeline v={v} active={active} />}
        {v.type === 'map' && <WorldMap v={v} active={active} />}
        {v.type === 'stat' && <Stat v={v} active={active} />}
        {v.type === 'compare' && <Compare v={v} />}
        {v.type === 'story' && <Story v={v} />}
        {v.type === 'scene' && SCENES[v.scene] && <Host scene={SCENES[v.scene]} C={PALETTE[post.topic]} active={active} />}
      </div>}
      {(!hides || open) && post.text && <p className={'text' + (hides ? ' rise' : '')}>{post.text}</p>}
    </article>
  );
}
/** 0 to 1 once the card is on screen. */
function useGrow(active: boolean, ms = 1100) {
  const calm = useStore((s) => s.settings.calm), [k, setK] = useState(calm ? 1 : 0), done = useRef(false);
  useEffect(() => { if (!active || done.current) return; if (calm) { setK(1); return; } let raf = 0; const t0 = performance.now(); const f = (n: number) => { const x = Math.min(1, Math.max(0, (n - t0) / ms)); setK(1 - Math.pow(1 - x, 3)); if (x < 1) raf = requestAnimationFrame(f); else done.current = true; }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [active, calm, ms]);
  return k;
}
function Guess({ v, onDone }: { v: V<'guess'>; onDone: () => void }) {
  const [pick, setPick] = useState<number | null>(null), done = pick !== null;
  return <div className="guess">{v.big ? <p className="bigmark" aria-hidden="true">{v.big}</p> : v.art && <p className={'art' + (done ? ' small' : '')} aria-hidden="true">{v.art}</p>}<div className="options">{v.options.map((o, i) => <button key={o} disabled={done} className={done ? (i === v.answer ? 'right' : i === pick ? 'wrong' : 'other') : ''} onClick={() => { setPick(i); onDone(); }}><span>{o}</span>{done && i === v.answer && <Icon name="check" />}{done && i === pick && i !== v.answer && <Icon name="close" />}</button>)}</div>{done && <p className="reveal rise" role="status"><b>{pick === v.answer ? 'Yes. ' : 'Not quite. '}</b>{v.reveal}</p>}</div>;
}
function Myth({ v, open, onOpen }: { v: V<'myth'>; open: boolean; onOpen: () => void }) {
  const [said, setSaid] = useState<'myth' | 'fact'>('myth'), is = v.is ?? 'myth', right = said === is;
  if (open) return <div className="myth open"><p className="verdict rise">{is === 'half' ? 'A bit of both' : `${right ? 'Right, it’s' : 'Actually, it’s'} a ${is}`}</p><p className="truth rise" role="status">{v.truth}</p></div>;
  return <div className="myth">{v.art && <p className="art" aria-hidden="true">{v.art}</p>}<div className="pair">{(['myth', 'fact'] as const).map((x) => <button key={x} onClick={() => { setSaid(x); onOpen(); }}>{x === 'myth' ? 'Myth' : 'Fact'}</button>)}</div></div>;
}
function Scale({ v, active }: { v: V<'scale'>; active: boolean }) {
  const k = useGrow(active), max = Math.max(...v.items.map((i) => i.value)), show = (i: (typeof v.items)[0]) => i.show ?? `${i.value.toLocaleString()} ${v.unit}`;
  if (v.mode === 'circles') {
    const items = [...v.items].sort((a, b) => b.value - a.value), R = 150;
    return <div className="circlewrap"><svg className="circles" viewBox="-160 -316 320 330" role="img" aria-label={items.map((i) => `${i.name}: ${show(i)}`).join(', ')}>{items.map((i, n) => { const r = Math.max(1.2, R * (i.value / max) * k); return <circle key={i.name} cx={0} cy={-r} r={r} fill={i.hi ? 'var(--c-pop)' : n % 2 ? 'var(--c-alt)' : 'var(--c-soft)'} />; })}</svg><ul>{items.map((i, n) => <li key={i.name}><i style={{ background: i.hi ? 'var(--c-pop)' : n % 2 ? 'var(--c-alt)' : 'var(--c-soft)' }} />{i.name}<b>{show(i)}</b></li>)}</ul></div>;
  }
  return <div className="bars" role="img" aria-label={v.items.map((i) => `${i.name}: ${show(i)}`).join(', ')}>{v.items.map((i) => <div key={i.name} className={i.hi ? 'hi' : ''}><p><span>{i.name}</span><b>{show(i)}</b></p><i style={{ width: `${Math.max(0.6, (i.value / max) * 100 * k)}%` }} /></div>)}</div>;
}
const yr = (y: number) => (y < 0 ? `${(-y).toLocaleString().replace(/^(\d),(\d{3})$/, '$1$2')} BC` : String(y));
function Timeline({ v, active }: { v: V<'timeline'>; active: boolean }) {
  const k = useGrow(active, 1500), at = v.events.map((e) => e.at), a = Math.min(...at), b = Math.max(...at), H = 100;
  // Labels keep their true position on the line but are nudged apart so they never touch.
  const min = 13.5, pos = v.events.map((e) => ((e.at - a) / (b - a)) * H), lab = [...pos];
  for (let r = 0; r < 60; r++) for (let i = 1; i < lab.length; i++) { const d = lab[i] - lab[i - 1]; if (d < min) { const m = (min - d) / 2; lab[i] += m; lab[i - 1] -= m; } if (lab[0] < 0) lab[0] = 0; if (lab.at(-1)! > H) lab[lab.length - 1] = H; }
  return <div className="timeline"><svg viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true"><line x1="6" x2="6" y1="0" y2={H * k} />{pos.map((p, i) => <polyline key={i} points={`6,${p} 20,${p} 32,${lab[i]} 40,${lab[i]}`} style={{ opacity: k * H >= p - 0.5 ? 1 : 0 }} />)}</svg>{pos.map((p, i) => <i key={i} className={v.events[i].hi ? 'hi' : ''} style={{ top: `${p}%`, opacity: k * H >= p - 0.5 ? 1 : 0 }} />)}<ol>{v.events.map((e, i) => <li key={i} className={e.hi ? 'hi' : ''} style={{ top: `${lab[i]}%`, opacity: k * H >= pos[i] - 0.5 ? 1 : 0 }}><b>{e.show ?? yr(e.at)}</b> {e.label}</li>)}</ol></div>;
}
function WorldMap({ v, active }: { v: V<'map'>; active: boolean }) {
  const k = useGrow(active, 1800), [x0, y0, x1, y1] = v.box ?? [-170, -58, 190, 80], sq = Math.cos((((y0 + y1) / 2) * Math.PI) / 180);
  const X = (lon: number) => (lon - x0) * sq, Y = (lat: number) => y1 - lat, W = (x1 - x0) * sq, H = y1 - y0, u = W / 100;
  const pts = v.points.map((p) => [X(p.lon), Y(p.lat)]), lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), sum = lens.reduce((a, b) => a + b, 0);
  return <svg className="map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={v.points.map((p) => p.label).filter(Boolean).join(', ')}>
    {(land as number[][]).map((l, i) => { let d = ''; for (let j = 0; j < l.length; j += 2) d += `${j ? 'L' : 'M'}${X(l[j]).toFixed(1)} ${Y(l[j + 1]).toFixed(1)}`; return <path key={i} d={d + 'Z'} className="land" />; })}
    {v.route && <polyline points={pts.map((p) => p.join()).join(' ')} className="route" style={{ strokeWidth: u * 0.9, strokeDasharray: sum, strokeDashoffset: sum * (1 - k) }} />}
    {v.points.map((p, i) => { const show = v.route ? k * sum >= lens.slice(0, i).reduce((a, b) => a + b, 0) - 0.01 : k > (i + 1) / (v.points.length + 1) - 0.05; return <g key={i} style={{ opacity: show ? 1 : 0, transition: 'opacity .3s' }}><circle cx={pts[i][0]} cy={pts[i][1]} r={u * (p.hi ? 2.2 : 1.5)} className={p.hi ? 'hi' : ''} style={{ strokeWidth: u * 0.5 }} />{p.label && <text x={pts[i][0] + (p.side === 'l' ? -u * 3.2 : u * 3.2)} y={pts[i][1] + u * 1.4} textAnchor={p.side === 'l' ? 'end' : 'start'} style={{ fontSize: u * 4.3, strokeWidth: u * 1.1 }}>{p.label}</text>}</g>; })}
  </svg>;
}
function Stat({ v, active }: { v: V<'stat'>; active: boolean }) {
  const k = useGrow(active, 1300), n = v.value * k, s = v.year ? String(Math.round(n)) : n.toLocaleString(undefined, { minimumFractionDigits: v.decimals ?? 0, maximumFractionDigits: v.decimals ?? 0 }), full = v.value.toLocaleString(undefined, { maximumFractionDigits: v.decimals ?? 0 });
  const len = (v.prefix ?? '').length + full.length + (v.unit === '%' ? 2 : (v.unit ?? '').length);
  return <div className="stat"><p className="num" style={{ fontSize: `min(${Math.min(74, 168 / Math.max(2, len - (v.decimals || full.includes(',') ? 0.6 : 0)))}cqw, ${v.dots ? 34 : 62}cqh)` }} aria-label={`${v.prefix ?? ''}${full}${v.unit ?? ''} ${v.suffix ?? ''}`}>{v.prefix}{s.replace('-', '−')}{v.unit}</p>{v.suffix && <p className="unit">{v.suffix}</p>}{v.dots && <><div className="dots" style={{ gridTemplateColumns: `repeat(${v.dots.of <= 10 ? v.dots.of : v.dots.of <= 50 ? 10 : 20}, 1fr)` }} aria-hidden="true">{Array.from({ length: v.dots.of }, (_, i) => <i key={i} className={i < v.dots!.on * k ? 'on' : ''} />)}</div><p className="key">{v.dots.label}</p></>}</div>;
}
function Compare({ v }: { v: V<'compare'> }) {
  const [x, setX] = useState(50);
  return <div className="compare"><div className="pics"><img src={v.b.image} alt={v.b.label} draggable={false} /><img src={v.a.image} alt={v.a.label} draggable={false} style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} /><i style={{ left: `${x}%` }} /><span className="l" style={{ opacity: x > 22 ? 1 : 0 }}>{v.a.label}</span><span className="r" style={{ opacity: x < 78 ? 1 : 0 }}>{v.b.label}</span></div><label className="slider"><span className="sr">Compare</span><input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} style={{ '--f': `${x}%` } as React.CSSProperties} /></label><p className="credit">{v.credit}</p></div>;
}
function Story({ v }: { v: V<'story'> }) {
  const [i, setI] = useState(0), p = v.panels[i], last = i === v.panels.length - 1;
  return <div className="story"><div className="panel" key={i}>{p.image && <img src={p.image} alt="" draggable={false} />}<p>{p.text}</p></div><div className="nav"><button aria-label="Back" disabled={!i} onClick={() => setI(i - 1)}><Icon name="back" /></button><div className="ticks" aria-label={`Part ${i + 1} of ${v.panels.length}`}>{v.panels.map((_, n) => <i key={n} className={n <= i ? 'on' : ''} />)}</div><button className="next" onClick={() => setI(last ? 0 : i + 1)}>{last ? 'Start again' : 'Next'}</button></div>{v.credit && <p className="credit">{v.credit}</p>}</div>;
}
