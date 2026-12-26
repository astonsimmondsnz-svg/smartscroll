/** npm start: builds the app if it changed, serves it on this computer only, and keeps the feed fresh every three hours. */
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { createGzip } from 'node:zlib';
import { collect } from './fetch-feed.mjs';
process.chdir(join(import.meta.dirname, '..'));
const PORT = +(process.env.PORT ?? 5180), HOURS = 3, FEED = 'public/feed/feed.json';
const newest = (d) => Math.max(0, ...readdirSync(d, { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && !f.parentPath.includes('feed')).map((f) => statSync(join(f.parentPath, f.name)).mtimeMs));
const built = existsSync('dist/index.html') ? statSync('dist/index.html').mtimeMs : 0;
if (Math.max(newest('src'), newest('content'), newest('public'), statSync('index.html').mtimeMs) > built) {
  console.log('Building the app…');
  const r = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { stdio: 'inherit' });
  if (r.status && !built) process.exit(1);
}
const age = () => { try { return (Date.now() - Date.parse(JSON.parse(readFileSync(FEED, 'utf8')).updated)) / 36e5; } catch { return Infinity; } };
let busy = false;
const refresh = async (onSaved) => { if (busy || age() < HOURS) return; busy = true; try { await collect((m) => console.log(new Date().toLocaleTimeString(), m), onSaved); } catch (e) { console.log('Could not refresh the feed:', e.message); } busy = false; };
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let path; try { path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { r.writeHead(400).end(); return; }
  const base = resolve(path.startsWith('/feed/') ? 'public' : 'dist'), file = join(base, path === '/' ? 'index.html' : path);
  if (!['GET', 'HEAD'].includes(q.method) || !file.startsWith(base + sep) || !existsSync(file) || !statSync(file).isFile()) { r.writeHead(404).end('Not found'); return; }
  const type = TYPE[extname(file)] ?? 'application/octet-stream', zip = /gzip/.test(q.headers['accept-encoding'] ?? '') && /text|json|svg/.test(type);
  r.writeHead(200, { 'content-type': type, 'cache-control': /\/assets\//.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-content-type-options': 'nosniff', ...(zip && { 'content-encoding': 'gzip' }) });
  if (q.method === 'HEAD') { r.end(); return; }
  const s = createReadStream(file); s.on('error', () => r.destroy()); zip ? s.pipe(createGzip()).pipe(r) : s.pipe(r);
});
server.on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? `SmartScroll is already running: http://localhost:${PORT}` : e.message); process.exit(1); });
if (age() === Infinity) { console.log('Collecting the first posts, about half a minute…'); await new Promise((go) => { void refresh((name) => name === 'videos' && go()).then(go); }); }
server.listen(PORT, '127.0.0.1', () => { console.log(`\nSmartScroll is ready: http://localhost:${PORT}\n`); void refresh(); setInterval(() => void refresh(), 10 * 60e3); });
