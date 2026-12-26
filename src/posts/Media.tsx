import { useEffect, useRef, useState } from 'react';
import { tagName } from '../lib/topics';
import type { DemoPost, NewsPost, PastPost, PicturePost } from '../lib/types';

export const ago = (d?: string) => { if (!d) return ''; const h = (Date.now() - Date.parse(d)) / 36e5; return h < 1 ? 'Just now' : h < 24 ? `${Math.floor(h)} h ago` : h < 48 ? 'Yesterday' : h < 24 * 14 ? `${Math.floor(h / 24)} days ago` : new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
/** Text that opens up when tapped. */
export function More({ text, lines = 5 }: { text: string; lines?: number }) {
  const [open, setOpen] = useState(false), [cut, setCut] = useState(false), ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { const e = ref.current; if (e) setCut(e.scrollHeight > e.clientHeight + 4); }, [text]);
  return <div className="more"><p ref={ref} style={open ? undefined : { WebkitLineClamp: lines }} className={open ? 'open' : 'clamp'}>{text}</p>{cut && <button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Less' : 'More'}</button>}</div>;
}
/** A paper's clip, playing silently while it is on screen. */
export function Clip({ post, active, onGone }: { post: DemoPost; active: boolean; onGone: () => void }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => { const e = v.current; if (!e) return; if (active) e.play().catch(() => {}); else e.pause(); }, [active]);
  return <div className="clip">{post.video ? <video ref={v} src={post.media} muted loop playsInline preload={active ? 'auto' : 'metadata'} onError={onGone} onClick={(e) => (e.currentTarget.paused ? e.currentTarget.play() : e.currentTarget.pause())} /> : <img src={post.media} alt="Animation from the paper" onError={onGone} draggable={false} />}</div>;
}
export function Demo({ post, active, onGone }: { post: DemoPost; active: boolean; onGone: () => void }) {
  return <article className="demo">
    <Clip post={post} active={active} onGone={onGone} />
    <div className="body"><p className="kicker">New research{post.tags[0] ? ` in ${tagName(post.tags[0]).toLowerCase().replace(/^ai\b/, 'AI')}` : ''} · {ago(post.date)}</p><h2 className="demo-title">{post.title}</h2><More text={post.text} lines={5} />{(post.code || post.page) && <p className="links">{post.page && /^https?:/.test(post.page) && <a href={post.page} target="_blank" rel="noreferrer">See more demos</a>}{post.code && /^https:/.test(post.code) && <a href={post.code} target="_blank" rel="noreferrer">Get the code</a>}</p>}</div>
  </article>;
}
export function News({ post, onGone }: { post: NewsPost; onGone: () => void }) {
  return <article className="news"><div className="shot"><img src={post.image} alt="" referrerPolicy="no-referrer" draggable={false} onError={onGone} onLoad={(e) => e.currentTarget.naturalWidth < 200 && onGone()} /></div>
    <div className="body"><p className="kicker">{post.source.name}{post.promo ? ' (their own post)' : ''} · {ago(post.date)}</p><h2>{post.title}</h2><More text={post.text} lines={6} /><a className="btn" href={post.source.url} target="_blank" rel="noreferrer">Read the story</a></div></article>;
}
export function Picture({ post, onGone }: { post: PicturePost; onGone: () => void }) {
  const wide = (post.w ?? 1) / (post.h ?? 1) > 1.05, one = post.text.startsWith(post.title.replace(/[….]+$/, '').slice(0, 40)); // some pictures only have a caption, no separate title
  return <article className={'picture' + (wide ? ' wide' : '')}>{wide && <img className="blur" src={post.image} alt="" aria-hidden />}<img className="full" src={post.image} alt={post.title} draggable={false} onError={onGone} /><div className="body">{one ? <div className={post.text.length < 130 ? 'solo' : ''}><More text={post.text} lines={7} /></div> : <><h2>{post.title}</h2><More text={post.text} lines={4} /></>}{post.credit && <p className="credit">Picture: {post.credit}</p>}</div></article>;
}
/** "Today, 57 years ago" or "16 July 1969". */
export const onDay = (p: PastPost, today: boolean) => { const [m, d] = p.md.split('-').map(Number), y = p.year < 0 ? `${-p.year} BC` : p.year; return today ? `On this day in ${y}` : `${new Date(2024, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })} ${y}`; };
export function Past({ post, today, onGone }: { post: PastPost; today: boolean; onGone: () => void }) {
  const [m, d] = post.md.split('-').map(Number), date = new Date(2024, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }), years = new Date().getFullYear() - post.year;
  return <article className="past"><div className="shot"><img src={post.image} alt="" draggable={false} onError={onGone} /></div><div className="body"><p className="year">{post.year < 0 ? `${-post.year} BC` : post.year}</p><p className="kicker">{today ? `Today, ${years.toLocaleString()} years ago` : `${date}, ${years.toLocaleString()} years ago`}</p><h2>{post.title}</h2><More text={post.text} lines={4} /></div></article>;
}
