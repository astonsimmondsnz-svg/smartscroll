import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { TOPICS, type Topic } from '../lib/topics';
import type { Post } from '../lib/types';
import { Icon } from '../ui/icons';
import { Grid } from '../ui/Tiles';
export const savedPosts = (m: Map<string, { t: number; post: Post }>) => [...m.values()].sort((a, b) => b.t - a.t).map((s) => s.post);
export function SavedScreen({ open, back }: { open: (l: Post[], i: number) => void; back: () => void }) {
  const saved = useStore((s) => s.saved), [t, setT] = useState<Topic | null>(null), all = useMemo(() => savedPosts(saved), [saved]);
  const topics = [...new Set(all.map((p) => p.topic))], on = t && topics.includes(t) ? t : null, list = on ? all.filter((p) => p.topic === on) : all;
  return <div className="screen"><header className="tophead"><button aria-label="Back" onClick={back}><Icon name="back" /></button><h1>Saved</h1></header>{!all.length ? <p className="empty">Nothing saved yet. Tap the bookmark on a post you want to come back to.</p> : <>{topics.length > 1 && <div className="chips"><button aria-pressed={!on} onClick={() => setT(null)}>All {all.length}</button>{topics.map((x) => <button key={x} aria-pressed={on === x} onClick={() => setT(x)}>{TOPICS[x].name}</button>)}</div>}<Grid posts={list} onOpen={(i) => open(list, i)} /></>}</div>;
}
