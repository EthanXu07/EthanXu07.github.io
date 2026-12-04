// usage: node shot.mjs <outdir> <spec...>   spec = "name|url|width|height|scrollFraction|waitMs"
import { chromium } from 'playwright-core';
const [out, ...specs] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (const spec of specs) {
  const [name, url, w = 1440, h = 900, sf = '', wait = 1600] = spec.split('|');
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.goto((process.env.RI_BASE || 'http://127.0.0.1:8765') + url, { waitUntil: 'networkidle' }).catch((e) => errs.push('goto: ' + e.message));
  if (sf !== '') {
    await page.waitForTimeout(1500);
    await page.evaluate((f) => {
      const [sel, frac] = f.split('@');
      if (frac === undefined) { window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * +sel); return; }
      const el = document.querySelector(sel); const top = el.getBoundingClientRect().top + scrollY;
      window.scrollTo(0, top + (el.offsetHeight - innerHeight) * +frac);
    }, sf);
  }
  await page.waitForTimeout(+wait);
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, errs.length ? errs.join(' | ') : 'ok');
  await page.close();
}
await browser.close();
