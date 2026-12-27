import { useEffect, useState } from 'react';
import { get, markSeen, react, setSettings } from '../lib/store';
import { SUBTOPICS, TOPICS, TOPIC_IDS, topicsOf, type Topic } from '../lib/topics';
import type { VideoPost } from '../lib/types';
import { PHOTO } from '../lib/youtube';
import { inks } from '../posts/Inline';
import { Video } from '../posts/Video';
import { glowTopic, glowVideo } from '../ui/Glow';
import { Icon } from '../ui/icons';
import { Still } from '../ui/Still';

const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
export const TopicTiles = ({ picked, onTap }: { picked?: Topic[]; onTap: (t: Topic) => void }) => <div className="topics">{TOPIC_IDS.map((t) => { const on = picked?.includes(t); return <button key={t} className={on ? 'on' : ''} aria-pressed={picked ? !!on : undefined} style={inks(t)} onClick={() => onTap(t)}><Still yt={PHOTO[t]} /><b>{TOPICS[t].name}</b>{on && <s><Icon name="check" size={17} /></s>}</button>; })}</div>;
/** Good ones to judge at sign-up, chosen by hand. If they're ever gone, popular ones stand in. */
const GOOD = new Set('TGqnAY2KWe8 _gbDFq5h9KI VmBS2N1FzmE dHW0eJA9cwA r8WOK_m8UVI Dn5dCPg_yTc dfEqoWYLjBk BmH6Rr4hwRI CsEV7ryCJ9A tNLV1n2-vCM JesFQDW7N9w 2yiRyAipXe8 aFrxX0piI4w ebG1QNz_W84 J9CvdSvz6sc s2k5dpgfy48 2QSkkhbl3v4 c1b6adSrK3g hiIIGMeMEuE 67LFeTgFv3Y W9-m9PH6NTE rHgCRGNbG_Q El8P1hp7lRQ lKMQhH4_dN8 iPDQaEP8E6o 2zwOJdl0xSA H7e43lhxd4Y pb9g6osg2aY KDJvrwAQ27I bT0EkuIfq5s DFUbtPq1CIk h2V3r7oBeMI U3O1nzSojnc 2yrYB8WBXLw M5WZ_7XjGP8 XubpWLQbqZg arDChGn9LJI QcIARYCNrbA C_lm5Si34XU Frs8uebdfMc TSXVcb2Wc9k'.split(' '));
/** How many videos to judge. With only a few, a run of lucky ones says nothing. */
const RATE = 10;
/** Videos to judge, none judged before: every picked topic in turn, each by someone different, and new subjects within a topic before ones already shown. */
function toRate(picks: Topic[], subs: string[]): VideoPost[] {
  const { posts, reactions } = get(), out: VideoPost[] = [], score = (p: VideoPost) => Math.min(4, p.pop ?? 1) * (0.5 + Math.random()) * (p.tags.some((g) => subs.includes(g)) ? 3 : 1) * (GOOD.has(p.yt) ? 50 : 1), wants: (Topic | undefined)[] = picks.length ? [...picks].sort(() => Math.random() - 0.5) : [...TOPIC_IDS].sort(() => Math.random() - 0.5);
  const all = posts.filter((p): p is VideoPost => p.kind === 'video' && !p.promo && !reactions.has(p.id)).map((p) => [p, score(p)] as const).sort((a, b) => b[1] - a[1]).map(([p]) => p);
  for (let i = 0; i < RATE; i++) { const t = wants[i % wants.length], ok = (p: VideoPost) => !out.some((o) => o === p || o.channel === p.channel), fresh = (p: VideoPost) => !out.some((o) => o.tags.some((g) => p.tags.includes(g))), p = all.find((p) => ok(p) && t && p.topic === t && fresh(p)) ?? all.find((p) => ok(p) && t && p.topic === t) ?? all.find((p) => ok(p) && (!picks.length || topicsOf(p).some((x) => picks.includes(x)))) ?? all.find(ok); if (p) out.push(p); }
  return out;
}
/** Sign-up, one question at a time: topics, then what in particular, then ten real videos. */
export function Welcome() {
  const [step, setStep] = useState(0), [picks, setPicks] = useState(() => get().settings.picks), [subs, setSubs] = useState(() => get().settings.subs), [rate, setRate] = useState<VideoPost[]>([]), [i, setI] = useState(0), [out, setOut] = useState('');
  const done = () => setSettings({ picks, subs: subs.filter((g) => picks.includes(SUBTOPICS[g][0])), mix: {}, started: true }), v = rate[i];
  useEffect(() => { if (step === 2 && v) glowVideo(v.yt); else { const t = picks.at(-1); if (t) glowVideo(PHOTO[t]); else glowTopic('space'); } }, [step, v, picks]);
  const judge = () => { const l = get().offline ? [] : toRate(picks, subs); if (!l.length) return done(); setRate(l); setI(0); setStep(2); };
  const say = (yes: boolean) => { if (out || !v) return; setOut(yes ? 'r' : 'l'); setTimeout(() => { markSeen(v); react(v, yes ? 1 : -1); setOut(''); if (i + 1 < rate.length) setI(i + 1); else done(); }, get().settings.calm ? 0 : 280); };
  useEffect(() => { if (step === 2 && !v) done(); }, [step, v]); // eslint-disable-line -- the last ones turned out to be gone
  const back = step > 0 && <button className="round" aria-label="Back" onClick={() => setStep(step === 2 && !picks.length ? 0 : step - 1)}><Icon name="back" /></button>;
  return <div className="welcome" key={step}>
    {step === 0 ? <><div className="in"><h1>What do you want to know more about?</h1><p>Pick a few. You can change them any time.</p><TopicTiles picked={picks} onTap={(t) => setPicks(flip(picks, t))} /></div><div className="foot"><button className="big" onClick={() => (picks.length ? setStep(1) : judge())}>{picks.length ? 'Next' : 'Surprise me'}</button></div></>
      : step === 1 ? <><div className="in">{back}<h1>Anything in particular?</h1><p>Or skip this and we’ll work it out from what you like.</p>{TOPIC_IDS.filter((t) => picks.includes(t)).map((t) => <section key={t}><h2>{TOPICS[t].name}</h2><div className="chips wrap">{Object.entries(SUBTOPICS).filter(([, [x]]) => x === t).map(([id, [, name]]) => <button key={id} aria-pressed={subs.includes(id)} onClick={() => setSubs(flip(subs, id))}>{name}</button>)}</div></section>)}</div><div className="foot"><button className="big" onClick={judge}>{subs.some((g) => picks.includes(SUBTOPICS[g][0])) ? 'Next' : 'Skip'}</button></div></>
      : v && <><div className="in rate">{back}<h1>Would you watch this?</h1><p>{i + 1} of {rate.length}{i > 2 && <button className="enough" onClick={done}>That’s enough</button>}</p><div className="stack">{rate.slice(i, i + 2).map((x) => <div className={'try ' + (x === v ? out : 'next')} key={x.id} inert={x !== v}><Video post={x} active={x === v} onGone={() => setRate((l) => l.filter((y) => y !== x))} /></div>)}</div><h2>{v.title}</h2><p className="meta">{v.channel}</p></div><div className="foot"><button className="big sec" onClick={() => say(false)}>Not for me</button><button className="big" onClick={() => say(true)}>Yes</button></div></>}
  </div>;
}
