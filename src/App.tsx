import { useCallback, useEffect, useState } from 'react';
import { get, useStore } from './lib/store';
import type { Topic } from './lib/topics';
import type { Post } from './lib/types';
import { Explore } from './screens/Explore';
import { SavedScreen } from './screens/Saved';
import { Welcome } from './screens/Welcome';
import { You } from './screens/You';
import { CheckInScreen } from './ui/CheckIn';
import { Feed } from './ui/Feed';
import { Glow } from './ui/Glow';
import { Home } from './ui/Home';
import { Icon } from './ui/icons';

const TABS = [['feed', 'Feed', 'home'], ['reels', 'Reels', 'reel'], ['explore', 'Explore', 'search'], ['you', 'You', 'you']] as const;
type Tab = (typeof TABS)[number][0];
/** A page inside a tab: a topic in Explore, or Saved in You. */
type Page = Topic | 'saved' | null;
export function App() {
  const ready = useStore((s) => s.ready), started = useStore((s) => s.settings.started), calm = useStore((s) => s.settings.calm), phase = useStore((s) => s.check.phase), toast = useStore((s) => s.toast), offline = useStore((s) => s.offline);
  const [tab, setTab] = useState<Tab>('feed'), [reeled, setReeled] = useState(false), [page, setPage] = useState<Page>(null), [view, setView] = useState<{ list: Post[]; i: number; more?: boolean } | null>(null), [seen, setSeen] = useState(document.visibilityState === 'visible');
  useEffect(() => { const f = () => setSeen(document.visibilityState === 'visible'); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]);
  // The phone's Back button closes what's open instead of leaving the app.
  const open = useCallback((list: Post[], i: number, more?: boolean) => { history.pushState({ v: 1 }, ''); setView({ list, i, more }); }, []);
  /** A video tapped in the feed plays full screen, and more videos follow it. */
  const watch = useCallback((list: Post[], i: number) => open(list, i, true), [open]);
  const pick = useCallback((p: Page) => { if (p) { history.pushState({ t: 1 }, ''); setPage(p); } else history.back(); }, []);
  useEffect(() => { const f = () => setView((v) => { if (!v) setPage(null); return null; }); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  // A link ending in #see=<post ids> opens those posts.
  useEffect(() => { if (!ready || !started) return; const m = /^#see=(.+)/.exec(location.hash); if (!m) return; const want = decodeURIComponent(m[1]).split(','), list = want.map((id) => get().posts.find((p) => p.id === id)).filter((p) => p !== undefined); history.replaceState(null, '', location.pathname); if (list.length) open(list, 0); }, [ready, started, open]);
  if (!ready) return <div className="app"><Glow drain={false} /><div className="boot" role="status" aria-label="Loading"><b>SmartScroll</b></div></div>;
  if (!started) return <div className="app"><Glow drain={false} /><Welcome /></div>;
  const free = phase === 'free' && seen, clear = !view, go = (id: Tab) => {
    const steps = (view ? 1 : 0) + (page ? 1 : 0); if (steps) { history.go(-steps); setView(null); setPage(null); }
    if (id === tab && id === 'feed' && !steps) document.querySelector('.home')?.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (id === 'reels') setReeled(true); setTab(id);
  };
  return <div className={'app' + (tab === 'reels' || view ? ' full' : '')} data-phase={phase}>
    <Glow drain={phase !== 'free'} />
    <main inert={phase !== 'free'}>
      <div className="pane" data-on={tab === 'feed' && clear} inert={tab !== 'feed' || !clear}><Home here={tab === 'feed'} on={free && tab === 'feed' && clear} watch={watch} /></div>
      {reeled && <div className="pane reels" data-on={tab === 'reels' && clear} inert={tab !== 'reels' || !clear}><Feed on={free && tab === 'reels' && clear} /></div>}
      {tab === 'explore' && <div className="pane" data-on={clear} inert={!clear}><Explore on={clear} open={open} topic={page === 'saved' ? null : page} setTopic={pick} /></div>}
      {tab === 'you' && <div className="pane" data-on={clear} inert={!clear}>{page === 'saved' ? <SavedScreen open={open} back={() => pick(null)} /> : <You open={open} seeSaved={() => pick('saved')} />}</div>}
      {view && <div className="pane viewer" data-on><Feed {...(view.more ? { start: view.list } : { list: view.list })} from={view.i} on={free} onEnd={() => history.back()} /><button className="closeview round" aria-label="Close" onClick={() => history.back()}><Icon name="back" /></button></div>}
    </main>
    {!view && <nav inert={phase !== 'free'} aria-label="Main">{TABS.map(([id, name, icon]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon name={icon} size={23} /><span>{name}</span></button>)}</nav>}
    {offline && phase === 'free' && <p className="offline" role="status">You’re offline. Cards still work, videos won’t.</p>}
    {toast && phase === 'free' && <div className="toast" role="status" key={toast.n}><span>{toast.text}</span>{toast.undo && <button onClick={toast.undo}>Undo</button>}</div>}
    <CheckInScreen />
  </div>;
}
