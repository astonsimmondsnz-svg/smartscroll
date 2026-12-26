import { useEffect, useRef } from 'react';
import type { Palette } from '../lib/cards';
import { pens } from './Host';
import type { Kit, Scene } from './types';

/** Small stills are drawn one at a time while nothing else is going on, so a page full of them doesn't stutter. */
const queue: (() => void)[] = []; let busy = false;
const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 30));
function work() { const f = queue.shift(); if (!f) { busy = false; return; } busy = true; idle(() => { try { f(); } catch { /* a missing still is only a plain tile */ } work(); }); }

/** A still of a scene, a couple of seconds after it starts. */
export function Thumb({ scene, C }: { scene: Scene; C: Palette }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = cv.current!; let gone = false;
    const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; seen.disconnect(); queue.push(() => {
      if (gone) return; const W = 300, w = el.clientWidth, z = w / W, H = el.clientHeight / z, r = Math.min(devicePixelRatio || 1, 2), c = el.getContext('2d')!; el.width = w * r; el.height = el.clientHeight * r; c.setTransform(r * z, 0, 0, r * z, 0, 0);
      const kit = { c, C, s: {}, w: W, h: H, t: 0, dt: 0.033, v: scene.slider?.start ?? 0, p: { x: -1, y: -1, down: false, taps: 0 }, ...pens(c, C) } as Kit, until = performance.now() + 40;
      for (let i = 0; i < 75 && (i < 2 || performance.now() < until); i++) { kit.t += 0.033; c.clearRect(0, 0, W, H); c.globalAlpha = 1; scene.draw(kit); }
    }); if (!busy) work(); }, { rootMargin: '200px' });
    seen.observe(el); return () => { gone = true; seen.disconnect(); };
  }, [scene, C]);
  return <canvas ref={cv} aria-hidden="true" />;
}
