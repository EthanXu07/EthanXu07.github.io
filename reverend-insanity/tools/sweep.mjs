// No-console-error sweep: 9 chapters, the landing and the Gu collection, scrolled top to bottom, with and without
// reduced motion. Needs a local server (python3 -m http.server 8765 from the repo root) and playwright-core.
//   node sweep.mjs      (RI_BASE=https://ethanxu.dev to test the live site)
import { chromium } from 'playwright-core';
const B = process.env.RI_BASE || 'http://127.0.0.1:8765';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const rm of ['no-preference', 'reduce']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: rm });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const urls = [...[1, 7, 196, 250, 347, 777, 1500, 2211, 2334].map((n) => `/reverend-insanity/chapter/?n=${n}`), '/reverend-insanity/', '/reverend-insanity/gu/'];
  for (const u of urls) {
    await p.goto(B + u, { waitUntil: 'networkidle' });
    await p.evaluate(async () => { const H = document.documentElement.scrollHeight; for (const f of [0.1, 0.3, 0.5, 0.8, 1]) { scrollTo(0, f * (H - innerHeight)); await new Promise((r) => setTimeout(r, 200)); } });
  }
  console.log(rm, 'errors', errs);
}
await b.close();
