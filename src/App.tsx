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
import { Icon } from './ui/icons';

const TABS = [['feed', 'Feed', 'home'], ['explore', 'Explore', 'search'], ['saved', 'Saved', 'saved'], ['you', 'You', 'you']] as const;
type Tab = (typeof TABS)[number][0];
export function App() {
  const ready = useStore((s) => s.ready), started = useStore((s) => s.settings.started), theme = useStore((s) => s.settings.theme), calm = useStore((s) => s.settings.calm), phase = useStore((s) => s.check.phase), toast = useStore((s) => s.toast), offline = useStore((s) => s.offline);
  const [tab, setTab] = useState<Tab>('feed'), [topic, setTopic] = useState<Topic | null>(null), [view, setView] = useState<{ list: Post[]; i: number } | null>(null), [seen, setSeen] = useState(document.visibilityState === 'visible');
  useEffect(() => { const f = () => setSeen(document.visibilityState === 'visible'); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: light)'), f = () => { const light = theme === 'light' || (theme === 'auto' && m.matches); document.documentElement.dataset.theme = light ? 'light' : 'dark'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', light ? '#f7f7f4' : '#0c0d0f'); }; f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [theme]);
  useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]);
  // The phone's Back button closes what's open instead of leaving the app.
  const open = useCallback((list: Post[], i: number) => { history.pushState({ v: 1 }, ''); setView({ list, i }); }, []);
  const pickTopic = useCallback((t: Topic | null) => { if (t) { history.pushState({ t: 1 }, ''); setTopic(t); } else history.back(); }, []);
  useEffect(() => { const f = () => setView((v) => { if (!v) setTopic(null); return null; }); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  // A link ending in #see=<post ids> opens those posts.
  useEffect(() => { if (!ready || !started) return; const m = /^#see=(.+)/.exec(location.hash); if (!m) return; const want = decodeURIComponent(m[1]).split(','), list = want.map((id) => get().posts.find((p) => p.id === id)).filter((p) => p !== undefined); history.replaceState(null, '', location.pathname); if (list.length) open(list, 0); }, [ready, started, open]);
  if (!ready) return <div className="boot" aria-label="Loading"><div className="spinner" /></div>;
  if (!started) return <div className="app"><Welcome /></div>;
  const free = phase === 'free' && seen;
  return <div className="app">
    <main inert={phase !== 'free'}>
      <div className="pane" data-on={tab === 'feed'} inert={tab !== 'feed' || !!view}><Feed on={free && tab === 'feed' && !view} /></div>
      {tab === 'explore' && <div className="pane" data-on inert={!!view}><Explore open={open} topic={topic} setTopic={pickTopic} /></div>}
      {tab === 'saved' && <div className="pane" data-on inert={!!view}><SavedScreen open={open} /></div>}
      {tab === 'you' && <div className="pane" data-on><You /></div>}
      {view && <div className="pane viewer" data-on><Feed list={view.list} from={view.i} on={free} onEnd={() => history.back()} /><button className="closeview" aria-label="Close" onClick={() => history.back()}><Icon name="back" /></button></div>}
    </main>
    <nav inert={phase !== 'free'} aria-label="Main">{TABS.map(([id, name, icon]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { const steps = (view ? 1 : 0) + (topic && !(view && id === tab) ? 1 : 0); if (steps) { history.go(-steps); setView(null); if (steps > (view ? 1 : 0)) setTopic(null); } setTab(id); }}><Icon name={icon} /><span>{name}</span></button>)}</nav>
    {offline && phase === 'free' && <p className="offline" role="status">You’re offline. Cards still work, videos won’t.</p>}
    {toast && <div className="toast" role="status" key={toast.n}><span>{toast.text}</span>{toast.undo && <button onClick={toast.undo}>Undo</button>}</div>}
    <CheckInScreen />
  </div>;
}
