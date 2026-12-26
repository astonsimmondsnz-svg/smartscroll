/** Opens the app once, then shuts its server and the internet, and opens it again. node e2e/offline.mjs <folder> */
import { spawn } from 'node:child_process'; import { check, finish, open } from './kit.mjs';
const PORT = 5193, url = `http://localhost:${PORT}/`, srv = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); process.on('exit', () => srv.kill());
for (let i = 0; i < 40; i++) { if (await fetch(url).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)); }
const k = await open(process.argv[2], { sw: true, settings: { picks: ['space'], mix: {}, started: true } }), p = k.page; await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await p.locator('.hpost').first().waitFor(); await p.waitForTimeout(2500);
srv.kill(); await k.ctx.setOffline(true); await p.waitForTimeout(400); check('server really is gone', await fetch(url).then(() => false, () => true));
await p.reload(); await p.locator('.hpost').first().waitFor(); await p.waitForTimeout(1200); await k.shot('offline-1'); check('opens with no internet', true); check('says so', await p.locator('.offline').isVisible());
for (let i = 0; i < 8; i++) { await p.locator('.home').evaluate((e) => e.scrollBy(0, 700)); await p.waitForTimeout(350); } await k.shot('offline-2');
const kinds = await p.locator('.hpost').evaluateAll((l) => l.map((e) => /k-(\w+)/.exec(e.className)?.[1] ?? 'check-in')); console.log('offline posts:', kinds.join(' ')); check('only cards while offline', kinds.length > 8 && !kinds.some((x) => !['card', 'check-in'].includes(x)));
await p.locator('nav button', { hasText: 'Reels' }).tap(); await p.waitForTimeout(700); await k.shot('offline-3'); check('Reels says why it’s empty', await p.getByText('Videos need the internet').isVisible());
const mine = k.errors.filter((e) => !/net::|fetch/i.test(e)); check('no errors', !mine.length, mine.slice(0, 3).join('|')); await k.b.close(); finish(); process.exit();
