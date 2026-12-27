import type { Topic } from './topics';
/** YouTube's own player library, loaded once. */
export interface YTPlayer { playVideo(): void; pauseVideo(): void; seekTo(s: number, ahead: boolean): void; mute(): void; unMute(): void; setVolume(v: number): void; isMuted(): boolean; getPlayerState(): number; getCurrentTime(): number; destroy(): void }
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
/** A video's stills, best first. The small one is 4:3 with the upright picture in its middle, and about a tenth of the size. */
export const SMALL = ['vi_webp/ID/sddefault.webp', 'vi/ID/hqdefault.jpg'], BIG = ['vi_webp/ID/oar2.webp', 'vi_webp/ID/oardefault.webp'];
export const still = (yt: string, size: string) => `https://i.ytimg.com/${size.replace('ID', yt)}`;
/** For a missing size YouTube sends a tiny grey picture, not an error. */
export const isStub = (i: HTMLImageElement) => i.naturalWidth <= 120;
/** The video whose still stands for each topic. */
export const PHOTO: Record<Topic, string> = { ai: 'TGqnAY2KWe8', space: 'DpK7YjT7sKg', engineering: '4sIIufPqUqY', cities: 'xmqq2IsALWE', fitness: 'rHgCRGNbG_Q', science: 'NDxrme-S2cE', nature: 'dTY-Dn2S3dQ', history: 'GjDddtT4nlI', maths: 's2k5dpgfy48', mind: '_z7DkeP5WNg', world: 'iPDQaEP8E6o' };
