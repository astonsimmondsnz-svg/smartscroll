import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ACCOUNTS } from '../lib/cards';
import { useStore } from '../lib/store';
import { SUBTOPICS, TOPICS, topicsOf, tagName, type Topic } from '../lib/topics';
import type { Post } from '../lib/types';
import { Icon } from '../ui/icons';
import { glowVideo } from '../ui/Glow';
import { Grid } from '../ui/Tiles';
import { PHOTO } from '../lib/youtube';
import { TopicTiles } from './Welcome';
type Open = (list: Post[], i: number) => void;
const newest = (a: Post, b: Post) => (b.date ?? '').localeCompare(a.date ?? '');
const maker = (p: Post) => (p.kind === 'video' ? p.channel : p.kind === 'card' && p.visual.type === 'post' ? `${ACCOUNTS[p.topic]} ${p.source.name}` : p.source.name);

export function Explore({ on, open, topic, setTopic }: { on: boolean; open: Open; topic: Topic | null; setTopic: (t: Topic | null) => void }) {
  useEffect(() => { if (on) glowVideo(PHOTO[topic ?? 'engineering']); }, [on, topic]);
  const posts = useStore((s) => s.posts), updated = useStore((s) => s.updated), [q, setQ] = useState(''), dq = useDeferredValue(q.trim().toLowerCase());
  const found = useMemo(() => { if (dq.length < 2) return null; const words = dq.split(/\s+/); return posts.map((p) => { const t = p.title.toLowerCase(), all = `${t} ${'text' in p ? p.text : ''} ${maker(p)} ${p.tags.map(tagName).join(' ')} ${TOPICS[p.topic].name}`.toLowerCase(); return words.every((w) => all.includes(w)) ? { p, s: words.filter((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(t)).length } : null; }).filter((x) => x !== null).sort((a, b) => b.s - a.s || newest(a.p, b.p)).slice(0, 90).map((x) => x.p); }, [dq, posts]);
  const news = useMemo(() => { const all = posts.filter((p) => p.kind === 'news').sort(newest), per = new Map<string, number>(); return all.filter((p) => { const n = per.get(p.source.name) ?? 0; per.set(p.source.name, n + 1); return n < 3; }).slice(0, 14); }, [posts]);
  const [play, setPlay] = useState(() => Math.random());
  const things = useMemo(() => posts.filter((p) => p.kind === 'card' && p.visual.type === 'scene').map((p, i) => [p, Math.sin((i + 1) * 999 * play)] as const).sort((a, b) => a[1] - b[1]).slice(0, 9).map(([p]) => p), [posts, play]);
  if (topic) return <TopicPage topic={topic} back={() => setTopic(null)} open={open} />;
  return <div className="screen"><div className="search"><Icon name="search" size={20} /><input type="search" placeholder="Search posts" aria-label="Search posts" value={q} onChange={(e) => setQ(e.target.value)} />{q && <button aria-label="Clear" onClick={() => setQ('')}><Icon name="close" size={18} /></button>}</div>
    {found ? (found.length ? <Grid posts={found} onOpen={(i) => open(found, i)} /> : <p className="empty">Nothing about “{q.trim()}” yet. Try a broader word, like “space” or “Rome”.</p>) : <>
      <TopicTiles onTap={setTopic} />
      <div className="row"><h2>Things to play with</h2><button onClick={() => setPlay(Math.random())} aria-label="Show others"><Icon name="again" size={18} /></button></div><Grid posts={things} onOpen={(i) => open(things, i)} />
      {!!news.length && <><div className="row"><h2>Latest news</h2>{updated && <small>Updated {new Date(updated).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</small>}</div><ul className="newslist">{news.map((p, i) => <li key={p.id}><button onClick={() => open(news, i)}><img src={(p as { image: string }).image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} /><span><b>{p.title}</b><small>{p.source.name}</small></span></button></li>)}</ul></>}
    </>}
  </div>;
}
function TopicPage({ topic, back, open }: { topic: Topic; back: () => void; open: Open }) {
  const posts = useStore((s) => s.posts), [tag, setTag] = useState<string | null>(null), [n, setN] = useState(60);
  const all = useMemo(() => posts.filter((p) => topicsOf(p).includes(topic)), [posts, topic]), tags = useMemo(() => Object.entries(SUBTOPICS).filter(([, [t]]) => t === topic).map(([id]) => [id, all.filter((p) => p.tags.includes(id)).length] as const).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]), [all, topic]);
  const list = useMemo(() => { const l = tag ? all.filter((p) => p.tags.includes(tag)) : all, c = l.filter((p) => p.kind === 'card'), r = l.filter((p) => p.kind !== 'card').sort(newest), out: Post[] = []; r.forEach((p, i) => { if (i % 3 === 0 && c.length) out.push(c.shift()!); out.push(p); }); return [...out, ...c]; }, [all, tag]);
  return <div className="screen"><header className="tophead"><button aria-label="Back" onClick={back}><Icon name="back" /></button><h1>{TOPICS[topic].name}</h1><button className="btn" onClick={() => open(list, 0)}>Scroll these</button></header>
    <div className="chips" role="group" aria-label="Narrow it down"><button aria-pressed={!tag} onClick={() => setTag(null)}>Everything</button>{tags.map(([id]) => <button key={id} aria-pressed={tag === id} onClick={() => { setTag(id); setN(60); }}>{tagName(id)}</button>)}</div>
    <Grid posts={list.slice(0, n)} onOpen={(i) => open(list, i)} />{list.length > n && <button className="btn wide" onClick={() => setN(n + 60)}>Show more</button>}</div>;
}
