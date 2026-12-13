// for every frame in a few chapters: is there an illustration, how much of the screen does its drawn content cover, is it clickable
import { chromium } from 'playwright-core';
const [w = 1440, h = 900, ...chs] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const bad = []; let total = 0;
for (const c of chs) {
  await p.goto(`http://127.0.0.1:8765/reverend-insanity/chapter/?n=${c}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  const n = await p.evaluate((c) => document.querySelectorAll(`.ep[data-n="${c}"] .pn`).length, c);
  for (let i = 0; i < n; i++) {
    const r = await p.evaluate(async ([c, i]) => {
      const pn = document.querySelectorAll(`.ep[data-n="${c}"] .pn`)[i];
      const top = pn.getBoundingClientRect().top + scrollY;
      scrollTo(0, top + Math.max(0, pn.offsetHeight - innerHeight) / 2);
      await new Promise((r) => setTimeout(r, 350));
      const svg = pn.querySelector('.pg-art .ri-motif, .pg-bg .ri-motif');
      if (!svg) return { cls: pn.className, cover: 0, noart: true };
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const el of svg.querySelectorAll('path,circle,ellipse,rect,polygon,line,text')) {
        if (el.closest('defs,clipPath,mask,radialGradient')) continue;
        const f = el.getAttribute('fill') || ''; if (f.startsWith('url(#g')) continue;
        const bb = el.getBBox(); if (!bb.width && !bb.height) continue;
        const m = el.getScreenCTM(); if (!m) continue;
        for (const [px, py] of [[bb.x, bb.y], [bb.x + bb.width, bb.y + bb.height]]) {
          const X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
          x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y);
        }
      }
      const vr = pn.getBoundingClientRect();
      const L = Math.max(x0, 0, vr.left), T = Math.max(y0, 0, vr.top), R = Math.min(x1, innerWidth, vr.right), B = Math.min(y1, innerHeight, vr.bottom);
      const cover = Math.max(0, R - L) * Math.max(0, B - T) / (innerWidth * Math.min(innerHeight, vr.height));
      const wk = pn.querySelector('[data-wake]'); const wb = wk ? wk.getBoundingClientRect() : null;
      const cx = innerWidth * .5, cy = innerHeight * .5, hitEl = document.elementFromPoint(innerWidth * .12, innerHeight * .5);
      return { cls: pn.className.replace('pn ', '').replace(' on','').replace(' active','') + ':' + ((svg.className.baseVal.match(/ri-m-(\w+)/)||[])[1]), cover: +cover.toFixed(2), wake: !!wb && wb.width * wb.height > innerWidth * innerHeight * .5, edgeHit: !!(hitEl && hitEl.closest('[data-wake]')) };
    }, [c, i]);
    total++;
    if (r.noart || r.cover < 0.35 || !r.wake) bad.push(`ch${c} #${i} ${r.cls} cover=${r.cover} wake=${r.wake} edge=${r.edgeHit}`);
  }
}
console.log(`frames ${total}, flagged ${bad.length}`); console.log(bad.join('\n')); if (errs.length) console.log('ERR', errs);
await b.close();
