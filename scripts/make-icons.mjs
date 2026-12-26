import { readFileSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright';
const b = await chromium.launch(), p = await b.newPage(), svg = readFileSync('public/icon.svg', 'utf8').replace('rx="112"', 'rx="0"');
for (const s of [192, 512]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`); writeFileSync(`public/icon-${s}.png`, await p.screenshot()); }
await b.close();
