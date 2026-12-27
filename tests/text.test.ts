import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, used by the collector
import { apod, cleanTitle, isJargon, isJunk, teaches, tidy, wanted } from '../scripts/text.mjs';
import { tagsFor, topicsOf } from '../src/lib/topics';
const post = (kind: string, title: string, more = {}) => ({ kind, title, text: '', votes: 10, ...more });
describe('what gets into the feed', () => {
  it('leaves out killings and unknown battles, keeps the famous ones', () => {
    expect(wanted(post('past', 'A girl was found beaten and strangled in her home.'))).toBe(false);
    expect(wanted(post('past', 'Confederate forces began a bombardment of the fort.'))).toBe(false);
    expect(wanted(post('news', 'Dozens killed in second deadly mudslide in a week'))).toBe(false);
    expect(wanted(post('past', 'William the Conqueror won the Battle of Hastings.'))).toBe(true);
    expect(wanted(post('past', 'Aboard Mercury-Atlas 5, Enos became the first chimpanzee to orbit Earth.'))).toBe(true);
  });
  it('leaves out reviews, adverts and papers nobody else can read', () => {
    expect(isJunk('NL Pure 10x52 review: are they any good?')).toBe(true); expect(isJunk('Why does nature rhyme?')).toBe(false);
    expect(isJargon('Hierarchical Visuo-Tactile World Action Models')).toBe(true); expect(isJargon('PoolBot: A Humanoid Robot for Playing Complete Racks of Pool')).toBe(false);
  });
  it('tidies picture texts', () => {
    expect(tidy(post('news', 'T', { text: 'A company released a small open model for office work. The article Tencent claims a win appeared first on The Decoder .' })).text).toBe('A company released a small open model for office work.');
    expect(tidy(post('picture', 'W', { text: 'A stained-glass window in a church. Today is the Feast of something.' })).text).toBe('A stained-glass window in a church.');
    expect(tidy(post('picture', 'Comet', { text: 'Release date Dec. 30, 2009 In the remnant, a fireball. https://example.org/PIA23' })).text).toBe('In the remnant, a fireball.');
    expect(wanted(post('news', 'How robots move', { text: 'This article is brought to you by a company.' }))).toBe(false);
  });
  it('cleans titles', () => {
    expect(cleanTitle('How stars die #space #shorts', 'Dr Becky')).toBe('How stars die');
    expect(apod(post('news', 'APOD: 2026 December 26 – Starry Night', { text: 'Menu Search Explanation: Meteors streak over a field painted more than a hundred and fifty years ago.' }))).toMatchObject({ title: 'Starry Night', text: expect.stringMatching(/^Meteors/) });
  });
  it('keeps videos you learn from and drops the ones that are only fun', () => {
    for (const t of ['Extreme Gift Delivery', 'Beat Me, Win $100', 'First To 3 Wins!', '4 Levels of Satisfying Crunches']) expect(teaches(t, true), t).toBe(false);
    for (const t of ['Why Do People Pass Out On Roller Coasters?', 'How Big Is a Shooting Star?']) expect(teaches(t, true), t).toBe(true);
    expect(teaches('How Voyager 2 Escaped the Sun’s Gravity')).toBe(true); expect(teaches('A new phone', false, 'Made with help #SomethingPartner')).toBe(false);
  });
  it('gives a video every subject it is about', () => {
    expect(topicsOf({ topic: 'engineering', tags: tagsFor('Why NASA Abandoned a $2.7BN Moon Launcher', '', 'engineering') })).toContain('space');
    expect(tagsFor('First images from the Nancy Grace Roman Space Telescope', '', 'engineering')).not.toContain('ancient-rome');
    expect(tagsFor('Which Grip Is Best For The Lats?', '', 'fitness')).toContain('training');
  });
  it('leaves out anything gross or upsetting, on every kind of post', () => {
    for (const [k, t] of [['video', 'Inside a real cadaver foot'], ['video', 'You swallowed a tapeworm'], ['past', 'Parts of the dismembered body were found.'], ['past', 'An earthquake struck the coast.'], ['picture', 'Pig heads in a market'], ['news', 'Floods kill at least 115']]) expect(wanted(post(k, t)), t).toBe(false);
    for (const [k, t] of [['video', 'How the first atomic bomb worked'], ['video', 'What If You Never Slept?'], ['video', 'The best preserved mummy ever found'], ['news', 'Mesolithic skull may have been a trophy'], ['video', 'Jumping spider seduction'], ['past', 'Mount Etna in Sicily began erupting.'], ['news', 'Scientists build a brain implant']]) expect(wanted(post(k, t)), t).toBe(true);
  });
});
