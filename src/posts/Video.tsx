import { useEffect, useRef, useState } from 'react';
import { checkOnline, get, useStore } from '../lib/store';
import type { VideoPost } from '../lib/types';
import { youtube, type YTPlayer } from '../lib/youtube';
import { Icon } from '../ui/icons';
import { Still } from '../ui/Still';

/**
 * A see-through layer sits over the player. Swipes that start on YouTube's player often get lost, and a mouse over it brings up YouTube's own title, links and like buttons on top of ours.
 * BEFORE ANY PUBLIC RELEASE: check this, and the title and buttons that sit over the video, against YouTube's rules on covering the player.
 */
/** The first player has a lot to fetch. Until it plays, the ones waiting above and below hold back, so they don't slow it down. */
let warm: () => void; const firstPlay = new Promise<void>((ok) => { warm = ok; });
/** Where a video had got to in the feed when it was tapped, so full screen carries on from there. */
let carryOn: { yt: string; at: number } | null = null;
/** `far` keeps only the picture, with no player. `onTap` replaces pausing. */
export function Video({ post, active, onGone, far = false, onTap }: { post: VideoPost; active: boolean; onGone: () => void; far?: boolean; onTap?: () => void }) {
  const box = useRef<HTMLDivElement>(null), player = useRef<YTPlayer | null>(null), isActive = useRef(active);
  const [go, setGo] = useState(active), [ready, setReady] = useState(false), [playing, setPlaying] = useState(false), [slow, setSlow] = useState(false), [tries, setTries] = useState(0), [paused, setPaused] = useState(false);
  const sound = useStore((s) => s.settings.sound);
  isActive.current = active;
  // Browsers block sound until the page has been touched once.
  const wantSound = () => get().settings.sound && (navigator.userActivation?.hasBeenActive ?? true);
  useEffect(() => { if (far) { setGo(false); setReady(false); setPlaying(false); setPaused(false); setSlow(false); } }, [far]);
  useEffect(() => { if (go || far) return; if (active) { setGo(true); return; } let gone = false; const start = () => { if (!gone) setGo(true); }, t = setTimeout(start, 6000); void firstPlay.then(start); return () => { gone = true; clearTimeout(t); }; }, [active, go, far]);
  useEffect(() => {
    if (!go) return;
    const from = active && carryOn?.yt === post.yt ? Math.floor(carryOn.at) : 0; if (from) carryOn = null;
    let gone = false, p: YTPlayer | undefined; const home = box.current!, el = document.createElement('div'); home.append(el);
    youtube().then((YT) => {
      if (gone) return;
      p = new YT.Player(el, { host: 'https://www.youtube-nocookie.com', videoId: post.yt, width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, rel: 0, mute: 1, fs: 0, iv_load_policy: 3, ...(from && { start: from }), origin: location.origin }, events: {
        onReady: () => { if (gone) return; player.current = p!; setReady(true); },
        onStateChange: (e: { data: number }) => { if (gone) return; if (e.data === 2 && isActive.current) setPaused(true); if (e.data === 1) { warm(); setPlaying(true); setPaused(false); setSlow(false); if (!isActive.current) p!.pauseVideo(); } if (e.data === 0) { p!.seekTo(0, true); p!.playVideo(); } },
        onError: () => !gone && onGone(),
        onAutoplayBlocked: () => { if (!gone) { p!.mute(); p!.playVideo(); } },
      } });
    }).catch(() => !gone && setSlow(true));
    return () => { gone = true; try { p?.destroy(); } catch { /* never got going */ } player.current = null; home.replaceChildren(); };
  }, [post.yt, tries, go]); // eslint-disable-line
  useEffect(() => {
    const p = player.current; if (!p || !ready) return;
    if (active) { if (wantSound()) { p.unMute(); p.setVolume(100); } else p.mute(); setPaused(false); p.playVideo(); } else p.pauseVideo();
  }, [active, ready]);
  useEffect(() => { const p = player.current; if (!p || !ready) return; if (sound && wantSound()) { p.unMute(); p.setVolume(100); } else p.mute(); }, [sound, ready]);
  useEffect(() => { // sound was on last time: turn it on at the first touch
    if (!active || !sound || !ready || wantSound()) return;
    const on = () => { player.current?.unMute(); player.current?.setVolume(100); }; addEventListener('pointerup', on, { once: true }); return () => removeEventListener('pointerup', on);
  }, [active, sound, ready]);
  useEffect(() => { if (!active || playing) return; const t = setTimeout(() => { setSlow(true); void checkOnline(); }, 9000); return () => clearTimeout(t); }, [active, playing, tries]);
  return (
    <div className="video">
      <div className="poster"><Still yt={post.yt} sharp /></div>
      <div ref={box} className={'frame' + (playing ? ' on' : '')} title={post.title} />
      {<button className="layer" aria-label={onTap ? `Watch full screen: ${post.title}` : paused ? 'Play video' : 'Pause video'} onClick={() => { const p = player.current; if (onTap) { carryOn = p && playing ? { yt: post.yt, at: p.getCurrentTime() } : null; onTap(); return; } if (!p) return; if (p.getPlayerState() === 1) p.pauseVideo(); else p.playVideo(); }}>{paused && active && <span><Icon name="play" size={38} fill /></span>}</button>}
      {active && !playing && !slow && <div className="spinner" aria-label="Loading video" />}
      {slow && !playing && <div className="stuck"><p>This video isn’t loading.</p><button className="btn" onClick={() => { setSlow(false); setReady(false); setTries(tries + 1); }}>Try again</button></div>}
    </div>
  );
}
