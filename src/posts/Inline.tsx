import { useState, type CSSProperties } from 'react';
import { PALETTE } from '../lib/cards';
import { TOPICS } from '../lib/topics';
import type { NewsPost, PastPost, Post } from '../lib/types';
import { Acts, type Vote } from '../ui/Acts';
import { Icon } from '../ui/icons';
import { Sound } from '../ui/Sound';
import { Still } from '../ui/Still';
import { Card } from './Card';
import { Clip, More, ago, onDay } from './Media';
import { Video } from './Video';

export const inks = (t: Post['topic']) => { const c = PALETTE[t]; return { '--c-bg': c.bg, '--c-ink': c.ink, '--c-pop': c.pop, '--c-alt': c.alt, '--c-soft': c.soft, '--c-glow': c.glow } as CSSProperties; };
export const Source = ({ post, children }: { post: Post; children?: React.ReactNode }) => <a className="src" href={post.source.url} target="_blank" rel="noreferrer">{children ?? post.source.name}</a>;
const Bits = ({ l }: { l: (React.ReactNode | false | '')[] }) => <p className="meta">{l.filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}</p>;

/** One post in the scrolling feed. */
export function Inline({ post, note, today, active, playing, near, onVote, onGone, onWatch }: { post: Post; note: string; today: string; active: boolean; /** This is the video to play, and one of the few that may have a player. */ playing: boolean; near: boolean; onVote: Vote; onGone: () => void; onWatch: () => void }) {
  const topic = note || TOPICS[post.topic].name, acts = <Acts post={post} onVote={onVote} />;
  return <article className={`hpost k-${post.kind}${post.kind === 'card' ? ' t-' + post.visual.type : ''}`} style={inks(post.topic)} data-id={post.id}>
    {post.kind === 'video' ? <><div className="vid"><div className="behind"><Still yt={post.yt} lazy /></div><Video post={post} active={playing} far={!near} onGone={onGone} onTap={onWatch} /><span className="play"><Icon name="play" size={20} fill /></span><Sound /></div><div className="in"><h2>{post.title}</h2><Bits l={[post.channel + (post.promo ? ' (their own post)' : ''), topic]} />{acts}</div></>
      : post.kind === 'card' ? <div className="in"><Card post={post} active={active} /><Bits l={[post.visual.type === 'post' ? note : topic, <Source post={post}>Source: {post.source.name}</Source>]} />{acts}</div>
      : post.kind === 'news' || post.kind === 'past' ? <Brief post={post} today={today} topic={note} acts={acts} />
      : post.kind === 'demo' ? <><Clip post={post} active={active} onGone={onGone} /><div className="in"><h2>{post.title}</h2><Bits l={['New research', ago(post.date), <Source post={post}>Read the paper</Source>]} /><More text={post.text} lines={3} />{acts}</div></>
      : <><img className="pic" src={post.image} alt={post.title} style={{ aspectRatio: Math.min(1.9, Math.max(0.8, (post.w ?? 4) / (post.h ?? 3))) }} onError={onGone} /><div className="in"><More text={post.text.startsWith(post.title.replace(/[….]+$/, '').slice(0, 40)) ? post.text : `${post.title}. ${post.text}`} lines={3} /><Bits l={[topic, post.credit]} />{acts}</div></>}
  </article>;
}
/** News and "on this day": a headline and a small picture. Tapping opens the rest in place. */
function Brief({ post, today, topic, acts }: { post: NewsPost | PastPost; today: string; topic: string; acts: React.ReactNode }) {
  const [open, setOpen] = useState(false), [pic, setPic] = useState(true), past = post.kind === 'past';
  return <div className={'in brief' + (open ? ' open' : '')}><button className="head" aria-expanded={open} onClick={() => setOpen(!open)}><span><b role="heading" aria-level={2}>{post.title}</b><Bits l={past ? [onDay(post, post.md === today)] : [post.source.name + (post.promo ? ' (their own post)' : ''), ago(post.date), topic]} /></span>{pic && <img src={post.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setPic(false)} onLoad={(e) => e.currentTarget.naturalWidth < 60 && setPic(false)} />}</button>
    <div className="fold" inert={!open}><div><p className="full">{post.text}</p><a className="btn" href={post.source.url} target="_blank" rel="noreferrer">{past ? 'Read more on Wikipedia' : 'Read the story'}</a>{acts}</div></div></div>;
}
