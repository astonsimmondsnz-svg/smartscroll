import type { Topic } from './topics';
/** YouTube's own player library, loaded once. */
export interface YTPlayer { playVideo(): void; pauseVideo(): void; seekTo(s: number, ahead: boolean): void; mute(): void; unMute(): void; setVolume(v: number): void; isMuted(): boolean; getPlayerState(): number; destroy(): void }
interface YTApi { Player: new (el: HTMLElement, o: object) => YTPlayer }
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }
let ready: Promise<YTApi> | null = null;
export function youtube(): Promise<YTApi> {
  return (ready ??= new Promise<YTApi>((ok, no) => {
    if (window.YT?.Player) return ok(window.YT);
    window.onYouTubeIframeAPIReady = () => ok(window.YT!);
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ready = null; s.remove(); no(new Error('offline')); }; document.head.append(s);
  }));
}
/** A video's upright still. Not every video has every size, so they're tried in order and the one that worked is remembered. */
const SIZES = ['oardefault', 'oar2', 'hqdefault'], best = new Map<string, number>();
export const stillUrl = (yt: string) => `https://i.ytimg.com/vi/${yt}/${SIZES[best.get(yt) ?? 0]}.jpg`;
/** For a missing size YouTube sends a tiny grey picture, not an error. */
export const isStub = (i: HTMLImageElement) => i.naturalWidth <= 120;
/** Moves on to the next size. False when there are none left. */
export const nextStill = (yt: string, failed: string) => { const at = SIZES.findIndex((s) => failed.endsWith(`/${s}.jpg`)); if (at + 1 >= SIZES.length) return false; best.set(yt, Math.max(best.get(yt) ?? 0, at + 1)); return true; };
/** The video whose still stands for each topic. */
export const PHOTO: Record<Topic, string> = { ai: 'TGqnAY2KWe8', space: 'DpK7YjT7sKg', engineering: '4sIIufPqUqY', cities: 'HiA53uUb6fQ', fitness: 'rHgCRGNbG_Q', science: 'NDxrme-S2cE', nature: 'dTY-Dn2S3dQ', history: 'GjDddtT4nlI', maths: 's2k5dpgfy48', mind: 'HD9cDLgSe-o', world: 'iPDQaEP8E6o' };
