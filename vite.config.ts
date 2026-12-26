import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig } from 'vite';
/** Lists every built file in the service worker, so the app opens with no internet after one visit. */
const offline = () => ({ name: 'offline', apply: 'build' as const, closeBundle() {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const files = walk('dist').filter((f) => !/sw\.js$|feed[\\/]/.test(f)), hash = createHash('sha256');
  for (const f of files) hash.update(readFileSync(f));
  const sw = readFileSync('dist/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace("'__FILES__'", files.map((f) => JSON.stringify('./' + relative('dist', f).replaceAll('\\', '/'))).join(','));
  writeFileSync('dist/sw.js', sw);
} });
export default defineConfig({ base: './', plugins: [react(), offline()], server: { port: 5181 }, build: { chunkSizeWarningLimit: 900 }, test: { include: ['tests/**/*.test.ts'] } } as never);
