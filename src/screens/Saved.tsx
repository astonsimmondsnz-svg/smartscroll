import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { TOPICS, type Topic } from '../lib/topics';
import type { Post } from '../lib/types';
import { Grid } from '../ui/Tiles';
export function SavedScreen({ open }: { open: (l: Post[], i: number) => void }) {
  const saved = useStore((s) => s.saved), [t, setT] = useState<Topic | null>(null), all = useMemo(() => [...saved.values()].sort((a, b) => b.t - a.t).map((s) => s.post), [saved]);
  const topics = [...new Set(all.map((p) => p.topic))], on = t && topics.includes(t) ? t : null, list = on ? all.filter((p) => p.topic === on) : all;
  return <div className="screen"><h1 className="title">Saved</h1>{!all.length ? <p className="empty">Nothing saved yet. Tap the bookmark on a post you want to come back to.</p> : <>{topics.length > 1 && <div className="chips"><button aria-pressed={!on} onClick={() => setT(null)}>All {all.length}</button>{topics.map((x) => <button key={x} aria-pressed={on === x} onClick={() => setT(x)}>{TOPICS[x].name}</button>)}</div>}<Grid posts={list} onOpen={(i) => open(list, i)} /></>}</div>;
}
