import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:8765/reverend-insanity/tools/gallery.html', { waitUntil: 'networkidle' });
const mid = process.argv[2] === 'mid';
await p.evaluate((mid) => {
  const vols = window.RI_STORY.volumes, names = window.RI_MOTIFS.names;
  document.body.style.padding = '4px';
  const g = document.getElementById('g'); g.style.gridTemplateColumns = 'repeat(13, 1fr)'; g.style.gap = '3px';
  g.innerHTML = names.map((m, i) => vols.map((v) => `<figure style="padding:2px;--bg:${v.bg};--ink:${v.ink};--paper:${v.paper};--accent:${v.accent}">${window.RI_MOTIFS.svg(m, i + 1, mid ? 'ri-draw ri-enter' : '')}<figcaption style="font-size:8px;margin:0">${m}</figcaption></figure>`).join('')).join('');
  window.RI_MOTIFS.animate(document.body);
}, mid);
await p.waitForTimeout(mid ? 650 : 1200);
await p.screenshot({ path: `s1/qa-${process.argv[2]}.png`, fullPage: true });
console.log(errs); await b.close();
