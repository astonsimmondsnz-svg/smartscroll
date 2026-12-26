import { useEffect, useRef, useState } from 'react';
import { PAUSE, carryOn, comeBack, finish, keepGoing } from '../lib/checkin';
import { messageById } from '../lib/messages';
import { get, limit, setCheck, useStore } from '../lib/store';
import { TOPICS } from '../lib/topics';

/** Covers the whole app. Both screens keep the keyboard inside them, and Escape does nothing. */
export function CheckInScreen() {
  const c = useStore((s) => s.check), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (c.phase !== 'free') box.current?.focus(); }, [c.phase]);
  if (c.phase === 'free') return null;
  const min = Math.max(1, Math.round(c.visit / 60e3)), fill = (t = '') => t.replace('{min}', String(min));
  if (c.phase === 'done') return <div className="check done" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Finished"><Recap min={min} /></div>;
  const m = messageById(c.phase === 'ask' ? c.ask : c.msg)!;
  return (
    <div className={'check ' + c.phase} ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={m.big} key={c.phase}>
      {c.phase === 'stop' ? <><div className="words"><h1>{m.big}</h1><p>{fill(m.small)}</p></div><button className="go big" onClick={() => setCheck(carryOn(get().check, Date.now()))}>Carry on</button></> : <Ask big={m.big} at={c.askedAt ?? Date.now()} />}
    </div>
  );
}
function Ask({ big, at }: { big: string; at: number }) {
  const [open, setOpen] = useState(Date.now() - at >= PAUSE);
  useEffect(() => { const t = setTimeout(() => setOpen(true), Math.max(0, PAUSE - (Date.now() - at))); return () => clearTimeout(t); }, [at]);
  return <><div className={'choices' + (open ? ' open' : '')} inert={!open}><button onClick={() => setCheck(finish(get().check, Date.now()))}>I’m done</button><button className="quiet" onClick={() => setCheck(keepGoing(get().check, Date.now()))}>Keep going</button></div><div className="words"><h1>{big}</h1></div></>;
}
export function Recap({ min }: { min: number }) {
  const seen = useStore((s) => s.visitSeen), facts = seen.filter((s) => s.learned).slice(-5).reverse(), rest = seen.filter((s) => !s.learned && s.kind !== 'picture').slice(-Math.max(2, 6 - facts.length)).reverse();
  return <div className="recap"><h1>Good call.</h1><p className="sum">{min} {min === 1 ? 'minute' : 'minutes'}, {seen.length} {seen.length === 1 ? 'post' : 'posts'}.</p>
    {!!facts.length && <><h2>You now know</h2><ul className="facts">{facts.map((f) => <li key={f.id}>{f.learned}</li>)}</ul></>}
    {!!rest.length && <><h2>{facts.length ? 'You also saw' : 'You saw'}</h2><ul>{rest.map((f) => <li key={f.id}>{f.title}<span> {TOPICS[f.topic].name}</span></li>)}</ul></>}
    <p className="bye">You can close the app now.</p><button className="quiet" onClick={() => setCheck(comeBack(get().check, Date.now(), limit()))}>Go back in</button></div>;
}
