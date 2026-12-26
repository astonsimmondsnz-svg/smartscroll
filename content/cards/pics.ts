import pics from './pics.json' with { type: 'json' };
/** A Wikipedia article's lead picture, looked up once by scripts/card-pics.mjs. */
export const pic = (article: string): string => (pics as Record<string, string>)[article] ?? '';
