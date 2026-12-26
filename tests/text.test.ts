import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, used by the collector
import { apod, cleanTitle, isJargon, isJunk, tidy, wanted } from '../scripts/text.mjs';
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
});
