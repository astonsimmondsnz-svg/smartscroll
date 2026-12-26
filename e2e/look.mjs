/** First look: welcome, then a run of the feed with a picture of each post. node e2e/look.mjs <folder> <how many> */
import { open } from './kit.mjs'; const dir = process.argv[2], n = +(process.argv[3] ?? 10), k = await open(dir);
await k.page.goto(process.env.URL0 ?? 'http://localhost:5180/'); await k.page.getByText('Scroll something').waitFor(); await k.shot('00-welcome');
for (const t of ['AI & tech', 'Space', 'History']) await k.page.getByRole('button', { name: new RegExp('^' + t) }).click(); await k.shot('01-picked'); await k.page.getByRole('button', { name: 'Start scrolling' }).click(); await k.page.waitForTimeout(3500);
for (let i = 0; i < n; i++) { await k.shot('f' + String(i).padStart(2, '0')); await k.swipe(1); await k.page.waitForTimeout(1700); }
console.log('errors', k.errors.slice(0, 8)); await k.b.close();
