import { expect, it } from 'vitest';
import posts from '../content/cards/posts';
import { SUBTOPICS } from '../src/lib/topics';

it('posts are short, sourced, and still true to read next month', () => {
  for (const p of posts) {
    const all = `${p.title} ${p.text}`, words = all.split(/\s+/).length;
    expect(words, p.id).toBeGreaterThan(20); expect(words, p.id).toBeLessThan(85);
    expect(p.source.url, p.id).toMatch(/^https:/); expect(p.tags.every((t) => t in SUBTOPICS), p.id).toBe(true);
    expect(all, p.id).not.toMatch(/\b(today|yesterday|tomorrow|tonight|this (week|month|morning))\b/i);
    expect(all, p.id).not.toMatch(/\bI (tried|tested|saw|watched|went|used|bought|met)\b/); // it's an AI: no made-up experiences
  }
});
