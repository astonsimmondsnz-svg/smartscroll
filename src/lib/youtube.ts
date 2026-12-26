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
