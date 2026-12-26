import { expect, it } from 'vitest';
import { cleanBackup, cleanSettings } from '../src/lib/backup';
import type { Settings } from '../src/lib/store';
const D: Settings = { picks: [], mix: {}, subs: [], sound: false, calm: false, minutes: 15, started: false };
const news = { id: 'n1', kind: 'news', title: 'T', text: 'x', topic: 'space', tags: [], image: 'https://a.b/c.jpg', source: { name: 's', url: 'https://a.b' } };
const base = { app: 'smartscroll', seen: [], saved: [], reactions: [], days: [] };
it('refuses files that are not backups', () => { for (const x of [null, 1, [], {}, { app: 'smartscroll' }, { ...base, days: 'x' }]) expect(() => cleanBackup(x, [], D)).toThrow(/backup/); });
it('repairs broken settings, so the stop always works', () => { expect(cleanSettings({ mix: null, minutes: 'x', picks: ['space', 'nope', 'space'], subs: ['moon', 'nope', 4] }, D)).toMatchObject({ mix: {}, minutes: 15, picks: ['space'], subs: ['moon'] }); expect(cleanSettings({ mix: { space: 99, history: 'x' } }, D).mix).toEqual({ space: 2 }); });
it('leaves out rows that make no sense and unsafe links, keeps the rest', () => {
  const d = cleanBackup({ ...base, reactions: [{ id: 'a', v: 1, t: 1, topic: 'space', tags: ['x'] }, { id: 'b', v: 1, t: 1, topic: 'space' }, null], saved: [{ id: 'n1', t: 1, post: news }, { id: 'n2', t: 1, post: { ...news, source: { name: 's', url: 'javascript:alert(1)' } } }, { id: 'n3', t: 1, post: { ...news, image: 'data:x' } }, { id: 'c:zz', t: 1, post: { id: 'c:zz', kind: 'card' } }], days: [{ day: '2026-12-26', ms: 5, posts: 1, topics: { space: 1, bad: 2 } }, { day: 'x', ms: 1, posts: 1 }], check: { log: [{ t: 1, msg: 'h1', left: true }, { t: 'x' }] } }, [], D);
  expect(d.reactions.length).toBe(1); expect(d.saved.map((s) => s.id)).toEqual(['n1']); expect(d.days).toEqual([{ day: '2026-12-26', ms: 5, posts: 1, topics: { space: 1 } }]); expect(d.log.length).toBe(1); expect(d.settings.started).toBe(true);
});
