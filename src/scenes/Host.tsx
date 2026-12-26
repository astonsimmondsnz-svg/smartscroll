import { useEffect, useRef, useState } from 'react';
import type { Palette } from '../lib/cards';
import { useStore } from '../lib/store';
import type { Kit, Scene } from './types';

/** The drawing helpers every scene gets. */
export const pens = (c: CanvasRenderingContext2D, C: Palette): Pick<Kit, 'text' | 'dot' | 'line' | 'path'> => ({
  text(s, x, y, o = {}) { c.font = `${o.weight ?? 600} ${o.size ?? 15}px "Schibsted Grotesk Variable", sans-serif`; c.fillStyle = o.color ?? C.ink; c.textAlign = o.align ?? 'center'; c.textBaseline = o.base ?? 'middle'; c.fillText(s, x, y); },
  dot(x, y, r, color) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fillStyle = color; c.fill(); },
  line(x1, y1, x2, y2, color, width = 2, dash = []) { c.beginPath(); c.setLineDash(dash); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(); c.setLineDash([]); },
  path(pts, color, width = 2.5, close = false) { if (!pts.length) return; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.strokeStyle = color; c.lineWidth = width; c.lineJoin = c.lineCap = 'round'; c.stroke(); },
});

/** Runs one drawn scene. It only draws while its post is on screen. */
export function Host({ scene, C, active }: { scene: Scene; C: Palette; active: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), calm = useStore((s) => s.settings.calm), [v, setV] = useState(scene.slider?.start ?? 0), val = useRef(v), mem = useRef<{ s: any; t: number; p: Kit['p']; dirty: boolean }>({ s: {}, t: 0, p: { x: -1, y: -1, down: false, taps: 0 }, dirty: true }), [live, setLive] = useState(''); // eslint-disable-line
  val.current = v;
  useEffect(() => {
    const el = cv.current!, c = el.getContext('2d')!, m = mem.current; let raf = 0, last = performance.now(), w = 0, h = 0;
    const size = () => { const r = Math.min(devicePixelRatio || 1, 2.5); w = el.clientWidth; h = el.clientHeight; el.width = w * r; el.height = h * r; c.setTransform(r, 0, 0, r, 0, 0); m.dirty = true; };
    const kit = { c, C, s: m.s, ...pens(c, C) } as Kit;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; m.t += dt;
      Object.assign(kit, { w, h, t: m.t, dt, v: val.current, p: m.p, s: m.s });
      if (w > 10 && h > 10) { c.clearRect(0, 0, w, h); c.globalAlpha = 1; scene.draw(kit); m.s = kit.s; if (scene.live) { const x = scene.live(m.s, val.current); setLive((o) => (o === x ? o : x)); } }
      raf = active ? requestAnimationFrame(draw) : 0;
    };
    size(); const ro = new ResizeObserver(() => { size(); if (!active) draw(performance.now()); }); ro.observe(el);
    raf = requestAnimationFrame((n) => { last = n; draw(n); }); return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [scene, C, active, calm]);
  const at = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(), p = mem.current.p; p.x = e.clientX - r.left; p.y = e.clientY - r.top; };
  const s = scene.slider;
  return (
    <div className="scene">
      <canvas ref={cv} style={scene.touch ? { touchAction: 'pan-y', cursor: 'pointer' } : undefined} onPointerDown={scene.touch ? (e) => { at(e); mem.current.p.down = true; } : undefined} onPointerMove={scene.touch ? at : undefined} onPointerUp={scene.touch ? (e) => { at(e); if (mem.current.p.down) mem.current.p.taps++; mem.current.p.down = false; } : undefined} onPointerCancel={() => (mem.current.p.down = false)} onPointerLeave={() => (mem.current.p.down = false)} />
      {s && <label className="slider"><span>{s.label}<b>{s.show ? s.show(v) : v}</b></span><input type="range" min={s.min} max={s.max} step={s.step ?? 'any'} value={v} style={{ '--f': `${((v - s.min) / (s.max - s.min)) * 100}%` } as React.CSSProperties} onChange={(e) => setV(+e.target.value)} /></label>}
      {scene.button && <button className="act" onClick={() => mem.current.p.taps++}>{scene.button}</button>}
      {(scene.live || scene.touch) && <p className="live" aria-live="polite">{live || scene.touch}</p>}
    </div>
  );
}
