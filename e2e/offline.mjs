/** Opens the app once, then shuts its server and the internet, and opens it again. node e2e/offline.mjs <folder> */
import { spawn } from 'node:child_process'; import { check, finish, open } from './kit.mjs';
const PORT = 5193, url = `http://localhost:${PORT}/`, srv = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); process.on('exit', () => srv.kill());
for (let i = 0; i < 40; i++) { if (await fetch(url).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)); }
const k = await open(process.argv[2], { sw: true, settings: { picks: ['space'], mix: {}, started: true } }), p = k.page; await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.reload(); await p.locator('.slide').first().waitFor(); await p.waitForTimeout(2500);
srv.kill(); await k.ctx.setOffline(true); await p.waitForTimeout(400); check('server really is gone', await fetch(url).then(() => false, () => true));
await p.reload(); await p.locator('.slide:not([inert])').first().waitFor(); await p.waitForTimeout(1200); await k.shot('offline-1'); check('opens with no internet', true); check('says so', await p.locator('.offline').isVisible());
const kinds = []; for (let i = 0; i < 12; i++) { kinds.push(await p.locator('.slide:not([inert]) [class*="k-"], .slide:not([inert])[class*="k-"]').first().evaluate((e) => /k-(\w+)/.exec(e.className)[1]).catch(() => '?')); if (i < 3) await k.shot('offline-' + (i + 2)); await k.swipe(1); await p.waitForTimeout(600); }
console.log('offline posts:', kinds.join(' ')); check('mostly cards while offline', kinds.filter((x) => x === 'video').length <= 2);
const mine = k.errors.filter((e) => !/net::|fetch/i.test(e)); check('no errors', !mine.length, mine.slice(0, 3).join('|')); await k.b.close(); finish(); process.exit();
