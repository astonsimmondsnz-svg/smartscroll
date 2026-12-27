import { mkdirSync } from 'node:fs'; import { chromium } from 'playwright';
export const URL0 = process.env.URL0 ?? 'http://localhost:5180/';
export async function open(dir, { phone = true, size = [390, 844], settings, fake = true, init, sw = false } = {}) {
  mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ channel: 'chromium', args: [...(phone ? ['--force-device-scale-factor=2'] : []), '--mute-audio'] /* with deviceScaleFactor below: with only one of the two, YouTube's player comes out at the wrong size */ });
  const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, locale: 'en-NZ', timezoneId: 'Pacific/Auckland', serviceWorkers: sw ? 'allow' : 'block' });
  if (settings) await ctx.addInitScript((s) => { if (!localStorage.getItem('ss:settings')) localStorage.setItem('ss:settings', JSON.stringify(s)); }, settings);
  if (init) await ctx.addInitScript(init);
  void fake; const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push('PAGE ' + e.message)); page.on('console', (m) => m.type() === 'error' && !/youtube|ytimg|ERR_|Failed to load resource|doubleclick|googlevideo/i.test(m.text() + m.location().url) && errors.push('CONSOLE ' + m.text()));
  const cdp = await ctx.newCDPSession(page);
  const swipe = async (dir = 1, x = size[0] / 2) => { const a = size[1] * (dir > 0 ? 0.7 : 0.3), z = size[1] * (dir > 0 ? 0.25 : 0.75), t = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await t('touchStart', a); for (let i = 1; i <= 12; i++) { await t('touchMove', a + ((z - a) * i) / 12); await page.waitForTimeout(8); } await t('touchEnd'); await page.waitForTimeout(650); };
  return { b, ctx, cdp, page, errors, swipe, shot: (n) => page.screenshot({ path: `${dir}/${n}.png` }) };
}
let bad = 0; export const check = (name, ok, extra = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', name, extra); }; export const finish = () => { process.exitCode = bad ? 1 : 0; };
