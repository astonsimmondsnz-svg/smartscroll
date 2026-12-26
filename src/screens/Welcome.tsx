import { useState } from 'react';
import { setSettings } from '../lib/store';
import { TOPICS, TOPIC_IDS, type Topic } from '../lib/topics';
import { Icon } from '../ui/icons';
import { colours } from '../ui/Tiles';
export function Welcome() {
  const [p, setP] = useState<Topic[]>([]);
  return <div className="welcome"><div className="in"><h1>Scroll something worth knowing.</h1><p>Pick what you’re into. You’ll still see a bit of everything.</p>
    <div className="topics">{TOPIC_IDS.map((t) => { const on = p.includes(t); return <button key={t} className={on ? 'on' : ''} aria-pressed={on} style={colours(t)} onClick={() => setP(on ? p.filter((x) => x !== t) : [...p, t])}><b>{TOPICS[t].name}</b><span>{TOPICS[t].blurb}</span>{on && <Icon name="check" size={20} />}</button>; })}</div></div>
    <div className="foot"><button className="big" onClick={() => setSettings({ picks: p, started: true })}>{p.length ? 'Start scrolling' : 'Show me everything'}</button></div></div>;
}
