import { useEffect, useMemo, useRef, useState } from 'react';
import { PALETTE } from '../lib/cards';
import { messageById } from '../lib/messages';
import { backup, dayKey, db, get, getTaste, restore, setSettings, toast, useStore, wipe, type Seen, type Settings } from '../lib/store';
import { baseWeight, topicWeight } from '../lib/rank';
import { TOPICS, TOPIC_IDS } from '../lib/topics';
import { Icon } from '../ui/icons';
import { Tile } from '../ui/Tiles';
import { savedPosts } from './Saved';
import type { Post } from '../lib/types';

const mins = (ms: number) => { const m = Math.round(ms / 60e3); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function Seg<T extends string | number>({ label, value, options, on }: { label: string; value: T; options: [T, string][]; on: (v: T) => void }) { return <div className="set"><span>{label}</span><div className="seg" role="radiogroup" aria-label={label}>{options.map(([v, n]) => <button key={v} role="radio" aria-checked={v === value} onClick={() => on(v)}>{n}</button>)}</div></div>; }
export function You({ open, seeSaved }: { open: (l: Post[], i: number) => void; seeSaved: () => void }) {
  const saved = useStore((x) => x.saved), kept = useMemo(() => savedPosts(saved), [saved]);
  const s = useStore((x) => x.settings), reactions = useStore((x) => x.reactions), check = useStore((x) => x.check), [learned, setLearned] = useState<Seen[]>([]), [all, setAll] = useState(false), [sure, setSure] = useState(false), [, redraw] = useState(0), file = useRef<HTMLInputElement>(null);
  useEffect(() => { db.seen.orderBy('t').reverse().filter((x) => !!x.learned).limit(200).toArray().then(setLearned).catch(() => {}); const t = setInterval(() => redraw((n) => n + 1), 15e3); return () => clearInterval(t); }, []);
  const days = Array.from({ length: 7 }, (_, i) => { const t = Date.now() - (6 - i) * 864e5, k = dayKey(t); return { k, name: new Date(t).toLocaleDateString(undefined, { weekday: 'short' }), d: get().days.get(k) }; });
  const top = Math.max(20 * 60e3, ...days.map((d) => d.d?.ms ?? 0)), today = days[6].d, weights = useMemo(() => { void reactions; const t = getTaste(), w = TOPIC_IDS.map((id) => topicWeight(t, id)), sum = w.reduce((a, b) => a + b, 0) || 1; return w.map((x) => x / sum); }, [s.picks, s.mix, reactions]); // eslint-disable-line
  const worked = useMemo(() => { const m = new Map<string, [number, number]>(); for (const o of check.log) for (const id of [o.msg, o.ask]) if (id) { const x = m.get(id) ?? [0, 0]; x[1]++; if (o.left) x[0]++; m.set(id, x); } return [...m].filter(([, [l]]) => l > 0).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0]).slice(0, 3); }, [check.log]);
  return <div className="screen you">
    <h1 className="title">You</h1>
    <section><button className="rowlink" onClick={seeSaved}><h2>Saved</h2><span>{kept.length || ''}<Icon name="right" size={20} /></span></button>{kept.length ? <div className="shelf keep">{kept.slice(0, 8).map((p, i) => <Tile key={p.id} post={p} onOpen={() => open(kept, i)} />)}</div> : <p className="hint">Tap the bookmark on a post you want to come back to. It’ll be here.</p>}</section>
    <section><h2>Your time</h2><p className="lead">{today ? `${mins(today.ms)} and ${today.posts} ${today.posts === 1 ? 'post' : 'posts'} today` : 'Nothing yet today'}</p>
      <div className="week">{days.map((d) => <div key={d.k} title={`${d.name}: ${mins(d.d?.ms ?? 0)}, ${d.d?.posts ?? 0} posts`}><small>{d.d && d.d.ms > 30e3 ? Math.round(d.d.ms / 60e3) : ''}</small><i style={{ height: `${((d.d?.ms ?? 0) / top) * 100}%` }} /><span>{d.name}</span></div>)}</div><p className="hint">Minutes a day, over the last week</p></section>
    <section><h2>Your mix</h2><p className="hint">What decides your feed: your sliders, plus what you like. About 1 in 5 posts always comes from outside your favourites.</p>
      {TOPIC_IDS.map((t, i) => <label key={t} className="mix"><span><i style={{ background: PALETTE[t].pop }} />{TOPICS[t].name}</span><input type="range" min={0} max={2} step={0.1} value={baseWeight(s, t)} style={{ '--f': `${(baseWeight(s, t) / 2) * 100}%` } as React.CSSProperties} onChange={(e) => setSettings({ mix: { ...s.mix, [t]: +e.target.value } })} /><b>{Math.round(weights[i] * 100)}%</b></label>)}
      <div className="btns"><button className="btn" onClick={() => setSettings({ started: false })}>Pick topics again</button><button className="btn" onClick={() => setSettings({ mix: {} })}>Reset the sliders</button></div></section>
    <section><h2>Things you’ve learned</h2>{learned.length ? <><ul className="facts">{(all ? learned : learned.slice(0, 6)).map((l) => <li key={l.id}>{l.learned}</li>)}</ul>{learned.length > 6 && <button className="btn" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${learned.length}`}</button>}</> : <p className="hint">Facts from the visual cards you see collect here.</p>}</section>
    <section><h2>What gets you to stop</h2>{worked.length ? <ul className="worked">{worked.map(([id, [l, n]]) => <li key={id}><b>{messageById(id)?.big}</b><span>You left {l} of {n} times</span></li>)}</ul> : <p className="hint">When a check-in gets you to put the app down, it’s noted here.</p>}</section>
    <section><h2>Settings</h2>
      <Seg label="Stop me after" value={s.minutes} options={[[10, '10 min'], [15, '15'], [20, '20']]} on={(minutes) => setSettings({ minutes: minutes as Settings['minutes'] })} />
      <Seg label="Video sound" value={s.sound ? 1 : 0} options={[[1, 'On'], [0, 'Off']]} on={(v) => setSettings({ sound: !!v })} />
      <Seg label="Sliding and counting effects" value={s.calm ? 1 : 0} options={[[0, 'On'], [1, 'Off']]} on={(v) => setSettings({ calm: !!v })} />
      <div className="btns"><button className="btn" onClick={() => backup()}>Save a backup</button><button className="btn" onClick={() => file.current?.click()}>Restore a backup</button><input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f).catch((x) => toast(x instanceof SyntaxError ? 'That file isn’t a backup' : x.message)); e.target.value = ''; }} /></div>
      {sure ? <div className="sure"><p>This deletes your likes, saved posts and history on this device. It can’t be undone.</p><div className="btns"><button className="btn danger" onClick={() => wipe()}>Delete everything</button><button className="btn" onClick={() => setSure(false)}>Keep it</button></div></div> : <button className="btn" onClick={() => setSure(true)}>Start over</button>}
      <p className="hint">Everything about you stays in this browser. Videos come from YouTube, which sees what you play.</p><p className="hint keys">Keys: ↑ ↓ to move in Reels, L like, X less, S save, M sound</p></section>
  </div>;
}
